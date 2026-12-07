/*
===============================================================================
 Family Chalk Planner | Demo | worker.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-07
 Updated:   2026-12-07

 Purpose:
     The demo's service worker: the board's own server code (demo/board.ts)
     answering every page's api/ requests, with the sample family, each
     tab as one of the four screens (its cookies, demo/screens.ts). Every
     other file (the pages, their scripts) comes from the site as usual.

     A tab's bar (demo/bar/bar.ts) says hello: a fresh visit (a reload, a
     new tab, a new visit) starts the family over, and every tab already
     open reads it again (the live stream's hello). A worker the browser
     stopped (it does, when nothing has asked for a while) has lost its
     board: the next request starts the family over, and the worker asks
     the tab which screen it is. A page that reloads itself for a new
     language keeps the family as it is.
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0     2026-12-07   joshua    New file.
                        claude

                                  Tidied what GitHub code scanning flagged.
===============================================================================
*/

import { ready } from './sqlite.ts';
import { addFiles } from './node/fs.ts';
import files from 'demo:files';
import { startBoard, VERSION, type DemoBoard } from './board.ts';
import { samples } from './samples/index.ts';
import { seedFamily } from './family.ts';
import { screens as makeScreens, type ScreenName, type Screens } from './screens.ts';

declare const self: ServiceWorkerGlobalScope;
// (Response.json is newer than the browsers the demo runs in)
const json = (o: unknown, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json' } });
const SCREENS: ScreenName[] = ['wall', 'family', 'kid', 'admin'];
const scopePath = () => new URL(self.registration.scope).pathname;
const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

type Demo = { board: DemoBoard; screens: Screens };
let demo: Promise<Demo> | null = null;
// the family, new: the board started once, then started over for each fresh visit
async function begin(): Promise<Demo> {
  await ready(f => new URL(f, self.registration.scope).href);
  addFiles(files);
  const board: DemoBoard = await startBoard({ timeZone, samples: samples(() => board.today()) });
  await seedFamily(board, board.today());
  await board.unpacked();
  return { board, screens: await makeScreens(board) };
}
async function again(d: Demo): Promise<Demo> {
  await d.board.reset();
  await seedFamily(d.board, d.board.today());
  await d.board.unpacked();
  const next = { board: d.board, screens: await makeScreens(d.board) };
  d.board.broadcast('hello', { v: VERSION }); // every open tab reads everything again
  return next;
}
const startOver = () => (demo = demo ? demo.then(again, begin) : begin());

// ------------------------- //
// | Which screen a tab is | //
// ------------------------- //
const screenOf = new Map<string, ScreenName>();
const asked = new Map<string, (s: ScreenName) => void>();
async function whichScreen(clientId: string): Promise<ScreenName> {
  const known = screenOf.get(clientId);
  if (known) return known;
  const client = clientId ? await self.clients.get(clientId) : undefined;
  if (!client) return 'family';
  return new Promise(resolve => {
    asked.set(clientId, resolve);
    client.postMessage({ type: 'which' });
    setTimeout(() => resolve('family'), 1500); // (a tab without the bar)
  });
}
const isScreen = (s: unknown): s is ScreenName => SCREENS.includes(s as ScreenName);

self.addEventListener('message', e => {
  if (e.origin && e.origin !== self.location.origin) return; // (only the demo's own pages)
  const id = (e.source as Client | null)?.id || '';
  const m = (e.data || {}) as { type?: string; fresh?: boolean; screen?: unknown };
  const screen = isScreen(m.screen) ? m.screen : 'family';
  if (m.type === 'alive') return; // (a message from a tab is enough to keep the worker, and the family, going)
  if (m.type === 'claim') e.waitUntil(self.clients.claim()); // (a page loaded past the worker: a hard reload)
  if (m.type === 'screen') {
    screenOf.set(id, screen);
    const answer = asked.get(id);
    if (typeof answer === 'function') answer(screen);
    asked.delete(id);
  }
  if (m.type === 'hello') {
    screenOf.set(id, screen);
    e.waitUntil(
      (m.fresh || !demo ? startOver() : demo).then(
        () => e.source?.postMessage({ type: 'ready', screen }),
        err => e.source?.postMessage({ type: 'failed', error: String((err as Error)?.message || err) })
      )
    );
  }
});

// --------------------- //
// | The board answers | //
// --------------------- //
async function answer(request: Request, clientId: string): Promise<Response> {
  const path = new URL(request.url).pathname.slice(scopePath().length);
  const screen = await whichScreen(clientId);
  // (after asking the tab: another tab may have started the family over meanwhile, with new cookies)
  const d = await (demo || startOver());
  // (for the browser tests: what the pages asked for that the demo doesn't answer)
  if (path === 'api/demo/unhandled') return json(d.board.app.unhandled());
  const r = await d.board.app.handle(request, scopePath(), d.screens.jar(screen));
  d.screens.keep(screen, r);
  // a new language: the board's pages reload themselves for it, which isn't a visitor starting over
  if (request.method === 'POST' && /^api\/(devices\/)?lang$/.test(path))
    for (const c of await self.clients.matchAll()) c.postMessage({ type: 'keep' });
  return r;
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (u.origin !== location.origin || !u.pathname.startsWith(scopePath() + 'api/')) return;
  e.respondWith(
    answer(e.request, e.clientId || e.resultingClientId).catch(err =>
      json({ error: 'The demo couldn’t answer: ' + (err as Error).message }, 500)
    )
  );
});
self.addEventListener('install', () => void self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
