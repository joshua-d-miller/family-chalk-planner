/*
===============================================================================
 Family Chalk Planner | Server | extras.ts
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Colby Way, Jon Schiavi, Claude
 Created:   2026-11-06
 Updated:   2026-12-23

 Purpose:
     The top of the Notes column: weather (Open-Meteo, no account needed)
     and trash / recycling day, plus which page shows at the bottom of the
     column. Trash day and the Notes choice are set in ⚙️.
       kv 'trash'  { day: 0-6 | null, recycle: { mode: 'same' | 'day' |
           'biweekly' | 'off', day, anchor } }
                   'biweekly' = every other week on recycle.day, counting
                       from anchor (a known pickup date)
       kv 'notes'  { bottom: 'jars' | 'upnext' | 'today' | 'photos' |
           'none', pages: up to 3 of RIGHT_PAGES (the month),
           week?: up to 3 of RIGHT_PAGES (the week; unset: the month's),
           off?: ['month' | 'week'] (the column left off there) }

     And what this family calls each section ("School lunch" in place of
     "Meal Plan"). The board's, not each screen's: a section is the same
     thing on the board, in the Notes column, under the week and in the
     lists that pick them. A section nobody renamed keeps its built-in
     name, which still follows the board's language.
       kv 'sectionnames'  { 'meals': 'School lunch', ... }
           (the keys are shared/spaces.ts's SECTIONS; a name is at most
           NAME_MAX characters, one line, and never translated)

 Routes:
     GET    /api/extras
     POST   /api/trash
     POST   /api/notes
     POST   /api/right-pages
     POST   /api/section-names
     GET    /api/monthnotes
     POST   /api/monthnotes

 Used by:
     server/main.ts
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 0.13.0    2026-11-07   joshua    Live updates, nightly backup and the Notes
                        claude    extras in their own TypeScript modules.
                        colby
                                  Reminders, timers, the pantry and the right-
                                  hand column's pages (server).

 1.2.1    2026-11-22   joshua    The month and the week each have their
                        claude    own pages, and either can leave the column
                                  off.

 1.2.4    2026-11-22   joshua    /api/extras: notes.weekSet, whether the
                        claude    week's own pages were picked.

 1.4.3    2026-12-01   joshua    The weather: the last good forecast when
                        claude    Open-Meteo can't be reached, why it couldn't
                                  in the log (once), and a new forecast every
                                  10 minutes (a minute after one failed), sent
                                  to the screens. A wall only asked when it
                                  loaded, so a forecast that failed then left
                                  Notes without the weather. One request to
                                  Open-Meteo at a time, and a pause after one
                                  fails (1 minute, doubling up to 10): every
                                  screen asking again kept a busy Open-Meteo
                                  turning the home away.

 1.6.0    2026-12-04   jon       What this family calls each section, kept for
                        joshua    the whole board (kv 'sectionnames'), on
                        claude    /api/extras and saved by /api/section-names.

 1.6.0    2026-12-15   joshua    📝 This month's notes (/api/monthnotes), a
                        claude    page for the Notes column.

 1.6.0    2026-12-15   joshua    Keys a screen sends are checked against the
                        claude    board's own (CodeQL).

 1.7.0     2026-12-23   joshua    🛒 The shopping list page and 😄 the joke
                        claude    of the day, in the Notes column.
===============================================================================
*/

