/*
===============================================================================
 Family Chalk Planner | Tests | ha-docker.test.ts
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-23
 Updated:   2026-12-23

 Purpose:
     A board that isn't the Home Assistant app (Docker, or installed by
     hand), connected with Home Assistant's address and a long-lived
     token: its calendars, to-do lists and alerts work as in the app, but
     its sign-in stays the board's own (Home Assistant's Ingress headers
     sign nobody in), and the board starts even when Home Assistant
     can't be reached. (The app itself: test/homeassistant.test.ts.)

 Used by:
     npm test
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.7.0     2026-12-23   joshua    New file.
                        claude
===============================================================================
*/

import test from 'node:test';
import assert from 'node:assert';
import { startServer, makeAdmin, client } from './helpers.ts';
import * as mockHa from './mock-homeassistant.ts';

const PORT = 3978,
  HA = 5978;
const base = `http://127.0.0.1:${PORT}`;
let board: Awaited<ReturnType<typeof startServer>>,
  ha: Awaited<ReturnType<typeof mockHa.start>>,
  admin: ReturnType<typeof client>,
  firstRun: boolean;

test.before(async () => {
  ha = await mockHa.start(HA);
  board = await startServer(PORT, {
    HOLIDAYS: 'none',
    HA_URL: `http://127.0.0.1:${HA}/`,
    HA_TOKEN: 'test',
    HA_INGRESS_FROM: '127.0.0.1',
    CALENDAR_PROVIDER: 'homeassistant',
    HA_CALENDARS: JSON.stringify([
      { id: 'calendar.family', name: 'Family', color: '#9CC9E6', main: true },
      { id: 'calendar.work', name: 'Work', color: '#E8A35C' }
    ]),
    HA_TODO_LISTS: JSON.stringify([{ id: 'todo.chores', name: 'Chores' }]),
    HA_ALERTS: JSON.stringify([{ entity: 'cover.garage_door', state: 'open', text: '🚗 The garage is open' }])
  });
  if (!board.up) throw new Error('the board did not start:\n' + board.output());
  firstRun = (await (await fetch(base + '/api/whoami')).json()).firstRun;
  admin = client(base, (await makeAdmin(base, board.data)).cookie);
});
test.after(async () => {
  await board?.stop();
  ha?.server.close();
});

const waitFor = async (ok: () => Promise<boolean>) => {
  for (let i = 0; i < 50; i++) {
    if (await ok()) return;
    await new Promise(r => setTimeout(r, 100));
  }
  assert.fail('it never happened');
};

test('the board’s own sign-in is still on', () => {
  assert.equal(firstRun, true, 'a fresh board asks for its first admin, as any board not the app does');
});

test('board settings say it’s connected, not the app', async () => {
  const d = await (await admin.api('/api/board-settings')).json();
  assert.equal(d.homeAssistant, true);
  assert.equal(d.haApp, false);
});

test('Home Assistant’s calendars are the board’s', async () => {
  const m = await (await admin.api('/api/month?ym=2026-10')).json();
  const soccer = m.events.find((e: { title: string }) => e.title === 'Soccer');
  assert.equal(soccer?.start, '2026-10-10');
  assert.equal(m.events.find((e: { title: string }) => e.title === 'Team offsite')?.cal, 'Work');
});

test('to-do lists are on the Chores page', async () => {
  const v = await (await admin.api('/api/chores/ha')).json();
  assert.deepEqual(v.lists[0].items[0], { uid: 't-trash', title: 'Take out the trash', done: false });
});

test('alerts show while the garage is open', async () => {
  const alerts = async () =>
    (await (await admin.api('/api/haalerts')).json()).alerts.map((a: { text: string }) => a.text);
  ha.change('cover.garage_door', 'open');
  await waitFor(async () => (await alerts()).length === 1);
  ha.change('cover.garage_door', 'closed');
  await waitFor(async () => (await alerts()).length === 0);
});

test('Ingress headers sign nobody in', async () => {
  const w = await (
    await fetch(base + '/api/whoami', {
      headers: {
        'X-Ingress-Path': '/api/hassio_ingress/x',
        'X-Remote-User-Id': 'u-admin',
        'X-Remote-User-Display-Name': 'Alex'
      }
    })
  ).json();
  assert.equal(w.user, null);
  assert.equal(w.admin, false);
  assert.equal((await admin.api('/api/ha/people')).status, 404, 'Home Assistant’s people are only the app’s');
});

