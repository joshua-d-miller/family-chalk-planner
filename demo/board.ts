/*
===============================================================================
 Family Chalk Planner | Demo | board.ts
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-07
 Updated:   2026-12-23

 Purpose:
     The board put together for the demo, the way server/main.ts puts it
     together for Node: the same modules, in the same order, with the same
     settings code, on the demo's swaps (demo/build.ts). What main.ts does
     only for a real machine is left out: listening on a port, the request
     limit, the command line, a restore set aside before a restart.
     test/demo-routes.test.ts checks every board route is here.
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0     2026-12-07   joshua    New file.
                        claude

 1.6.0    2026-12-15   joshua    Home Assistant alerts (none in the demo).
                        claude

 1.7.0     2026-12-23   joshua    Says it isn't connected to Home Assistant.
                        claude

 1.7.0     2026-12-23   joshua    The shopping list.
                        claude

 1.7.0     2026-12-23   joshua    Packed lunches; who's taking what (and its
                        claude    messages to phones).

 1.7.0     2026-12-23   joshua    🦷 Due for; a practice timer fills a jar;
                        claude    📚 the reading log; ⭐ stickers earned; 🎀
                                  the board decorating itself.
===============================================================================
*/

import pkg from '../package.json' with { type: 'json' };
import express from 'express';
import type { Express } from 'express';
import type { DemoApp } from './express.ts';
import { closeAll } from './sqlite.ts';
import fs, { reset as resetFiles } from './node/fs.ts';
import { setSamples, sampleFetch } from './address.ts';
import { LUNCH_HOST } from './samples/lunch.ts';
import { PHOTO_KEY, ALBUM } from './samples/photos.ts';
import { openDatabase, prepareDatabase } from '../server/db.ts';
import { migrate } from '../server/migrations.ts';
import { readConfig } from '../server/config.ts';
import * as settings from '../server/settings.ts';
import { makeKv } from '../server/kv.ts';
import { makeClock } from '../server/dates.ts';
import { createLive } from '../server/live.ts';
import { watchDay } from '../server/newday.ts';
import * as access from '../server/access/access.ts';
import * as backup from '../server/backup.ts';
import * as extras from '../server/extras.ts';
import * as holidays from '../server/holidays.ts';
import { createGoogle, registerGoogleRoutes } from '../server/calendar/google.ts';
import { createCalendarSource } from '../server/calendar/source.ts';
import { makeCalendarCache } from '../server/calendar/cache.ts';
import { registerCalendarRoutes } from '../server/calendar/routes.ts';
import * as clipart from '../server/clipart.ts';
import * as packs from '../server/packs.ts';
import * as month from '../server/month.ts';
import * as art from '../server/art.ts';
import * as theme from '../server/theme.ts';
import * as meals from '../server/meals.ts';
import * as lunch from '../server/lunch/lunch.ts';
import * as hapage from '../server/hapage.ts';
import * as jars from '../server/jars.ts';
import * as chores from '../server/chores.ts';
import * as reminders from '../server/reminders.ts';
import * as timers from '../server/timers.ts';
import * as chalkNotes from '../server/chalknotes.ts';
import * as screenPower from '../server/screenpower.ts';
import * as motion from '../server/motion.ts';
import * as pantry from '../server/pantry.ts';
import * as shopping from '../server/shopping.ts';
import * as packed from '../server/packed.ts';
import * as taking from '../server/taking.ts';
import * as media from '../server/media.ts';
import * as haTodos from '../server/ha-todos.ts';
import * as haAlerts from '../server/haalerts.ts';
import * as notify from '../server/notify.ts';
import * as duefor from '../server/duefor.ts';
import * as books from '../server/books.ts';
import * as decorate from '../server/decorate.ts';
import * as webclip from '../server/webclip.ts';
import * as photos from '../server/photos/photos.ts';
import { registerSettingsRoutes } from '../server/settings-routes.ts';
import * as updates from '../server/updates.ts';
import * as favorites from '../server/favorites.ts';
import * as kids from '../server/kids.ts';
import { makeOutages } from '../server/outages.ts';
import { registerCheck } from '../server/check.ts';

export const DATA_DIR = '/data';
export const APP_DIR = '/app';
export const VERSION = 'v' + pkg.version;

