/*
===============================================================================
 Family Chalk Planner | Tests | notify.test.ts
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-23
 Updated:   2026-12-23

 Purpose:
     🙋 Home Assistant notifications (server/notify.ts): a message to the
     phone of whoever is given an event (not when they took it themselves),
     held overnight until 7 in the morning, and once a day each person's
     events tomorrow, in the board's language. A Home Assistant that
     doesn't answer loses one message, never the board.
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
import express from 'express';
import * as notify from '../server/notify.ts';
import { client, makeAdmin, startServer } from './helpers.ts';

// the board's clock, by hand: hours and minutes on 2027-03-09
function rig(over: Partial<Parameters<typeof notify.setup>[0]> = {}) {
  const sent: string[] = [];
  let clock = { h: 12, mi: 0 };
  const n = notify.setup({
    app: express(),
    ha: {
      service: async (_d: string, name: string, data: Record<string, unknown>) => {
        if (name === 'broken') throw new Error('Home Assistant is down');
        sent.push(`${name}: ${data.message}`);
      },
      notifyServices: async () => ['mobile_app_mira']
    },
    rules: [
      { person: 'mira', service: 'mobile_app_mira' },
      { person: 'theo', service: 'broken' }
    ],
    at: '18:00',
    lang: 'en',
    zoned: () => ({ ...clock, dateStr: '2027-03-09' }),
    eventsForMonth: async () => [
      {
        title: 'Swim class',
        start: '2027-03-10',
        end: '2027-03-10',
        allDay: false,
        time: '4:30pm',
        cal: 'a',
        uid: 'u1'
      },
      { title: 'Book fair', start: '2027-03-10', end: '2027-03-10', allDay: true, cal: 'a', uid: 'u2' },
      { title: 'Dentist', start: '2027-03-11', end: '2027-03-11', allDay: true, cal: 'a', uid: 'u3' }
    ],
    takers: () => ({ 'a|u1|': { who: 'mira', by: 'theo', at: 1 }, 'a|u2|': { who: 'mira', by: null, at: 1 } }),
    people: () => [
      { id: 'mira', name: 'Mira', kid: 0 },
      { id: 'theo', name: 'Theo', kid: 0 }
    ],
    log: { log: () => {} },
    everyMs: 0,
    ...over
  });
  return { n, sent, set: (h: number, mi = 0) => (clock = { h, mi }) };
}

test('given an event by someone else: a message to their phone; not to someone without one', async () => {
  const r = rig();
  await r.n.given({ who: 'mira', by: 'theo', title: 'Swim class', date: '2027-03-10', every: false });
  await r.n.given({ who: 'mira', by: 'theo', title: 'Piano', date: '2027-03-10', every: true });
  await r.n.given({ who: 'mira', by: 'mira', title: 'Took it myself', date: '2027-03-10', every: false });
  await r.n.given({ who: 'ivy', by: 'theo', title: 'No phone', date: '2027-03-10', every: false });
  assert.deepEqual(r.sent, [
    'mobile_app_mira: Theo gave you Swim class on Wednesday, March 10',
    'mobile_app_mira: Theo gave you Piano, every time'
  ]);
});

test('nothing between 9 at night and 7 in the morning: held until 7', async () => {
  const r = rig();
  r.set(22, 15);
  await r.n.given({ who: 'mira', by: null, title: 'Swim class', date: '2027-03-10', every: false });
  await r.n.tick();
  assert.deepEqual(r.sent, []);
  r.set(7, 0);
  await r.n.tick();
  assert.deepEqual(r.sent, ['mobile_app_mira: You were given Swim class on Wednesday, March 10']);
  await r.n.tick();
  assert.equal(r.sent.length, 1); // once
});

test('tomorrow, at its hour: each person’s events tomorrow, once a day', async () => {
  const r = rig();
  r.set(17, 59);
  await r.n.tick();
  assert.deepEqual(r.sent, []);
  r.set(18, 0);
  await r.n.tick();
  await r.n.tick();
  assert.deepEqual(r.sent, ['mobile_app_mira: Tomorrow: 4:30pm Swim class · Book fair']);
});

test('in Spanish; a Home Assistant that doesn’t answer loses that message, not the board', async () => {
  const r = rig({ lang: 'es' });
  await r.n.given({ who: 'theo', by: 'mira', title: 'Soccer', date: '2027-03-10', every: false });
  await r.n.given({ who: 'mira', by: 'theo', title: 'Fútbol', date: '2027-03-10', every: false });
  assert.deepEqual(r.sent, ['mobile_app_mira: Theo te dio Fútbol el miércoles, 10 de marzo']);
});

test('on the board: Home Assistant’s phones to pick from, and a give sends the message', async () => {
  const mockHa = await import('./mock-homeassistant.ts');
  const ha = await mockHa.start(5970);
  const P = 3997,
    at = `http://127.0.0.1:${P}`;
  const b = await startServer(P, {
    HOLIDAYS: 'none',
    HA_URL: 'http://127.0.0.1:5970',
    HA_TOKEN: 'test',
    HA_NOTIFY: JSON.stringify([{ person: 'ntmira', service: 'mobile_app_mira' }])
  });
  try {
    const a = client(at, (await makeAdmin(at, b.data)).cookie);
    const c = await (await a.api('/api/chores')).json();
    await a.post('/api/chores/save', {
      people: [
        { id: 'ntmira', name: 'Mira' },
        { id: 'ntivy', name: 'Ivy', kid: true }
      ],
      chores: c.chores
    });
    assert.deepEqual(await (await a.api('/api/board-settings/ha-notify')).json(), {
      services: ['mobile_app_mira', 'notify'],
      people: [{ id: 'ntmira', name: 'Mira' }]
    });
    // (the hour where the board is decides whether it waits for the morning)
    const h = +new Date().toLocaleString('en-US', { timeZone: 'America/New_York', hour: 'numeric', hour12: false });
    const r = await a.post('/api/taking', { key: 'a|u1|', who: 'ntmira', title: 'Swim class', date: '2027-03-10' });
    assert.equal(r.status, 200);
    await new Promise(ok => setTimeout(ok, 300));
    const sent = ha.state().calls.filter(x => x.startsWith('notify'));
    assert.deepEqual(
      sent,
      h >= 21 || h < 7 ? [] : ['notify mobile_app_mira You were given Swim class on Wednesday, March 10']
    );
  } finally {
    await b.stop();
    ha.server.close();
  }
});
