/*
===============================================================================
 Family Chalk Planner | Server | chores.ts
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Colby Way, Claude
 Created:   2026-11-06
 Updated:   2026-12-23

 Purpose:
     Chores: the family's checklist, kept on the server so every screen
     and phone shows the same list. A chore repeats every day, week or
     month, and a check-off only counts for the current period, so the
     lists reset by themselves. A chore for several people is either
     shared (done once, by any of them: "load the dishwasher") or "each"
     (everyone checks off their own: "make your bed").

     Saved in the people, chores and chore_checks tables; the screens can
     change one chore at a time.

     Routines: a daily chore can be a step of someone's morning or bedtime
     routine, with a time and a picture. Each day a routine is finished is
     kept (routine_days), for streaks. A finished chore, or a whole
     routine, puts a piece in the person's jar when they have one; undoing
     it takes the piece back out.

 Routes:
     GET    /api/chores
     POST   /api/chores/check
     POST   /api/chores/save
     POST   /api/chores/item
     POST   /api/chores/item/delete
     POST   /api/chores/people

 Used by:
     server/main.ts
     test/access.test.ts
     test/time.test.ts
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 0.13.0    2026-11-07   joshua    TypeScript groundwork: type-check, lint and
                        claude    format in CI; chores is the first TypeScript
                        colby     module.

                                  Database migrations; chores, meals and jars
                                  in their own tables.

 1.4.0     2026-11-28   joshua    Routines, with a time and a picture for each
                        claude    step; streaks; finished chores and routines
                                  fill the person's jar.

                                  Undoing a finished shared chore takes the
                                  piece from whoever got it.

 1.6.0    2026-12-15   joshua    Each person's color; chores that rotate: one
                        claude    person's turn each day, week or month.

 1.6.0    2026-12-15   joshua    The days each daily chore was done this week,
                        claude    for the chore chart.

 1.7.0     2026-12-23   joshua    ⭐ A routine 7 days in a row earns a sticker.
                        claude
===============================================================================
*/

import type { Express, Request } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { ROUTINES, whoseTurn } from '../shared/chores.ts';
import type { Chore, ChoreList, ChoreProgress, ChoresView, Every, Periods, Person, Routine } from '../shared/chores.ts';

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ---------- //
// | Limits | //
// ---------- //
const EVERY: Every[] = ['day', 'week', 'month'];
const MAX = { people: 8, chores: 120, title: 60, name: 20, times: 7 };

