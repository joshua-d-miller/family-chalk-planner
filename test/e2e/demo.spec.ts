/*
===============================================================================
 Family Chalk Planner | Tests | Browser | demo.spec.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-07
 Updated:   2026-12-07

 Purpose:
     The demo as a visitor has it (npm run build:demo, then npm run
     test:demo; BROWSER=firefox or webkit for the others): every screen,
     a change seen on another, a reload starting over, two tabs, pictures
     uploaded, no service worker, nothing fetched from anywhere else, the
     bar in Spanish, the console's notes, and its size.
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0     2026-12-07   joshua    New file.
                        claude

                                  The sample's 3:30pm reminder is OK'd when it pops up.
===============================================================================
*/

import { test, expect, type Page, type BrowserContext } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

type Screen = 'wall' | 'family' | 'kid' | 'admin';
const BUTTON: Record<Screen, RegExp> = {
  wall: /Wall|Pared/,
  family: /Family screen|Pantalla familiar/,
  kid: /Lily/,
  admin: /Admin console|Consola/
};
const errorsOf = new WeakMap<Page, string[]>();
function watch(page: Page) {
  const errs: string[] = [];
  errorsOf.set(page, errs);
  page.on('pageerror', e => {
    if (!/due to access control checks/.test(e.message)) errs.push(e.message);
  });
  return page;
}
const bar = (page: Page) => page.locator('#fcp-demo-bar');
// the demo, new (as a visitor arriving), then the screen asked for, with the switcher
async function open(ctx: BrowserContext, screen: Screen = 'family') {
  const page = watch(await ctx.newPage());
  // the sample family's 3:30pm reminder pops up in the afternoon: OK it, as a visitor would
  await page.addLocatorHandler(
    page.getByRole('dialog', { name: /Reminder|Recordatorio/ }),
    d =>
      d
        .getByRole('button', { name: 'OK' })
        .click({ timeout: 5000 })
        .catch(() => {}), // (gone with a page change)
    { noWaitAfter: true }
  );
  await page.goto('./');
  await expect(bar(page)).toBeVisible({ timeout: 30_000 });
  await expect(page).toHaveURL(/\/edit$/); // (a family screen's board goes on to edit, in place)
  await go(page, screen);
  return page;
}
async function go(page: Page, screen: Screen) {
  // every switch is a page load: wait for it, so nothing after reads the page being left
  const loaded = page.waitForEvent('load');
  await bar(page).getByRole('button', { name: BUTTON[screen] }).click();
  await loaded;
  await expect(bar(page).getByRole('button', { name: BUTTON[screen] })).toHaveAttribute('aria-pressed', 'true');
  if (screen !== 'admin') await expect(page.locator('#root')).not.toBeEmpty();
}
const api = (page: Page, p: string, body?: unknown) =>
  page.evaluate(
    async ([p, body]) => {
      const r = await fetch(p as string, {
        method: body ? 'POST' : 'GET',
        headers: { 'Content-Type': 'application/json', 'X-Chalk': '1' },
        body: body ? JSON.stringify(body) : undefined
      });
      return { status: r.status, json: await r.json().catch(() => null) };
    },
    [p, body] as const
  );
const today = async (page: Page) => (await api(page, 'api/today')).json.today as string;
const monthHas = async (page: Page, title: string) =>
  JSON.stringify((await api(page, `api/month?ym=${(await today(page)).slice(0, 7)}`)).json).includes(title);

test('every screen opens', async ({ context }) => {
  const page = await open(context, 'wall');
  for (const s of ['wall', 'family', 'kid', 'admin'] as Screen[]) {
    await go(page, s);
    await expect(bar(page)).toBeVisible();
    if (s === 'admin') await expect(page.locator('#vConsole')).toBeVisible();
    else await expect(page.locator('#grid, #chores').first()).toBeVisible();
    await page.waitForTimeout(1500); // (what the page asks for as it settles)
    expect((await api(page, 'api/demo/unhandled')).json, s).toEqual([]);
  }
  expect(errorsOf.get(page)).toEqual([]);
});

