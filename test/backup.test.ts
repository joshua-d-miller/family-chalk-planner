/*
===============================================================================
 Family Chalk Planner | Tests | backup.test.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-05
 Updated:   2026-12-06

 Purpose:
     Backups: tar files written and read back, and the admin console's
     download and restore (checked first, undone with the copy kept
     before it, applied as the board starts again).
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0    2026-12-05   joshua    New file.
                        claude

                                  The kids' drawings backed up and restored on
                                  their own.

 1.5.0    2026-12-06   joshua    Two restores back to back, in the same
                        claude    second.
===============================================================================
*/

import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import { readTar, writeTar } from '../server/tar.ts';
import { applyRestore } from '../server/backup.ts';
import { SCHEMA_VERSION } from '../server/migrations.ts';
import { startServer, pairAdmin, client } from './helpers.ts';

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ------------- //
// | Tar files | //
// ------------- //
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'fcp-tar-'));
async function tarOf(dir: string, files: Record<string, Buffer>) {
  const list = Object.entries(files).map(([name, data], i) => {
    const file = path.join(dir, 'in' + i);
    fs.writeFileSync(file, data);
    return { name, file };
  });
  const out = path.join(dir, 'out.tar');
  await writeTar(fs.createWriteStream(out), list);
  return out;
}
function readAll(tarFile: string, dir: string) {
  const got: Record<string, Buffer> = {};
  readTar(tarFile, (name, _size, copyTo) => {
    const dest = path.join(dir, 'x' + Object.keys(got).length);
    copyTo(dest);
    got[name] = fs.readFileSync(dest);
  });
  return got;
}
const FILES = {
  'chalkboard.db': Buffer.from('a database'),
  'media/empty.gif': Buffer.alloc(0),
  'media/lunch/l1-2026-12.jpg': Buffer.from(Array.from({ length: 1500 }, (_, i) => i % 251))
};

test('a tar written is read back the same', async () => {
  const dir = tmp();
  const got = readAll(await tarOf(dir, FILES), dir);
  assert.deepEqual(Object.keys(got), Object.keys(FILES));
  for (const [k, v] of Object.entries(FILES)) assert.ok(got[k].equals(v), k);
  fs.rmSync(dir, { recursive: true });
});

test('the system’s tar reads it too', async () => {
  const dir = tmp();
  const out = await tarOf(dir, FILES);
  assert.deepEqual(execFileSync('tar', ['-tf', out]).toString().trim().split('\n'), Object.keys(FILES));
  fs.rmSync(dir, { recursive: true });
});

test('a broken tar is refused', async () => {
  const dir = tmp();
  const out = await tarOf(dir, FILES);
  fs.truncateSync(out, 700); // in the middle of the second file's header
  assert.throws(() => readAll(out, dir), /not a tar/);
  fs.writeFileSync(out, Buffer.alloc(2000, 7)); // no header at all
  assert.throws(() => readAll(out, dir), /not a tar/);
  fs.rmSync(dir, { recursive: true });
});

test('a reader that goes away ends the writing (a cancelled download)', async () => {
  const dir = tmp();
  const big = path.join(dir, 'big');
  fs.writeFileSync(big, Buffer.alloc(50 * 1024 * 1024));
  let ended: Promise<unknown> = Promise.resolve();
  const server = http.createServer((_req, res) => {
    ended = writeTar(res, [{ name: 'big', file: big }]).then(
      () => 'finished',
      () => 'stopped'
    );
  });
  await new Promise<void>(r => server.listen(0, '127.0.0.1', r));
  const port = (server.address() as { port: number }).port;
  await new Promise<void>(r =>
    http.get(`http://127.0.0.1:${port}/`, res => res.once('data', () => (res.destroy(), r())))
  );
  const result = await Promise.race([ended, new Promise(r => setTimeout(() => r('still waiting'), 5000))]);
  server.close();
  assert.equal(result, 'stopped');
});