interface DoneRecord {
  p: string; // period key
  n: number;
  by?: string | null;
  at?: number;
  credit?: string | null; // a shared chore, finished: whose jar got the piece
}
type DoneMap = Record<string, DoneRecord>;

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// -------------------- //
// | The example list | //
// -------------------- //
// A typical family's cleaning schedule to start from (rename the people,    //
// change anything)                                                          //
type ExampleRow = [Every, string, string, number?, boolean?];
const EXAMPLE_ROWS: ExampleRow[] = [
  ['day', 'dad mom', 'Load/unload dishwasher'],
  ['day', 'dad mom', 'Wipe kitchen counters'],
  ['day', 'dad mom', 'Quick living room pickup'],
  ['day', 'dad', 'Start and switch laundry as needed'],
  ['day', 'kid1 kid2', 'Put dirty clothes in hampers', 1, true],
  ['day', 'kid1 kid2', 'Put away toys and belongings', 1, true],
  ['day', 'kid1 kid2', 'Help feed the cats (with a grown-up)'],
  ['week', 'dad', 'Clean bathroom 1'],
  ['week', 'dad', 'Clean bathroom 2'],
  ['week', 'dad', 'Vacuum carpeted rooms'],
  ['week', 'dad', 'Vacuum hard floors'],
  ['week', 'dad', 'Mop kitchen and bathroom floors'],
  ['week', 'dad', 'Wash bedding'],
  ['week', 'mom', 'Dust living room and common areas'],
  ['week', 'mom', 'Clean kitchen surfaces and appliances'],
  ['week', 'mom', 'Wipe mirrors'],
  ['week', 'mom', 'Fold laundry', 3],
  ['week', 'dad mom', 'Change bed linens'],
  ['week', 'dad mom', 'Put away our own laundry', 1, true],
  ['week', 'kid1', 'Tidy bedroom'],
  ['week', 'kid1', 'Put away clean clothes'],
  ['week', 'kid1', 'Empty bedroom trash'],
  ['week', 'kid2', 'Tidy bedroom'],
  ['week', 'kid2', 'Put away clean clothes'],
  ['week', 'kid2', 'Organize toys and belongings'],
  ['month', 'dad', 'Clean refrigerator shelves'],
  ['month', 'dad', 'Dust baseboards'],
  ['month', 'dad', 'Clean interior windows'],
  ['month', 'dad', 'Vacuum lower-level office'],
  ['month', 'dad', 'Vacuum under furniture'],
  ['month', 'mom', 'Wipe kitchen cabinet fronts'],
  ['month', 'mom', 'Clean microwave'],
  ['month', 'mom', 'Wipe doors and light switches']
];
export const EXAMPLE: ChoreList = {
  people: [
    { id: 'dad', name: 'Dad' },
    { id: 'mom', name: 'Mom' },
    { id: 'kid1', name: 'Kid 1', kid: true },
    { id: 'kid2', name: 'Kid 2', kid: true }
  ],
  chores: EXAMPLE_ROWS.map(([every, who, title, times, each], i) => ({
    id: 'c' + (i + 1),
    title,
    who: who.split(' '),
    every,
    times: times || 1,
    ...(each ? { each: true } : {})
  }))
};

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// -------------------------------- //
// | Checking what a screen sends | //
// -------------------------------- //
const isId = (v: unknown): v is string => typeof v === 'string' && /^[a-z0-9]{1,16}$/.test(v);
const isTime = (v: unknown): v is string => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
const isPicture = (v: unknown): v is string => typeof v === 'string' && /^[a-z0-9-]{1,64}$/.test(v); // server/clipart.ts NAME
const text = (v: unknown, max: number) =>
  String(v ?? '')
    .replace(/[\r\n<>]/g, ' ')
    .trim()
    .slice(0, max);

