/*
===============================================================================
 Family Chalk Planner | Server | main.ts (the start)
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Colby Way, Claude
 Created:   2026-11-06
 Updated:   2026-12-23

 Purpose:
     Family Chalk Planner: a chalkboard-style family wall calendar. This
     file only puts the parts together; each feature is its own module.

     - Events: any CalDAV calendar (iCloud, Nextcloud, Fastmail...) or
       Google, read and write
     - Art, stamps, meals, jars, chores, styles, people and screens:
       SQLite in DATA_DIR
     - Live: Server-Sent Events push every change to every open screen

     Copyright (C) 2026 Joshua D. Miller. Licensed under the GNU AGPL v3
     or later; see LICENSE.

 How it fits:
     Settings come from the admin console (stored in the database); only
     where the board listens and keeps its data come from the environment
     (PORT, BIND, DATA_DIR, BACKUP_DIR). The order below matters: the
     access rules are registered first so they run before every other
     route, and the pages last, after every /api route.

     Command line, for the server's owner:
     node server/chalkboard.js --setting get KEY
     node server/chalkboard.js --setting set KEY [VALUE]
     node server/chalkboard.js --reset-admin      (deploy/reset-admin.sh)

 Routes:
     GET    /api/today

 Used by:
     server/chalkboard.js
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 0.13.0    2026-11-07   joshua    Server and tests are all TypeScript (ES
                        claude    modules).
                        colby
                                  Database migrations; chores, meals and jars
                                  in their own tables.

                                  Reminders, timers, the pantry and the right-
                                  hand column's pages (server).

                                  Google: several calendars at once, read-only
                                  ones, and which calendar a new event goes
                                  in.

                                  ... and 3 more (the board rebuilt in React
                                  and TypeScript)

 0.15.0    2026-11-08   joshua    Favorites get the live updates (a screen's
                        claude    Notes bottom).

 0.15.1    2026-11-10   joshua    The calendar's saved copies.
                        claude

 0.17.0    2026-11-14   joshua    Picture packs and Favorites (server/packs.ts);
                        claude    each screen's menu (in favorites.ts);
                                  "From the web" (server/webclip.ts).

 1.1.0    2026-11-17   joshua    Check connections and the Apple/Google
                        claude    status pages.

 1.1.1    2026-11-18   joshua    A new day: every screen is told, so the wall
                        claude    moves to it without a reload.

 1.2.0    2026-11-21   joshua    The board's language, for favorites.ts's
                        claude    /api/lang.

 1.2.8    2026-11-24   joshua    A limit on requests a minute, counted for
                        claude    each signed-in person, screen and Home
                                  Assistant person.

 1.4.0     2026-11-28   joshua    Finished chores and routines fill the
                        claude    person's jar.

                                  Chalk notes from a phone.

                                  A screen's overnight screen off through Home
                                  Assistant or FreeKiosk.

 1.5.0    2026-12-05   joshua    School lunch (server/lunch/lunch.ts);
                        claude    a restore from the admin console goes in
                                  before the database opens; an upload may
                                  take an hour. The request limit comes from
                                  the settings (only the tests raise it).
                                  🏠 The Home Assistant page's settings.

                                  Where each screen's motion comes from
                                  (server/motion.ts).

                                  The month drawing itself in: on for a new
                                  board, off for one that updates (decided
                                  once).

                                  Kids' stickers (kids.ts).

 1.6.0    2026-12-15   joshua    The family's colors for the calendar's
                        claude    events.

 1.6.0    2026-12-15   joshua    Home Assistant alerts.
                        claude

 1.7.0     2026-12-23   joshua    Home Assistant on a board that isn't its app
                        claude    (an address and token), not only as the app.

 1.7.0     2026-12-23   joshua    The shopping list.
                        claude

 1.7.0     2026-12-23   joshua    Packed lunches; who's taking what.
                        claude

 1.7.0     2026-12-23   joshua    🙋 Home Assistant notifications for who's
                        claude    taking what.

 1.7.0     2026-12-23   joshua    🦷 Due for; a practice timer fills a jar;
                        claude    📚 the reading log; ⭐ stickers earned; 🎀
                                  the board decorating itself.
===============================================================================
*/