test('names come through as written (the caller decides which to keep)', async () => {
  const dir = tmp();
  const got = readAll(await tarOf(dir, { '../evil': Buffer.from('x') }), dir);
  assert.deepEqual(Object.keys(got), ['../evil']);
  fs.rmSync(dir, { recursive: true });
});

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ---------------------------------------- //
// | Download and restore, on a real board | //
// ---------------------------------------- //
const BOARD = 3971;
const base = `http://127.0.0.1:${BOARD}`;
const GIF = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');
let board: Awaited<ReturnType<typeof startServer>>;
let cookie = '';
const { api, post } = client(base, () => cookie);
const people = async () =>
  ((await (await api('/api/chores')).json()).people as { name: string }[]).map(p => p.name).sort();
const restoreTar = (body: Buffer) =>
  api('/api/backup/restore', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-tar' },
    body: new Uint8Array(body)
  });
// a restore exits with 3 and the service manager starts the board again: here, the test does
async function restarted() {
  assert.equal(await board.exited, 3, 'the board restarts');
  board = await startServer(BOARD, {}, board.data);
  assert.ok(board.up, 'and answers again');
}

const KEY_A = 'a'.repeat(43) + '=\n';
const KEY_B = 'b'.repeat(43) + '=\n';
const keyNow = () => fs.readFileSync(path.join(board.data, 'secret.key'), 'utf8');
test.before(async () => {
  const data = tmp();
  fs.writeFileSync(path.join(data, 'secret.key'), KEY_A, { mode: 0o600 });
  board = await startServer(BOARD, {}, data);
  cookie = await pairAdmin(base, board.data);
});
test.after(() => board.stop());

let saved: Buffer;
let picture = '';
test('a download made now holds the database, the key and the pictures', async () => {
  await post('/api/chores/people', { people: [{ id: 'p1', name: 'Ava' }] });
  const up = await api('/api/media', { method: 'POST', body: new Uint8Array(GIF) });
  assert.equal(up.status, 200, await up.clone().text());
  picture = (await up.json()).src.split('/').pop();
  const r = await api('/api/backup/download?copy=now');
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('content-type'), 'application/x-tar');
  assert.match(
    r.headers.get('content-disposition') || '',
    /^attachment; filename="chalk-planner-\d{4}-\d{2}-\d{2}\.tar"$/
  );
  saved = Buffer.from(await r.arrayBuffer());
  const dir = tmp();
  fs.writeFileSync(path.join(dir, 'b.tar'), saved);
  const got = readAll(path.join(dir, 'b.tar'), dir);
  assert.ok(got['chalkboard.db']);
  // the key, when the board has made one (it's made the first time a password is saved)
  const key = path.join(board.data, 'secret.key');
  assert.deepEqual(got['secret.key'], fs.existsSync(key) ? fs.readFileSync(key) : undefined);
  assert.ok(got['media/' + picture], 'the uploaded picture');
  fs.writeFileSync(path.join(dir, 'c.db'), got['chalkboard.db']);
  const d = new DatabaseSync(path.join(dir, 'c.db'), { readOnly: true });
  assert.ok(d.prepare(`SELECT 1 FROM sqlite_master WHERE name = 'kv'`).get());
  d.close();
});

test('what isn’t a backup is refused, and the board carries on', async () => {
  const dir = tmp();
  const bad = async (body: Buffer, error: string) => {
    const r = await restoreTar(body);
    assert.equal(r.status, 400);
    assert.equal((await r.json()).error, error);
  };
  await bad(GIF, 'That isn’t a board backup');
  await bad(saved.subarray(0, 3000), 'That isn’t a board backup');
  await bad(Buffer.alloc(0), 'That isn’t a board backup');
  // a tar with no database, or one that isn't the board's
  await bad(fs.readFileSync(await tarOf(dir, { 'notes.txt': Buffer.from('hi') })), 'That isn’t a board backup');
  const other = path.join(dir, 'other.db');
  new DatabaseSync(other).exec('CREATE TABLE things (x)');
  await bad(
    fs.readFileSync(await tarOf(dir, { 'chalkboard.db': fs.readFileSync(other) })),
    'That isn’t a board backup'
  );
  // from a newer board
  const newer = path.join(dir, 'newer.db');
  fs.writeFileSync(newer, readAll(writeBack(dir, saved), dir)['chalkboard.db']);
  new DatabaseSync(newer).exec(`PRAGMA user_version = ${SCHEMA_VERSION + 1}`);
  await bad(
    fs.readFileSync(await tarOf(dir, { 'chalkboard.db': fs.readFileSync(newer) })),
    'That backup is from a newer version of the board: update this one first'
  );
  assert.equal((await api('/api/today')).status, 200, 'still running');
  assert.ok(!fs.existsSync(path.join(board.data, 'restore')), 'nothing set aside');
  assert.ok(!fs.readdirSync(board.data).some(n => n.startsWith('.backup-')), 'nothing left over');
});

