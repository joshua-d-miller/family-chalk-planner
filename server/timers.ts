/*
===============================================================================
 Family Chalk Planner | Server | timers.ts
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Colby Way, Claude
 Created:   2026-11-07
 Updated:   2026-12-23

 Purpose:
     Timers: several named countdowns shared by every screen. Each is
     running (endsAt), paused (left) or done. Screens count down on their
     own (using `now` to correct their clock), and the screens chosen for
     it say the timer's name out loud when one ends. From Colby Way's
     board. Saved in the timers table; a screen changes one timer at a
     time. A practice timer has a kid's name on it ("Piano, 20 min"):
     when it runs out the server sees it, and a piece goes in their jar
     (server/jars.ts reward()), once.

 Routes:
     GET    /api/timers
     POST   /api/timers
     POST   /api/timers/item
     POST   /api/timers/item/delete

 Used by:
     server/main.ts
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 0.13.0    2026-11-07   joshua    Reminders, timers, the pantry and the right-
                        colby     hand column's pages (server).
                        claude

 1.7.0     2026-12-23   joshua    A practice timer fills a kid's jar.
                        claude
===============================================================================
*/

import crypto from 'node:crypto';
import type { Express } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import type { Timer, TimersView } from '../shared/lists.ts';
import { tx } from './db.ts';

const MAX = 20;
const DAY = 24 * 3600e3;

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// -------------------------------- //
// | Checking what a screen sends | //
// -------------------------------- //
// A timer lasts 1 second to a day; it's running (endsAt), paused (left) or  //
// done (doneAt).                                                            //
const isId = (v: unknown): v is string => typeof v === 'string' && /^[a-z0-9]{1,20}$/.test(v);
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export function cleanTimer(raw: unknown, now = Date.now()): Timer {
  const t = (raw || {}) as Record<string, unknown>;
  const duration = clamp(Math.round(Number(t.duration) || 0) || 60000, 1000, DAY);
  const state = t.state === 'paused' || t.state === 'done' ? t.state : 'running';
  const out: Timer = {
    id: isId(t.id) ? t.id : 't' + crypto.randomBytes(5).toString('hex'),
    name:
      String(t.name ?? '')
        .replace(/[\r\n<>]/g, ' ')
        .trim()
        .slice(0, 60) || 'Timer',
    duration,
    state
  };
  if (typeof t.kid === 'string' && /^[a-z0-9]{1,16}$/.test(t.kid)) out.kid = t.kid; // (server/chores.ts's ids)
  if (state === 'running') out.endsAt = clamp(Math.round(Number(t.endsAt)) || now + duration, now - 3600e3, now + DAY);
  if (state === 'paused') out.left = clamp(Math.round(Number(t.left)) || duration, 0, DAY);
  if (state === 'done') out.doneAt = Math.round(Number(t.doneAt)) || now;
  return out;
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// -------------- //
// | The routes | //
// -------------- //
export function setup({
  app,
  db,
  broadcast,
  reward,
  everyMs = 15000
}: {
  app: Express;
  db: DatabaseSync;
  broadcast: (event: string, data: unknown) => void;
  reward?: (person: string, n: 1) => void; // a piece into the kid's jar (server/jars.ts)
  everyMs?: number;
}) {
  type Row = {
    id: string;
    name: string;
    duration: number;
    state: Timer['state'];
    ends_at: number | null;
    left_ms: number | null;
    done_at: number | null;
    kid: string | null;
  };
  const q = {
    all: db.prepare('SELECT * FROM timers ORDER BY created, rowid'),
    one: db.prepare('SELECT id FROM timers WHERE id = ?'),
    count: db.prepare('SELECT COUNT(*) AS n FROM timers'),
    put: db.prepare(
      `INSERT INTO timers (id, name, duration, state, ends_at, left_ms, done_at, kid, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET name = excluded.name, duration = excluded.duration, state = excluded.state,
         ends_at = excluded.ends_at, left_ms = excluded.left_ms, done_at = excluded.done_at, kid = excluded.kid`
    ),
    // a practice timer that ran out: done, once (only one call sees it still running)
    ranOut: db.prepare(
      "UPDATE timers SET state = 'done', done_at = ends_at, ends_at = NULL WHERE kid IS NOT NULL AND state = 'running' AND ends_at <= ? RETURNING kid"
    ),
    del: db.prepare('DELETE FROM timers WHERE id = ?')
  };
  const toTimer = (r: Row): Timer => ({
    id: r.id,
    name: r.name,
    duration: r.duration,
    state: r.state,
    ...(r.ends_at != null ? { endsAt: r.ends_at } : {}),
    ...(r.left_ms != null ? { left: r.left_ms } : {}),
    ...(r.done_at != null ? { doneAt: r.done_at } : {}),
    ...(r.kid ? { kid: r.kid } : {})
  });
  const put = (t: Timer) =>
    q.put.run(
      t.id,
      t.name,
      t.duration,
      t.state,
      t.endsAt ?? null,
      t.left ?? null,
      t.doneAt ?? null,
      t.kid ?? null,
      Date.now()
    );
  // the practice timers that ran out since last looked: each puts its piece in the kid's jar
  const practice = () => {
    const done = q.ranOut.all(Date.now()) as { kid: string }[];
    for (const d of done) reward?.(d.kid, 1);
    return done.length > 0;
  };
  const view = (): TimersView => {
    practice();
    return { items: (q.all.all() as Row[]).map(toTimer), now: Date.now() };
  };
  const changed = () => {
    const v = view();
    broadcast('timers', v);
    return v;
  };

  // (with no screen asking, the server notices by itself)
  setInterval(() => practice() && changed(), everyMs).unref();

  app.get('/api/timers', (_req, res) => res.json(view()));
  // ------------------ //
  // | The whole list | //
  // ------------------ //
  app.post('/api/timers', (req, res) => {
    const list = (req.body || {}).items;
    if (!Array.isArray(list)) return res.status(400).json({ error: 'bad timers' });
    const seen = new Set<string>();
    const items = list
      .slice(0, MAX)
      .map(t => cleanTimer(t))
      .filter(t => !seen.has(t.id) && seen.add(t.id));
    tx(db, () => {
      db.exec('DELETE FROM timers');
      items.forEach(put);
    });
    res.json(changed());
  });
  // ----------------------- //
  // | One timer at a time | //
  // ----------------------- //
  // One timer: started, paused, resumed, finished, renamed                  //
  app.post('/api/timers/item', (req, res) => {
    const t = cleanTimer((req.body || {}).timer);
    if (!q.one.get(t.id) && (q.count.get() as { n: number }).n >= MAX)
      return res.status(400).json({ error: `Up to ${MAX} timers at once` });
    practice(); // (one that ran out gets its piece before a screen's "done" is saved over it)
    put(t);
    res.json(changed());
  });
  app.post('/api/timers/item/delete', (req, res) => {
    const id = (req.body || {}).id;
    if (isId(id)) q.del.run(id);
    res.json(changed());
  });
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
