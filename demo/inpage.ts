/*
===============================================================================
 Family Chalk Planner | Demo | inpage.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-07
 Updated:   2026-12-07

 Purpose:
     The demo with no service worker (some private windows, kiosk apps, a
     browser with them off): the same board runs in the page itself, and
     the page's api/ requests are answered by it (fetch, EventSource, and
     the pictures in <img>). Every page load starts the family over, so
     switching screens does too (the bar says so).

     shortcut: pictures drawn by CSS (a background-image) from api/ don't
     show here; upgrade if a page's pictures go missing in this mode.
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0     2026-12-07   joshua    New file.
                        claude
===============================================================================
*/

import { ready } from './sqlite.ts';
import { addFiles } from './node/fs.ts';
import files from 'demo:files';
import { startBoard, type DemoBoard } from './board.ts';
import { sampleFetch } from './address.ts';
import { samples } from './samples/index.ts';
import { seedFamily } from './family.ts';
import { screens as makeScreens, type ScreenName } from './screens.ts';

// root: the demo's folder (where this file is); screen: which of the four this page is
export async function startInPage(root: string, screen: ScreenName): Promise<void> {
  const realFetch = window.fetch.bind(window);
  const RealEventSource = window.EventSource;
  const rootPath = new URL(root).pathname;
  const mine = (u: URL) => u.origin === location.origin && u.pathname.startsWith(rootPath + 'api/');

  await ready(f => new URL(f, root).href);
  addFiles(files);
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const board: DemoBoard = await startBoard({ timeZone, samples: samples(() => board.today()) });
  await seedFamily(board, board.today());
  await board.unpacked();
  const jars = await makeScreens(board);

  // the page's own files from the site; the board's api/ from the board; anything else, the samples or nothing
  async function demoFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
    const req = new Request(input, init);
    const u = new URL(req.url);
    if (mine(u)) {
      const r = await board.app.handle(req, rootPath, jars.jar(screen));
      jars.keep(screen, r);
      return r;
    }
    return u.origin === location.origin ? realFetch(req) : sampleFetch(req);
  }
  window.fetch = demoFetch;

  // the live stream, read from the board's answer (an EventSource can't be answered any other way)
  class DemoEventSource extends EventTarget {
    static readonly CONNECTING = 0;
    static readonly OPEN = 1;
    static readonly CLOSED = 2;
    readonly url: string;
    readonly withCredentials = false;
    readyState = 0;
    onopen: ((e: Event) => void) | null = null;
    onmessage: ((e: MessageEvent) => void) | null = null;
    onerror: ((e: Event) => void) | null = null;
    private reader: ReadableStreamDefaultReader<string> | null = null;
    constructor(url: string | URL, opts?: EventSourceInit) {
      super();
      this.url = new URL(url, document.baseURI).href;
      if (!mine(new URL(this.url))) return new RealEventSource(url, opts) as unknown as DemoEventSource;
      void this.run();
    }
    private fire(type: string, e: Event) {
      this.dispatchEvent(e);
      const h = (this as unknown as Record<string, unknown>)['on' + type];
      if (typeof h === 'function') h.call(this, e);
    }
    private async run() {
      let retry = 3000;
      while (this.readyState !== 2) {
        try {
          const r = await demoFetch(this.url, { headers: { Accept: 'text/event-stream' } });
          this.reader = r.body!.pipeThrough(new TextDecoderStream()).getReader();
          this.readyState = 1;
          this.fire('open', new Event('open'));
          let buf = '';
          for (;;) {
            const { value, done } = await this.reader.read();
            if (done) break;
            buf += value;
            for (let i = buf.indexOf('\n\n'); i >= 0; i = buf.indexOf('\n\n')) {
              const block = buf.slice(0, i);
              buf = buf.slice(i + 2);
              let type = 'message';
              const data: string[] = [];
              for (const line of block.split('\n')) {
                if (line.startsWith('event:')) type = line.slice(6).trim();
                else if (line.startsWith('data:')) data.push(line.slice(5).replace(/^ /, ''));
                else if (line.startsWith('retry:')) retry = Number(line.slice(6)) || retry;
              }
              if (data.length) this.fire(type, new MessageEvent(type, { data: data.join('\n') }));
            }
          }
        } catch {
          /* tried again below */
        }
        if (this.readyState === 2) return;
        this.readyState = 0;
        this.fire('error', new Event('error'));
        await new Promise(r => setTimeout(r, retry));
      }
    }
    close() {
      this.readyState = 2;
      void this.reader?.cancel();
    }
  }
  window.EventSource = DemoEventSource as unknown as typeof EventSource;

  // the board's pictures (<img src="api/…">): the browser fetches those itself, so each is read from the board
  const shown = new WeakMap<HTMLImageElement, string>();
  async function picture(img: HTMLImageElement) {
    const src = img.getAttribute('src');
    if (!src || src.startsWith('blob:') || shown.get(img) === src) return;
    const u = new URL(src, document.baseURI);
    if (!mine(u)) return;
    shown.set(img, src);
    try {
      const r = await demoFetch(u);
      if (r.ok && img.getAttribute('src') === src) {
        const blob = URL.createObjectURL(await r.blob());
        shown.set(img, blob);
        img.src = blob;
      }
    } catch {
      /* the board shows a missing picture as it would anywhere */
    }
  }
  const look = (n: Node) => {
    if (n instanceof HTMLImageElement) void picture(n);
    if (n instanceof Element) n.querySelectorAll('img').forEach(i => void picture(i));
  };
  new MutationObserver(list => {
    for (const m of list) {
      if (m.type === 'attributes') look(m.target);
      m.addedNodes.forEach(look);
    }
  }).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['src'] });
  look(document.documentElement);
}
