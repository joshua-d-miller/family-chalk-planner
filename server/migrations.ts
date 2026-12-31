/*
===============================================================================
 Family Chalk Planner | Server | migrations.ts
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Colby Way, Claude
 Created:   2026-11-07
 Updated:   2026-12-23

 Purpose:
     Numbered changes to the database, run once each at start-up, in
     order, each in its own transaction. The database remembers how far it
     got (PRAGMA user_version), so a board updated from any older version
     catches up step by step. Never change a step that has shipped: add a
     new one.

     A board refuses to start on a database from a newer version (someone
     went back to an older release without restoring its backup): it would
     not understand the newer tables. deploy/update.sh restores the
     database it backed up when it rolls back.

 Used by:
     server/main.ts
     server/updates.ts
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 0.13.0    2026-11-07   joshua    Database migrations; chores, meals and jars
                        colby     in their own tables.
                        claude

 1.4.0     2026-11-28   joshua    Routines, pictures and times on chores; a
                        claude    jar can belong to someone; the days each
                                  routine was finished (streaks); chalk notes.

                                  A check-off remembers whose jar got its
                                  piece.

 1.5.0    2026-12-05   joshua    A table for school lunch days.
                        claude

 1.6.0    2026-12-15   joshua    People's colors, and chores that rotate.
                        claude

 1.6.0    2026-12-15   joshua    The days each daily chore was done (chore
                        claude    chart).

 1.7.0     2026-12-23   joshua    The shopping list and meals' ingredients.
                        claude

 1.7.0     2026-12-23   joshua    Packed lunches.
                        claude

 1.7.0     2026-12-23   joshua    Who's taking what.
                        claude

 1.7.0     2026-12-23   joshua    🛒 How much and aisles; 🦷 due for;
                        claude    practice timers; the reading log.
===============================================================================
*/

import type { DatabaseSync } from 'node:sqlite';

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ----------- //
// | Helpers | //
// ----------- //
// Reading an old value from the kv table, and its rows, for copying into    //
// the new tables.                                                           //
type Step = { name: string; run: (db: DatabaseSync) => void };