test('only an admin may download or restore', async () => {
  const start = await fetch(base + '/api/pair/start', { method: 'POST', headers: { 'X-Chalk': '1' } });
  const pairCookie = (start.headers.get('set-cookie') || '').split(';')[0];
  const { code } = await start.json();
  assert.equal((await post('/api/devices/approve', { code, name: 'Kitchen', role: 'family' })).status, 200);
  const st = await fetch(base + '/api/pair/status', { headers: { cookie: pairCookie } });
  const screen = client(base, st.headers.getSetCookie()[0].split(';')[0]);
  for (const who of [screen, client(base)]) {
    assert.ok([401, 403].includes((await who.api('/api/backup/copies')).status));
    assert.ok([401, 403].includes((await who.api('/api/backup/download?copy=now')).status));
    assert.ok([401, 403].includes((await who.post('/api/backup/restore', { copy: 'x' })).status));
  }
  assert.equal((await screen.api('/api/backup/copies')).status, 403);
  // the address in other letters isn't a way round the check
  for (const p of ['/api/Backup/download?copy=now', '/api/BACKUP/copies', '/api/Users'])
    assert.equal((await screen.api(p)).status, 403, p);
  assert.equal((await screen.post('/api/Backup/restore', { copy: 'x' })).status, 403);
  // and capital letters still open the pages, with their own protections
  const admin = await fetch(base + '/Admin');
  assert.equal(admin.status, 200);
  assert.equal(
    admin.headers.get('content-security-policy'),
    (await fetch(base + '/admin')).headers.get('content-security-policy')
  );
  assert.equal((await screen.api('/Edit')).status, 200);
  assert.equal((await api('/api/Backup/copies')).status, 200, 'an admin, any letters');
});

test('a backup restored: the board restarts as it was, and the restore can be undone', async () => {
  // a person and a picture added after the download; a tar entry that tries to leave media/
  await post('/api/chores/people', {
    people: [
      { id: 'p1', name: 'Ava' },
      { id: 'p2', name: 'Ben' }
    ]
  });
  assert.deepEqual(await people(), ['Ava', 'Ben']);
  const dir = tmp();
  const entries = readAll(writeBack(dir, saved), dir);
  const sneaky = await tarOf(dir, {
    ...entries,
    'secret.key': Buffer.from(KEY_B),
    '../escaped.txt': Buffer.from('x'),
    'media/../../x.txt': Buffer.from('x')
  });
  const r = await restoreTar(fs.readFileSync(sneaky));
  assert.equal(r.status, 200, await r.clone().text());
  assert.deepEqual(await r.json(), { restarting: true });
  await restarted();
  assert.deepEqual(await people(), ['Ava'], 'Ben came after the backup');
  assert.equal(keyNow(), KEY_B, 'the backup’s key');
  assert.ok(!fs.existsSync(path.join(board.data, 'restore')));
  assert.ok(!fs.existsSync(path.join(board.data, 'escaped.txt')) && !fs.existsSync(path.join(board.data, 'x.txt')));
  assert.equal((await api('/api/media/' + picture)).status, 200, 'the picture is there');

  // the board before the restore is a copy, and restoring it brings Ben back
  const { copies } = await (await api('/api/backup/copies')).json();
  const before = copies.find((c: { name: string }) => c.name.startsWith('chalkboard-before-restore-'));
  assert.ok(before && before.size > 0, JSON.stringify(copies));
  assert.ok(
    copies.some((c: { name: string }) => /^chalkboard-\d{4}-\d{2}-\d{2}\.db$/.test(c.name)),
    'the nightly one'
  );
  const again = await post('/api/backup/restore', { copy: before.name });
  assert.equal(again.status, 200, (await again.clone().text()) + board.output().slice(-800));
  await restarted();
  assert.deepEqual(await people(), ['Ava', 'Ben']);
  assert.equal(keyNow(), KEY_A, 'and the key it had');
  const { log } = await (await api('/api/security')).json();
  assert.ok(JSON.stringify(log).includes('backup.restore'), 'in Activity');
  assert.equal((await post('/api/backup/restore', { copy: '../chalkboard.db' })).status, 400);
});

