/*
===============================================================================
 Family Chalk Planner | Tests | Browser | fixtures.ts
===============================================================================
 Version:   1.7.1
 Author:    Joshua D. Miller, Claude
 Updated:   2027-01-01

 Purpose:
     A real board for the browser tests: the server with a fake calendar,
     photo album and weather, an admin who is signed in, and helpers to
     open the board as any kind of screen.
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 0.13.0    2026-11-06   joshua    Server and tests are all TypeScript (ES
                        claude    modules).

 0.14.1    2026-11-08   joshua    A pop-up left by another test is closed as a
                        claude    screen opens.

 0.14.2    2026-11-08   joshua    Waits for a screen to finish loading, not a
                        claude    fixed second.

 1.1.0    2026-11-17   joshua    Waits for the picture styles to unpack
                        claude    before the tests start (two Pictures tests
                                  failed when they ran before that).

 1.2.0    2026-11-21   joshua    menuStyle (this screen's menu, from ⚙️
                        claude    Settings → This screen) and longPress.

 1.2.8    2026-11-24   joshua    Each board's setup code comes from its log
                        claude    (watchLog() in test/helpers.ts).

 1.3.0    2026-11-26   joshua    The family screen keeps its month arrows
                        claude    (they fade after 10 quiet seconds).

 1.3.0    2026-11-28   joshua    A second album, Our trip.
                        claude

 1.4.0     2026-11-28   joshua    In WebKit, requests cut short by going to
                        claude    another page aren't errors.

                                  Firefox's phone has no isMobile (Firefox has
                                  no phone mode, and with it its mouse sent no
                                  pointer events).

                                  A board that doesn't start says why, and has
                                  30 seconds.

 1.5.0    2026-12-05   joshua    A stand-in Google Drive and Nutrislice
                        claude    (school lunch).
                                  The boards take more requests a minute:
                                  every tablet shares one sign-in.

 1.7.1     2027-01-01   joshua    menuStyle waits for the menu's button (a page
                        claude    just reloaded hasn't drawn it yet).
===============================================================================
*/

import * as base from '@playwright/test';
import type { BrowserContext, BrowserContextOptions, Page } from '@playwright/test';
import { spawn } from 'node:child_process';
import type { ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { makeAdmin, client, totpNow, cookiesOf, watchLog } from '../helpers.ts';
import * as mockAlbum from '../mock-album.ts';
import * as mockCaldav from '../mock-caldav.ts';

const ROOT = path.join(import.meta.dirname, '..', '..');
const ANDROID_UA = 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36';

function fakeWeather(port: number): Promise<http.Server> {
  const body = JSON.stringify({
    current: { temperature_2m: 58, weather_code: 2 },
    daily: {
      temperature_2m_max: [63, 66],
      temperature_2m_min: [44, 47],
      precipitation_probability_max: [10, 40],
      weather_code: [2, 61]
    }
  });
  const srv = http.createServer((q, r) => {
    r.writeHead(200, { 'Content-Type': 'application/json' });
    r.end(body);
  });
  return new Promise(r => srv.listen(port, '127.0.0.1', () => r(srv)));
}
// the board answers (up to 30 seconds, for a busy machine); if it stops first, or never answers, the
// error says why, with the end of what it printed
// a stand-in Google Drive (the files in `drive`, by id) and Nutrislice (school "lincoln", menu "lunch":
// Pizza every weekday), for school lunch
function fakeLunch(port: number, drive: Map<string, Buffer>): Promise<http.Server> {
  const srv = http.createServer((q, r) => {
    const u = new URL(q.url || '/', 'http://x');
    const file = u.pathname === '/uc' && drive.get(u.searchParams.get('id') || '');
    if (file) return r.writeHead(200, { 'Content-Type': 'application/pdf' }).end(file);
    const m = /^\/menu\/api\/weeks\/school\/lincoln\/menu-type\/lunch\/(\d{4})\/(\d{2})\/(\d{2})\/$/.exec(u.pathname);
    if (!m) return r.writeHead(404).end();
    const monday = Date.UTC(+m[1], +m[2] - 1, +m[3]);
    const days = [0, 1, 2, 3, 4].map(i => ({
      date: new Date(monday + i * 86400e3).toISOString().slice(0, 10),
      menu_items: [{ is_section_title: false, food: { name: 'Pizza' } }]
    }));
    r.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({ days }));
  });
  return new Promise(r => srv.listen(port, '127.0.0.1', () => r(srv)));
}
async function waitUp(url: string, proc: ChildProcess, log: () => string) {
  for (let i = 0; i < 200; i++) {
    if (proc.exitCode !== null || proc.signalCode)
      throw new Error(`the board stopped as it started (${proc.exitCode ?? proc.signalCode}):\n${log().slice(-2000)}`);
    try {
      if ((await fetch(url)).ok) return;
    } catch {}
    await new Promise(r => setTimeout(r, 150));
  }
  throw new Error('the board did not start in 30 seconds:\n' + log().slice(-2000));
}
const toCookies = (cookie: string, url: string) =>
  cookie
    .split('; ')
    .filter(Boolean)
    .map(c => {
      const i = c.indexOf('=');
      return { name: c.slice(0, i), value: c.slice(i + 1), url };
    });