test('a change shows on another screen', async ({ context }) => {
  const page = await open(context, 'family');
  await page.locator('#addBtn').click();
  await page.locator('#evTitle').fill('Pizza night');
  await page.locator('#evDate').fill(await today(page));
  await page.locator('#evAllDay').check();
  await page.locator('#evSave').click();
  await expect(page.locator('#evSheet')).toHaveCount(0);
  await go(page, 'wall');
  await expect(page.locator('#grid')).toContainText('Pizza night');
  expect(errorsOf.get(page)).toEqual([]);
});

test('a kid’s chore fills the jar', async ({ context }) => {
  const page = await open(context, 'kid');
  await expect(page.locator('#chores h2')).toHaveText(/Lily/);
  const lily = async () => (await api(page, 'api/jars')).json.find((j: { name: string }) => j.name === 'Lily').count;
  const before = await lily();
  await page.getByRole('button', { name: /This week/ }).click(); // (a weekly chore)
  await page.locator('.chitem', { hasText: 'Tidy bedroom' }).click();
  await go(page, 'family');
  await expect.poll(lily).toBe(before + 1);
});

test('the console changes a screen', async ({ context }) => {
  const page = await open(context, 'family');
  await expect(page.locator('#next')).toBeAttached(); // a family screen's usual: the arrows, fading
  await go(page, 'admin');
  const arrows = page.getByRole('combobox', { name: '◀ ▶ Month arrows on Family tablet' });
  if (!(await arrows.isVisible())) await page.getByText('📺 Screens', { exact: false }).first().click();
  await arrows.selectOption('never');
  await go(page, 'family');
  await expect(page.locator('#grid')).toBeVisible();
  await expect(page.locator('#next')).toHaveCount(0);
});

test('a reload starts over', async ({ context }) => {
  const page = await open(context, 'family');
  expect((await api(page, 'api/events', { title: 'Zoo trip', date: await today(page), allDay: true })).status).toBe(
    200
  );
  expect(await monthHas(page, 'Zoo trip')).toBe(true);
  await page.reload();
  await expect(bar(page)).toBeVisible();
  await expect.poll(() => monthHas(page, 'Zoo trip')).toBe(false);
  await expect.poll(() => monthHas(page, 'Piano lesson')).toBe(true); // the sample family again
});

test('the console’s own links keep the family', async ({ context }) => {
  const page = await open(context, 'admin');
  expect((await api(page, 'api/events', { title: 'Zoo trip', date: await today(page), allDay: true })).status).toBe(
    200
  );
  // 🗓 Open the board: the console sends no referrer, and this isn't the bar
  await page.locator('a[href="edit#settings"]').first().click();
  await page.waitForURL(/\/edit/);
  await expect(bar(page)).toBeVisible();
  await expect.poll(() => monthHas(page, 'Zoo trip')).toBe(true);
});

test('two tabs', async ({ context }) => {
  const a = await open(context, 'family'); // (a wall can't make changes)
  expect((await api(a, 'api/events', { title: 'Zoo trip', date: await today(a), allDay: true })).status).toBe(200);
  await expect(a.locator('#grid')).toContainText('Zoo trip');
  let loads = 0;
  a.on('load', () => loads++);
  const b = watch(await context.newPage());
  await b.goto('./'); // a new tab: a fresh visit
  await expect(bar(b)).toBeVisible({ timeout: 30_000 });
  expect(await monthHas(b, 'Zoo trip')).toBe(false);
  await expect(a.locator('#grid')).not.toContainText('Zoo trip', { timeout: 5_000 });
  expect(loads).toBe(0);
});