import type { Express } from 'express';
import { addDays, isDate } from './dates.ts';
import { cleanNames, SECTIONS } from '../shared/spaces.ts';
import type { SectionNames } from '../shared/spaces.ts';

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ----------------------------------- //
// | Types and the right-hand column | //
// ----------------------------------- //
type WeatherKind = 'sun' | 'partly' | 'cloud' | 'fog' | 'rain' | 'snow' | 'storm';
type RecycleMode = 'same' | 'day' | 'biweekly' | 'off';
interface TrashCfg {
  day: number | null;
  recycle: { mode: RecycleMode; day?: number; anchor?: string };
}
const VIEWS: NotesView[] = ['month', 'week'];
const NOTES_BOTTOM = ['jars', 'upnext', 'today', 'photos', 'none'];
export const RIGHT_PAGES = [
  'info',
  'reminders',
  'meals',
  'jars',
  'chores',
  'upnext',
  'today',
  'photos',
  'timers',
  'pantry',
  'shopping',
  'monthnotes',
  'joke'
];
type NotesView = 'month' | 'week';
interface NotesCfg {
  bottom: string;
  pages: string[]; // the month's
  week: string[]; // the week's
  weekSet: boolean; // the week's own were picked (not the month's, shown because it never was)
  on: { month: boolean; week: boolean }; // whether the column shows there
}
interface NotesKept {
  bottom: string;
  pages: string[];
  week?: string[];
  off?: NotesView[];
}
export function rightPages(list: unknown, bottom: string): string[] {
  if (Array.isArray(list)) {
    const out: string[] = [];
    for (const p of list) if (RIGHT_PAGES.includes(p) && !out.includes(p) && out.length < 3) out.push(p);
    return out;
  }
  return bottom === 'none' ? ['info', 'meals'] : ['info', 'meals', bottom];
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// --------------- //
// | The weather | //
// --------------- //
// The parts of Open-Meteo's forecast the board uses                         //
interface Forecast {
  current: { temperature_2m: number; weather_code: number };
  daily: {
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_probability_max: number[];
    weather_code: number[];
  };
}
const DOW = ['Sun', 'Mon', 'Tues', 'Wed', 'Thurs', 'Fri', 'Sat'];

function weatherKind(code: number): WeatherKind {
  if (code === 0) return 'sun';
  if (code <= 2) return 'partly';
  if (code === 3) return 'cloud';
  if (code === 45 || code === 48) return 'fog';
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if (code >= 95) return 'storm';
  return 'cloud';
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ---------------------------- //
// | Trash and recycling days | //
// ---------------------------- //
// Day numbers, so "every other week" works across months and years          //
const dayNum = (ds: string) => Date.UTC(+ds.slice(0, 4), +ds.slice(5, 7) - 1, +ds.slice(8, 10)) / 864e5;
const weekday = (ds: string) => new Date(dayNum(ds) * 864e5).getUTCDay();

// What goes out on this date
function binsOn(cfg: TrashCfg, ds: string): ('trash' | 'recycle')[] {
  const dow = weekday(ds);
  const r = cfg.recycle || { mode: 'same' };
  const out: ('trash' | 'recycle')[] = [];
  if (cfg.day === dow) out.push('trash');
  const everyOther =
    r.mode === 'biweekly' && r.day === dow && r.anchor && ((((dayNum(ds) - dayNum(r.anchor)) / 7) % 2) + 2) % 2 === 0;
  if ((r.mode === 'same' && cfg.day === dow) || (r.mode === 'day' && r.day === dow) || everyOther) out.push('recycle');
  return out;
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ------------------------ //
// | What the routes need | //
// ------------------------ //
export interface ExtrasDeps {
  app: Express;
  kvGet: (key: string) => unknown;
  kvSet: (key: string, value: unknown) => void;
  broadcast: (event: string, data: unknown) => void;
  today: () => string;
  weather: { lat: number | null; lon: number | null; unit: 'fahrenheit' | 'celsius'; timeZone: string; base: string };
  trashDay: number | null; // the starting value, until it's set in ⚙️
  weatherEvery?: number; // how often a forecast that's due is fetched (ms; the tests' is short)
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// -------------- //
// | The routes | //
// -------------- //
export function setup({
  app,
  kvGet,
  kvSet,
  broadcast,
  today,
  weather: w,
  trashDay,
  weatherEvery = 60_000
}: ExtrasDeps) {
  let weatherCache: unknown = null;
  let weatherAt = 0;
  // ---------------- //
  // | The forecast | //
  // ---------------- //
  // Open-Meteo (no account needed), kept for 10 minutes; the last good one  //
  // is shown if it can't be reached. One request at a time, however many   //
  // screens ask, and after one fails none for a while (a minute, then       //
  // twice as long each time, up to 10): Open-Meteo turns away a home that   //
  // keeps asking while it's busy.                                           //
  let asking: Promise<unknown> | null = null;
  let pause = 0; // after a failure: how long until the next try (ms)
  let nextTry = 0;
  let lastError: Error | null = null;
  async function weather() {
    if (w.lat === null || w.lon === null) return null;
    if (weatherCache && Date.now() - weatherAt < 10 * 60 * 1000) return weatherCache; // fresh enough to catch rain starting
    if (Date.now() < nextTry && lastError) throw lastError; // (not yet: it failed a moment ago)
    asking ??= ask()
      .then(
        wx => ((pause = 0), (lastError = null), wx),
        (e: Error) => {
          pause = Math.min(10 * 60 * 1000, pause ? pause * 2 : weatherEvery);
          nextTry = Date.now() + pause;
          lastError = e;
          throw e;
        }
      )
      .finally(() => (asking = null));
    return asking;
  }
  async function ask() {
    const url =
      `${w.base}/v1/forecast?latitude=${w.lat}&longitude=${w.lon}` +
      '&current=temperature_2m,weather_code' +
      '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max' +
      `&temperature_unit=${w.unit}&timezone=${encodeURIComponent(w.timeZone)}&forecast_days=2`;
    const r = await fetch(url, { signal: AbortSignal.timeout(8000) });
    const j = (await r.json().catch(() => ({}))) as Forecast & { reason?: string };
    if (!r.ok || !j.current || !j.daily)
      throw new Error(`Open-Meteo answered ${r.status}${j.reason ? ': ' + j.reason : ''}`);
    const d = j.daily;
    weatherCache = {
      now: { temp: Math.round(j.current.temperature_2m), kind: weatherKind(j.current.weather_code) },
      today: {
        hi: Math.round(d.temperature_2m_max[0]),
        lo: Math.round(d.temperature_2m_min[0]),
        rain: d.precipitation_probability_max[0]
      },
      tomorrow: {
        hi: Math.round(d.temperature_2m_max[1]),
        lo: Math.round(d.temperature_2m_min[1]),
        rain: d.precipitation_probability_max[1],
        kind: weatherKind(d.weather_code[1])
      }
    };
    weatherAt = Date.now();
    return weatherCache;
  }
  // The forecast, or the last good one when it can't be had (none yet after a restart); why, in the log once
  let failing = false;
  async function forecast() {
    try {
      const wx = await weather();
      if (failing) console.log('Chalk Planner: the weather is back.');
      failing = false;
      return wx;
    } catch (e) {
      const c = (e as { cause?: { code?: string; message?: string } }).cause;
      if (!failing)
        console.warn(
          `Chalk Planner: couldn't get the weather from ${w.base}: ${(e as Error).message}${c ? ` (${c.code || c.message})` : ''}`
        );
      failing = true;
      return weatherCache;
    }
  }
  // A wall only asks when it loads: a new forecast (every 10 minutes, or after a failure once the pause is over)
  // is sent to it
  const every = setInterval(async () => {
    const before = weatherCache;
    await forecast();
    if (weatherCache !== before) broadcast('extras', {});
  }, weatherEvery);
  every.unref?.(); // (never keeps the server running by itself)

  const trashCfg = () => (kvGet('trash') as TrashCfg | null) || { day: trashDay, recycle: { mode: 'same' } };
  // ------------------------- //
  // | The right-hand column | //
  // ------------------------- //
  // The right-hand column: up to 3 mini pages (from Colby Way's board).     //
  // Boards from before keep what they showed: the weather and trash, the    //
  // meals, then the bottom they had picked.                                 //
  // The month and the week each have their own pages (a week that was     //
  // never set shows the month's), and either can leave the column off.    //
  function kept(): NotesKept {
    const raw = (kvGet('notes') as Partial<NotesKept> | null) || {};
    const bottom = NOTES_BOTTOM.includes(raw.bottom as string) ? (raw.bottom as string) : 'jars';
    const out: NotesKept = { bottom, pages: rightPages(raw.pages, bottom) };
    if (Array.isArray(raw.week)) out.week = rightPages(raw.week, bottom);
    const off = Array.isArray(raw.off) ? VIEWS.filter(v => raw.off!.includes(v)) : [];
    if (off.length) out.off = off;
    return out;
  }
  function notesCfg(): NotesCfg {
    const k = kept();
    const off = k.off || [];
    return {
      bottom: k.bottom,
      pages: k.pages,
      week: k.week || k.pages,
      weekSet: !!k.week,
      on: { month: !off.includes('month'), week: !off.includes('week') }
    };
  }
  function saveNotes(body: Record<string, unknown>) {
    const cur = kept();
    const view: NotesView = body.view === 'week' ? 'week' : 'month';
    const bottom = NOTES_BOTTOM.includes(body.bottom as string) ? (body.bottom as string) : cur.bottom;
    const next: NotesKept = { ...cur, bottom };
    if (Array.isArray(body.pages)) {
      if (view === 'week') next.week = rightPages(body.pages, bottom);
      else next.pages = rightPages(body.pages, bottom);
    } else if ('bottom' in body) next.pages = rightPages(null, bottom); // sending only a bottom (the current board) changes the last page
    if (typeof body.on === 'boolean') {
      const off = (cur.off || []).filter(v => v !== view);
      if (!body.on) off.push(view);
      if (off.length) next.off = VIEWS.filter(v => off.includes(v));
      else delete next.off;
    }
    kvSet('notes', next);
    broadcast('extras', {});
    return notesCfg();
  }

  // ---------------------- //
  // | Trash day settings | //
  // ---------------------- //
  function cleanTrash(b: Record<string, unknown>): TrashCfg {
    const day = (v: unknown) =>
      v !== '' && v !== null && Number.isInteger(Number(v)) && Number(v) >= 0 && Number(v) <= 6 ? Number(v) : null;
    const r = (b.recycle || {}) as Record<string, unknown>;
    const mode = (['same', 'day', 'biweekly', 'off'].includes(r.mode as string) ? r.mode : 'same') as RecycleMode;
    const out: TrashCfg = { day: day(b.day), recycle: { mode } };
    if (mode === 'day' || mode === 'biweekly') out.recycle.day = day(r.day) ?? out.day ?? 0;
    if (mode === 'biweekly') out.recycle.anchor = isDate(r.anchor) ? r.anchor : today();
    return out;
  }

  // ------------------- //
  // | The next pickup | //
  // ------------------- //
  // The next pickup, as the Notes column says it                            //
  function trash() {
    const cfg = trashCfg();
    const r = cfg.recycle || { mode: 'same' };
    if (cfg.day === null && (r.mode === 'same' || r.mode === 'off')) return null;
    const from = today();
    const next = (kind: 'trash' | 'recycle') => {
      for (let i = 0; i < 21; i++) {
        const ds = addDays(from, i);
        if (binsOn(cfg, ds).includes(kind)) return { i, ds };
      }
      return null;
    };
    const when = (n: { i: number; ds: string }) =>
      n.i === 0 ? 'today' : n.i === 1 ? 'tomorrow' : `${DOW[weekday(n.ds)]} · in ${n.i} days`;
    const label = (n: { i: number; ds: string }, bins: string) =>
      n.i === 0 ? 'Pickup today' : n.i === 1 ? `Tomorrow - ${bins} out tonight` : when(n);
    const t = cfg.day === null ? null : next('trash');
    const rc = r.mode === 'off' ? null : next('recycle');
    if (t && (r.mode === 'same' || (rc && rc.ds === t.ds)))
      // both go out together next time
      return {
        title: r.mode === 'off' ? 'Trash' : 'Trash & recycling',
        days: t.i,
        label: label(t, 'cans'),
        sub: null,
        cfg
      };
    if (t && !rc) return { title: 'Trash', days: t.i, label: label(t, 'cans'), sub: null, cfg };
    if (!t && rc) return { title: 'Recycling', days: rc.i, label: label(rc, 'bin'), sub: null, cfg };
    if (!t || !rc) return null;
    // different days: trash big, recycling below
    return { title: 'Trash', days: t.i, label: label(t, 'cans'), sub: `♻️ Recycling ${when(rc)}`, cfg };
  }

  // ------------------------------------ //
  // | What this family calls a section | //
  // ------------------------------------ //
  // "School lunch" in place of "Meal Plan". One name per section, the       //
  // board's and not each screen's, because a section is the same thing      //
  // wherever it shows: on the board, in the Notes column, under the week    //
  // and in the lists that pick them. A section nobody renamed keeps its     //
  // built-in name, which still follows the board's language.                //
  const sectionNames = (): SectionNames => (kvGet('sectionnames') as SectionNames | null) || {};
  function saveSectionNames(body: unknown) {
    const given = cleanNames(body);
    if (!given) return null;
    // only the sections sent are changed, so one card can save one name; an empty
    // name (or the built-in one typed back in) drops it and the built-in returns
    const next = { ...sectionNames() };
    for (const k of Object.keys(SECTIONS)) {
      if (!Object.hasOwn(body as object, k)) continue;
      if (given[k]) next[k] = given[k];
      else delete next[k];
    }
    kvSet('sectionnames', next);
    broadcast('extras', {});
    return next;
  }

  // ---------------------- //
  // | Everything at once | //
  // ---------------------- //
  app.get('/api/extras', async (_req, res) => {
    const wx = await forecast(); // (the board still works without weather)
    const cfg = trashCfg();
    res.json({
      weather: wx,
      trash: trash(),
      trashDay: cfg.day,
      bins: cfg,
      notes: notesCfg(),
      names: sectionNames()
    });
  });
  app.post('/api/trash', (req, res) => {
    const cfg = cleanTrash(req.body || {});
    kvSet('trash', cfg);
    broadcast('extras', {});
    res.json(trash() || { cfg });
  });
  // ----------------------- //
  // | This month's notes | //
  // ----------------------- //
  // A planner's "this month" box: short lines that belong to a month ("Book //
  // Nora's checkup", "Field trip money due") and stay with it once it's     //
  // over. kv 'monthnotes' { 'YYYY-MM': string[] }: the newest 24 months,    //
  // up to 12 lines of 80 characters each.                                   //
  const monthNotes = () => (kvGet('monthnotes') as Record<string, string[]> | null) || {};
  app.get('/api/monthnotes', (req, res) => {
    const ym = String(req.query.ym || '');
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(ym)) return res.status(400).json({ error: 'bad month' });
    res.json({ ym, lines: monthNotes()[ym] || [] });
  });
  app.post('/api/monthnotes', (req, res) => {
    const { ym, lines } = (req.body || {}) as { ym?: unknown; lines?: unknown };
    if (typeof ym !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(ym) || !Array.isArray(lines))
      return res.status(400).json({ error: 'bad note' });
    const clean = lines
      .map(l =>
        String(l ?? '')
          .replace(/[\r\n<>]/g, ' ')
          .trim()
          .slice(0, 80)
      )
      .filter(Boolean)
      .slice(0, 12);
    const all = { ...monthNotes(), [ym]: clean };
    if (!clean.length) delete all[ym];
    const keep = Object.keys(all).sort().slice(-24);
    kvSet('monthnotes', Object.fromEntries(keep.map(k => [k, all[k]])));
    broadcast('monthnotes', { ym });
    res.json({ ym, lines: clean });
  });
  app.post('/api/notes', (req, res) => res.json(saveNotes(req.body || {})));
  app.post('/api/right-pages', (req, res) => res.json(saveNotes(req.body || {})));
  app.post('/api/section-names', (req, res) => {
    const names = saveSectionNames(req.body || {});
    if (!names) return res.status(400).json({ error: 'That name is for a section the board doesn’t have' });
    res.json({ names });
  });
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
