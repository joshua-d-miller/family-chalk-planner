/*
===============================================================================
 Family Chalk Planner | Tests | settings.test.ts
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Claude
 Updated:   2026-12-23

 Purpose:
     Admin console → ⚙️ Board: settings saved in the database override
     .env, passwords encrypted, saving restarts the board.
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 0.13.0    2026-11-06   joshua    Server and tests are all TypeScript (ES
                        claude    modules).

 0.16.0    2026-11-11   joshua    Waits for the board to really stop before
                        claude    starting the next (a slow machine left the
                                  old one on the port); shows what the board
                                  said if it stops on its own.

 1.2.8    2026-11-24   joshua    Its board's setup code comes from the
                        claude    board's log (watchLog()).

 1.5.0    2026-12-05   joshua    The request limit: only the tests can raise it.
                        claude

                                  Its own ports (two test files shared some,
                                  and could talk to each other's board).

 1.7.0     2026-12-23   joshua    Home Assistant's address and token are
                        claude    settings; the token is a secret.
===============================================================================
*/

import test from 'node:test';
import assert from 'node:assert';
import { spawn, execFileSync } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { makeAdmin, client, watchLog } from './helpers.ts';
import * as mockCaldav from './mock-caldav.ts';
import { readConfig } from '../server/config.ts';

const PORT = 3999,
  DAV = 5999,
  GEO = 5988;
const base = `http://127.0.0.1:${PORT}`;
let server, dav, geo, data, admin, exitCode, exited: Promise<number | null>;

