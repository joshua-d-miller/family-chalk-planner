/*
===============================================================================
 Family Chalk Planner | Tests | kids.test.ts
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-06
 Updated:   2026-12-23

 Purpose:
     Kids' stickers (server/kids.ts): kept in data/kids-drawings.db, a
     file of their own; a kid's tablet's wait for a grown-up and it sees
     only its own kid's; only a grown-up decides, and only a grown-up or
     the kid's own tablet deletes one; a sticker is path data and nothing
     else; the board runs without the file; Kids' stickers can be turned
     off.
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0     2026-12-06   joshua    New file.
                        claude

 1.6.0    2026-12-13   joshua    🎨 Our drawings, and a file from before them.
                        claude

 1.7.0     2026-12-23   joshua    ⭐ A sticker earned for 7 days of a
                        claude    routine.
===============================================================================
*/

import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { client, makeAdmin, startServer } from './helpers.ts';

const PORT = 3977;
const base = `http://127.0.0.1:${PORT}`;
let board: Awaited<ReturnType<typeof startServer>>;
let ed: ReturnType<typeof client>;
let family: ReturnType<typeof client>;
let theo: ReturnType<typeof client>; // Theo's tablet
const file = () => path.join(board.data, 'kids-drawings.db');

// a screen paired as role
async function pair(role: string) {
  const r = await fetch(base + '/api/pair/start', { method: 'POST', headers: { 'X-Chalk': '1' } });
  const pairCookie = (r.headers.get('set-cookie') || '').split(';')[0];
  const { code } = await r.json();
  await ed.post('/api/devices/approve', { code, name: role, role });
  const st = await fetch(base + '/api/pair/status', { headers: { cookie: pairCookie } });
  return client(base, st.headers.getSetCookie()[0].split(';')[0]);
}
const SHAPE = 'M10 10 L90 10 L90 90 L10 90 Z';
const sticker = (o: Record<string, unknown> = {}) => ({
  name: 'Dragon',
  width: 1000,
  height: 750,
  fill: SHAPE,
  lines: 'M20 20 L80 20 L80 80 Z\nM30 30 C40 40 50 40 60 30 Z',
  ...o
});
const make = async (who: ReturnType<typeof client>, o: Record<string, unknown> = {}) => {
  const r = await who.post('/api/kids/drawings', sticker(o));
  assert.equal(r.status, 200, await r.clone().text());
  return r.json();
};
const list = async (who: ReturnType<typeof client>) => await (await who.api('/api/kids/drawings')).json();

test.before(async () => {
  const data = fs.mkdtempSync(path.join(os.tmpdir(), 'fcp-kids-'));
  board = await startServer(PORT, {}, data);
  assert.ok(board.up, board.output());
  ed = client(base, (await makeAdmin(base, data)).cookie);
  await ed.post('/api/chores/people', {
    people: [
      { id: 'mom', name: 'Mom' },
      { id: 'k1', name: 'Theo', kid: true },
      { id: 'k2', name: 'Nora', kid: true }
    ]
  });
  family = await pair('family');
  theo = await pair('kid:k1');
});
test.after(async () => {
  await board.stop();
  fs.rmSync(board.data, { recursive: true, force: true });
});

test('a grown-up’s sticker is kept, a kid’s tablet’s waits, and only a grown-up decides', async () => {
  const mine = await make(ed, { kid_id: 'k2' });
  assert.equal(mine.status, 'kept');
  assert.equal(mine.kid, 'Nora');
  const fam = await make(family);
  assert.equal(fam.status, 'kept', 'the family screen’s is kept straight away');
  const his = await make(theo, { kid_id: 'k2', status: 'kept' });
  assert.equal(his.status, 'waiting');
  assert.equal(his.kid_id, 'k1');
  assert.equal(his.kid, 'Theo');
  assert.match(his.id, /^[a-z0-9]{12}$/);
  assert.equal((await family.post(`/api/kids/drawings/${his.id}/status`, { status: 'kept' })).status, 403);
  assert.equal((await theo.post(`/api/kids/drawings/${his.id}/status`, { status: 'kept' })).status, 403);
  assert.equal((await ed.post(`/api/kids/drawings/${his.id}/status`, { status: 'nope' })).status, 400);
  assert.equal((await ed.post(`/api/kids/drawings/${his.id}/status`, { status: 'kid' })).status, 200);
  assert.equal((await list(theo)).drawings.find((d: { id: string }) => d.id === his.id).status, 'kid');
  assert.equal((await ed.post(`/api/kids/drawings/${his.id}/name`, { name: 'Big dragon' })).status, 200);
  assert.equal((await family.post(`/api/kids/drawings/${his.id}/name`, { name: 'x' })).status, 403);
});