// The board's settings in the demo, as a family's .env would have them: the sample services (inside the demo,
// demo/samples/), the visitor's time zone, a place for the weather.
export function demoEnv(timeZone: string): Record<string, string> {
  return {
    DATA_DIR,
    BACKUP_DIR: DATA_DIR + '/backups',
    TZ: timeZone,
    TITLE: 'The Millers',
    CALDAV_URL: 'https://calendar.demo/',
    CALDAV_USER: 'demo',
    CALDAV_PASSWORD: 'demo',
    CALDAV_CALENDAR: 'Family',
    WEATHER_URL: 'https://weather.demo',
    LATITUDE: '40.7',
    LONGITUDE: '-74.0',
    OPENVERSE_URL: 'https://openverse.demo/v1',
    ICS_FEEDS: JSON.stringify([{ name: 'School', url: 'https://school.demo/school.ics', color: '#9CC9E6' }]),
    IMMICH_URL: 'https://photos.demo',
    IMMICH_API_KEY: PHOTO_KEY,
    IMMICH_ALBUM: ALBUM
  };
}

export type StartOptions = {
  today?: () => string; // (tests) a fixed day; else the visitor's own
  timeZone: string;
  samples: Record<string, DemoApp>;
};
export type DemoBoard = Awaited<ReturnType<typeof startBoard>>;

// The timers a board sets as it starts (its cleanups, tonight's backup…): stopped when the demo starts over, so
// none reaches the old board's closed database
let started: ReturnType<typeof setTimeout>[] = [];
function keepingTimers<T>(start: () => T): T {
  const { setTimeout: once, setInterval: every } = globalThis;
  globalThis.setTimeout = ((...a: Parameters<typeof once>) => started[started.push(once(...a)) - 1]) as typeof once;
  globalThis.setInterval = ((...a: Parameters<typeof every>) => started[started.push(every(...a)) - 1]) as typeof every;
  try {
    return start();
  } finally {
    Object.assign(globalThis, { setTimeout: once, setInterval: every });
  }
}

// none of what a visit made: its timers, databases, files (the board's own files stay)
function wipe(samples: StartOptions['samples']) {
  for (const s of Object.values(samples)) (s as { reset?: () => void }).reset?.();
  for (const t of started) clearTimeout(t);
  started = [];
  closeAll();
  resetFiles(p => !p.startsWith(DATA_DIR + '/'));
  fs.rmSync(DATA_DIR, { recursive: true, force: true });
}

export async function startBoard(opts: StartOptions) {
  wipe(opts.samples); // (a demo always starts new)
  // the board's fetches reach the samples only (safeFetch's, in demo/address.ts, too)
  globalThis.fetch = sampleFetch;
  // one live stream for the whole visit: a screen's stream stays open when the demo starts over
  const live = createLive();
  let parts: Parts = keepingTimers(() => assemble(opts, live, req => parts.who.stillAllowed(req)));
  // a new day where the visitor is: every screen moves to it by itself (server/newday.ts)
  watchDay(() => parts.today(), live.broadcast);
  return {
    get app() {
      return parts.app;
    },
    get db() {
      return parts.db;
    },
    get who() {
      return parts.who;
    },
    today: () => parts.today(),
    // the picture styles unpacked (a real board does it once and keeps them; the demo, each time it starts):
    // the month's pictures are there before a screen asks for them
    unpacked: () => parts.unpacked,
    live,
    broadcast: live.broadcast,
    setupCode: () => String(fs.readFileSync(DATA_DIR + '/setup-code.txt', 'utf8')).trim(),
    // the demo starting over: a new database, none of the files the visit made
    async reset() {
      wipe(opts.samples);
      parts = keepingTimers(() => assemble(opts, live, req => parts.who.stillAllowed(req)));
    }
  };
}

type Live = ReturnType<typeof createLive>;
type Parts = {
  app: Express & DemoApp;
  db: ReturnType<typeof openDatabase>;
  who: ReturnType<typeof access.setup>;
  today: () => string;
  unpacked: Promise<unknown>; // the picture styles, unpacked (server/clipstyles.ts)
};
type Req = Parameters<Parameters<Live['serve']>[1]['stillAllowed']>[0];