function start() {
  exitCode = null;
  server = spawn(process.execPath, [path.join(import.meta.dirname, '..', 'server', 'chalkboard.js')], {
    env: {
      ...process.env,
      PORT: String(PORT),
      BIND: '127.0.0.1',
      DATA_DIR: data,
      TIMEZONE: 'America/New_York',
      BOARD_TITLE: 'From env',
      CALDAV_URL: `http://127.0.0.1:${DAV}/`,
      CALDAV_USER: 'u',
      CALDAV_PASSWORD: 'p',
      CALDAV_CALENDAR: 'Family',
      GEOCODE_URL: `http://127.0.0.1:${GEO}`
    },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  watchLog(data, server); // the setup code comes from its log, as a person reads it
  // what the board said, shown if it stops when a test didn't stop it (a crash), so CI shows why
  let said = '';
  const keep = (d: Buffer) => (said = (said + d).slice(-4000));
  server.stdout.on('data', keep);
  server.stderr.on('data', keep);
  const me = server;
  exited = new Promise(done => server.on('exit', c => done(c)));
  server.on('exit', (c, sig) => {
    exitCode = c;
    if (c !== 3 && sig !== 'SIGTERM' && me === server) console.error(`the board stopped (${c ?? sig}):\n${said}`);
  });
}
async function ready() {
  for (let i = 0; i < 100; i++) {
    try {
      if ((await fetch(base + '/api/whoami')).ok) return;
    } catch {}
    await new Promise(r => setTimeout(r, 200));
  }
  throw new Error('the board did not start');
}
// the board has really stopped (a busy board, unpacking pictures on a slow machine, can take a few
// seconds): starting the next one before that, the old one would still have the port
async function stopped(ms = 20000) {
  const c = await Promise.race([exited, new Promise<'late'>(r => setTimeout(() => r('late'), ms))]);
  if (c === 'late') throw new Error('the board did not stop');
  return c;
}
async function stop() {
  server.kill();
  await stopped();
}

test.before(async () => {
  dav = await mockCaldav.start(DAV);
  geo = http
    .createServer((req, res) =>
      res.writeHead(200, { 'Content-Type': 'application/json' }).end(
        JSON.stringify({
          results: [
            {
              name: 'State College',
              admin1: 'Pennsylvania',
              country: 'United States',
              latitude: 40.79339,
              longitude: -77.86,
              timezone: 'America/New_York'
            }
          ]
        })
      )
    )
    .listen(GEO, '127.0.0.1');
  data = fs.mkdtempSync(path.join(os.tmpdir(), 'fcp-set-'));
  start();
  await ready();
  admin = client(base, (await makeAdmin(base, data)).cookie);
});
test.after(async () => {
  if (server && exitCode === null) await stop().catch(() => {});
  dav && dav.close();
  geo && geo.close();
  fs.rmSync(data, { recursive: true, force: true });
});

test('an old .env is moved into the database on the first start; secrets are never sent', async () => {
  const d = await (await admin.api('/api/board-settings')).json();
  assert.equal(d.fields.BOARD_TITLE.source, 'console');
  assert.equal(d.fields.BOARD_TITLE.value, 'From env');
  assert.ok(
    ['BOARD_TITLE', 'CALDAV_PASSWORD', 'CALDAV_USER', 'CALDAV_URL', 'TIMEZONE'].every(k => d.imported.moved.includes(k))
  );
  assert.equal(d.fields.CALDAV_PASSWORD.set, true);
  assert.equal(d.fields.CALDAV_PASSWORD.value, undefined);
  assert.equal(d.fields.CALDAV_USER.value, 'u', 'private values are shown to the admin');
  assert.ok('HA_URL' in d.fields, 'Home Assistant’s address, for a board that isn’t its app');
  assert.equal(d.fields.HA_TOKEN.set, false, 'its token is a secret: only whether one is set');
  const db = new DatabaseSync(path.join(data, 'chalkboard.db'), { readOnly: true });
  const raw = JSON.parse((db.prepare("SELECT data FROM kv WHERE key = 'settings'").get() as { data: string }).data);
  db.close();
  assert.match(raw.CALDAV_USER, /^k1:/, 'the account name is encrypted at rest');
  assert.match(raw.CALDAV_PASSWORD, /^k1:/);
  assert.ok(d.timezones.includes('America/New_York'));
  assert.doesNotMatch(JSON.stringify(d), /"p"/);
});

test('bad values are refused with a reason', async () => {
  const r = await admin.post('/api/board-settings', {
    values: { TIMEZONE: 'Mars/Base', LATITUDE: '200', PHOTO_ALBUM_URL: 'javascript:alert(1)', BOARD_TITLE: 'x\nEVIL=1' }
  });
  assert.equal(r.status, 400);
  assert.deepEqual(Object.keys((await r.json()).errors).sort(), [
    'BOARD_TITLE',
    'LATITUDE',
    'PHOTO_ALBUM_URL',
    'TIMEZONE'
  ]);
});

test('find my calendars and town search', async () => {
  assert.deepEqual(
    (await (await admin.post('/api/board-settings/caldav-test', {})).json()).calendars,
    ['Family', 'Kids'],
    'saved password'
  );
  const bad = await admin.post('/api/board-settings/caldav-test', {
    url: `http://127.0.0.1:${DAV}/nope/`,
    user: 'u',
    password: 'x'
  });
  assert.equal(bad.status, 400);
  const g = await (await admin.api('/api/board-settings/geocode?q=state%20college')).json();
  assert.deepEqual(g.places[0], {
    name: 'State College, Pennsylvania, United States',
    lat: 40.7934,
    lon: -77.86,
    timezone: 'America/New_York'
  });
});

test('saving restarts the board; the console wins over .env; passwords are encrypted at rest', async () => {
  const r = await (
    await admin.post('/api/board-settings', {
      values: { BOARD_TITLE: 'Millers', CALDAV_PASSWORD: 'super-secret-app-pw', TEMP_UNIT: 'celsius' }
    })
  ).json();
  assert.equal(r.restarting, true);
  assert.deepEqual(r.changed.sort(), ['BOARD_TITLE', 'CALDAV_PASSWORD', 'TEMP_UNIT']);
  assert.equal(await stopped(), 3, 'exits so the service manager restarts it');
  start();
  await ready();
  assert.match(await (await admin.api('/edit')).text(), /<title>Millers<\/title>/);
  const d = await (await admin.api('/api/board-settings')).json();
  assert.equal(d.fields.BOARD_TITLE.source, 'console');
  assert.equal(d.fields.CALDAV_PASSWORD.source, 'console');
  const db = new DatabaseSync(path.join(data, 'chalkboard.db'), { readOnly: true });
  const raw = (db.prepare("SELECT data FROM kv WHERE key = 'settings'").get() as { data: string }).data;
  db.close();
  assert.doesNotMatch(raw, /super-secret-app-pw/);
  assert.match(raw, /"CALDAV_PASSWORD":"k1:/);
  assert.equal((fs.statSync(path.join(data, 'secret.key')).mode & 0o777).toString(8), '600');
  assert.ok(
    fs.readFileSync(path.join(data, 'backup', 'secret.key')).equals(fs.readFileSync(path.join(data, 'secret.key'))),
    'the key is in the backup folder'
  );
  assert.equal((fs.statSync(path.join(data, 'backup', 'secret.key')).mode & 0o777).toString(8), '600');
  assert.equal(d.key.backedUp, true);
  // the encrypted password works: the board can reach the calendar with it (the mock takes any password)
  assert.deepEqual((await (await admin.post('/api/board-settings/caldav-test', {})).json()).calendars, [
    'Family',
    'Kids'
  ]);
  // nothing changed = no restart; empty = back to .env
  assert.equal(
    (await (await admin.post('/api/board-settings', { values: { BOARD_TITLE: 'Millers' } })).json()).restarting,
    false
  );
  const log = (await (await admin.api('/api/security')).json()).log.find(e => e.event === 'settings.changed');
  assert.ok(log && /BOARD_TITLE/.test(log.detail) && !/super-secret/.test(JSON.stringify(log)));
});

test('a lost key only means entering the password again', async () => {
  await stop();
  fs.rmSync(path.join(data, 'secret.key'));
  start();
  await ready();
  const gone = await (await admin.api('/api/board-settings')).json();
  assert.deepEqual(gone.lost.sort(), ['CALDAV_PASSWORD', 'CALDAV_USER'], 'a missing key: those values are marked');
  assert.ok(!fs.existsSync(path.join(data, 'secret.key')), 'reading never makes a new key');
  await stop();
  fs.writeFileSync(path.join(data, 'secret.key'), 'a-different-key\n');
  start();
  await ready();
  assert.ok(
    fs.readdirSync(path.join(data, 'backup')).some(f => f.startsWith('secret.key.replaced-')),
    'the old backup copy of the key is kept'
  );
  const d = await (await admin.api('/api/board-settings')).json();
  assert.deepEqual(d.lost.sort(), ['CALDAV_PASSWORD', 'CALDAV_USER']);
  assert.match(await (await admin.api('/edit')).text(), /<title>Millers<\/title>/, 'everything else still applies');
  // the .env (still in this server's environment) doesn't come back: the database decides
  assert.equal(d.fields.CALDAV_USER.value, '');
  assert.equal(d.fields.CALDAV_PASSWORD.set, false);
  // entering them again
  assert.equal(
    (await (await admin.post('/api/board-settings', { values: { CALDAV_USER: 'u', CALDAV_PASSWORD: 'p' } })).json())
      .restarting,
    true
  );
  assert.equal(await stopped(), 3);
  start();
  await ready();
  assert.deepEqual((await (await admin.api('/api/board-settings')).json()).lost, []);
});

test('more calendars, calendar links, Monday weeks, 24-hour time, other holidays', async () => {
  const kidsUrl = `http://127.0.0.1:${DAV}/1/calendars/kids/`;
  const r = await (
    await admin.post('/api/board-settings', {
      values: {
        EXTRA_CALENDARS: JSON.stringify([
          { id: kidsUrl, name: 'Kids', color: '#7FD1C7' },
          { id: 'https://evil.example/cal/', name: 'Elsewhere', color: '#000000' }
        ]),
        ICS_FEEDS: JSON.stringify([
          { name: 'School', url: `http://127.0.0.1:${DAV}/feeds/school.ics`, color: '#9CC9E6' },
          { name: 'Broken', url: `http://127.0.0.1:${DAV}/feeds/broken.ics`, color: '#F26B6B' }
        ]),
        WEEK_START: 'monday',
        TIME_FORMAT: '24h',
        HOLIDAYS: 'gb'
      }
    })
  ).json();
  assert.equal(r.restarting, true);
  assert.equal(await stopped(), 3);
  start();
  await ready();
  const m = await (await admin.api('/api/month?ym=2026-10')).json();
  assert.equal(m.grid.weekStart, 1);
  assert.equal(m.grid.start, '2026-09-28', 'October 2026 starts on a Thursday: the grid starts Monday Sep 28');
  const swim = m.events.find(e => e.title === 'Swim lessons');
  assert.ok(
    swim && swim.cal === 'Kids' && swim.calColor === '#7FD1C7' && swim.ref && !swim.readOnly,
    'second calendar, editable'
  );
  assert.equal(swim.time, '18:00');
  const pd = m.events.find(e => e.title === 'No school - teacher day');
  assert.ok(pd && pd.readOnly && pd.cal === 'School' && !pd.ref, 'calendar link, read-only');
  assert.ok(!m.events.some(e => e.title === 'Long ago'));
  assert.ok(m.events.some(e => e.holiday && e.title === 'Bonfire Night') === false, 'Bonfire Night is in November');
  assert.ok(m.events.some(e => e.holiday && e.title === 'Halloween'));
  assert.ok(!m.events.some(e => e.title === "Indigenous Peoples' Day"), 'no US holidays');
  assert.ok(!m.events.some(e => e.cal === 'Elsewhere'), 'the account password never goes to another server');
  const st = await (await admin.api('/api/board-settings')).json();
  assert.match(st.problems.Broken, /isn’t a calendar/);
  assert.match(st.problems.Elsewhere, /same calendar account/);
  // editing an event on the second calendar works; a link's events have nothing to edit
  const up = await admin.post('/api/events/update', {
    ref: swim.ref,
    scope: 'one',
    title: 'Swim lessons (pool B)',
    date: '2026-10-14',
    allDay: false,
    time: '18:00',
    minutes: 60
  });
  assert.equal(up.status, 200, await up.clone().text());
  const m2 = await (await admin.api('/api/month?ym=2026-10')).json();
  assert.ok(m2.events.some(e => e.title === 'Swim lessons (pool B)' && e.cal === 'Kids'));
});

test('the server owner can read and change a setting from the command line', async () => {
  const run = (...a) =>
    execFileSync(
      process.execPath,
      [path.join(import.meta.dirname, '..', 'server', 'chalkboard.js'), '--setting', ...a],
      { env: { ...process.env, DATA_DIR: data }, encoding: 'utf8' }
    ).trim();
  assert.equal(run('get', 'BOARD_TITLE'), 'Millers');
  assert.equal(run('get', 'CALDAV_USER'), 'u', 'private values decrypt');
  assert.match(run('set', 'PUBLIC_URL', 'https://board.example.com'), /saved/);
  assert.equal(run('get', 'PUBLIC_URL'), 'https://board.example.com');
  assert.match(run('set', 'PUBLIC_URL'), /cleared/);
  assert.throws(() => run('set', 'TRUST_PROXY', 'not an ip'));
});

test('only admins see or change settings', async () => {
  const anon = client(base, '');
  assert.equal((await anon.api('/api/board-settings')).status, 401);
  assert.equal((await anon.post('/api/board-settings', { values: { BOARD_TITLE: 'x' } })).status, 401);
});

test('the request limit: 3000 a minute on a real board; only the tests can raise it', () => {
  const limit = (env: Record<string, string>) => readConfig(env, '/app', '/data').requestLimit;
  assert.equal(limit({}), 3000);
  assert.equal(limit({ REQUEST_LIMIT: '5' }), 3000, 'not outside the tests');
  assert.equal(limit({ NODE_ENV: 'production', REQUEST_LIMIT: '100000' }), 3000);
  assert.equal(limit({ NODE_ENV: 'test', REQUEST_LIMIT: '100000' }), 100000);
  assert.equal(limit({ NODE_ENV: 'test' }), 3000);
});