test('two restores back to back, in the same second: each keeps its own copy, and both can be undone', async () => {
  const backupDir = path.join(board.data, 'backup');
  const kept = () =>
    fs
      .readdirSync(backupDir)
      .filter(n => n.startsWith('chalkboard-before-restore-') && n.endsWith('.db'))
      .sort();
  const listed = async () =>
    ((await (await api('/api/backup/copies')).json()).copies as { name: string }[]).map(c => c.name);
  const was = kept();
  const first = await restoreTar(saved);
  assert.equal(first.status, 200, await first.clone().text());
  await restarted();
  const one = kept().find(n => !was.includes(n))!;
  assert.ok(one, 'the first restore kept a copy');
  // the second lands in the same second as a copy already there: the names for the next seconds are taken
  const day = /^chalkboard-before-restore-(\d{4}-\d{2}-\d{2})-/.exec(one)![1];
  const planted = Array.from({ length: 10 }, (_, i) => {
    const t = new Date(Date.now() + i * 1000).toISOString().slice(11, 19).replace(/:/g, '');
    return path.join(backupDir, `chalkboard-before-restore-${day}-${t}.db`);
  }).filter(f => !fs.existsSync(f));
  for (const f of planted) fs.copyFileSync(path.join(backupDir, one), f);
  const second = await restoreTar(saved);
  assert.equal(second.status, 200, (await second.clone().text()) + board.output().slice(-800));
  await restarted();
  const two = kept().find(n => !was.includes(n) && n !== one && !planted.includes(path.join(backupDir, n)))!;
  assert.match(two, /-\d{6}-2\.db$/, 'its own name');
  for (const f of planted) assert.ok(fs.readFileSync(f).equals(fs.readFileSync(path.join(backupDir, one))), 'kept');
  assert.ok((await listed()).includes(two) && (await listed()).includes(one), 'both listed');
  const undo = await post('/api/backup/restore', { copy: two });
  assert.equal(undo.status, 200, await undo.clone().text());
  await restarted();
  for (const f of planted) fs.rmSync(f);
});

// ---- kids' stickers, in their own file (server/kids.ts) ----
const STICKER = { width: 100, height: 100, fill: 'M10 10 L90 10 L90 90 Z', lines: '' };
const sticker = async (name: string) => {
  const r = await post('/api/kids/drawings', { ...STICKER, name });
  assert.equal(r.status, 200, await r.clone().text());
  return (await r.json()).id as string;
};
const stickers = async () =>
  ((await (await api('/api/kids/drawings')).json()).drawings as { name: string }[]).map(d => d.name).sort();
const restoreDrawings = (body: Buffer) =>
  api('/api/backup/drawings/restore', {
    method: 'POST',
    headers: { 'Content-Type': 'application/octet-stream' },
    body: new Uint8Array(body)
  });
let withDrawings: Buffer;

test('a whole-board backup holds the drawings, and restoring it leaves the stickers made since', async () => {
  await sticker('A');
  const r = await api('/api/backup/download?copy=now');
  withDrawings = Buffer.from(await r.arrayBuffer());
  const dir = tmp();
  fs.writeFileSync(path.join(dir, 'b.tar'), withDrawings);
  assert.ok(readAll(path.join(dir, 'b.tar'), dir)['kids-drawings.db'], 'the drawings are in it');
  await sticker('B');
  assert.equal((await restoreTar(withDrawings)).status, 200);
  await restarted();
  assert.deepEqual(await stickers(), ['A', 'B'], 'B, made since, is still there');
  // and the board's start made tonight's copy of the drawings, beside the calendar's
  assert.ok(
    fs.readdirSync(path.join(board.data, 'backup')).some(n => /^kids-drawings-\d{4}-\d{2}-\d{2}\.db$/.test(n)),
    'a nightly copy'
  );
});

