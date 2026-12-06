/*
===============================================================================
 Family Chalk Planner | Tests | motion.test.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-06
 Updated:   2026-12-06

 Purpose:
     Where each screen's motion comes from (server/motion.ts): Fully Kiosk,
     a Home Assistant motion sensor or its own camera, set by an admin. A
     sensor turning on reaches only its screens, at most once in 10 seconds,
     turns a really-off screen on first, and keeps coming after Home
     Assistant restarts. Against the stand-in Home Assistant
     (test/mock-homeassistant.ts).
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0     2026-12-06   joshua    New file.
                        claude
===============================================================================
*/

import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, type ChildProcess } from 'node:child_process';
import * as mockHa from './mock-homeassistant.ts';
import { cleanMotion } from '../server/motion.ts';

const PORT = 3968,
  HA = 5968;
const base = `http://127.0.0.1:${PORT}`;
const INGRESS = '/api/hassio_ingress/abcdefghijklmnop';
let board: ChildProcess, ha: Awaited<ReturnType<typeof mockHa.start>>, data: string;
const wait = (ms: number) => new Promise(r => setTimeout(r, ms));

test.before(async () => {
  ha = await mockHa.start(HA);
  data = fs.mkdtempSync(path.join(os.tmpdir(), 'fcp-motion-'));
  board = spawn(process.execPath, [path.join(import.meta.dirname, '..', 'server', 'chalkboard.js')], {
    env: {
      ...process.env,
      PORT: String(PORT),
      BIND: '127.0.0.1',
      DATA_DIR: data,
      TIMEZONE: 'America/New_York',
      HOLIDAYS: 'none',
      SUPERVISOR_TOKEN: 'test',
      UPDATER: 'homeassistant',
      HA_API_URL: `http://127.0.0.1:${HA}/api`,
      HA_WS_URL: `ws://127.0.0.1:${HA}/api/websocket`,
      HA_INGRESS_FROM: '127.0.0.1',
      HA_RECONNECT_MS: '300'
    },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  let log = '';
  board.stdout!.on('data', d => (log += d));
  board.stderr!.on('data', d => (log += d));
  for (let i = 0; i < 100; i++) {
    try {
      if ((await fetch(base + '/api/whoami')).ok) return;
    } catch {}
    await wait(150);
  }
  throw new Error('the board did not start:\n' + log);
});
test.after(() => {
  board?.kill();
  ha?.server.close();
  fs.rmSync(data, { recursive: true, force: true });
});

const admin = (p: string, body?: unknown) =>
  fetch(base + p, {
    method: body === undefined ? 'GET' : 'POST',
    headers: {
      'X-Ingress-Path': INGRESS,
      'X-Remote-User-Id': 'u-admin',
      'X-Remote-User-Display-Name': 'Alex',
      ...(body === undefined ? {} : { 'Content-Type': 'application/json', 'X-Chalk': '1' })
    },
    body: body === undefined ? undefined : JSON.stringify(body)
  });

// a paired screen: its id, its requests, and the live events it hears
async function pair(name: string) {
  const r = await fetch(base + '/api/pair/start', { method: 'POST', headers: { 'X-Chalk': '1' } });
  const pairCookie = (r.headers.get('set-cookie') || '').split(';')[0];
  const { code } = await r.json();
  assert.equal((await admin('/api/devices/approve', { code, name, role: 'view' })).status, 200);
  const s = await fetch(base + '/api/pair/status', { headers: { cookie: pairCookie } });
  const cookie = s.headers.getSetCookie()[0].split(';')[0];
  const id = (await (await admin('/api/devices')).json()).devices.find((d: { name: string }) => d.name === name).id;
  const heard: string[] = [];
  const stop = new AbortController();
  const res = await fetch(base + '/api/stream', { headers: { cookie }, signal: stop.signal });
  void (async () => {
    const dec = new TextDecoder();
    try {
      for await (const chunk of res.body!) {
        // (every screen hears every motion; each keeps only its own id: web/src/lib/motion.ts)
        for (const m of dec.decode(chunk).matchAll(/event: motion\ndata: (.*)\n/g))
          if (JSON.parse(m[1]).id === id) heard.push(m[1]);
      }
    } catch {
      /* stopped */
    }
  })();
  const req = (p: string, body?: unknown) =>
    fetch(base + p, {
      method: body === undefined ? 'GET' : 'POST',
      headers: { cookie, 'Content-Type': 'application/json', 'X-Chalk': '1' },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
  return { id, heard, req, stop: () => stop.abort() };
}
const until = async (ok: () => boolean, ms = 2000) => {
  for (let i = 0; i < ms / 50 && !ok(); i++) await wait(50);
};

test('only what can be a motion source is kept', () => {
  assert.deepEqual(cleanMotion({ from: 'fully' }, false), { from: 'fully' });
  assert.deepEqual(cleanMotion({ from: 'camera', x: 1 }, false), { from: 'camera' });
  assert.deepEqual(cleanMotion({ from: 'ha', entity: 'binary_sensor.hall_motion' }, true), {
    from: 'ha',
    entity: 'binary_sensor.hall_motion'
  });
  assert.equal(cleanMotion({ from: 'ha', entity: 'light.x' }, true), 'Pick a motion sensor (binary_sensor.…)');
  assert.equal(
    cleanMotion({ from: 'ha', entity: 'binary_sensor.hall_motion' }, false),
    'Home Assistant motion needs the board to be the Home Assistant app'
  );
  assert.equal(cleanMotion({ from: 'x' }, true), 'Pick where motion comes from');
  assert.equal(cleanMotion(null, true), null);
});

test('a Home Assistant sensor wakes its screen only, turned on first, and keeps coming after a restart', async () => {
  const devs = await (await admin('/api/devices/motion')).json();
  assert.equal(devs.ha, true);
  assert.ok(
    devs.sensors.some((s: { id: string }) => s.id === 'binary_sensor.hall_motion'),
    JSON.stringify(devs)
  );
  assert.ok(!devs.sensors.some((s: { id: string }) => s.id === 'light.kitchen'));

  const hall = await pair('Hall');
  const kitchen = await pair('Kitchen');
  assert.deepEqual(await (await hall.req('/api/motion')).json(), { mine: null, power: false });
  assert.equal((await fetch(base + '/api/motion')).status, 401);
  const value = { from: 'ha', entity: 'binary_sensor.hall_motion' };
  assert.equal((await admin('/api/devices/motion', { id: hall.id, value })).status, 200);
  assert.equal((await admin('/api/devices/motion', { id: hall.id, value: { from: 'ha', entity: 'x' } })).status, 400);
  assert.deepEqual((await (await admin('/api/devices/motion')).json()).screens[hall.id], value);
  // 📴 Screen off through Home Assistant, and the hall screen off now
  const power = { how: 'ha', entity: 'switch.hall_screen' };
  assert.equal((await admin('/api/devices/screenpower', { id: hall.id, value: power })).status, 200);
  assert.deepEqual(await (await hall.req('/api/motion')).json(), { mine: value, power: true });
  await until(() => ha.state().calls.some(c => c.startsWith('watch binary_sensor.hall_motion')));
  assert.equal((await hall.req('/api/screen/power', { off: true })).status, 200);
  ha.state().calls.length = 0;

  ha.motion('binary_sensor.hall_motion');
  await until(() => hall.heard.length > 0);
  assert.deepEqual(hall.heard, [JSON.stringify({ id: hall.id })]);
  assert.deepEqual(kitchen.heard, [], 'only its own screen');
  assert.deepEqual(ha.state().calls, ['turn_on switch.hall_screen'], 'turned on before the screen heard');
  // a sensor flapping: at most once in 10 seconds
  ha.motion('binary_sensor.hall_motion');
  await wait(400);
  assert.equal(hall.heard.length, 1);

  // Home Assistant restarts: the board subscribes again
  assert.equal(
    (
      await admin('/api/devices/motion', {
        id: kitchen.id,
        value: { from: 'ha', entity: 'binary_sensor.kitchen_motion' }
      })
    ).status,
    200
  );
  await until(() => ha.state().calls.some(c => c.includes('binary_sensor.kitchen_motion')));
  ha.dropSockets();
  ha.state().calls.length = 0;
  await until(() => ha.state().calls.some(c => c.startsWith('watch')), 3000);
  ha.motion('binary_sensor.kitchen_motion');
  await until(() => kitchen.heard.length > 0);
  assert.deepEqual(kitchen.heard, [JSON.stringify({ id: kitchen.id })]);
  hall.stop();
  kitchen.stop();
});
