/*
===============================================================================
 Family Chalk Planner | Tests | e2e | wake-on-motion.spec.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-06
 Updated:   2026-12-06

 Purpose:
     When nobody's around, and waking on motion: a screen goes black after
     its quiet minutes, a tap only wakes it, never while someone is using
     it; Fully Kiosk's motion wakes it, and wakes an overnight screen to the
     calendar for a while; "except overnight" keeps the overnight look.
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0     2026-12-06   joshua    New file.
                        claude
===============================================================================
*/

import { expect, test, thisMonth } from './fixtures.ts';
import type { Page } from '@playwright/test';

type Board = { admin: { post: (p: string, b: unknown) => Promise<unknown>; api: (p: string) => Promise<Response> } };
const idOf = (p: Page) =>
  p.evaluate(() =>
    fetch('api/whoami')
      .then(r => r.json())
      .then(w => w.device.id as string)
  );
// the screen's clock: installed, then the page again, so its timers run on it
const onClock = async (p: Page) => {
  await p.clock.install();
  await p.reload();
  await p.locator('#grid').waitFor();
  await p.clock.runFor(2000); // (what the board does as it starts, on its clock)
  await p.waitForTimeout(1500); // (settled, as the fixture waits)
};
// a stand-in Fully Kiosk: what the page binds, to call as Fully would
const fully = (p: Page) =>
  p.addInitScript(() => {
    const w = window as unknown as { fully: unknown; __fb: Record<string, string> };
    w.__fb = {};
    w.fully = { bind: (e: string, js: string) => (w.__fb[e] = js), turnScreenOff() {}, turnScreenOn() {} };
  });
const fullyMoved = (p: Page) =>
  p.evaluate(() => eval((window as unknown as { __fb: Record<string, string> }).__fb.onMotion));
const tidy = async (board: Board, id: string) => {
  for (const s of ['idleoff', 'motion', 'offhours']) await board.admin.post(`/api/devices/${s}`, { id, value: null });
};

test('nobody around: black after the minutes, and a tap only wakes it', async ({ as, board }) => {
  const w = await as('wall');
  const id = await idOf(w);
  await board.admin.post('/api/devices/idleoff', { id, value: { after: 5, when: 'any' } });
  try {
    await onClock(w);
    await w.clock.fastForward('04:30');
    await expect(w.locator('.offCover.idle')).toHaveCount(0);
    await w.clock.fastForward('01:10');
    await expect(w.locator('.offCover.idle')).toHaveCount(1);
    await w.locator('.offCover.idle').click();
    await expect(w.locator('.offCover.idle')).toHaveCount(0);
    await expect(w.locator('#dayView')).toHaveCount(0); // that tap opened nothing
    await w.clock.runFor(1500); // (a moment later, as a person would)
    const cell = (await w.locator(`#grid [data-date="${thisMonth().date}"]`).boundingBox())!;
    await w.mouse.click(cell.x + cell.width / 2, cell.y + cell.height - 6);
    await w.clock.runFor(1000); // (a single tap waits to see it isn't a double)
    await expect(w.locator('#dayView')).toHaveCount(1);
    expect(w.errors).toEqual([]);
  } finally {
    await tidy(board, id);
  }
});

test('never while someone is drawing', async ({ as, board }) => {
  const f = await as('family');
  const id = await idOf(f);
  await board.admin.post('/api/devices/idleoff', { id, value: { after: 5, when: 'any' } });
  try {
    await onClock(f);
    const draw = () => f.evaluate(() => document.getElementById('drawBtn')!.click()); // (no waiting on its animation)
    await draw();
    await expect(f.locator('#drawBtn')).toHaveClass(/\bon\b/); // drawing
    await f.clock.fastForward('06:00');
    await expect(f.locator('.offCover.idle')).toHaveCount(0);
    await draw(); // done drawing
    await f.clock.fastForward('05:40');
    await expect(f.locator('.offCover.idle')).toHaveCount(1); // (a family screen goes off too)
    expect(f.errors).toEqual([]);
  } finally {
    await tidy(board, id);
  }
});

test('Fully Kiosk: someone walking in wakes it', async ({ as, board }) => {
  const w = await as('wall');
  const id = await idOf(w);
  await board.admin.post('/api/devices/idleoff', { id, value: { after: 5, when: 'any' } });
  await board.admin.post('/api/devices/motion', { id, value: { from: 'fully' } });
  try {
    await fully(w);
    await onClock(w);
    await w.clock.fastForward('05:40');
    await expect(w.locator('.offCover.idle')).toHaveCount(1);
    await fullyMoved(w);
    await expect(w.locator('.offCover.idle')).toHaveCount(0);
    expect(w.errors).toEqual([]);
  } finally {
    await tidy(board, id);
  }
});

