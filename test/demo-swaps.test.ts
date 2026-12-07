/*
===============================================================================
 Family Chalk Planner | Tests | demo-swaps.test.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-07
 Updated:   2026-12-07

 Purpose:
     The demo's stand-ins for what needs a real machine (demo/): its small
     Express, SQLite for the browser, Node's crypto and files, checked
     against the real ones where there are real ones.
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
import nodeCrypto from 'node:crypto';
import { DatabaseSync as NodeDb } from 'node:sqlite';
import express, { setCookiesOf } from '../demo/express.ts';
import { DatabaseSync, ready, closeAll } from '../demo/sqlite.ts';
import demoCrypto from '../demo/node/crypto.ts';
import fs from '../demo/node/fs.ts';
import { Buffer as DemoBuffer } from '../demo/node/globals.ts';
import * as images from '../demo/images.ts';
import * as realImages from '../server/images.ts';
import { migrate } from '../server/migrations.ts';

const quiet = { log: () => {} };
const call = (app: ReturnType<typeof express>, path: string, init?: RequestInit) =>
  app.handle(new Request('https://demo.test/demo' + path, init), '/demo/');

// ------------- //
// | Express | //
// ------------- //
test('express: params, query, json body, 404 with the route recorded', async () => {
  const app = express();
  app.use(express.json());
  app.get('/api/x/:id', (req, res) => res.json({ id: req.params.id, a: req.query.a }));
  app.post('/api/echo', (req, res) => res.status(201).json(req.body));
  const r = await call(app, '/api/x/7?a=1');
  assert.deepEqual(await r.json(), { id: '7', a: '1' });
  const e = await call(app, '/api/echo', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{"b":2}'
  });
  assert.equal(e.status, 201);
  assert.deepEqual(await e.json(), { b: 2 });
  assert.equal((await call(app, '/api/nope')).status, 404);
  assert.ok(app.unhandled().includes('GET /api/nope'));
  assert.deepEqual(app.routes(), ['GET /api/x/:id', 'POST /api/echo']);
});

test('express: a route on several paths at once', async () => {
  const app = express();
  app.get(['/api/a', '/api/b/:id'], (req, res) => res.json({ path: req.path, id: req.params.id ?? null }));
  assert.deepEqual(await (await call(app, '/api/a')).json(), { path: '/api/a', id: null });
  assert.deepEqual(await (await call(app, '/api/b/3')).json(), { path: '/api/b/3', id: '3' });
  assert.deepEqual(app.routes(), ['GET /api/a', 'GET /api/b/:id']);
});

test('express: middleware order, next(err) → 500 JSON, app.use(path) matches the prefix only', async () => {
  const app = express();
  const seen: string[] = [];
  app.use((req, _res, next) => (seen.push('all ' + req.path), next()));
  app.use('/api', (_req, _res, next) => (seen.push('api'), next()));
  app.get('/api/boom', () => {
    throw new Error('bang');
  });
  app.get('/apiary', (_req, res) => res.send('bees'));
  const b = await call(app, '/api/boom');
  assert.equal(b.status, 500);
  assert.deepEqual(await b.json(), { error: 'bang' });
  assert.equal(await (await call(app, '/apiary')).text(), 'bees');
  assert.deepEqual(seen, ['all /api/boom', 'api', 'all /apiary']);
});

test('express: inside app.use(path), req.path is the rest of the path and req.baseUrl the part matched', async () => {
  const app = express();
  let inside = '';
  app.use('/api', (req, _res, next) => ((inside = `${req.baseUrl} ${req.path} ${req.url}`), next()));
  app.get('/api/whoami', (req, res) => res.json({ path: req.path, base: req.baseUrl }));
  assert.deepEqual(await (await call(app, '/api/whoami?x=1')).json(), { path: '/api/whoami', base: '' });
  assert.equal(inside, '/api /whoami /whoami?x=1');
});

test('express: a stream answers as a stream, and req close runs when it is cancelled', async () => {
  const app = express();
  let closed = false;
  app.get('/api/stream', (req, res) => {
    res.set({ 'Content-Type': 'text/event-stream' });
    res.flushHeaders();
    res.write('event: hello\n\n');
    req.on('close', () => (closed = true));
  });
  const r = await call(app, '/api/stream');
  assert.equal(r.headers.get('content-type'), 'text/event-stream');
  const rd = r.body!.getReader();
  assert.equal(new TextDecoder().decode((await rd.read()).value), 'event: hello\n\n');
  await rd.cancel();
  assert.equal(closed, true);
});

test('express: Set-Cookie survives, and the cookie given to handle reaches req.get', async () => {
  const app = express();
  app.get('/api/c', (req, res) => res.set('Set-Cookie', 'a=1; Path=/').json({ c: req.get('cookie') }));
  const r = await app.handle(new Request('https://demo.test/demo/api/c'), '/demo/', 'k=v');
  assert.deepEqual(r.headers.getSetCookie(), ['a=1; Path=/']);
  assert.deepEqual(await r.json(), { c: 'k=v' });
  // a browser drops Set-Cookie from a Response a page or worker makes: the demo keeps them on the response too
  app.get('/api/two', (_req, res) => res.append('Set-Cookie', 'b=2').append('set-cookie', 'c=3').json({}));
  const two = await app.handle(new Request('https://demo.test/demo/api/two'), '/demo/');
  assert.deepEqual(setCookiesOf(two), ['b=2', 'c=3']);
  assert.deepEqual(setCookiesOf(new Response('')), []);
});

// ------------ //
// | SQLite | //
// ------------ //
test("sqlite: the board's migrations give the same schema as node:sqlite", async () => {
  await ready();
  const a = new DatabaseSync(),
    b = new NodeDb(':memory:');
  migrate(a as never, quiet);
  migrate(b, quiet);
  const q = 'SELECT type, name, sql FROM sqlite_master ORDER BY name';
  assert.deepEqual(JSON.parse(JSON.stringify(a.prepare(q).all())), JSON.parse(JSON.stringify(b.prepare(q).all())));
});

test('sqlite: run/get/all, lastInsertRowid and changes, booleans and undefined, a rollback', async () => {
  await ready();
  const db = new DatabaseSync();
  db.exec('CREATE TABLE t (id INTEGER PRIMARY KEY, v TEXT, f INTEGER)');
  const ins = db.prepare('INSERT INTO t (v, f) VALUES (?, ?)');
  assert.deepEqual(ins.run('a', true), { changes: 1, lastInsertRowid: 1 });
  ins.run(undefined, false);
  assert.deepEqual({ ...db.prepare('SELECT * FROM t WHERE id = ?').get(2) }, { id: 2, v: null, f: 0 });
  assert.equal(Object.getPrototypeOf(db.prepare('SELECT 1 AS x').get()), null);
  assert.equal(db.prepare('SELECT * FROM t WHERE id = ?').get(9), undefined);
  assert.equal(db.prepare('UPDATE t SET f = 1').run().changes, 2);
  db.exec('BEGIN');
  ins.run('c', 1);
  db.exec('ROLLBACK');
  assert.equal(db.prepare('SELECT * FROM t').all().length, 2);
  assert.deepEqual(
    [...db.prepare('SELECT id FROM t').iterate()].map(r => r.id),
    [1, 2]
  );
});

test('sqlite: a file opened again is the same database, until closeAll; and it shows as a file', async () => {
  await ready();
  const a = new DatabaseSync('/data/kids-drawings.db');
  a.exec('CREATE TABLE k (v TEXT)');
  a.prepare('INSERT INTO k VALUES (?)').run('star');
  a.close();
  assert.ok(fs.existsSync('/data/kids-drawings.db'));
  assert.equal(new DatabaseSync('/data/kids-drawings.db').prepare('SELECT v FROM k').get()!.v, 'star');
  closeAll();
  assert.ok(!fs.existsSync('/data/kids-drawings.db'));
  assert.throws(() => new DatabaseSync('/data/kids-drawings.db').prepare('SELECT v FROM k').get());
});

test("sqlite: VACUUM INTO a file makes a copy the board can open (the backup's snapshot)", async () => {
  await ready();
  const db = new DatabaseSync('/data/chalkboard.db');
  db.exec("CREATE TABLE n (v TEXT); INSERT INTO n VALUES ('milk')");
  db.exec("VACUUM INTO '/data/backups/chalkboard-2026-12-07.db'");
  assert.ok(fs.existsSync('/data/backups/chalkboard-2026-12-07.db'));
  const copy = new DatabaseSync('/data/backups/chalkboard-2026-12-07.db');
  assert.equal(copy.prepare('SELECT v FROM n').get()!.v, 'milk');
  assert.throws(() => db.exec("VACUUM INTO '/data/backups/chalkboard-2026-12-07.db'"), /exists|there already/);
  closeAll();
  assert.ok(!fs.existsSync('/data/backups/chalkboard-2026-12-07.db'));
});

// ------------ //
// | crypto | //
// ------------ //
test('crypto: sha256, sha1, hmac, scrypt and aes-gcm match node:crypto', () => {
  for (const alg of ['sha256', 'sha1'])
    assert.equal(
      demoCrypto.createHash(alg).update('chalk').update(Buffer.from('board')).digest('hex'),
      nodeCrypto.createHash(alg).update('chalk').update(Buffer.from('board')).digest('hex')
    );
  assert.deepEqual(
    demoCrypto.createHmac('sha1', Buffer.from('key')).update('msg').digest(),
    nodeCrypto.createHmac('sha1', Buffer.from('key')).update('msg').digest()
  );
  const opts = { N: 1024, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
  assert.deepEqual(demoCrypto.scryptSync('pw', 'salt', 64, opts), nodeCrypto.scryptSync('pw', 'salt', 64, opts));
  const key = Buffer.alloc(32, 7),
    iv = Buffer.alloc(12, 3);
  const c = demoCrypto.createCipheriv('aes-256-gcm', key, iv);
  const ct = Buffer.concat([c.update('secret', 'utf8'), c.final()]);
  const n = nodeCrypto.createCipheriv('aes-256-gcm', key, iv);
  const nct = Buffer.concat([n.update('secret', 'utf8'), n.final()]);
  assert.deepEqual(ct, nct);
  assert.deepEqual(c.getAuthTag(), n.getAuthTag());
  const d = demoCrypto.createDecipheriv('aes-256-gcm', key, iv);
  d.setAuthTag(n.getAuthTag());
  assert.equal(Buffer.concat([d.update(nct), d.final()]).toString('utf8'), 'secret');
  assert.equal(demoCrypto.randomBytes(16).length, 16);
  assert.ok(demoCrypto.timingSafeEqual(Buffer.from('ab'), Buffer.from('ab')));
});

// --------- //
// | files | //
// --------- //
test('fs: write, read, list, rename, remove; a missing file throws ENOENT', () => {
  fs.mkdirSync('/data/media', { recursive: true });
  fs.writeFileSync('/data/media/a.txt', 'hi');
  assert.equal(fs.readFileSync('/data/media/a.txt', 'utf8'), 'hi');
  assert.deepEqual(fs.readdirSync('/data/media'), ['a.txt']);
  fs.renameSync('/data/media/a.txt', '/data/media/b.txt');
  assert.ok(fs.existsSync('/data/media/b.txt') && !fs.existsSync('/data/media/a.txt'));
  assert.equal(fs.statSync('/data/media/b.txt').size, 2);
  fs.rmSync('/data/media', { recursive: true, force: true });
  assert.throws(() => fs.readFileSync('/data/media/b.txt'), { code: 'ENOENT' });
});

// ------------ //
// | pictures | //
// ------------ //
test('fs: a folder renamed takes its files along (how the picture styles unpack)', async () => {
  await fs.promises.mkdir('/t/styles/a.tmp', { recursive: true });
  await fs.promises.writeFile('/t/styles/a.tmp/index.json', '[1]');
  await fs.promises.rename('/t/styles/a.tmp', '/t/styles/a');
  assert.equal(fs.readFileSync('/t/styles/a/index.json', 'utf8'), '[1]');
  assert.equal(fs.existsSync('/t/styles/a.tmp'), false);
  assert.deepEqual(fs.readdirSync('/t/styles'), ['a']);
  fs.rmSync('/t', { recursive: true });
});

test('Buffer: base64url both ways, as Node has it', () => {
  const b = nodeCrypto.randomBytes(40);
  const s = b.toString('base64url');
  assert.equal(DemoBuffer.from(b).toString('base64url'), s);
  assert.deepEqual([...DemoBuffer.from(s, 'base64url')], [...b]);
  assert.ok(DemoBuffer.isEncoding('base64url'));
});

test('images: kindOf and MIME as server/images.ts', () => {
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
  const gif = Buffer.from('GIF89a......');
  assert.equal(images.kindOf(png), realImages.kindOf(png));
  assert.equal(images.kindOf(gif), realImages.kindOf(gif));
  assert.deepEqual(images.MIME, realImages.MIME);
});
