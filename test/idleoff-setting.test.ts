/*
===============================================================================
 Family Chalk Planner | Tests | idleoff-setting.test.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-06
 Updated:   2026-12-06

 Purpose:
     When nobody's around, kept for each screen: a family screen sets its
     own, a wall's is set in the admin console, and only the minutes and
     the times it offers are kept.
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
import { client, makeAdmin, startServer } from './helpers.ts';

const PORT = 3967;
const base = `http://127.0.0.1:${PORT}`;
let board: Awaited<ReturnType<typeof startServer>>;

async function pairWall(admin: ReturnType<typeof client>, name: string, role = 'view') {
  const r = await fetch(base + '/api/pair/start', { method: 'POST', headers: { 'X-Chalk': '1' } });
  const pairCookie = (r.headers.get('set-cookie') || '').split(';')[0];
  const { code } = await r.json();
  assert.equal((await admin.post('/api/devices/approve', { code, name, role })).status, 200);
  const s = await fetch(base + '/api/pair/status', { headers: { cookie: pairCookie } });
  return client(base, s.headers.getSetCookie()[0].split(';')[0]);
}

test.after(async () => {
  await board?.stop();
  if (board) fs.rmSync(board.data, { recursive: true, force: true });
});

test('each screen: when nobody is around, and only what it offers', async () => {
  board = await startServer(PORT);
  assert.ok(board.up, board.output());
  const admin = client(base, (await makeAdmin(base, board.data)).cookie);
  const wall = await pairWall(admin, 'Hall');
  const kitchen = await pairWall(admin, 'Kitchen', 'family');
  assert.deepEqual(await (await kitchen.api('/api/idleoff')).json(), { mine: null });
  assert.deepEqual(await (await kitchen.post('/api/idleoff', { value: { after: 15, when: 'any' } })).json(), {
    mine: { after: 15, when: 'any' }
  });
  for (const bad of [
    { after: 7, when: 'any' },
    { after: 5, when: 'x' },
    { after: 5 },
    'on',
    { after: 5, when: 'day', x: 1 }
  ])
    assert.equal((await kitchen.post('/api/idleoff', { value: bad })).status, 400, JSON.stringify(bad));
  // the wall's is set in the console
  assert.equal((await wall.post('/api/idleoff', { value: { after: 5, when: 'any' } })).status, 403);
  const id = (await (await admin.api('/api/devices')).json()).devices.find(
    (d: { name: string }) => d.name === 'Hall'
  ).id;
  assert.equal((await admin.post('/api/devices/idleoff', { id, value: { after: 60, when: 'night' } })).status, 200);
  assert.deepEqual((await (await admin.api('/api/devices/idleoff')).json()).screens[id], { after: 60, when: 'night' });
  assert.deepEqual(await (await wall.api('/api/idleoff')).json(), { mine: { after: 60, when: 'night' } });
  await admin.post('/api/devices/idleoff', { id, value: null });
  assert.deepEqual(await (await wall.api('/api/idleoff')).json(), { mine: null });
});