test('overnight: someone walking in shows the calendar for a while', async ({ as, board }) => {
  const w = await as('wall', { path: '/?slides' });
  const id = await idOf(w);
  await board.admin.post('/api/devices/offhours', { id, value: 'black' });
  await board.admin.post('/api/devices/motion', { id, value: { from: 'fully' } });
  try {
    await fully(w);
    await onClock(w);
    await expect(w.locator('.offCover.black')).toHaveCount(1);
    await fullyMoved(w);
    await expect(w.locator('.offCover.black')).toHaveCount(0);
    await w.clock.fastForward('05:40');
    await expect(w.locator('.offCover.black')).toHaveCount(1);
    expect(w.errors).toEqual([]);
  } finally {
    await tidy(board, id);
  }
});

test('except overnight: the overnight look stays all night', async ({ as, board }) => {
  const was = (await (await board.admin.api('/api/photos')).json()).cfg;
  await board.admin.post('/api/photos/settings', { night: true, from: '00:00', to: '23:59' });
  const w = await as('wall');
  const id = await idOf(w);
  await board.admin.post('/api/devices/offhours', { id, value: 'clock' });
  await board.admin.post('/api/devices/idleoff', { id, value: { after: 5, when: 'day' } });
  try {
    await onClock(w);
    await expect(w.locator('.offCover.clock')).toHaveCount(1);
    await w.clock.fastForward('05:40');
    await expect(w.locator('.offCover.clock')).toHaveCount(1);
    await expect(w.locator('.offCover.idle')).toHaveCount(0);
    expect(w.errors).toEqual([]);
  } finally {
    await tidy(board, id);
    await board.admin.post('/api/photos/settings', { night: was.night, from: was.from, to: was.to });
  }
});

test('set from a family screen’s ⚙️ Settings', async ({ as }) => {
  const f = await as('family', { path: '/settings' });
  const mine = () => f.evaluate(async () => (await (await fetch('api/idleoff')).json()).mine);
  const after = f.getByRole('radiogroup', { name: '🚶 When nobody’s around, turn off after' });
  await after.getByRole('radio', { name: '5 min', exact: true }).click();
  await expect.poll(mine).toEqual({ after: 5, when: 'any' });
  await f.getByRole('radiogroup', { name: 'When' }).getByRole('radio', { name: 'Only overnight' }).click();
  await expect.poll(mine).toEqual({ after: 5, when: 'night' });
  await after.getByRole('radio', { name: 'Never' }).click();
  await expect.poll(mine).toBe(null);
  await expect(f.getByText('Wakes on motion: set in the admin console')).toBeVisible();
  expect(f.errors).toEqual([]);
});

test('set for any screen in the console', async ({ as, board }) => {
  const w = await as('wall');
  const id = await idOf(w);
  const { name } = (await (await board.admin.api('/api/devices')).json()).devices.find(
    (d: { id: string }) => d.id === id
  );
  const page = await as('admin', { path: '/admin' });
  const after = page.getByRole('combobox', { name: 'When nobody’s around on ' + name });
  if (!(await after.isVisible())) await page.getByText('📺 Screens', { exact: false }).first().click();
  const of = async (s: string) => (await (await board.admin.api('/api/devices/' + s)).json()).screens[id];
  try {
    await after.selectOption('15');
    await page.getByRole('combobox', { name: 'When, on ' + name }).selectOption('night');
    await expect.poll(() => of('idleoff')).toEqual({ after: 15, when: 'night' });
    const from = page.getByRole('combobox', { name: 'Wakes on motion from, on ' + name });
    await from.selectOption('camera');
    await expect.poll(() => of('motion')).toEqual({ from: 'camera' });
    await expect(from.locator('xpath=..').getByText('📷 camera in use', { exact: false })).toBeVisible();
    await from.selectOption('');
    await expect.poll(() => of('motion')).toBe(undefined);
    await after.selectOption('');
    await expect.poll(() => of('idleoff')).toBe(undefined);
  } finally {
    await tidy(board, id);
  }
  expect(page.errors).toEqual([]);
});

// ------------------------------------------------- //
// | From the final review: each failed before its fix | //
// ------------------------------------------------- //
// a stand-in Fully Kiosk that counts what the board asks of it
const countingFully = (p: Page, screenOnFires = false) =>
  p.addInitScript(fires => {
    const w = window as unknown as { fully: unknown; __fb: Record<string, string>; __on: number; __off: number };
    w.__fb = {};
    w.__on = 0;
    w.__off = 0;
    w.fully = {
      bind: (e: string, js: string) => (w.__fb[e] = js),
      turnScreenOff() {
        w.__off++;
      },
      turnScreenOn() {
        w.__on++;
        if (fires && w.__fb.screenOn) eval(w.__fb.screenOn); // (Fully says its screen came on)
      }
    };
  }, screenOnFires);