async function startBoard(workerIndex: number) {
  const port = 4100 + workerIndex * 10,
    dav = port + 1,
    album = port + 2,
    weather = port + 3,
    lunch = port + 4;
  const drive = new Map<string, Buffer>();
  const url = `http://127.0.0.1:${port}`;
  const data = fs.mkdtempSync(path.join(os.tmpdir(), 'fcp-e2e-'));
  const servers = [
    await mockCaldav.start(dav),
    await mockAlbum.start(album),
    await fakeWeather(weather),
    await fakeLunch(lunch, drive)
  ];
  const proc = spawn(process.execPath, [path.join(ROOT, 'server', 'chalkboard.js')], {
    env: {
      ...process.env,
      NODE_ENV: 'test',
      // every tablet here shares one sign-in, and a busy run goes past a home's 3000 a minute
      REQUEST_LIMIT: '100000',
      PORT: String(port),
      BIND: '127.0.0.1',
      DATA_DIR: data,
      TIMEZONE: 'America/New_York',
      TRASH_DAY: '2',
      BOARD_TITLE: 'Test Family',
      CALDAV_URL: `http://127.0.0.1:${dav}/`,
      CALDAV_USER: 'u',
      CALDAV_PASSWORD: 'p',
      CALDAV_CALENDAR: 'Family',
      PHOTO_ALBUM_URL: 'https://photos.icloud.com/shared/album/0d3TESTALBUMxyz',
      PHOTO_CK_HOST: `http://127.0.0.1:${album}`,
      // a second album (the same stand-in serves it): the 📷 Albums page and each part's album
      MORE_ALBUMS: JSON.stringify([
        { id: 'trip', name: 'Our trip', url: 'https://photos.icloud.com/shared/album/0d3SECONDALBUMxyz' }
      ]),
      LATITUDE: '40.79',
      LONGITUDE: '-77.86',
      WEATHER_URL: `http://127.0.0.1:${weather}`,
      LUNCH_DRIVE_HOST: `http://127.0.0.1:${lunch}`,
      LUNCH_NUTRISLICE_HOST: `http://127.0.0.1:${lunch}`
    },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  watchLog(data, proc); // the setup code comes from its log, as a person reads it
  let log = '';
  proc.stdout.on('data', d => {
    log += d;
  });
  proc.stderr.on('data', d => {
    log += d;
  });
  await waitUp(url + '/api/today', proc, () => log);
  const adm = await makeAdmin(url, data);
  const admin = client(url, adm.cookie);
  await admin.post('/api/photos/sync', {});
  // the picture styles unpack in the background after the board starts: wait for them, so the
  // Pictures tests never depend on how quickly the machine running them is
  for (let i = 0; i < 180; i++) {
    const st = await (await admin.api('/api/clip/styles')).json();
    if (Array.isArray(st) && st.length && st.every((x: { count: number }) => x.count)) break;
    await new Promise(r => setTimeout(r, 1000));
  }
  // no overnight slideshow over the tests (it has its own test, with a night-time clock)
  await admin.post('/api/photos/settings', { night: false });
  // an editor, like a parent's own tablet: invited, password + authenticator code
  const H = { 'Content-Type': 'application/json', 'X-Chalk': '1' };
  const inv = await (
    await admin.post('/api/users/invite', { username: 'parent', name: 'Parent', role: 'editor' })
  ).json();
  const join = await (
    await fetch(url + '/api/account/join', {
      method: 'POST',
      headers: H,
      body: JSON.stringify({ invite: inv.link.split('#')[1], password: 'another long password' })
    })
  ).json();
  const enr = await fetch(url + '/api/account/enroll', {
    method: 'POST',
    headers: H,
    body: JSON.stringify({ enroll: join.enroll, code: totpNow(join.secret) })
  });
  if (!enr.ok) throw new Error('editor sign-up failed: ' + (await enr.text()));
  const editorCookie = cookiesOf(enr);

  // a paired screen: 'view' (wall), 'family', or 'kid:<personId>'. One per kind, reused (the board
  // allows 10 new pairings per address every 10 minutes).
  const paired: Record<string, Promise<string>> = {};
  const pairScreen = (role: string) => paired[role] || (paired[role] = pairNew(role));
  async function pairNew(role: string, name = role) {
    const r = await fetch(url + '/api/pair/start', {
      method: 'POST',
      headers: { 'X-Chalk': '1', 'User-Agent': ANDROID_UA }
    });
    if (!r.ok) throw new Error('pairing failed: ' + (await r.text()));
    const pairCookie = (r.headers.get('set-cookie') || '').split(';')[0],
      { code } = await r.json();
    const ok = await admin.post('/api/devices/approve', { code, name, role });
    if (!ok.ok) throw new Error('approve failed: ' + (await ok.text()));
    const s = await fetch(url + '/api/pair/status', { headers: { cookie: pairCookie } });
    const cookie = s.headers.getSetCookie()[0].split(';')[0];
    // a family screen's month arrows fade after 10 quiet seconds: kept there, so a slow test can still tap them
    // (the test of the fading turns it on for itself)
    if (role === 'family')
      await fetch(url + '/api/arrows', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Chalk': '1', cookie },
        body: JSON.stringify({ value: 'always' })
      });
    return cookie;
  }
  return {
    url,
    data,
    admin,
    adm,
    editorCookie,
    editor: client(url, editorCookie),
    drive, // the stand-in Google Drive's files, by id
    log: () => log,
    pairScreen,
    stop() {
      proc.kill();
      servers.forEach(s => s.close());
      fs.rmSync(data, { recursive: true, force: true });
    }
  };
}

type Board = Awaited<ReturnType<typeof startBoard>>;
// a page that also collects the page's script errors
type BoardPage = Page & { errors: string[] };
type OpenAs = (
  kind: string,
  opts?: { context?: BrowserContextOptions; time?: number | string | Date; path?: string; settle?: boolean }
) => Promise<BoardPage>;

const test = base.test.extend<{ as: OpenAs }, { board: Board }>({
  // one board per worker, shared by its tests
  board: [
    // eslint-disable-next-line no-empty-pattern -- Playwright reads which fixtures are used from this pattern
    async ({}, use, info) => {
      const b = await startBoard(info.workerIndex);
      await use(b);
      b.stop();
    },
    { scope: 'worker' }
  ],
  // open the board as a kind of screen: 'tablet' (a signed-in editor), 'admin' (the admin's tablet), 'wall', 'family',
  // 'kid:<personId>', 'phone' (an editor's phone), 'phone-signed-out'
  as: async ({ browser, board }, use) => {
    const opened: BrowserContext[] = [];
    await use(async (kind, opts = {}) => {
      const phone = kind.startsWith('phone');
      const ctx = await browser.newContext({
        ...(phone
          ? {
              viewport: { width: 390, height: 844 },
              deviceScaleFactor: 2,
              // (Firefox has no phone mode: with it set, the mouse sends no pointer events there)
              isMobile: browser.browserType().name() !== 'firefox'
            }
          : { viewport: { width: 1180, height: 820 } }),
        hasTouch: true,
        userAgent: ANDROID_UA,
        timezoneId: 'America/New_York',
        ...opts.context
      });
      opened.push(ctx);
      if (kind === 'tablet' || kind === 'phone') await ctx.addCookies(toCookies(board.editorCookie, board.url));
      else if (kind === 'admin') await ctx.addCookies(toCookies(board.adm.cookie, board.url));
      else if (kind !== 'phone-signed-out')
        await ctx.addCookies(toCookies(await board.pairScreen(kind === 'wall' ? 'view' : kind), board.url));
      const page = (await ctx.newPage()) as BoardPage;
      page.errors = [];
      // (WebKit reports the requests a page had on their way when the test goes to another page as "… due to
      // access control checks"; the screens only ask the board itself, so it's never a real block)
      page.on('pageerror', e => {
        if (!/due to access control checks/.test(e.message)) page.errors.push(e.message);
      });
      page.on('dialog', d => d.accept()); // "Are you sure?" -> yes
      if (opts.time) await page.clock.setFixedTime(opts.time); // the screen's clock (the board's own "today" comes from the server)
      const path =
        opts.path ||
        (kind === 'tablet' || kind === 'admin' || kind === 'family'
          ? '/edit'
          : kind.startsWith('phone')
            ? '/chores'
            : '/');
      await page.goto(board.url + path);
      // the fonts on the screen have loaded (at most 10 seconds: one slow emoji piece mustn't fail a test)
      await page
        .waitForFunction(() => document.fonts && document.fonts.status === 'loaded', null, { timeout: 10_000 })
        .catch(() => {});
      // month, art, photos and weather arrive: no request on its way for a moment (<html data-busy> is gone)
      if (opts.settle !== false)
        await page.waitForFunction(
          () =>
            new Promise<boolean>(done => {
              let quiet = 0;
              const t = setInterval(() => {
                quiet = document.documentElement.dataset.busy ? 0 : quiet + 1;
                if (quiet >= 3) {
                  clearInterval(t);
                  done(true);
                }
              }, 50);
            }),
          null,
          { timeout: 10_000 }
        );
      // a reminder or timer left by another test can pop up as the screen opens: close it, so it doesn't
      // sit over what this test taps (tests that want one make it after opening the screen)
      for (let i = 0; i < 3 && (await page.locator('.scrim').count()); i++) await page.keyboard.press('Escape');
      return page;
    });
    for (const c of opened) await c.close();
  }
});

// this month as the board shows it
function thisMonth() {
  const d = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/New_York' }));
  const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  return {
    ym,
    name: d.toLocaleString('en-US', { month: 'long' }),
    day: d.getDate(),
    date: `${ym}-${String(d.getDate()).padStart(2, '0')}`
  };
}

const expect = base.expect;
// ---------------------------------------------------------------- //
// | This screen's menu (⚙️ Settings → This screen), and a long press | //
// ---------------------------------------------------------------- //
// The cork, the ☰ button on the right or left, or the ✏️ beside it: from   //
// the ☰ menu's This screen… (opening the menu first if it isn't open).     //
async function menuStyle(page: Page, v: 'cork' | 'right' | 'left' | 'draw') {
  await page.locator('#menuPanel, #menuFab, #menuBtn').first().waitFor({ state: 'attached' }); // (a page just loaded)
  if (!(await page.locator('#menuPanel').count()))
    await ((await page.locator('#menuFab').count()) ? page.locator('#menuFab') : page.locator('#menuBtn')).click();
  await page.locator('#thisScreenBtn').click();
  // ('draw': the ✏️ among the quick buttons beside the ☰)
  await page.locator(v === 'draw' ? '#quickPick-draw' : '#menuStyle-' + v).click();
  if (v === 'draw') await base.expect(page.locator('#quickPick-draw')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#settingsCard .shead .closex').click();
  await base.expect(page.locator('#settingsCard')).toHaveCount(0);
}
// press and hold (a tile in the ☰ menu pins it); hovering first waits for the menu to finish sliding in
async function longPress(page: Page, selector: string) {
  await page.locator(selector).hover();
  await page.mouse.down();
  await page.waitForTimeout(800);
  await page.mouse.up();
}

export { test, expect, thisMonth, menuStyle, longPress };
