/*
===============================================================================
 Family Chalk Planner | Tests | demo-family.test.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-07
 Updated:   2026-12-07

 Purpose:
     The demo's sample family, its sample services and its four screens,
     on the Node test bundle (test/demo-bundle.ts).
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0     2026-12-07   joshua    New file.
                        claude
===============================================================================
*/

import test from 'node:test';
import assert from 'node:assert';
import { demoBundle } from './demo-bundle.ts';

type Demo = Awaited<ReturnType<typeof demoBundle>>;
type Board = Awaited<ReturnType<Demo['startBoard']>>;
const send = (board: Board, p: string, cookie: string, body?: unknown) =>
  board.app.handle(
    new Request('https://demo.test/demo' + p, {
      method: body ? 'POST' : 'GET',
      headers: { 'Content-Type': 'application/json', 'X-Chalk': '1' },
      body: body ? JSON.stringify(body) : undefined
    }),
    '/demo/',
    cookie
  );
const ask = async (board: Board, p: string, cookie: string) => {
  const r = await send(board, p, cookie);
  assert.ok(r.ok, `${p}: ${r.status} ${await r.clone().text()}`);
  return r.json();
};

async function demo(today = '2026-12-07', timeZone = 'America/New_York') {
  const d = await demoBundle();
  const board = await d.startBoard({ today: () => today, timeZone, samples: d.samples(() => today) });
  await d.seedFamily(board, today);
  return { d, board, screens: await d.screens(board) };
}

test('the family is there', async () => {
  const { board, screens } = await demo();
  const fam = screens.jar('family');
  const month = await ask(board, '/api/month?ym=2026-12', fam);
  assert.ok(month.events.length >= 6, `${month.events.length} events this month`);
  const jars = await ask(board, '/api/jars', fam);
  assert.deepEqual(jars.map((j: { name: string }) => j.name).sort(), ['Lily', 'Sam']);
  const chores = await ask(board, '/api/chores', fam);
  assert.ok(
    Object.values(chores.streaks).some(n => (n as number) > 0),
    'a streak'
  );
  assert.ok((await ask(board, '/api/meals', fam)).items.length >= 5);
  // the sample services, through the board's own code: the school's calendar link, the weather, the lunch menu
  assert.ok(
    month.events.some((e: { title: string }) => e.title === 'Book fair'),
    'the school feed'
  );
  assert.equal((await ask(board, '/api/extras', fam)).weather?.now?.temp, 43, '6 °C, in °F (the board’s default)');
  let lunch: { days: unknown[] } = { days: [] };
  for (let i = 0; i < 40 && !lunch.days.length; i++) {
    lunch = await ask(board, '/api/lunch/days?ym=2026-12', fam); // (Nutrislice is read in the background)
    await new Promise(r => setTimeout(r, 50));
  }
  assert.ok(lunch.days.length >= 15, `${lunch.days.length} lunch days`);
});

test('relative dates in another time zone', async () => {
  const { board, screens } = await demo('2026-12-31', 'Pacific/Kiritimati');
  const fam = screens.jar('family');
  const dec = (await ask(board, '/api/month?ym=2026-12', fam)).events;
  const jan = (await ask(board, '/api/month?ym=2027-01', fam)).events;
  const mine = (e: { title: string }) => !/holiday|new year|christmas/i.test(e.title);
  assert.ok(dec.filter(mine).length > 0 && jan.filter(mine).length > 0, 'events this month and next');
  for (const e of [...dec, ...jan]) assert.ok(e.start >= '2026-11-30', `${e.title} on ${e.start}`);
});

test('each screen is what it says', async () => {
  const { board, screens } = await demo();
  const who = (n: 'wall' | 'family' | 'kid' | 'admin') => ask(board, '/api/whoami', screens.jar(n));
  assert.equal((await who('wall')).rank, 1);
  assert.equal((await who('family')).rank, 2);
  assert.equal((await who('kid')).device.role, 'kid:lily');
  assert.equal((await who('admin')).admin, true);
});

test('a change shows on another screen', async () => {
  const { board, screens } = await demo();
  const r = await send(board, '/api/events', screens.jar('family'), {
    title: 'Pizza night',
    date: '2026-12-11',
    allDay: true
  });
  assert.ok(r.ok, await r.text());
  const month = await ask(board, '/api/month?ym=2026-12', screens.jar('wall'));
  assert.ok(month.events.some((e: { title: string }) => e.title === 'Pizza night'));
});

test('nothing leaves', async () => {
  const { d } = await demo(); // (a board's start puts the demo's own fetch in place)
  await assert.rejects(d.safeFetch('https://example.com'), /Not in the demo: example\.com/);
  await assert.rejects(fetch('https://example.com'), /Not in the demo: example\.com/);
});

test('seeding is quick', async () => {
  const t = performance.now();
  await demo();
  const ms = performance.now() - t;
  assert.ok(ms < 3000, `${Math.round(ms)} ms`);
});