test('a kid’s tablet sees only its own, and the family only kept ones', async () => {
  const nora = await make(ed, { kid_id: 'k2' });
  const waiting = await make(theo);
  const t = await list(theo);
  assert.ok(t.on && t.ok);
  assert.ok(t.drawings.length && t.drawings.every((d: { kid_id: string }) => d.kid_id === 'k1'));
  assert.ok(
    t.drawings.some((d: { id: string }) => d.id === waiting.id),
    'its waiting one too'
  );
  assert.ok(!('fill' in t.drawings[0]), 'no path data in the list');
  const f = await list(family);
  assert.ok(f.drawings.every((d: { status: string }) => d.status === 'kept'));
  assert.ok(
    (await list(ed)).drawings.some((d: { id: string }) => d.id === waiting.id),
    'a grown-up sees what waits'
  );
  // Nora's kept one is on the board, so it draws there on Theo's tablet too (🗓️ Week); hers just for her doesn't
  assert.equal((await theo.api(`/api/kids/${nora.id}.svg`)).status, 200, 'Nora’s, on the board');
  const hers = await make(ed, { kid_id: 'k2' });
  await ed.post(`/api/kids/drawings/${hers.id}/status`, { status: 'kid' });
  assert.notEqual((await theo.api(`/api/kids/${hers.id}.svg`)).status, 200, 'not Nora’s own');
  assert.equal((await family.api(`/api/kids/${waiting.id}.svg`)).status, 404, 'a waiting one draws nothing');
  assert.equal((await ed.api(`/api/kids/${waiting.id}.svg`)).status, 404, 'not on a month, even a grown-up’s');
  assert.equal((await ed.api(`/api/kids/${waiting.id}.svg?any=1`)).status, 200, 'a grown-up looking at it');
  assert.equal((await family.api(`/api/kids/${waiting.id}.svg?any=1`)).status, 404, 'only a grown-up');
  const svg = await theo.api(`/api/kids/${waiting.id}.svg`);
  assert.equal(svg.status, 200, 'its own, waiting');
  assert.match(svg.headers.get('content-type') || '', /image\/svg\+xml/);
  const body = await svg.text();
  assert.match(body, /<g class="fill"[^>]*>.*<\/g><g class="lines"/s);
  assert.equal(body.match(/<path /g)!.length, 3, 'a path a shape');
  assert.match(body, /data-n="2"/);
  assert.doesNotMatch(body, /<script/);
  const dark = await (await family.api(`/api/kids/${nora.id}--5a5a55.svg`)).text();
  assert.match(dark, /#5a5a55/);
  assert.doesNotMatch(dark, /#EDEAE0/);
});

test('deleting: a grown-up or the kid’s own tablet, never the family screen', async () => {
  const nora = await make(ed, { kid_id: 'k2' });
  const own = await make(theo);
  assert.equal((await family.post(`/api/kids/drawings/${own.id}/delete`, {})).status, 403);
  assert.equal((await theo.post(`/api/kids/drawings/${nora.id}/delete`, {})).status, 403);
  assert.equal((await theo.post(`/api/kids/drawings/${own.id}/delete`, {})).status, 200);
  assert.equal((await ed.post(`/api/kids/drawings/${nora.id}/delete`, {})).status, 200);
  const d = new DatabaseSync(file(), { readOnly: true });
  const left = d.prepare('SELECT id FROM drawings WHERE id IN (?, ?)').all(own.id, nora.id);
  d.close();
  assert.deepEqual(left, [], 'gone from the file');
});

test('a sticker carries only path data, and not too much', async () => {
  const bad = (o: Record<string, unknown>) => ed.post('/api/kids/drawings', sticker(o));
  assert.equal((await bad({ fill: '<script>alert(1)</script>' })).status, 400);
  assert.equal((await bad({ lines: 'M0 0 Q1 1 2 2 Z' })).status, 400);
  assert.equal((await bad({ fill: 'M1 1 L2 2 Z '.repeat(19000) })).status, 400, 'over 200 KB');
  assert.equal((await bad({ name: '' })).status, 400);
  assert.equal((await bad({ width: 0 })).status, 400);
  assert.equal((await bad({ fill: '', lines: '' })).status, 400);
  assert.equal((await bad({ kid_id: 'mom' })).status, 400, 'only a kid');
});

test('a drawings file from elsewhere can’t put anything but shapes in the picture', async () => {
  const s = await make(ed);
  const d = new DatabaseSync(file());
  d.prepare('UPDATE drawings SET fill = ?, lines = ?, width = ? WHERE id = ?').run(
    'M1 1 L2 2 Z\n"/><script>alert(1)</script><path d="',
    'M3 3 L4 4 Z',
    '1" onload="alert(1)',
    s.id
  );
  d.close();
  const r = await family.api(`/api/kids/${s.id}.svg`);
  assert.equal(r.status, 404, 'its size isn’t a number');
  new DatabaseSync(file()).prepare('UPDATE drawings SET width = 100 WHERE id = ?').run(s.id);
  const ok = await family.api(`/api/kids/${s.id}.svg`);
  assert.equal(ok.status, 200);
  assert.match(ok.headers.get('content-security-policy') || '', /default-src 'none'/);
  const svg = await ok.text();
  assert.doesNotMatch(svg, /script|onload|alert/);
  assert.equal(svg.match(/<path /g)!.length, 2, 'the good shapes only');
});

test('no more than 500 waiting', async () => {
  const d = new DatabaseSync(file());
  const add = d.prepare(
    `INSERT INTO drawings (id, name, kid_id, kid, made, status, width, height, fill, lines)
     VALUES (?, 'x', 'k1', 'Theo', '2026-12-06', 'waiting', 10, 10, 'M0 0 L1 1 Z', '')`
  );
  const n = (d.prepare(`SELECT COUNT(*) AS n FROM drawings WHERE status = 'waiting'`).get() as { n: number }).n;
  for (let i = n; i < 500; i++) add.run('w' + String(i).padStart(11, '0'));
  d.close();
  const r = await theo.post('/api/kids/drawings', sticker());
  assert.equal(r.status, 400);
  assert.match((await r.json()).error, /too many waiting/i);
  const e = new DatabaseSync(file());
  e.exec(`DELETE FROM drawings WHERE id LIKE 'w0%'`);
  e.close();
});

test('the file stands on its own, and the board runs without it', async () => {
  const d = new DatabaseSync(file(), { readOnly: true });
  assert.equal((d.prepare(`SELECT value FROM meta WHERE key = 'version'`).get() as { value: string }).value, '1');
  assert.ok(d.prepare(`SELECT 1 FROM drawings WHERE kid = 'Theo'`).get(), 'the kid’s name, as text');
  d.close();
  // gone: as if no sticker was ever made, and the next one makes it again
  fs.rmSync(file());
  const gone = await list(family);
  assert.deepEqual([gone.ok, gone.drawings], [true, []]);
  await make(ed);
  assert.ok(fs.existsSync(file()));
  // unreadable: said so, never a 500
  fs.writeFileSync(file(), 'not a database '.repeat(100));
  const bad = await list(family);
  assert.deepEqual([bad.ok, bad.drawings], [false, []]);
  const r = await ed.post('/api/kids/drawings', sticker());
  assert.equal(r.status, 503);
  assert.match((await r.json()).error, /can’t be kept right now/);
  fs.rmSync(file());
});

test('a sticker is placed on a month like a picture', async () => {
  const s = await make(ed);
  const ym = new Date().toISOString().slice(0, 7);
  const src = `/api/kids/${s.id}.svg`;
  await ed.post('/api/art/bulk', { ym, items: [{ k: 'g', x: 100, y: 100, w: 96, h: 72, src, still: src }] });
  const art = await (await ed.api(`/api/art?ym=${ym}`)).json();
  assert.ok(JSON.stringify(art).includes(src), 'kept');
});

test('🎨 a grown-up’s drawing: its own pack, in its own colours, never from a kid’s tablet', async () => {
  const pink = '#e88aa8 ' + SHAPE;
  const d = await make(family, {
    name: 'Tarin’s wreath',
    pack: 'family',
    fill: pink,
    lines: '#e88aa8 ' + SHAPE + '\n' + SHAPE,
    kid_id: 'k1'
  });
  assert.equal(d.pack, 'family');
  assert.equal(d.status, 'kept');
  assert.equal(d.kid_id, null, 'nobody’s: it’s the family’s');
  const svg = await (await family.api(`/api/kids/${d.id}.svg`)).text();
  assert.match(svg, /<path data-n="0" fill="#e88aa8" d="M10 10 /, 'the pink chalk stays pink');
  assert.match(svg, /<path data-n="2" d="M10 10 /, 'a white line is the board’s chalk');
  assert.equal((await list(family)).drawings.find((x: { id: string }) => x.id === d.id).pack, 'family');
  // a kid's tablet can't add to it or see it in its list; a kid's sticker has no colours
  assert.equal((await theo.post('/api/kids/drawings', sticker({ pack: 'family' }))).status, 403);
  assert.ok(!(await list(theo)).drawings.some((x: { id: string }) => x.id === d.id));
  assert.equal((await ed.post('/api/kids/drawings', sticker({ fill: pink }))).status, 400);
  // only #rrggbb before a shape: nothing else gets into the picture
  for (const bad of ['#E88AA8 ' + SHAPE, '#e88aa8" onload="x ' + SHAPE, 'red ' + SHAPE, '#e88aa8' + SHAPE])
    assert.equal((await ed.post('/api/kids/drawings', sticker({ pack: 'family', fill: bad }))).status, 400, bad);
});

test('a drawings file from before grown-ups’ drawings: its drawings are the kids’', async () => {
  const d = await make(ed, { name: 'Old one' });
  const db = new DatabaseSync(file());
  db.exec(`CREATE TABLE old AS SELECT id, name, kid_id, kid, made, status, width, height, fill, lines FROM drawings;
    DROP TABLE drawings; ALTER TABLE old RENAME TO drawings;`);
  db.close();
  assert.equal((await list(ed)).drawings.find((x: { id: string }) => x.id === d.id).pack, 'kids');
  assert.equal((await ed.api(`/api/kids/${d.id}.svg`)).status, 200);
});

test('⭐ a routine done 7 days in a row: a sticker of the kid’s own, once', async () => {
  // six days done before today (straight into the board's database), then today's
  const today = (await (await ed.api('/api/chores')).json()).periods.day; // (the board's own day)
  const db = new DatabaseSync(path.join(board.data, 'chalkboard.db'));
  for (let i = 1; i <= 6; i++)
    db.prepare('INSERT OR IGNORE INTO routine_days (person, routine, day) VALUES (?, ?, ?)').run(
      'k1',
      'bedtime',
      new Date(Date.parse(today + 'T12:00:00Z') - i * 864e5).toISOString().slice(0, 10)
    );
  db.close();
  await ed.post('/api/chores/item', {
    chore: { id: 'rpj', title: 'Pajamas', who: ['k1'], every: 'day', routine: 'bedtime', at: '19:00' }
  });
  const stars = async () => (await list(ed)).drawings.filter(d => d.kid_id === 'k1' && /7 days/.test(d.name));
  try {
    const v = await (await theo.post('/api/chores/check', { id: 'rpj' })).json();
    assert.equal(v.streaks['k1:bedtime'], 7);
    const got = await stars();
    assert.equal(got.length, 1);
    assert.equal(got[0].name, '⭐ 7 days: Bedtime');
    assert.equal(got[0].status, 'kept');
    // undone and done again the same day: still one
    await theo.post('/api/chores/check', { id: 'rpj', undo: true });
    await theo.post('/api/chores/check', { id: 'rpj' });
    assert.equal((await stars()).length, 1);
    assert.equal((await list(theo)).drawings.filter(d => /7 days/.test(d.name)).length, 1, 'on their tablet');
  } finally {
    await ed.post('/api/chores/item/delete', { id: 'rpj' });
  }
});

test('Kids’ stickers turned off: nothing made, what’s placed still shows', async () => {
  const s = await make(ed);
  const r = await ed.post('/api/board-settings', { values: { KIDS_STICKERS: 'off' } });
  assert.equal(r.status, 200, await r.clone().text());
  assert.equal(await board.exited, 3, 'the board restarts with it');
  board = await startServer(PORT, {}, board.data);
  assert.ok(board.up);
  assert.equal((await list(theo)).on, false);
  assert.equal((await theo.post('/api/kids/drawings', sticker())).status, 403);
  assert.equal((await ed.post('/api/kids/drawings', sticker())).status, 403);
  assert.equal((await family.api(`/api/kids/${s.id}.svg`)).status, 200);
  // a grown-up's own drawing doesn't depend on the kids' stickers
  assert.equal((await ed.post('/api/kids/drawings', sticker({ pack: 'family' }))).status, 200);
});