import path from 'node:path';
import express from 'express';
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import pkg from '../package.json' with { type: 'json' };
import { openDatabase, prepareDatabase } from './db.ts';
import { migrate } from './migrations.ts';
import { readConfig } from './config.ts';
import * as settings from './settings.ts';
import { makeKv } from './kv.ts';
import { makeClock } from './dates.ts';
import { watchDay } from './newday.ts';
import { createLive } from './live.ts';
import * as access from './access/access.ts';
import * as backup from './backup.ts';
import * as extras from './extras.ts';
import * as holidays from './holidays.ts';
import { createGoogle, registerGoogleRoutes } from './calendar/google.ts';
import { createCalendarSource } from './calendar/source.ts';
import { makeCalendarCache } from './calendar/cache.ts';
import { registerCalendarRoutes } from './calendar/routes.ts';
import * as clipart from './clipart.ts';
import * as packs from './packs.ts';
import * as month from './month.ts';
import * as art from './art.ts';
import * as theme from './theme.ts';
import * as meals from './meals.ts';
import * as lunch from './lunch/lunch.ts';
import * as hapage from './hapage.ts';
import * as jars from './jars.ts';
import * as chores from './chores.ts';
import * as reminders from './reminders.ts';
import * as timers from './timers.ts';
import * as chalkNotes from './chalknotes.ts';
import * as screenPower from './screenpower.ts';
import * as motion from './motion.ts';
import * as pantry from './pantry.ts';
import * as shopping from './shopping.ts';
import * as packed from './packed.ts';
import * as taking from './taking.ts';
import * as media from './media.ts';
import { haConnection } from './homeassistant.ts';
import { pairsWithHa } from './calendar/match.ts';
import { haApp } from './access/ingress.ts';
import * as haTodos from './ha-todos.ts';
import * as haAlerts from './haalerts.ts';
import * as notify from './notify.ts';
import * as duefor from './duefor.ts';
import * as books from './books.ts';
import * as decorate from './decorate.ts';
import * as webclip from './webclip.ts';
import * as photos from './photos/photos.ts';
import * as pages from './pages.ts';
import { registerSettingsRoutes } from './settings-routes.ts';
import * as updates from './updates.ts';
import * as favorites from './favorites.ts';
import * as kids from './kids.ts';
import { makeOutages } from './outages.ts';
import { registerCheck } from './check.ts';
const hostOf = (u: string) => {
  try {
    return new URL(u).hostname;
  } catch {
    return '';
  }
};

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// -------------------- //
// | Where things are | //
// -------------------- //
// The board's folder, its data folder and its version (from package.json,   //
// shown in the admin console and /api/health).                              //
const ENV = process.env;
const APP_DIR = path.join(import.meta.dirname, '..');
const DATA_DIR = ENV.DATA_DIR || path.join(APP_DIR, 'data');
const VERSION = 'v' + pkg.version;

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ----------------------------------------------- //
// | The database and the admin console settings | //
// ----------------------------------------------- //
// What the console saved is put into ENV here, so every module below reads  //
// its settings the same way. Not for the command-line tools, which work on  //
// the stored values themselves.                                             //
// a restore from the admin console, set aside before the restart, goes in first (server/backup.ts)
const restored = backup.applyRestore(DATA_DIR);
const db = openDatabase(DATA_DIR);
// puts what the console saved into ENV (not for the command-line tools below, which work on the stored values)
const boardSettings = settings.setup({
  db,
  DATA_DIR,
  importEnv: !['--setting', '--reset-admin'].some(a => process.argv.includes(a))
});

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// --------------------------- //
// | Command line: --setting | //
// --------------------------- //
// For deploy/setting.sh: read or change one setting without the admin       //
// console (a wrong https address, a proxy).                                 //
if (process.argv[2] === '--setting') {
  const [, , , op, k, v] = process.argv;
  if (op === 'get' && k) {
    console.log(boardSettings.get(k));
    process.exit(0);
  }
  if (op === 'set' && k) {
    const r = boardSettings.save({ [k]: v ?? '' });
    if ('errors' in r) {
      console.error(`${k}: ${r.errors[k]}`);
      process.exit(1);
    }
    console.log(r.changed.length ? `${k} ${v ? 'saved' : 'cleared'} - restart the board to use it` : 'Nothing changed');
    process.exit(0);
  }
  console.error('Usage: --setting get KEY | --setting set KEY [VALUE]   (no VALUE clears it)');
  process.exit(2);
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// -------------------------------------------- //
// | Settings, database updates and the clock | //
// -------------------------------------------- //
// The database is brought up to date (server/migrations.ts) before anything //
// reads it; a database from a newer version stops the board here with a     //
// message. The clock knows the board's time zone.                           //
const cfg = readConfig(ENV, APP_DIR, DATA_DIR);
prepareDatabase(db, DATA_DIR);
try {
  migrate(db);
} catch (e) {
  console.error(`Chalk Planner: ${(e as Error).message}`);
  process.exit(1);
}
const kv = makeKv(db);
const kvGet = kv.get;
const kvSet = kv.set;
const clock = makeClock({
  timeZone: cfg.timeZone,
  time24: cfg.time24,
  weekStart: cfg.weekStart,
  southern: cfg.lat !== null && cfg.lat < 0
});
const live = createLive();
const onCalendar: (() => void)[] = []; // what keeps its own copy of the calendar forgets it on a change (duefor.ts)
const broadcast = (event: string, data: unknown) => {
  if (event === 'calendar') for (const f of onCalendar) f();
  live.broadcast(event, data);
};
// a new day where the board is: every screen moves to it by itself (server/newday.ts)
watchDay(() => clock.today(), broadcast);

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ------------------ //
// | The web server | //
// ------------------ //
const app = express();
app.use(express.json({ limit: '2mb' }));
app.set('trust proxy', cfg.trustProxy);
// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// --------------------- //
// | The request limit | //
// --------------------- //
// A ceiling on requests a minute, so a stuck script or a busy device on the //
// network can't wear the board down. Each signed-in person, paired screen   //
// and Home Assistant person has a count of their own (checked first, so a   //
// made-up cookie can't buy a fresh count); anyone else is counted by        //
// address. Generous: a home's screens stay far below it. Sign-in, pairing   //
// and setup codes keep their own, much tighter limits (server/access/).     //
let limitKeyOf: (req: express.Request) => string | null = () => null; // set once access is ready, below
app.use(
  rateLimit({
    windowMs: 60e3,
    limit: cfg.requestLimit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    keyGenerator: req => limitKeyOf(req) || ipKeyGenerator(req.ip || ''),
    message: { error: 'Too many requests - wait a minute' }
  })
);

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ------------------- //
// | Who may do what | //
// ------------------- //
// Who may do what: paired screens and signed-in people, the admin console   //
// (server/access/). Registered first: its rules run before every other      //
// route.                                                                    //
// The Home Assistant app: Home Assistant's people, calendars and to-do lists, through its Supervisor
// (or, on a board that isn't the app, with the address and token typed in the console)
const ha = haConnection(ENV)?.ha ?? null;
const who = access.setup(app, { db, kv, dataDir: DATA_DIR, env: ENV, title: cfg.title, broadcast, ha });
limitKeyOf = who.limitKeyOf;
if (process.argv.includes('--reset-admin')) {
  // deploy/reset-admin.sh
  const code = who.resetAll();
  if (haApp())
    // the app: Home Assistant's admins are the board's admins, so there's no setup code to use
    console.log('Removed every paired screen. Pair them again from the admin console (in Home Assistant’s sidebar).');
  else {
    console.log(`Removed every person, sign-in and paired screen. New setup code: ${code}`);
    console.log(
      'Open /admin on a tablet or computer, enter the code and create the admin again; then pair the screens.'
    );
  }
  process.exit(0);
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ------------------ //
// | Nightly backup | //
// ------------------ //
// Nightly snapshot of the database (a consistent copy while running), for   //
// restic or OneDrive                                                        //
const { keyInfo } = backup.setup({
  app,
  db,
  dataDir: DATA_DIR,
  backupDir: cfg.backupDir,
  mediaDir: path.join(cfg.backupDir, 'media'),
  secretFromEnv: !!ENV.SECRET_KEY,
  today: clock.today,
  audit: who.audit
});
if (restored)
  who.audit(null, 'backup.restore', {
    target: restored.from,
    detail: `restored; the board before it is ${restored.before}`
  });

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ---------------- //
// | Today's date | //
// ---------------- //
// Today's date: the screens, and the install and update health checks       //
app.get('/api/today', (_req, res) => {
  const today = clock.today();
  // (and how the screens show dates: the first day of the week, 24-hour times)
  res.json({ today, ym: today.slice(0, 7), weekStart: cfg.weekStart, time24: cfg.time24 });
});

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ------------------------------------------- //
// | Weather, trash day and the Notes column | //
// ------------------------------------------- //
// Weather, trash day and notes (top of the Notes column)                    //
extras.setup({
  app,
  broadcast,
  today: clock.today,
  trashDay: cfg.trashDay,
  kvGet,
  kvSet,
  weather: { lat: cfg.lat, lon: cfg.lon, unit: cfg.tempUnit, timeZone: cfg.timeZone, base: cfg.weatherUrl }
});

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ------------ //
// | Holidays | //
// ------------ //
// Holidays: worked out here, shown on the board only, any can be hidden     //
const holidayList = holidays.setup({ app, country: cfg.holidays, broadcast, today: clock.today, kvGet, kvSet });

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ---------------- //
// | The calendar | //
// ---------------- //
// CalDAV (iCloud, Nextcloud...) or Google, plus read-only calendar links.   //
// The status is what the admin console shows (connected, which calendars,   //
// anything wrong).                                                          //
const google = createGoogle(cfg.google, DATA_DIR);
// the last good copy of each calendar's months, for when one can't be reached (server/calendar/cache.ts)
const calendar = createCalendarSource(cfg.calendar, clock, google, makeCalendarCache(db), ha);
// ⚙️ Board → Calendar in the Home Assistant app: the calendars Home Assistant has, to pick from
app.get('/api/board-settings/ha-calendars', async (_req, res) => {
  if (!ha) return res.status(404).json({ error: 'Only in the Home Assistant app' });
  try {
    res.set('Cache-Control', 'no-store').json({ calendars: await calendar.haCalendars() });
  } catch (e) {
    res.status(502).json({ error: 'Home Assistant didn’t answer: ' + (e as Error).message });
  }
});
registerGoogleRoutes(app, {
  google,
  enabled: cfg.calendar.provider === 'google',
  broadcast,
  calendarChanged: () => calendar.reset()
});
// when the calendar fails: does Apple's or Google's status page say why?
const outage = makeOutages({
  company: () =>
    cfg.calendar.provider === 'google'
      ? 'google'
      : cfg.calendar.provider === 'caldav' && /(^|\.)icloud\.com$/i.test(hostOf(cfg.calendar.caldavUrl))
        ? 'apple'
        : null,
  appleUrl: process.env.APPLE_STATUS_URL || undefined, // (tests)
  googleUrl: process.env.GOOGLE_STATUS_URL || undefined
});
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
  people: () => choresOf.people(), // (set up further down: only asked once a month is shown)
  status: () => {
    const c = cfg.calendar;
    if (c.provider === 'google') {
      const st = google.load();
      const main = calendar.googleMain();
      return {
        provider: 'google',
        configured: !!cfg.google.id,
        connected: !!st.refresh,
        calendar: main?.name || st.calendarName || null,
        calendarId: main?.id || st.calendarId || null,
        calendars: calendar.googleCalendars(), // every calendar shown, with its color and whether it's read-only
        problems: Object.fromEntries(calendar.problems),
        problem: st.refresh ? null : st.problem || null,
        paste: !/\/oauth\/google\/callback$/.test(cfg.google.redirect),
        redirect: cfg.google.redirect
      };
    }
    return {
      provider: 'caldav',
      configured: !!(c.user && c.password && c.calendarName),
      calendar: c.calendarName || null,
      problems: Object.fromEntries(calendar.problems)
    };
  }
});

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// -------------------- //
// | The board itself | //
// -------------------- //
// Each month's options, the art and stamps, the board style, meals, jars    //
// and chores.                                                               //
const pictures = clipart.setup({ app, kv, cacheDir: path.join(DATA_DIR, 'clipart-cache') });
packs.setup({ app, kv, broadcast, today: clock.today, pictureOk: pictures.pictureOk });
const months = month.setup({ app, db, kv, broadcast, chalk: clipart.CHALK, pictureOk: pictures.pictureOk });
art.setup({ app, db, month: months, broadcast });
// kids' stickers, in their own file (data/kids-drawings.db)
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
// school lunch: its pictures kept with the uploads, so they ride along with the backups
lunch.setup({
  app,
  db,
  kv,
  broadcast,
  today: clock.today,
  dir: path.join(cfg.backupDir, 'media', 'lunch'),
  ...cfg.lunch
});
// 🏠 the Home Assistant page's settings
hapage.setup({ app, kv, broadcast });
const jarsOf = jars.setup({ app, db, broadcast });
const choresOf = chores.setup({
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
// the Home Assistant app: its to-do lists on the Chores page
haTodos.setup({ app, ha, lists: cfg.haTodoLists, broadcast });
haAlerts.setup({ app, ha, rules: cfg.haAlerts, broadcast });

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ----------------- //
// | Colby's pages | //
// ----------------- //
// Reminders, timers and the pantry (from Colby Way's board).                //
reminders.setup({ app, db, clock, broadcast });
timers.setup({ app, db, broadcast, reward: jarsOf.reward }); // (a practice timer fills a kid's jar)
books.setup({ app, db, today: () => clock.today(), kidOf: req => who.kidOf(req), broadcast }); // 📚
chalkNotes.setup({ app, db, broadcast, who: req => who.whoOf(req) }); // chalk notes from a phone
// a screen's overnight "turn the screen off", through Home Assistant or FreeKiosk
const power = screenPower.setup({
  app,
  kv,
  ha,
  deviceOf: req => who.deviceOf(req),
  seal: boardSettings.seal,
  reveal: boardSettings.reveal
});
// where each screen's motion comes from: Fully Kiosk, a Home Assistant sensor or its camera
motion.setup({
  app,
  kv,
  ha,
  deviceOf: req => who.deviceOf(req),
  broadcast,
  wakeNow: power.wakeNow,
  ...(ENV.HA_RECONNECT_MS ? { reconnectMs: +ENV.HA_RECONNECT_MS } : {})
});
const inPantry = pantry.setup({ app, db, today: clock.today, broadcast });
const haShop = ha && cfg.haShoppingList ? shopping.haStore(ha, cfg.haShoppingList) : null;
const shop = shopping.setup({
  app,
  db,
  store: haShop || shopping.boardStore(db),
  ha: !!haShop,
  toPantry: inPantry.add,
  broadcast
});
packed.setup({ app, db, shop, broadcast });
onCalendar.push(
  duefor.setup({ app, db, today: () => clock.today(), eventsForMonth: calendar.eventsForMonth, broadcast }).forget
); // 🦷
// 🙋 who's taking what, and a message to a grown-up's phone when they're given one (server/notify.ts)
let onGive: (g: notify.Given) => unknown = () => {};
const takingOn = taking.setup({ app, db, userOf: req => who.userOf(req), broadcast, onGive: g => onGive(g) });
onGive = notify.setup({
  app,
  ha,
  rules: cfg.haNotify,
  at: cfg.tomorrowAt,
  lang: cfg.language,
  zoned: clock.zoned,
  eventsForMonth: calendar.eventsForMonth,
  takers: takingOn.takers,
  people: takingOn.people
}).given;

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// -------------------------- //
// | Favorites on the strip | //
// -------------------------- //
// Kept per person when someone is signed in, otherwise per screen.          //
// the month drawing itself in (web/src/lib/monthDrawsIn.ts): on for a new board, off for one that updates to
// 1.5.0 (one that already has people signed up), decided once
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

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ------------------------------------------------- //
// | Uploads, pictures from links, the GIF library | //
// ------------------------------------------------- //
// Kept inside the backup folder, so they ride along with the backups.       //
const mediaRoutes = media.setup({
  app,
  db,
  kv,
  mediaDir: path.join(cfg.backupDir, 'media'), // inside the backup folder, so they ride along with the backups
  allowPrivateLinks: cfg.allowPrivateLinks,
  testRoutes: cfg.testRoutes
});
// Pictures' "From the web": public-domain pictures from Openverse, kept like uploads once placed
webclip.setup({
  app,
  cacheDir: path.join(DATA_DIR, 'clipart-cache'),
  keepImage: mediaRoutes.keepImage,
  ...(cfg.testRoutes && ENV.OPENVERSE_URL ? { api: ENV.OPENVERSE_URL } : {})
});

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ---------- //
// | Photos | //
// ---------- //
// A shared album or Immich: the photos beside the month name and the        //
// overnight slideshow.                                                      //
const photoChecks = photos.setup({
  app,
  kv,
  broadcast,
  today: clock.today,
  cacheDir: path.join(DATA_DIR, 'photo-cache'),
  ...cfg.photos
});
// Check connections (admin console → ⚙️ Board): the calendar, its extras and the photos, now
registerCheck({
  app,
  source: calendar,
  clock,
  calendarSetUp: () => {
    const c = cfg.calendar;
    if (c.provider === 'google') return !!cfg.google.id;
    if (c.provider === 'homeassistant') return c.haCalendars.length > 0;
    return !!(c.user && c.password && c.calendarName);
  },
  photos: photoChecks.check,
  outage,
  ha
});

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// -------------------------------------------- //
// | The pages, the admin console and updates | //
// -------------------------------------------- //
// The pages are served last: first every /api route, then the screens, then //
// any file in public/.                                                      //
const site = pages.setup({
  app,
  publicDir: path.join(APP_DIR, 'public'),
  appDir: APP_DIR,
  serverFile: import.meta.filename,
  title: cfg.title,
  sourceUrl: cfg.sourceUrl,
  version: VERSION,
  broadcast
});
registerSettingsRoutes(app, {
  settings: boardSettings,
  env: ENV,
  version: VERSION,
  problems: () => ({
    ...Object.fromEntries(calendar.problems),
    ...(site.fontsGone.length
      ? {
          Fonts: `not installed (${site.fontsGone.join(', ')}) - screens use plain fonts. On the server run: sudo bash deploy/update.sh`
        }
      : {})
  }),
  proxySeen: who.proxySeen,
  keyInfo,
  audit: who.audit,
  connected: !!ha,
  calendarSwitch: {
    provider: cfg.calendar.provider,
    kv,
    pairs: ha
      ? () => {
          const ym = clock.today().slice(0, 7),
            [y, m] = ym.split('-').map(Number);
          const next = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`;
          return pairsWithHa({
            ha,
            eventsForMonth: calendar.eventsForMonth,
            months: [ym, next],
            main: cfg.calendar.calendarName || 'Calendar',
            others: cfg.calendar.extraCalendars.map(c => c.name),
            zoned: clock.zoned
          });
        }
      : null
  }
});
updates.setup({ app, db, dataDir: DATA_DIR, version: VERSION, updater: ENV.UPDATER, audit: who.audit });
live.serve(app, { version: site.boardVersion, stillAllowed: req => who.stillAllowed(req) });
site.serve(); // last: the pages, then any file in public/

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ------------------- //
// | Start listening | //
// ------------------- //
const server = app.listen(cfg.port, cfg.bind, () =>
  console.log(`Family Chalk Planner on ${cfg.bind}:${cfg.port} (data in ${DATA_DIR})`)
);
// a backup restored from the console can be up to 2 GB: an hour to send it, not Node's 5 minutes
server.requestTimeout = 3600e3;

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