const fullyCount = (p: Page) =>
  p.evaluate(() => {
    const w = window as unknown as { __on: number; __off: number };
    return { on: w.__on, off: w.__off };
  });
// a clock time on the screen (the screen's timezone), some minutes from now
const hmIn = (min: number) =>
  new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'America/New_York'
  }).format(new Date(Date.now() + min * 60e3));

test('off with nobody around as the night begins: never turned on between', async ({ as, board }) => {
  const was = (await (await board.admin.api('/api/photos')).json()).cfg;
  const w = await as('wall');
  const id = await idOf(w);
  await board.admin.post('/api/devices/idleoff', { id, value: { after: 5, when: 'any' } });
  await board.admin.post('/api/devices/motion', { id, value: { from: 'fully' } });
  await board.admin.post('/api/devices/offhours', { id, value: 'off' });
  await board.admin.post('/api/photos/settings', { night: true, from: hmIn(8), to: hmIn(180) });
  try {
    await countingFully(w);
    await onClock(w);
    await w.clock.fastForward('05:40');
    await expect(w.locator('.offCover.idle')).toHaveCount(1);
    expect(await fullyCount(w)).toEqual({ on: 0, off: 1 });
    await w.clock.fastForward('04:00'); // the night begins
    await expect(w.locator('.offCover.off')).toHaveCount(1);
    expect((await fullyCount(w)).on).toBe(0);
    expect(w.errors).toEqual([]);
  } finally {
    await tidy(board, id);
    await board.admin.post('/api/photos/settings', { night: was.night, from: was.from, to: was.to });
  }
});

test('off with nobody around for hours: kept off', async ({ as, board }) => {
  const w = await as('wall');
  const id = await idOf(w);
  await board.admin.post('/api/devices/idleoff', { id, value: { after: 5, when: 'any' } });
  await board.admin.post('/api/devices/motion', { id, value: { from: 'fully' } });
  try {
    await countingFully(w);
    await onClock(w);
    await w.clock.fastForward('05:40');
    expect((await fullyCount(w)).off).toBe(1);
    const asked: number[] = [];
    w.on('request', r => {
      if (r.url().endsWith('/api/screen/power') && /"off":true/.test(r.postData() || '')) asked.push(1);
    });
    await w.clock.fastForward('01:01:00'); // (the board's own "on again" is 12 hours away: it's told again each hour)
    await expect.poll(() => asked.length).toBeGreaterThanOrEqual(1);
    expect((await fullyCount(w)).on).toBe(0);
  } finally {
    await tidy(board, id);
  }
});

test('the camera: one at a time, and off when it is no longer chosen', async ({ as, board, browserName }) => {
  test.skip(browserName !== 'chromium', 'the pretend camera is Chromium’s');
  const w = await as('wall');
  const id = await idOf(w);
  await w.addInitScript(() => {
    const md = navigator.mediaDevices;
    const real = md.getUserMedia.bind(md);
    const w = window as unknown as { __streams: MediaStream[]; __vis: (v: string) => void };
    w.__streams = [];
    md.getUserMedia = async c => {
      await new Promise(r => setTimeout(r, 800)); // (the camera taking its time to start)
      const s = await real(c);
      w.__streams.push(s);
      return s;
    };
    let vis = 'visible';
    Object.defineProperty(document, 'visibilityState', { get: () => vis });
    w.__vis = v => {
      vis = v;
      document.dispatchEvent(new Event('visibilitychange'));
    };
  });
  const live = () =>
    w.evaluate(
      () =>
        (window as unknown as { __streams: MediaStream[] }).__streams.filter(s =>
          s.getTracks().some(t => t.readyState === 'live')
        ).length
    );
  await board.admin.post('/api/devices/motion', { id, value: { from: 'camera' } });
  try {
    await w.reload();
    await w.locator('#grid').waitFor();
    // hidden and shown again while the camera is still starting
    await w.evaluate(() => {
      const v = (window as unknown as { __vis: (v: string) => void }).__vis;
      v('hidden');
      v('visible');
    });
    await w.waitForTimeout(2500);
    expect(await live()).toBe(1);
    await board.admin.post('/api/devices/motion', { id, value: null });
    await expect.poll(live).toBe(0);
    expect(w.errors).toEqual([]);
  } finally {
    await tidy(board, id);
  }
});

test('a camera that can’t start shows in the console', async ({ as, board }) => {
  const w = await as('wall');
  const id = await idOf(w);
  await w.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('no', 'NotAllowedError'));
  });
  await board.admin.post('/api/devices/motion', { id, value: { from: 'camera' } });
  try {
    await w.reload();
    const status = async () => (await (await board.admin.api('/api/devices/status')).json()).status[id]?.camera;
    await expect.poll(status, { timeout: 10_000 }).toBe('blocked');
  } finally {
    await tidy(board, id);
  }
});