test('the drawings restored on their own, from either file, and the restore undone', async () => {
  const r = await restoreDrawings(withDrawings);
  assert.equal(r.status, 200, await r.clone().text());
  const { before } = await r.json();
  assert.deepEqual(await stickers(), ['A'], 'as in the backup, at once (no restart)');
  const copies = (await (await api('/api/backup/drawings/copies')).json()).copies as { name: string }[];
  assert.ok(
    copies.some(c => c.name === before),
    'the drawings as they were, listed'
  );
  const undo = await post('/api/backup/drawings/restore', { copy: before });
  assert.equal(undo.status, 200, await undo.clone().text());
  assert.deepEqual(await stickers(), ['A', 'B'], 'undone');
  // a drawings file on its own (the download) restores too
  const one = await api('/api/backup/drawings/download');
  assert.equal(one.status, 200);
  assert.match(one.headers.get('content-disposition') || '', /kids-drawings-\d{4}-\d{2}-\d{2}\.db/);
  const file = Buffer.from(await one.arrayBuffer());
  await sticker('C');
  assert.equal((await restoreDrawings(file)).status, 200);
  assert.deepEqual(await stickers(), ['A', 'B']);
});

test('a file that isn’t the drawings is refused, and the drawings stay', async () => {
  const bad = async (body: Buffer) => {
    const r = await restoreDrawings(body);
    assert.equal(r.status, 400);
    assert.equal((await r.json()).error, 'That isn’t a drawings backup');
  };
  await bad(fs.readFileSync(path.join(board.data, 'chalkboard.db')));
  await bad(GIF);
  await bad(saved); // a board backup from before there were drawings
  assert.deepEqual(await stickers(), ['A', 'B']);
  assert.equal((await post('/api/backup/drawings/restore', { copy: '../chalkboard.db' })).status, 400);
});

test('a restore set aside is swapped in when the board starts, key first', () => {
  const dir = tmp();
  fs.mkdirSync(path.join(dir, 'restore'));
  for (const [f, v] of [
    ['chalkboard.db', 'old'],
    ['chalkboard.db-wal', 'wal'],
    ['chalkboard.db-shm', 'shm'],
    ['secret.key', 'old key'],
    ['restore/chalkboard.db', 'new'],
    ['restore/secret.key', 'new key']
  ])
    fs.writeFileSync(path.join(dir, f), v);
  assert.ok(applyRestore(dir));
  assert.equal(fs.readFileSync(path.join(dir, 'chalkboard.db'), 'utf8'), 'new');
  assert.equal(fs.readFileSync(path.join(dir, 'secret.key'), 'utf8'), 'new key');
  assert.ok(!fs.existsSync(path.join(dir, 'chalkboard.db-wal')) && !fs.existsSync(path.join(dir, 'restore')));
  // nothing waiting: nothing done
  assert.equal(applyRestore(dir), null);
  // stopped after the key went in: the database still goes in next time, the key stays
  fs.mkdirSync(path.join(dir, 'restore'));
  fs.writeFileSync(path.join(dir, 'restore', 'chalkboard.db'), 'newer');
  assert.ok(applyRestore(dir));
  assert.equal(fs.readFileSync(path.join(dir, 'chalkboard.db'), 'utf8'), 'newer');
  assert.equal(fs.readFileSync(path.join(dir, 'secret.key'), 'utf8'), 'new key');
  // a database never fully set aside (no restore/chalkboard.db): ignored and cleared
  fs.mkdirSync(path.join(dir, 'restore'));
  fs.writeFileSync(path.join(dir, 'restore', 'secret.key'), 'half');
  assert.equal(applyRestore(dir), null);
  assert.equal(fs.readFileSync(path.join(dir, 'secret.key'), 'utf8'), 'new key');
});

function writeBack(dir: string, tar: Buffer) {
  const f = path.join(dir, 'back-' + Math.random().toString(36).slice(2) + '.tar');
  fs.writeFileSync(f, tar);
  return f;
}
