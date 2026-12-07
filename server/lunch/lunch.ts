/*
===============================================================================
 Family Chalk Planner | Server | lunch/lunch.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-05
 Updated:   2026-12-07

 Purpose:
     School lunch: the menus (one for each school, each for some of the
     people) and their days. A menu is a Google Drive PDF pasted each month
     (its picture is kept and read once, OCR) or a Nutrislice menu (read a
     week at a time, at most once a day each). A day is only kept when its
     heading was read and it has words under it: never a guessed lunch.
     Menus are kept in kv (lunch, with the board's own choice of menus to
     show); their days in the lunch_days table; their pictures in the
     media folder's lunch folder (so they ride along with the backups).

 Routes:
     GET    /api/lunch
     POST   /api/lunch
     POST   /api/lunch/pdf
     GET    /api/lunch/days?ym=YYYY-MM
     GET    /api/lunch/picture/:menu/:ym

 Used by:
     server/main.ts
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0    2026-12-05   joshua    New file.
                        claude

                                  Tidied what GitHub code scanning flagged.
===============================================================================
*/

import crypto from 'node:crypto';
import fs from 'node:fs';
import type { Express } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import type { Kv } from '../kv.ts';
import { safeFetch } from '../address.ts';
import { remade } from '../images.ts';
import { inside, readIfThere, writeWhole } from '../files.ts';
import { PALETTE } from '../calendar/google.ts';
import { picturesInPdf } from './pdf.ts';
import { readMenu } from './ocr.ts';
import type { MenuDay } from './layout.ts';
import { nutrisliceLink, nutrisliceWeek, daysFromNutrislice } from './nutrislice.ts';
import { oneLine } from '../access/http.ts';

type Month = { ym: string; state: 'reading' | 'ok' | 'problem'; problem?: string; picture?: string };
type Menu = {
  id: string;
  name: string;
  color: string;
  people: string[];
  kind: 'pdf' | 'nutrislice';
  link?: string;
  months: Month[];
};
type Saved = { menus: Menu[]; show: string[] | null };

const MAX_MENUS = 8;
const MAX_PDF = 25 * 1024 * 1024;
const KEEP_MONTHS = 12;
const isId = (v: unknown): v is string => typeof v === 'string' && /^[a-z0-9]{1,16}$/.test(v);
const isYm = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(v);
const NOT_A_LINK = 'That isn’t a Google Drive or Nutrislice menu link';
const PROBLEM = {
  notShared: 'That link isn’t shared with “Anyone with the link”',
  notPdf: 'That file isn’t a PDF',
  tooBig: 'That PDF is bigger than 25 MB',
  noPicture: 'That PDF has no picture of a menu in it',
  noDays: 'No days could be read in that menu',
  noAnswer: 'Google Drive didn’t answer',
  restarted: 'The board restarted while reading it: read it again',
  nutrislice: 'Nutrislice didn’t answer'
};

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// --------------------- //
// | A Google Drive link | //
// --------------------- //
// The file's id from drive.google.com/file/d/<id>, open?id=<id> or          //
// uc?id=<id>; the board builds the download address itself, so a link       //
// never leads anywhere else.                                                //
export function driveId(link: string): string | null {
  let u: URL;
  try {
    u = new URL(link);
  } catch {
    return null;
  }
  if (u.protocol !== 'https:' || u.hostname !== 'drive.google.com' || u.username || u.password || u.port) return null;
  const id =
    /^\/file\/d\/([^/]+)/.exec(u.pathname)?.[1] ??
    (u.pathname === '/open' || u.pathname === '/uc' ? u.searchParams.get('id') : null);
  return id && /^[\w-]{20,100}$/.test(id) ? id : null;
}

// a fetched file, or null once it's bigger than max (never all of it read)
async function upTo(r: Response, max: number): Promise<Buffer | null> {
  if (Number(r.headers.get('content-length')) > max) {
    await r.body?.cancel();
    return null;
  }
  const parts: Buffer[] = [];
  let n = 0;
  for await (const part of r.body as unknown as AsyncIterable<Uint8Array>) {
    n += part.length;
    if (n > max) return null; // (leaving the loop ends the download)
    parts.push(Buffer.from(part));
  }
  return Buffer.concat(parts);
}

// the month most of a menu's days are in (a menu's first row can start in the month before)
const monthOf = (days: MenuDay[]) => {
  const count = new Map<string, number>();
  for (const d of days) count.set(d.date.slice(0, 7), (count.get(d.date.slice(0, 7)) || 0) + 1);
  return [...count].sort((a, b) => b[1] - a[1])[0]?.[0] || '';
};
const addDays = (date: string, n: number) =>
  new Date(Date.parse(date + 'T12:00:00Z') + n * 86400e3).toISOString().slice(0, 10);