const json = (db: DatabaseSync, key: string): unknown => {
  const r = db.prepare('SELECT data FROM kv WHERE key = ?').get(key) as { data: string } | undefined;
  try {
    return r ? JSON.parse(r.data) : null;
  } catch {
    return null;
  }
};
type Row = Record<string, unknown>;
const rows = (v: unknown): Row[] => (Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : []);

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ----------------------- //
// | The steps, in order | //
// ----------------------- //
// Each one runs once, in its own transaction. Never change a step that has  //
// shipped: add a new one at the end.                                        //
export const STEPS: Step[] = [
  {
    // Lists that several screens change at once get their own tables, saved one item at a time, so two
    // screens saving together no longer undo each other's changes. What was in the old single-value
    // store (kv) is copied over; the old values are left where they were.
    name: 'lists in their own tables',
    run(db) {
      db.exec(`
        CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY, data TEXT NOT NULL);
        CREATE TABLE people (id TEXT PRIMARY KEY, name TEXT NOT NULL, kid INTEGER NOT NULL DEFAULT 0, sort INTEGER NOT NULL);
        CREATE TABLE chores (
          id TEXT PRIMARY KEY, title TEXT NOT NULL, who TEXT NOT NULL, every TEXT NOT NULL,
          times INTEGER NOT NULL DEFAULT 1, each INTEGER NOT NULL DEFAULT 0, sort INTEGER NOT NULL);
        CREATE TABLE chore_checks (key TEXT PRIMARY KEY, period TEXT NOT NULL, n INTEGER NOT NULL, by TEXT, at INTEGER);
        CREATE TABLE meals (
          id TEXT PRIMARY KEY, title TEXT NOT NULL, day TEXT NOT NULL DEFAULT '', done INTEGER NOT NULL DEFAULT 0,
          sort INTEGER NOT NULL);
        CREATE TABLE jars (
          id TEXT PRIMARY KEY, name TEXT NOT NULL, pieces TEXT NOT NULL, items TEXT NOT NULL, goal INTEGER NOT NULL,
          sort INTEGER NOT NULL);
        CREATE TABLE reminders (
          id TEXT PRIMARY KEY, title TEXT NOT NULL, mode TEXT NOT NULL, time TEXT NOT NULL, repeat TEXT NOT NULL,
          important INTEGER NOT NULL DEFAULT 1, done INTEGER NOT NULL DEFAULT 0, ack_date TEXT, sort INTEGER NOT NULL);
        CREATE TABLE timers (
          id TEXT PRIMARY KEY, name TEXT NOT NULL, duration INTEGER NOT NULL, state TEXT NOT NULL,
          ends_at INTEGER, left_ms INTEGER, done_at INTEGER, created INTEGER NOT NULL);
        CREATE TABLE pantry (
          id TEXT PRIMARY KEY, name TEXT NOT NULL, loc TEXT NOT NULL, qty TEXT NOT NULL DEFAULT '',
          date TEXT NOT NULL, notes TEXT NOT NULL DEFAULT '', updated INTEGER NOT NULL);
      `);
      const choreData = (json(db, 'chores') || {}) as Row;
      const addPerson = db.prepare('INSERT OR IGNORE INTO people (id, name, kid, sort) VALUES (?, ?, ?, ?)');
      rows(choreData.people).forEach((p, i) => addPerson.run(String(p.id), String(p.name), p.kid ? 1 : 0, i));
      const addChore = db.prepare(
        'INSERT OR IGNORE INTO chores (id, title, who, every, times, each, sort) VALUES (?, ?, ?, ?, ?, ?, ?)'
      );
      rows(choreData.chores).forEach((c, i) =>
        addChore.run(
          String(c.id),
          String(c.title),
          JSON.stringify(Array.isArray(c.who) ? c.who : []),
          String(c.every),
          Number(c.times) || 1,
          c.each ? 1 : 0,
          i
        )
      );
      const addCheck = db.prepare('INSERT OR IGNORE INTO chore_checks (key, period, n, by, at) VALUES (?, ?, ?, ?, ?)');
      for (const [k, v] of Object.entries((json(db, 'chore_done') || {}) as Record<string, Row>))
        if (v && typeof v === 'object')
          addCheck.run(k, String(v.p), Number(v.n) || 0, v.by == null ? null : String(v.by), Number(v.at) || null);

      const addMeal = db.prepare('INSERT INTO meals (id, title, day, done, sort) VALUES (?, ?, ?, ?, ?)');
      rows(((json(db, 'meals') || {}) as Row).items).forEach((m, i) =>
        addMeal.run('m' + (i + 1), String(m.t || ''), '', m.done ? 1 : 0, i)
      );
      const addJar = db.prepare(
        'INSERT OR IGNORE INTO jars (id, name, pieces, items, goal, sort) VALUES (?, ?, ?, ?, ?, ?)'
      );
      rows(json(db, 'jars')).forEach((j, i) =>
        addJar.run(
          String(j.id),
          String(j.name || 'Jar'),
          JSON.stringify(Array.isArray(j.pieces) ? j.pieces : ['star']),
          JSON.stringify(Array.isArray(j.items) ? j.items : []),
          Number(j.goal) || 20,
          i
        )
      );
    }
  },
  {
    // Kids & family: a daily chore can be a step of a routine (morning or bedtime), at a time, with a
    // picture; a jar can belong to someone (their finished chores fill it), and a check-off remembers whose
    // jar got its piece (an undo takes it from that one); and each day a routine was finished, for streaks. Nothing changes for a board until someone uses them.
    name: 'routines, jars that fill themselves, streaks',
    run(db) {
      db.exec(`
        ALTER TABLE chores ADD COLUMN routine TEXT;
        ALTER TABLE chores ADD COLUMN at TEXT;
        ALTER TABLE chores ADD COLUMN icon TEXT;
        ALTER TABLE jars ADD COLUMN who TEXT;
        ALTER TABLE chore_checks ADD COLUMN credit TEXT;
        CREATE TABLE routine_days (person TEXT NOT NULL, routine TEXT NOT NULL, day TEXT NOT NULL,
          PRIMARY KEY (person, routine, day));
      `);
    }
  },
  {
    // chalk notes from a phone, wiped a day after they're sent
    name: 'chalk notes',
    run(db) {
      db.exec(`
        CREATE TABLE chalk_notes (id TEXT PRIMARY KEY, text TEXT NOT NULL, strokes TEXT NOT NULL, color TEXT NOT NULL,
          by TEXT, at INTEGER NOT NULL);
      `);
    }
  },
  {
    // school lunch: each menu's days (server/lunch/lunch.ts)
    name: 'school lunch',
    run(db) {
      db.exec(`
        CREATE TABLE lunch_days (menu TEXT NOT NULL, date TEXT NOT NULL, entrees TEXT NOT NULL, box TEXT NOT NULL,
          PRIMARY KEY (menu, date));
      `);
    }
  },
  {
    // 1.6.0: each person's color on the board, and chores the people take turns at
    name: 'colors, chores that rotate',
    run(db) {
      db.exec(`
        ALTER TABLE people ADD COLUMN color TEXT;
        ALTER TABLE chores ADD COLUMN rotate INTEGER NOT NULL DEFAULT 0;
      `);
    }
  },
  {
    // 1.6.0: the days each daily chore was done, for the chore chart
    name: 'chore chart days',
    run(db) {
      db.exec(
        'CREATE TABLE chore_days (person TEXT NOT NULL, chore TEXT NOT NULL, day TEXT NOT NULL, PRIMARY KEY (person, chore, day))'
      );
    }
  },
  {
    // 1.7.0: the board's own shopping list, and each meal's ingredients (by the meal's name)
    name: 'shopping list',
    run(db) {
      db.exec(`
        CREATE TABLE shopping (id TEXT PRIMARY KEY, name TEXT NOT NULL, done INTEGER NOT NULL DEFAULT 0,
          sort INTEGER NOT NULL);
        CREATE TABLE meal_ingredients (meal TEXT PRIMARY KEY COLLATE NOCASE, items TEXT NOT NULL);
      `);
    }
  },
  {
    // 1.7.0: 🎒 packed lunches, per kid per school day (server/packed.ts)
    name: 'packed lunches',
    run(db) {
      db.exec(`
        CREATE TABLE packed (kid TEXT NOT NULL, date TEXT NOT NULL, items TEXT NOT NULL,
          packed INTEGER NOT NULL DEFAULT 0, who TEXT, PRIMARY KEY (kid, date));
      `);
    }
  },
  {
    // 1.7.0: 🙋 who's taking each event (server/taking.ts), and who each signed-in person is ("I'm…")
    name: 'who is taking what',
    run(db) {
      db.exec(`
        CREATE TABLE taking (key TEXT PRIMARY KEY, who TEXT NOT NULL, by TEXT, at INTEGER NOT NULL);
        CREATE TABLE me (account TEXT PRIMARY KEY, person TEXT NOT NULL);
      `);
    }
  },
  {
    // 🛒 how much of each thing, and each thing's aisle, remembered by its name
    name: 'shopping amounts and aisles',
    run(db) {
      db.exec(`
        ALTER TABLE shopping ADD COLUMN amount TEXT;
        CREATE TABLE aisles (name TEXT PRIMARY KEY COLLATE NOCASE, aisle TEXT NOT NULL);
      `);
    }
  },
  {
    // 🦷 check-ups that come round: how often, and the words that find one on the calendar
    name: 'due for',
    run(db) {
      db.exec(`
        CREATE TABLE duefor (id TEXT PRIMARY KEY, title TEXT NOT NULL, words TEXT NOT NULL,
          every INTEGER NOT NULL, unit TEXT NOT NULL);
      `);
    }
  },
  {
    // ⏲️ a practice timer: the kid whose jar gets a piece when it runs out
    name: 'practice timers',
    run(db) {
      db.exec('ALTER TABLE timers ADD COLUMN kid TEXT');
    }
  },
  {
    // 📚 the books each kid has read
    name: 'reading log',
    run(db) {
      db.exec('CREATE TABLE books (id TEXT PRIMARY KEY, kid TEXT NOT NULL, title TEXT NOT NULL, date TEXT NOT NULL)');
    }
  }
];

export const SCHEMA_VERSION = STEPS.length;

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ---------------------------------- //
// | Bringing a database up to date | //
// ---------------------------------- //
// Runs the steps the database hasn't had yet, one at a time, and refuses a  //
// database from a newer version of the board.                               //
export function migrate(db: DatabaseSync, log: Pick<Console, 'log'> = console) {
  const at = (db.prepare('PRAGMA user_version').get() as { user_version: number }).user_version;
  if (at > STEPS.length)
    throw new Error(
      `The database is from a newer version of the board (database version ${at}, this version knows up to ${STEPS.length}). ` +
        'Restore the backup made before the update (deploy/update.sh does this when it rolls back), or update the board again.'
    );
  for (let v = at; v < STEPS.length; v++) {
    db.exec('BEGIN IMMEDIATE');
    try {
      STEPS[v].run(db);
      db.exec(`PRAGMA user_version = ${v + 1}`);
      db.exec('COMMIT');
      log.log(`Chalk Planner: database updated (${v + 1}: ${STEPS[v].name})`);
    } catch (e) {
      db.exec('ROLLBACK');
      throw new Error(`Database update ${v + 1} (${STEPS[v].name}) failed: ${(e as Error).message}`, { cause: e });
    }
  }
  return STEPS.length;
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