test('an upload shows', async ({ context }) => {
  const page = await open(context, 'admin'); // (uploading takes a signed-in grown-up)
  const shown = await page.evaluate(async () => {
    const canvas = (w: number, h: number) => {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const g = c.getContext('2d')!;
      g.fillStyle = '#f2d479';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#355070';
      g.fillRect(w / 4, h / 4, w / 2, h / 2);
      return c;
    };
    const blob = (c: HTMLCanvasElement, type: string) => new Promise<Blob>(r => c.toBlob(b => r(b!), type, 0.85));
    // a 1×1 GIF
    const gif = new Blob(
      [Uint8Array.from(atob('R0lGODlhAQABAIAAAP///wAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw=='), ch => ch.charCodeAt(0))],
      { type: 'image/gif' }
    );
    const files: [string, Blob][] = [
      ['gif', gif],
      ['png', await blob(canvas(120, 90), 'image/png')],
      ['jpeg', await blob(canvas(120, 90), 'image/jpeg')],
      ['webp', await blob(canvas(120, 90), 'image/webp')],
      ['large jpeg', await blob(canvas(4000, 3000), 'image/jpeg')]
    ];
    const out: Record<string, string> = {};
    for (const [name, b] of files) {
      const r = await fetch('api/media', {
        method: 'POST',
        headers: { 'Content-Type': b.type, 'X-Chalk': '1' },
        body: b
      });
      if (!r.ok) {
        out[name] = 'upload ' + r.status + ' ' + (await r.text());
        continue;
      }
      const { src } = await r.json();
      const img = new Image();
      img.src = src.replace(/^\//, '');
      out[name] = await new Promise<string>(done => {
        img.onload = () => done(img.naturalWidth > 0 ? 'shown' : 'empty');
        img.onerror = () => done('not shown');
      });
    }
    return out;
  });
  expect(shown).toEqual({ gif: 'shown', png: 'shown', jpeg: 'shown', webp: 'shown', 'large jpeg': 'shown' });
});

test('no service worker', async ({ browser }) => {
  const ctx = await browser.newContext({ serviceWorkers: 'block' });
  const page = watch(await ctx.newPage());
  await page.goto('./');
  await expect(bar(page)).toBeVisible({ timeout: 30_000 });
  await expect(bar(page)).toContainText('Switching starts the demo over');
  await expect(page.locator('#grid')).toBeVisible();
  await expect.poll(() => monthHas(page, 'Piano lesson')).toBe(true);
  expect(errorsOf.get(page)).toEqual([]);
  await ctx.close();
});

test('nothing leaves', async ({ context, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  const elsewhere: string[] = [];
  context.on('request', r => {
    const u = r.url();
    if (!u.startsWith(origin) && !/^(data|blob):/.test(u)) elsewhere.push(u);
  });
  const page = await open(context, 'family');
  for (const s of ['wall', 'kid', 'admin'] as Screen[]) await go(page, s);
  await page.waitForTimeout(2000);
  expect(elsewhere).toEqual([]);
});

test('in Spanish', async ({ context }) => {
  const page = await open(context, 'family');
  expect((await api(page, 'api/lang', { lang: 'es' })).status).toBe(200);
  await go(page, 'family'); // (to another demo page: not a fresh visit, so the board keeps its language)
  await expect(bar(page)).toContainText('no se guarda nada');
  await expect(bar(page).getByRole('button', { name: /Pantalla familiar/ })).toBeVisible();
});

test('the console’s notes', async ({ context }) => {
  const page = await open(context, 'admin');
  const notes = page.locator('.fcp-demo-console-note');
  await expect(page.locator('#tScreens .fcp-demo-console-note')).toContainText('already paired');
  await page.locator('#tabs button[data-t="board"]').click();
  await expect(page.locator('#bkCard .fcp-demo-console-note')).toContainText('Backups');
  await page.locator('#bfProv button', { hasText: 'Google' }).click();
  await expect(page.locator('#bfGoogle')).toBeVisible();
  await expect(
    page.locator('#bfGoogle').locator('..').locator('.fcp-demo-console-note', { hasText: 'Google' })
  ).toContainText('Google');
  expect(await notes.count()).toBeGreaterThanOrEqual(4);
});

test('size', () => {
  const dist = path.join(import.meta.dirname, '..', '..', 'demo-dist');
  const gz = (f: string) => zlib.gzipSync(fs.readFileSync(path.join(dist, f)), { level: 9 }).length;
  expect(gz('worker.js') + gz('sqlite3.wasm')).toBeLessThanOrEqual(1024 * 1024);
});