const monthsBefore = (ym: string, n: number) => {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 - n, 1));
  return d.toISOString().slice(0, 7);
};

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// -------------- //
// | The routes | //
// -------------- //
export function setup({
  app,
  db,
  kv,
  broadcast,
  today,
  dir,
  driveHost = 'https://drive.google.com',
  nutrisliceHost
}: {
  app: Express;
  db: DatabaseSync;
  kv: Kv;
  broadcast: (event: string, data: unknown) => void;
  today: () => string;
  dir: string; // where the pictures are kept
  driveHost?: string; // stand-ins, for the tests
  nutrisliceHost?: string;
}) {
  const q = {
    month: db.prepare("SELECT menu, date, entrees, box FROM lunch_days WHERE date LIKE ? || '-%' ORDER BY date, menu"),
    put: db.prepare('INSERT OR REPLACE INTO lunch_days (menu, date, entrees, box) VALUES (?, ?, ?, ?)'),
    dropMonth: db.prepare("DELETE FROM lunch_days WHERE menu = ? AND date LIKE ? || '-%'"),
    dropWeek: db.prepare('DELETE FROM lunch_days WHERE menu = ? AND date >= ? AND date <= ?'),
    dropMenu: db.prepare('DELETE FROM lunch_days WHERE menu = ?'),
    dropOld: db.prepare('DELETE FROM lunch_days WHERE date < ?')
  };
  const load = (): Saved => ({ menus: [], show: null, ...(kv.get<Saved>('lunch') || {}) });
  const save = (s: Saved) => {
    kv.set('lunch', s);
    broadcast('lunch', {});
    return s;
  };
  // a change to one menu (read again, as it is now: it may have changed, or gone, while a menu was read)
  const change = (id: string, fn: (m: Menu) => void) => {
    const s = load();
    const m = s.menus.find(x => x.id === id);
    if (!m) return false;
    fn(m);
    save(s);
    return true;
  };
  const pictureFile = (id: string, ym: string) => inside(dir, `${id}-${ym || 'latest'}.jpg`);
  const pictureUrl = (id: string, ym: string) => `/api/lunch/picture/${id}/${ym || 'latest'}`;
  const dropPicture = (id: string, ym: string) => {
    const f = pictureFile(id, ym);
    if (f) fs.rmSync(f, { force: true });
  };
  const putDays = (id: string, days: MenuDay[]) => {
    for (const d of days) q.put.run(id, d.date, JSON.stringify(d.entrees), JSON.stringify(d.box));
  };

  // ------------------------------ //
  // | No more than 12 months kept | //
  // ------------------------------ //
  function tidy() {
    const oldest = monthsBefore(today().slice(0, 7), KEEP_MONTHS);
    q.dropOld.run(oldest + '-01');
    const s = load();
    let changed = false;
    for (const m of s.menus)
      m.months = m.months.filter(x => {
        if (!x.ym || x.ym >= oldest) return true;
        dropPicture(m.id, x.ym);
        changed = true;
        return false;
      });
    if (changed) save(s);
  }

  // a menu that was being read as the board stopped (an update, a restart) says so, rather than "reading" for good
  {
    const s = load();
    const left = s.menus.filter(m => m.months.some(x => x.state === 'reading'));
    for (const m of left)
      m.months = m.months.map(x =>
        x.state === 'reading' ? { ym: '', state: 'problem', problem: PROBLEM.restarted } : x
      );
    if (left.length) kv.set('lunch', s);
  }

  app.get('/api/lunch', (_req, res) => res.json(load()));

  // ------------------ //
  // | The menus list | //
  // ------------------ //
  app.post('/api/lunch', (req, res) => {
    const body = req.body || {};
    const sent = body.menus;
    const before = load();
    const show = body.show === undefined ? before.show : body.show;
    if (!(show === null || (Array.isArray(show) && show.length <= MAX_MENUS && show.every(isId))))
      return res.status(400).json({ error: 'Pick up to 8 menus' });
    if (sent === undefined) return res.json(save({ ...before, show })); // only the board's choice of menus
    if (!Array.isArray(sent)) return res.status(400).json({ error: 'bad list' });
    if (sent.length > MAX_MENUS) return res.status(400).json({ error: `At most ${MAX_MENUS} menus` });
    const people = new Set((db.prepare('SELECT id FROM people').all() as { id: string }[]).map(p => p.id));
    const menus: Menu[] = [];
    for (const raw of sent) {
      const it = (raw || {}) as Record<string, unknown>;
      const name = String(it.name || '').trim();
      if (!name || name.length > 40) return res.status(400).json({ error: 'A menu needs a name of up to 40 letters' });
      if (!PALETTE.includes(String(it.color))) return res.status(400).json({ error: 'Pick one of the colors' });
      const who = Array.isArray(it.people) ? it.people : [];
      if (!who.every(p => typeof p === 'string' && people.has(p)))
        return res.status(400).json({ error: 'Pick people from the list' });
      if (it.kind !== 'pdf' && it.kind !== 'nutrislice') return res.status(400).json({ error: NOT_A_LINK });
      const old = isId(it.id) ? before.menus.find(m => m.id === it.id) : undefined;
      let link = old?.kind === it.kind ? old.link : undefined; // a PDF's link is set when it's pasted (/api/lunch/pdf)
      if (it.kind === 'nutrislice') {
        link = String(it.link || '').trim();
        if (!nutrisliceLink(link)) return res.status(400).json({ error: NOT_A_LINK });
      }
      menus.push({
        id: old?.id || 'l' + crypto.randomBytes(5).toString('hex'),
        name,
        color: String(it.color),
        people: [...new Set(who as string[])],
        kind: it.kind,
        ...(link ? { link } : {}),
        months: old && old.kind === it.kind && old.link === link ? old.months : []
      });
    }
    // a removed menu (or one whose link changed) takes its days and pictures with it
    for (const old of before.menus) {
      const now = menus.find(m => m.id === old.id);
      if (now && now.months === old.months) continue;
      q.dropMenu.run(old.id);
      for (const x of old.months) dropPicture(old.id, x.ym);
      dropPicture(old.id, '');
      for (const k of weeks.keys()) if (k.startsWith(old.id + ':')) weeks.delete(k);
    }
    // every screen's choice keeps only menus still there; none left of what was picked: all of them again
    const kept = show && (show as string[]).filter((id: string) => menus.some(m => m.id === id));
    res.json(save({ menus, show: kept && (kept.length || !show!.length ? kept : null) }));
  });

  // ------------------- //
  // | A pasted PDF menu | //
  // ------------------- //
  // Answers at once (202): the menu says "reading", then the month it's   //
  // for, or what's wrong, in plain words.                                 //
  app.post('/api/lunch/pdf', (req, res) => {
    const { id, link } = req.body || {};
    const file = driveId(String(link || ''));
    if (!file) return res.status(400).json({ error: NOT_A_LINK });
    const m = load().menus.find(x => x.id === id);
    if (!m) return res.status(404).json({ error: 'That menu isn’t on the board' });
    if (m.kind !== 'pdf') return res.status(400).json({ error: NOT_A_LINK });
    change(m.id, x => {
      x.link = String(link);
      x.months = [{ ym: '', state: 'reading' }, ...x.months.filter(y => y.ym)];
    });
    res.status(202).json({ reading: true });
    readPdf(m.id, file, String(link)).catch(e => {
      console.warn('Chalkboard: a lunch menu couldn’t be read:', oneLine((e as Error).message));
      // (only while it's still the menu's own link: a newer paste's result stays)
      if (load().menus.some(x => x.id === m.id && x.kind === 'pdf' && x.link === String(link)))
        done(m.id, { ym: '', state: 'problem', problem: PROBLEM.noAnswer });
    });
  });
  // the result of a paste, first in the menu's months (one entry a month)
  const done = (id: string, month: Month) =>
    change(id, m => {
      if (!(month.ym === '' && month.picture)) dropPicture(id, ''); // (the last unread paste's picture, if any)
      m.months = [month, ...m.months.filter(y => y.ym && y.ym !== month.ym)];
    });

  async function readPdf(id: string, file: string, link: string) {
    // still the menu's own link? (it may have been pasted again, changed or removed while this one was read)
    const current = () => load().menus.some(m => m.id === id && m.kind === 'pdf' && m.link === link);
    const fail = (problem: string) => current() && done(id, { ym: '', state: 'problem', problem });
    const r = await safeFetch(`${driveHost}/uc?export=download&id=${encodeURIComponent(file)}`, {
      signal: AbortSignal.timeout(120e3)
    });
    // Drive answers a file that isn't shared with a sign-in page (or a "not found")
    if (r.status === 401 || r.status === 403 || r.status === 404) return fail(PROBLEM.notShared);
    if (!r.ok) return fail(PROBLEM.noAnswer);
    const pdf = await upTo(r, MAX_PDF);
    if (!pdf) return fail(PROBLEM.tooBig);
    if (pdf.subarray(0, 4).toString('latin1') !== '%PDF')
      return fail(/^\s*</.test(pdf.subarray(0, 200).toString('latin1')) ? PROBLEM.notShared : PROBLEM.notPdf);
    const biggest = picturesInPdf(pdf).sort((a, b) => b.length - a.length)[0];
    const pic = biggest && (await remade(biggest, 'jpg'));
    if (!pic) return fail(PROBLEM.noPicture);
    const days = await readMenu(pic.buf, today());
    const ym = monthOf(days);
    const keep = pictureFile(id, ym);
    if (!keep || !current()) return;
    fs.mkdirSync(dir, { recursive: true });
    writeWhole(keep, pic.buf);
    if (!ym) return done(id, { ym, state: 'problem', problem: PROBLEM.noDays, picture: pictureUrl(id, ym) });
    dropPicture(id, '');
    // only this month's days are replaced (a day from the month before, in the first row, is that month's own menu's)
    db.exec('BEGIN IMMEDIATE');
    try {
      q.dropMonth.run(id, ym);
      putDays(
        id,
        days.filter(d => d.date.startsWith(ym))
      );
      db.exec('COMMIT');
    } catch (e) {
      db.exec('ROLLBACK');
      throw e;
    }
    done(id, { ym, state: 'ok', picture: pictureUrl(id, ym) });
    tidy();
  }

  // --------------------- //
  // | Nutrislice's weeks | //
  // --------------------- //
  // The weeks of a month a screen asks for, each read at most once a day  //
  // (when it was last read, or is being read now); a week that can't be  //
  // read keeps the days it had.                                          //
  const weeks = new Map<string, number>();
  async function readWeeks(m: Menu, ym: string) {
    const n = nutrisliceLink(m.link || '');
    if (!n) return;
    const first = ym + '-01';
    const last = addDays(monthsBefore(ym, -1) + '-01', -1);
    let monday = addDays(first, -((new Date(first + 'T12:00:00Z').getUTCDay() + 6) % 7));
    const todo: string[] = [];
    for (; monday <= last; monday = addDays(monday, 7)) {
      const k = `${m.id}:${monday}`;
      if (Date.now() - (weeks.get(k) || 0) < 86400e3) continue;
      weeks.set(k, Date.now());
      todo.push(monday);
    }
    if (!todo.length) return;
    let problem = false;
    for (const mon of todo) {
      try {
        const r = await safeFetch(nutrisliceWeek(n, mon, nutrisliceHost), {
          headers: { Accept: 'application/json' },
          signal: AbortSignal.timeout(20e3)
        });
        const json = r.ok ? await r.json() : null;
        if (!Array.isArray((json as { days?: unknown } | null)?.days)) throw new Error('HTTP ' + r.status);
        if (!load().menus.some(x => x.id === m.id && x.link === m.link)) return;
        q.dropWeek.run(m.id, mon, addDays(mon, 6));
        putDays(m.id, daysFromNutrislice(json));
      } catch (e) {
        console.warn(
          oneLine(`Chalkboard: the ${m.name} lunch menu (Nutrislice) couldn’t be read: ${(e as Error).message}`)
        );
        weeks.set(`${m.id}:${mon}`, Date.now() - 23 * 3600e3); // tried again in an hour (its last days kept meanwhile)
        problem = true;
      }
    }
    change(m.id, x => {
      const month: Month = problem ? { ym, state: 'problem', problem: PROBLEM.nutrislice } : { ym, state: 'ok' };
      x.months = [month, ...x.months.filter(y => y.ym !== ym)].sort((a, b) => b.ym.localeCompare(a.ym));
    });
  }

  // ------------------ //
  // | A month's lunch | //
  // ------------------ //
  app.get('/api/lunch/days', (req, res) => {
    const ym = req.query.ym;
    if (!isYm(ym)) return res.status(400).json({ error: 'Pick a month' });
    // Nutrislice is only asked about the months around now
    const now = today().slice(0, 7);
    if (ym >= monthsBefore(now, 1) && ym <= monthsBefore(now, -2))
      for (const m of load().menus) if (m.kind === 'nutrislice') readWeeks(m, ym).catch(() => {});
    const days = (q.month.all(ym) as { menu: string; date: string; entrees: string; box: string }[]).map(d => ({
      menu: d.menu,
      date: d.date,
      entrees: JSON.parse(d.entrees) as string[],
      box: JSON.parse(d.box) as string[]
    }));
    res.json({ days });
  });

  app.get('/api/lunch/picture/:menu/:ym', (req, res) => {
    const { menu, ym } = req.params;
    const file = isId(menu) && (isYm(ym) || ym === 'latest') ? pictureFile(menu, ym === 'latest' ? '' : ym) : null;
    const buf = file && readIfThere(file);
    if (!buf) return res.status(404).json({ error: 'No picture of that menu' });
    res.type('image/jpeg').set('Cache-Control', 'no-cache').send(buf);
  });
}
