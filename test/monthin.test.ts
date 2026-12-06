/*
===============================================================================
 Family Chalk Planner | Tests | monthin.test.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-06
 Updated:   2026-12-06

 Purpose:
     The month drawing itself in: each screen's switch, and the board's
     default (on for a new board, off for one that updates to 1.5.0).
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
import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import { client, makeAdmin, startServer } from './helpers.ts';

const PORT = 3966;
const base = `http://127.0.0.1:${PORT}`;
let board: Awaited<ReturnType<typeof startServer>>;
let admin: ReturnType<typeof client>;

// a wall, paired by the admin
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

test('a new board draws the month in by default; each screen has its own switch', async () => {
  board = await startServer(PORT);
  assert.ok(board.up, board.output());
  admin = client(base, (await makeAdmin(base, board.data)).cookie);
  const wall = await pairWall(admin, 'Hall');
  const kitchen = await pairWall(admin, 'Kitchen', 'family');
  assert.deepEqual(await (await wall.api('/api/monthin')).json(), { mine: null, board: true });
  // a family screen sets its own; the wall's is set in the console
  assert.deepEqual(await (await kitchen.post('/api/monthin', { value: false })).json(), { mine: false });
  assert.equal((await kitchen.post('/api/monthin', { value: 'x' })).status, 400);
  assert.deepEqual(await (await kitchen.api('/api/monthin')).json(), { mine: false, board: true });
  assert.equal((await wall.post('/api/monthin', { value: false })).status, 403);
  // the console sets a wall's
  const id = (await (await admin.api('/api/devices')).json()).devices.find(
    (d: { name: string }) => d.name === 'Hall'
  ).id;
  assert.equal((await admin.post('/api/devices/monthin', { id, value: true })).status, 200);
  assert.equal((await (await admin.api('/api/devices/monthin')).json()).screens[id], true);
  assert.equal((await kitchen.post('/api/devices/monthin', { id, value: false })).status, 403, 'not a screen');
  assert.deepEqual(await (await wall.api('/api/monthin')).json(), { mine: true, board: true });
  // a restart keeps the board's own default
  await board.stop();
  board = await startServer(PORT, {}, board.data);
  assert.equal((await (await wall.api('/api/monthin')).json()).board, true);
});

test('a board that updates to it keeps it off', async () => {
  // as if 1.4: people signed up, and the board never decided
  const db = new DatabaseSync(path.join(board.data, 'chalkboard.db'));
  db.prepare("DELETE FROM kv WHERE key = 'monthinboard'").run();
  db.close();
  await board.stop();
  board = await startServer(PORT, {}, board.data);
  assert.equal((await (await admin.api('/api/monthin')).json()).board, false);
});