test('starts with Home Assistant unreachable', async () => {
  const b = await startServer(PORT + 1, { HA_URL: 'http://127.0.0.1:1', HA_TOKEN: 'test', HOLIDAYS: 'none' });
  try {
    assert.ok(b.up, b.output());
    assert.equal((await fetch(`http://127.0.0.1:${PORT + 1}/api/whoami`)).status, 200);
  } finally {
    await b.stop();
  }
});

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ----------------------------------------------------------- //
// | Connected after the fact: Home Assistant's calendars    | //
// | take over, the board's own kept to switch back          | //
// ----------------------------------------------------------- //
test('switching to Home Assistant’s calendars keeps the old one, to switch back', async () => {
  const P = PORT + 2,
    at = `http://127.0.0.1:${P}`;
  // a board on its own CalDAV calendar ("Family"), which it can't reach just now, so it pairs by name
  let b = await startServer(P, {
    HOLIDAYS: 'none',
    HA_URL: `http://127.0.0.1:${HA}`,
    HA_TOKEN: 'test',
    CALDAV_URL: 'http://127.0.0.1:1/',
    CALDAV_USER: 'u',
    CALDAV_PASSWORD: 'app-password',
    CALDAV_CALENDAR: 'Family'
  });
  const { DatabaseSync } = await import('node:sqlite');
  const path = await import('node:path');
  const saved = () => {
    const db = new DatabaseSync(path.join(b.data, 'chalkboard.db'), { readOnly: true });
    const get = (k: string) =>
      (db.prepare('SELECT data FROM kv WHERE key = ?').get(k) as { data: string } | undefined)?.data;
    const r = { settings: JSON.parse(get('settings') || '{}'), before: get('calendarBefore') };
    db.close();
    return r;
  };
  try {
    assert.ok(b.up, b.output());
    assert.ok([401, 403].includes((await fetch(at + '/api/board-settings/ha-switch')).status), 'admins only');
    const a = client(at, (await makeAdmin(at, b.data)).cookie);
    const offer = await (await a.api('/api/board-settings/ha-switch')).json();
    assert.equal(offer.provider, 'caldav');
    assert.deepEqual(
      offer.pairs.map((p: { board: string; ha: string | null }) => [p.board, p.ha]),
      [['main', 'calendar.family']]
    );
    const r = await a.post('/api/board-settings/ha-switch', {
      calendars: [{ id: 'calendar.family', name: 'Family', color: '#9CC9E6', main: true }]
    });
    assert.equal(r.status, 200, await r.clone().text());
    assert.equal((await r.json()).restarting, true);
    await b.exited;
    let s = saved();
    assert.equal(s.settings.CALENDAR_PROVIDER, 'homeassistant');
    assert.match(s.settings.CALDAV_PASSWORD, /^k1:/, 'the old calendar’s password is kept, sealed');
    assert.equal(JSON.parse(s.before!).provider, 'caldav');

    b = await startServer(P, {}, b.data);
    assert.ok(b.up, b.output());
    const now = await (await a.api('/api/board-settings/ha-switch')).json();
    assert.equal(now.provider, 'homeassistant');
    assert.equal(now.before.provider, 'caldav', 'the console offers ↩︎ Switch back');
    assert.equal((await a.post('/api/board-settings/ha-switch-back', {})).status, 200);
    await b.exited;
    s = saved();
    assert.equal(s.settings.CALENDAR_PROVIDER, 'caldav');
    assert.equal(JSON.parse(s.before ?? 'null'), null, 'nothing left to switch back to');
  } finally {
    await b.stop();
  }
});

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ---------------------------------------- //
// | Check connections: Home Assistant too | //
// ---------------------------------------- //
const haLine = async (who: ReturnType<typeof client>) =>
  (await (await who.post('/api/board-settings/check', {})).json()).checks.find(
    (c: { name: string }) => c.name === 'Home Assistant'
  );

test('Check connections says the board reaches Home Assistant, and which version', async () => {
  const line = await haLine(admin);
  assert.equal(line?.ok, true);
  assert.match(line.detail, /Connected \(Home Assistant 2026\.12\.0\)/);
});

test('Check connections says when Home Assistant refuses the token', async () => {
  const P = PORT + 3,
    at = `http://127.0.0.1:${P}`;
  const b = await startServer(P, { HOLIDAYS: 'none', HA_URL: `http://127.0.0.1:${HA}`, HA_TOKEN: 'revoked' });
  try {
    const a = client(at, (await makeAdmin(at, b.data)).cookie);
    const line = await haLine(a);
    assert.equal(line?.ok, false);
    assert.equal(line.detail, 'Home Assistant didn’t accept the token');
  } finally {
    await b.stop();
  }
});