// Check a list sent by a screen; anything unusable is reported, the rest is kept
export function clean(input: unknown): ChoreList & { errs: string[] } {
  const src = (input || {}) as Partial<Record<'people' | 'chores', unknown>>;
  const errs: string[] = [];
  const people: Person[] = [];
  const personIds = new Set<string>();
  for (const raw of (Array.isArray(src.people) ? src.people : []).slice(0, MAX.people)) {
    const p = (raw || {}) as Record<string, unknown>;
    const name = text(p.name, MAX.name);
    if (!isId(p.id) || personIds.has(p.id) || !name) {
      errs.push('each person needs a name');
      continue;
    }
    personIds.add(p.id);
    people.push({
      id: p.id,
      name,
      ...(p.kid ? { kid: true } : {}),
      ...(typeof p.color === 'string' && /^#[0-9a-f]{6}$/i.test(p.color) ? { color: p.color.toLowerCase() } : {})
    });
  }
  const chores: Chore[] = [];
  const choreIds = new Set<string>();
  for (const raw of (Array.isArray(src.chores) ? src.chores : []).slice(0, MAX.chores)) {
    const c = (raw || {}) as Record<string, unknown>;
    const title = text(c.title, MAX.title);
    const who = [...new Set((Array.isArray(c.who) ? c.who : []).filter((id): id is string => personIds.has(id)))];
    const every = c.every as Every;
    if (!isId(c.id) || choreIds.has(c.id) || !title || !who.length || !EVERY.includes(every)) {
      errs.push('each chore needs a name, someone and how often');
      continue;
    }
    choreIds.add(c.id);
    const times = Math.min(Math.max(Math.round(Number(c.times)) || 1, 1), MAX.times);
    const routine = every === 'day' && ROUTINES.includes(c.routine as Routine) ? (c.routine as Routine) : undefined;
    chores.push({
      id: c.id,
      title,
      who,
      every,
      times,
      ...(c.each && !c.rotate && who.length > 1 ? { each: true } : {}),
      ...(c.rotate && who.length > 1 ? { rotate: true } : {}), // (taking turns wins over each their own)
      ...(routine ? { routine } : {}),
      ...(isTime(c.at) ? { at: c.at } : {}),
      ...(isPicture(c.icon) ? { icon: c.icon } : {})
    });
  }
  return { people, chores, errs };
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ----------------------------------- //
// | Which day, week and month it is | //
// ----------------------------------- //
// A check-off counts for its period only, so the lists start again by       //
// themselves: each day, each week (from the board's week start) and each    //
// month.                                                                    //
export function periods(today: string, weekStart: number): Periods {
  const [y, m, d] = today.split('-').map(Number);
  const t = Date.UTC(y, m - 1, d);
  const dow = new Date(t).getUTCDay();
  const weekStarts = new Date(t - ((dow - weekStart + 7) % 7) * 864e5).toISOString().slice(0, 10);
  return { day: today, week: weekStarts, month: today.slice(0, 7) };
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ------------------------ //
// | What the routes need | //
// ------------------------ //
export interface ChoresDeps {
  app: Express;
  db: DatabaseSync;
  broadcast: (event: string, data: unknown) => void;
  today: () => string;
  weekStart: number;
  kidOf: (req: Request) => string | null; // on a kid's tablet: which kid
  who: (req: Request) => string | null; // a name for "done by"
  reward?: (person: string, n: 1 | -1) => void; // a piece into (or out of) the person's jar, if they have one
  earned?: (person: string, routine: Routine, days: number) => void; // ⭐ a routine 7 (14, 21…) days in a row
}

// the day before 'YYYY-MM-DD'
const dayBefore = (d: string) => new Date(Date.parse(d + 'T00:00:00Z') - 864e5).toISOString().slice(0, 10);

// days in a row, counting back from today (or from yesterday: today isn't over yet)
export function streak(days: Set<string>, today: string): number {
  let d = days.has(today) ? today : dayBefore(today);
  let n = 0;
  while (days.has(d) && n < 3660) {
    n++;
    d = dayBefore(d);
  }
  return n;
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// -------------- //
// | The tables | //
// -------------- //
// The tables (server/migrations.ts): people, chores (who is a JSON list of  //
// person ids), chore_checks (key = chore id, or "chore id:person id" for    //
// "each" chores; only the current period counts)                            //
const COLS = 'id, title, who, every, times, each, routine, at, icon, rotate';
function store(db: DatabaseSync) {
  const q = {
    people: db.prepare('SELECT id, name, kid, color FROM people ORDER BY sort, rowid'),
    chores: db.prepare(`SELECT ${COLS} FROM chores ORDER BY sort, rowid`),
    chore: db.prepare(`SELECT ${COLS} FROM chores WHERE id = ?`),
    addChore: db.prepare(
      `INSERT INTO chores (${COLS}, sort) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
         COALESCE((SELECT MAX(sort) + 1 FROM chores), 0))
       ON CONFLICT(id) DO UPDATE SET title = excluded.title, who = excluded.who, every = excluded.every,
         times = excluded.times, each = excluded.each, routine = excluded.routine, at = excluded.at,
         icon = excluded.icon, rotate = excluded.rotate`
    ),
    days: db.prepare('SELECT person, routine, day FROM routine_days'),
    addDay: db.prepare('INSERT OR IGNORE INTO routine_days (person, routine, day) VALUES (?, ?, ?)'),
    delDay: db.prepare('DELETE FROM routine_days WHERE person = ? AND routine = ? AND day = ?'),
    chartDays: db.prepare('SELECT person, chore, day FROM chore_days WHERE day >= ?'),
    addChartDay: db.prepare('INSERT OR IGNORE INTO chore_days (person, chore, day) VALUES (?, ?, ?)'),
    delChartDay: db.prepare('DELETE FROM chore_days WHERE person = ? AND chore = ? AND day = ?'),
    delChore: db.prepare('DELETE FROM chores WHERE id = ?'),
    checks: db.prepare('SELECT key, period, n, by, at FROM chore_checks'),
    check: db.prepare('SELECT key, period, n, by, at, credit FROM chore_checks WHERE key = ?'),
    setCheck: db.prepare(
      `INSERT INTO chore_checks (key, period, n, by, at, credit) VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET period = excluded.period, n = excluded.n, by = excluded.by, at = excluded.at,
         credit = excluded.credit`
    ),
    delChecksOf: db.prepare("DELETE FROM chore_checks WHERE key = ? OR key LIKE ? || ':%'")
  };
  type ChoreRow = {
    id: string;
    title: string;
    who: string;
    every: Every;
    times: number;
    each: number;
    routine: Routine | null;
    at: string | null;
    icon: string | null;
    rotate: number;
  };
  const toChore = (r: ChoreRow): Chore => ({
    id: r.id,
    title: r.title,
    who: JSON.parse(r.who),
    every: r.every,
    times: r.times,
    ...(r.each ? { each: true } : {}),
    ...(r.routine ? { routine: r.routine } : {}),
    ...(r.at ? { at: r.at } : {}),
    ...(r.icon ? { icon: r.icon } : {}),
    ...(r.rotate ? { rotate: true } : {})
  });
  const row = (c: Chore) =>
    [
      c.id,
      c.title,
      JSON.stringify(c.who),
      c.every,
      c.times,
      c.each ? 1 : 0,
      c.routine ?? null,
      c.at ?? null,
      c.icon ?? null,
      c.rotate ? 1 : 0
    ] as const;
  const tx = (fn: () => void) => {
    db.exec('BEGIN IMMEDIATE');
    try {
      fn();
      db.exec('COMMIT');
    } catch (e) {
      db.exec('ROLLBACK');
      throw e;
    }
  };
  return {
    list(): ChoreList {
      const people = (q.people.all() as { id: string; name: string; kid: number; color: string | null }[]).map(p => ({
        id: p.id,
        name: p.name,
        ...(p.kid ? { kid: true } : {}),
        ...(p.color ? { color: p.color } : {})
      }));
      return { people, chores: (q.chores.all() as ChoreRow[]).map(toChore) };
    },
    chore(id: string) {
      const r = q.chore.get(id) as ChoreRow | undefined;
      return r ? toChore(r) : null;
    },
    checks(): DoneMap {
      const out: DoneMap = {};
      for (const r of q.checks.all() as {
        key: string;
        period: string;
        n: number;
        by: string | null;
        at: number | null;
      }[])
        out[r.key] = { p: r.period, n: r.n, by: r.by, at: r.at ?? undefined };
      return out;
    },
    check(key: string) {
      const r = q.check.get(key) as { period: string; n: number; credit: string | null } | undefined;
      return r ? { p: r.period, n: r.n, credit: r.credit } : null;
    },
    setCheck: (key: string, r: DoneRecord) =>
      q.setCheck.run(key, r.p, r.n, r.by ?? null, r.at ?? null, r.credit ?? null),
    // the whole list at once (the old board's editor), in one transaction
    replace(list: ChoreList) {
      tx(() => {
        db.exec('DELETE FROM people; DELETE FROM chores;');
        const addP = db.prepare('INSERT INTO people (id, name, kid, color, sort) VALUES (?, ?, ?, ?, ?)');
        list.people.forEach((p, i) => addP.run(p.id, p.name, p.kid ? 1 : 0, p.color ?? null, i));
        const addC = db.prepare(`INSERT INTO chores (${COLS}, sort) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
        list.chores.forEach((c, i) => addC.run(...row(c), i));
        const keep = new Set(list.chores.map(c => c.id));
        for (const k of Object.keys(this.checks()))
          if (!keep.has(k.split(':')[0])) db.prepare('DELETE FROM chore_checks WHERE key = ?').run(k);
      });
    },
    // one chore, added or changed
    saveChore: (c: Chore) => q.addChore.run(...row(c)),
    removeChore(id: string) {
      tx(() => {
        q.delChore.run(id);
        q.delChecksOf.run(id, id);
      });
    },
    // the people (a short list, saved together); a removed person leaves their chores, and chores left
    // with nobody are removed
    savePeople(people: Person[]) {
      tx(() => {
        db.exec('DELETE FROM people');
        const addP = db.prepare('INSERT INTO people (id, name, kid, color, sort) VALUES (?, ?, ?, ?, ?)');
        people.forEach((p, i) => addP.run(p.id, p.name, p.kid ? 1 : 0, p.color ?? null, i));
        const ids = new Set(people.map(p => p.id));
        for (const c of (q.chores.all() as ChoreRow[]).map(toChore)) {
          const who = c.who.filter(id => ids.has(id));
          if (!who.length) this.removeChoreInTx(c.id);
          else if (who.length !== c.who.length)
            q.addChore.run(...row({ ...c, who, each: c.each && who.length > 1, rotate: c.rotate && who.length > 1 }));
        }
      });
    },
    removeChoreInTx(id: string) {
      q.delChore.run(id);
      q.delChecksOf.run(id, id);
    },
    // the days each routine was finished: 'person:routine' -> days
    days() {
      const out = new Map<string, Set<string>>();
      for (const r of q.days.all() as { person: string; routine: string; day: string }[]) {
        const k = r.person + ':' + r.routine;
        if (!out.has(k)) out.set(k, new Set());
        out.get(k)!.add(r.day);
      }
      return out;
    },
    finished: (person: string, routine: Routine, day: string, yes: boolean) =>
      (yes ? q.addDay : q.delDay).run(person, routine, day),
    // the chore chart: 'person:chore' -> the days (from `from`) a daily chore was done
    chart(from: string) {
      const out: Record<string, string[]> = {};
      for (const r of q.chartDays.all(from) as { person: string; chore: string; day: string }[])
        (out[r.person + ':' + r.chore] ||= []).push(r.day);
      return out;
    },
    chartDay: (person: string, chore: string, day: string, yes: boolean) =>
      (yes ? q.addChartDay : q.delChartDay).run(person, chore, day)
  };
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// -------------- //
// | The routes | //
// -------------- //
export function setup({ app, db, broadcast, today, weekStart, kidOf, who, reward, earned }: ChoresDeps) {
  const st = store(db);
  // a chore that rotates is, this period, only whose turn it is (everyone: all of them, for the editor)
  const turnNow = (c: Chore, per = periods(today(), weekStart)): Chore & { everyone?: string[] } =>
    c.rotate && c.who.length > 1 ? { ...c, who: [whoseTurn(c, per[c.every])], everyone: c.who } : c;

  // ----------------------------- //
  // | Finished, for whom, today | //
  // ----------------------------- //
  // Whether a chore is finished this period for a person (an "each" chore:  //
  // their own; a shared one: by anyone), and a routine: every step of it    //
  // that's theirs                                                           //
  function finishedNow() {
    const per = periods(today(), weekStart);
    const done = st.checks();
    const list = st.list().chores.map(c => turnNow(c, per));
    const chore = (c: Chore, person: string) => {
      const r = done[c.each ? c.id + ':' + person : c.id];
      return !!r && r.p === per[c.every] && r.n >= c.times;
    };
    const routine = (person: string, rt: Routine) => {
      const steps = list.filter(c => c.routine === rt && c.who.includes(person));
      return steps.length > 0 && steps.every(c => chore(c, person));
    };
    return { chore, routine };
  }

  function view(): Omit<ChoresView, 'mine'> {
    const data = st.list();
    const per = periods(today(), weekStart);
    const done = st.checks();
    const current = (key: string, c: Chore) => {
      const r = done[key];
      return r && r.p === per[c.every] ? r : null;
    };
    const streaks: Record<string, number> = {};
    for (const [k, days] of st.days()) {
      const n = streak(days, per.day);
      if (n) streaks[k] = n;
    }
    return {
      people: data.people,
      periods: per,
      streaks,
      chart: st.chart(per.week),
      chores: data.chores.map((raw): ChoreProgress => {
        const c = turnNow(raw, per);
        if (c.each) {
          const doneEach: Record<string, number> = {};
          for (const id of c.who) doneEach[id] = current(c.id + ':' + id, c)?.n ?? 0;
          return { ...c, doneEach };
        }
        const r = current(c.id, c);
        return { ...c, done: r ? r.n : 0, by: r?.by ?? null };
      })
    };
  }
  const changed = () => broadcast('chores', { at: Date.now() });

  app.get('/api/chores', (req, res) => {
    res.json({ ...view(), mine: kidOf(req) || null });
  });

  // ------------------- //
  // | Ticking one off | //
  // ------------------- //
  // Tick one off (or undo): family screens and signed-in people, anyone's;  //
  // a kid's tablet, only their own                                          //
  app.post('/api/chores/check', (req, res) => {
    const { id, undo, person } = (req.body || {}) as { id?: string; undo?: boolean; person?: string };
    const found = typeof id === 'string' ? st.chore(id) : null;
    if (!found) return res.status(404).json({ error: 'That chore was removed' });
    const c = turnNow(found);
    const kid = kidOf(req);
    if (kid && !c.who.includes(kid)) return res.status(403).json({ error: 'That one isn’t yours' });
    let key = c.id;
    if (c.each) {
      const whose = kid || person; // a kid's tablet is always its own kid
      if (!whose || !c.who.includes(whose)) return res.status(400).json({ error: 'Whose is it?' });
      key = c.id + ':' + whose;
    }
    const period = periods(today(), weekStart)[c.every];
    const cur = st.check(key);
    const n = cur && cur.p === period ? cur.n : 0;
    // whose it is: an "each" chore, its person; a shared one, the kid whose tablet ticked it, or its only person;
    // undoing a finished shared one, whoever got its piece then (from whichever tablet it's undone)
    let whose: string | null = null;
    if (c.each) whose = key.split(':')[1];
    else if (undo && n >= c.times) whose = cur?.credit ?? null;
    else if (kid) whose = kid;
    else if (c.who.length === 1) whose = c.who[0];
    // a routine is finished (or not) for each of its people; a chore, for whose it is
    let people: string[] = whose ? [whose] : [];
    if (c.routine && !c.each) people = c.who;
    const before = finishedNow();
    const was = people.map(p => (c.routine ? before.routine(p, c.routine) : before.chore(c, p)));
    st.setCheck(key, {
      p: period,
      n: undo ? Math.max(0, n - 1) : Math.min(c.times, n + 1),
      by: who(req),
      at: Date.now(),
      credit: c.each ? null : whose
    });
    // a daily chore on the chore chart: done today (or not) for whose it is, or all of them
    if (c.every === 'day' && !c.routine) {
      const yes = (undo ? Math.max(0, n - 1) : Math.min(c.times, n + 1)) >= c.times;
      for (const p of whose ? [whose] : c.who) st.chartDay(p, c.id, today(), yes);
    }
    // a chore, or a whole routine, just finished (or undone): a piece into (or out of) their jar
    const after = finishedNow();
    people.forEach((p, i) => {
      const now = c.routine ? after.routine(p, c.routine) : after.chore(c, p);
      if (now === was[i]) return;
      if (c.routine) st.finished(p, c.routine, today(), now);
      reward?.(p, now ? 1 : -1);
      if (c.routine && now) {
        const n = streak(st.days().get(p + ':' + c.routine) || new Set(), today());
        if (n % 7 === 0) earned?.(p, c.routine, n);
      }
    });
    changed();
    res.json(view());
  });

  // ------------------ //
  // | The whole list | //
  // ------------------ //
  // The whole list (signed-in people only); check-offs of removed chores    //
  // are dropped                                                             //
  app.post('/api/chores/save', (req, res) => {
    const body = (req.body || {}) as { example?: boolean };
    const { people, chores, errs } = clean(body.example ? EXAMPLE : body);
    if (errs.length) return res.status(400).json({ error: errs[0] });
    st.replace({ people, chores });
    changed();
    res.json(view());
  });

  // ----------------------- //
  // | One chore at a time | //
  // ----------------------- //
  // One chore, added or changed (signed-in people only)                     //
  app.post('/api/chores/item', (req, res) => {
    const { people } = st.list();
    const { chores, errs } = clean({ people, chores: [(req.body || {}).chore] });
    if (errs.length || !chores.length) return res.status(400).json({ error: errs[0] || 'bad chore' });
    st.saveChore(chores[0]);
    changed();
    res.json(view());
  });
  app.post('/api/chores/item/delete', (req, res) => {
    const id = (req.body || {}).id;
    if (isId(id)) st.removeChore(id);
    changed();
    res.json(view());
  });
  // -------------- //
  // | The people | //
  // -------------- //
  // The people (signed-in people only)                                      //
  app.post('/api/chores/people', (req, res) => {
    const { people, errs } = clean({ people: (req.body || {}).people, chores: [] });
    if (errs.length) return res.status(400).json({ error: errs[0] });
    st.savePeople(people);
    changed();
    res.json(view());
  });

  return { people: () => st.list().people };
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