function assemble(opts: StartOptions, live: Live, stillAllowed: (req: Req) => boolean): Parts {
  setSamples(opts.samples);
  const ENV = process.env;
  for (const k of Object.keys(ENV)) delete ENV[k];
  Object.assign(ENV, demoEnv(opts.timeZone));
  const db = openDatabase(DATA_DIR);
  const boardSettings = settings.setup({ db, DATA_DIR, importEnv: true, log: { log() {}, error: console.error } });
  const cfg = readConfig(ENV, APP_DIR, DATA_DIR);
  prepareDatabase(db, DATA_DIR);
  migrate(db, { log() {} });
  const kv = makeKv(db);
  const kvGet = kv.get;
  const kvSet = kv.set;
  const real = makeClock({
    timeZone: cfg.timeZone,
    time24: cfg.time24,
    weekStart: cfg.weekStart,
    southern: cfg.lat !== null && cfg.lat < 0
  });
  const clock = opts.today ? { ...real, today: opts.today } : real;
  const broadcast = live.broadcast;

  const demoApp = express();
  const app = demoApp as unknown as Express; // (the board's modules take Express's own type)
  app.use(express.json({ limit: '2mb' }));
  app.set('trust proxy', cfg.trustProxy);
  const ha = null;
  const who = access.setup(app, { db, kv, dataDir: DATA_DIR, env: ENV, title: cfg.title, broadcast, ha });
  const { keyInfo } = backup.setup({
    app,
    db,
    dataDir: DATA_DIR,
    backupDir: cfg.backupDir,
    mediaDir: cfg.backupDir + '/media',
    secretFromEnv: !!ENV.SECRET_KEY,
    today: clock.today,
    audit: who.audit
  });
  app.get('/api/today', (_req, res) => {
    const today = clock.today();
    res.json({ today, ym: today.slice(0, 7), weekStart: cfg.weekStart, time24: cfg.time24 });
  });
  extras.setup({
    app,
    broadcast,
    today: clock.today,
    trashDay: cfg.trashDay,
    kvGet,
    kvSet,
    weather: { lat: cfg.lat, lon: cfg.lon, unit: cfg.tempUnit, timeZone: cfg.timeZone, base: cfg.weatherUrl }
  });
  const holidayList = holidays.setup({ app, country: cfg.holidays, broadcast, today: clock.today, kvGet, kvSet });
  const google = createGoogle(cfg.google, DATA_DIR);
  const calendar = createCalendarSource(cfg.calendar, clock, google, makeCalendarCache(db), ha);
  // (main.ts asks Home Assistant: the demo is never the Home Assistant app)
  app.get('/api/board-settings/ha-calendars', (_req, res) =>
    res.status(404).json({ error: 'Only in the Home Assistant app' })
  );
  registerGoogleRoutes(app, {
    google,
    enabled: cfg.calendar.provider === 'google',
    broadcast,
    calendarChanged: () => calendar.reset()
  });
  const outage = makeOutages({ company: () => null });
  registerCalendarRoutes({
    app,
    source: calendar,
    clock,
    broadcast,
    holidays: holidayList,
    showHolidays: cfg.holidays !== 'none',
    kvGet,
    kvSet,
    outage,
    status: () => {
      const c = cfg.calendar;
      return {
        provider: 'caldav',
        configured: !!(c.user && c.password && c.calendarName),
        calendar: c.calendarName || null,
        problems: Object.fromEntries(calendar.problems)
      };
    }
  });
  const pictures = clipart.setup({ app, kv, cacheDir: DATA_DIR + '/clipart-cache' });
  packs.setup({ app, kv, broadcast, today: clock.today, pictureOk: pictures.pictureOk });
  const months = month.setup({ app, db, kv, broadcast, chalk: clipart.CHALK, pictureOk: pictures.pictureOk });
  art.setup({ app, db, month: months, broadcast });
  const kidName = db.prepare('SELECT name FROM people WHERE id = ? AND kid = 1');
  const stickers = kids.setup({
    app,
    dataDir: DATA_DIR,
    broadcast,
    kidOf: req => who.kidOf(req),
    grownUp: req => who.rankOf(req) >= 3,
    kidName: id => (kidName.get(id) as { name: string } | undefined)?.name || null,
    on: () => boardSettings.get('KIDS_STICKERS') !== 'off',
    today: clock.today
  });
  theme.setup({ app, kv, broadcast });
  decorate.setup({ app, kv, broadcast }); // 🎀 the board decorating itself
  meals.setup({ app, db, broadcast });
  lunch.setup({
    app,
    db,
    kv,
    broadcast,
    today: clock.today,
    dir: cfg.backupDir + '/media/lunch',
    nutrisliceHost: LUNCH_HOST
  });
  hapage.setup({ app, kv, broadcast });
  const jarsOf = jars.setup({ app, db, broadcast });
  chores.setup({
    app,
    reward: jarsOf.reward,
    // ⭐ a routine 7 days in a row: a sticker of their own (shortcut: its name is in English, whatever the
    // board's language; upgrade when a kid's sticker names are translated)
    earned: (p, routine, n) => stickers.award(p, `⭐ ${n} days: ${routine === 'morning' ? 'Morning' : 'Bedtime'}`),
    broadcast,
    weekStart: cfg.weekStart,
    db,
    today: clock.today,
    kidOf: req => who.kidOf(req),
    who: req => who.whoOf(req)
  });
  haTodos.setup({ app, ha, lists: cfg.haTodoLists, broadcast });
  haAlerts.setup({ app, ha, rules: cfg.haAlerts, broadcast });
  reminders.setup({ app, db, clock, broadcast });
  timers.setup({ app, db, broadcast, reward: jarsOf.reward }); // (a practice timer fills a kid's jar)
  books.setup({ app, db, today: () => clock.today(), kidOf: req => who.kidOf(req), broadcast }); // 📚
  chalkNotes.setup({ app, db, broadcast, who: req => who.whoOf(req) });
  const power = screenPower.setup({
    app,
    kv,
    ha,
    deviceOf: req => who.deviceOf(req),
    seal: boardSettings.seal,
    reveal: boardSettings.reveal
  });
  motion.setup({ app, kv, ha, deviceOf: req => who.deviceOf(req), broadcast, wakeNow: power.wakeNow });
  const inPantry = pantry.setup({ app, db, today: clock.today, broadcast });
  const shop = shopping.setup({
    app,
    db,
    store: shopping.boardStore(db),
    ha: false,
    toPantry: inPantry.add,
    broadcast
  });
  packed.setup({ app, db, shop, broadcast });
  duefor.setup({ app, db, today: () => clock.today(), eventsForMonth: calendar.eventsForMonth, broadcast });
  const takingOn = taking.setup({ app, db, userOf: req => who.userOf(req), broadcast });
  // (no messages to phones: the demo is never connected to Home Assistant)
  notify.setup({
    app,
    ha,
    rules: [],
    at: 'off',
    lang: cfg.language,
    zoned: clock.zoned,
    eventsForMonth: calendar.eventsForMonth,
    takers: takingOn.takers,
    people: takingOn.people,
    everyMs: 0
  });
  if (kv.get('monthinboard') === undefined || kv.get('monthinboard') === null)
    kv.set('monthinboard', db.prepare('SELECT 1 FROM users LIMIT 1').get() ? 'off' : 'on');
  favorites.setup({
    app,
    kv,
    broadcast,
    boardLanguage: cfg.language,
    monthIn: () => kv.get('monthinboard') !== 'off',
    whose: req => {
      const u = who.userOf(req);
      if (u) return 'p:' + u.id;
      const d = who.deviceOf(req);
      return d ? 's:' + d.id : null;
    }
  });
  const mediaRoutes = media.setup({
    app,
    db,
    kv,
    mediaDir: cfg.backupDir + '/media',
    allowPrivateLinks: cfg.allowPrivateLinks,
    testRoutes: false
  });
  webclip.setup({
    app,
    cacheDir: DATA_DIR + '/clipart-cache',
    keepImage: mediaRoutes.keepImage,
    api: ENV.OPENVERSE_URL
  });
  const photoChecks = photos.setup({
    app,
    kv,
    broadcast,
    today: clock.today,
    cacheDir: DATA_DIR + '/photo-cache',
    ...cfg.photos
  });
  registerCheck({
    app,
    source: calendar,
    clock,
    calendarSetUp: () => {
      const c = cfg.calendar;
      return !!(c.user && c.password && c.calendarName);
    },
    photos: photoChecks.check,
    outage,
    ha: null
  });
  registerSettingsRoutes(app, {
    settings: boardSettings,
    env: ENV,
    version: VERSION,
    problems: () => Object.fromEntries(calendar.problems),
    proxySeen: who.proxySeen,
    keyInfo,
    audit: who.audit,
    connected: false, // the demo has no Home Assistant
    calendarSwitch: null
  });
  updates.setup({ app, db, dataDir: DATA_DIR, version: VERSION, updater: 'demo', audit: who.audit });
  live.serve(app, { version: () => VERSION, stillAllowed });
  return { app: app as Express & DemoApp, db, who, today: clock.today, unpacked: pictures.styles.unpacking };
}
