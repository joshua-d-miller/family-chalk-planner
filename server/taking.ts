/*
===============================================================================
 Family Chalk Planner | Server | taking.ts
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-23
 Updated:   2026-12-23

 Purpose:
     🙋 Who's taking what. Any grown-up (a signed-in person or a family
     screen) gives an event to anyone on the family list, themselves
     included; nobody has to. Kept on the board by the event's key
     (shared/taking.ts), never written into the event, so it works for
     read-only calendar links too. Someone taken off the family list:
     theirs goes back to nobody. A signed-in person says who they are once
     ("I'm…").

 Routes:
     GET    /api/taking
     POST   /api/taking
     POST   /api/account/me

 Used by:
     server/main.ts, demo/board.ts
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.7.0     2026-12-23   joshua    New file.
                        claude
===============================================================================
*/

import type { Express } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { KEY } from '../shared/taking.ts';
import type { Taker } from '../shared/taking.ts';
import type { ReqLike } from './access/http.ts';
import { isRealDay } from './dates.ts';

export function setup({
  app,
  db,
  userOf,
  broadcast,
  onGive = () => {}
}: {
  app: Express;
  db: DatabaseSync;
  // 🙋 given to someone: a message to their phone (server/notify.ts)
  onGive?: (g: { who: string; by: string | null; title: string; date: string; every: boolean }) => unknown;
  userOf: (req: ReqLike) => { id: string } | null; // the signed-in person (server/access/access.ts)
  broadcast: (event: string, data: unknown) => void;
}) {
  const q = {
    people: db.prepare('SELECT id, name, kid FROM people ORDER BY sort'),
    all: db.prepare('SELECT key, who, by, at FROM taking'),
    put: db.prepare(
      'INSERT INTO taking (key, who, by, at) VALUES (?, ?, ?, ?) ON CONFLICT(key) DO UPDATE SET who = excluded.who, by = excluded.by, at = excluded.at'
    ),
    del: db.prepare('DELETE FROM taking WHERE key = ?'),
    // a series' own ones: `cal|uid|` and a date
    delOwn: db.prepare("DELETE FROM taking WHERE key LIKE ? ESCAPE '\\' AND key != ?"),
    me: db.prepare('SELECT person FROM me WHERE account = ?'),
    setMe: db.prepare(
      'INSERT INTO me (account, person) VALUES (?, ?) ON CONFLICT(account) DO UPDATE SET person = excluded.person'
    )
  };
  const ids = () => new Set((q.people.all() as { id: string }[]).map(p => p.id));
  const meOf = (req: ReqLike, on = ids()) => {
    const u = userOf(req);
    const p = u && (q.me.get(u.id) as { person: string } | undefined)?.person;
    return p && on.has(p) ? p : null;
  };

  // who's taking what: only people still on the family list
  const takers = (on = ids()) => {
    const out: Record<string, Taker> = {};
    for (const r of q.all.all() as unknown as (Taker & { key: string })[])
      if (r.who === '' || on.has(r.who)) out[r.key] = { who: r.who, by: r.by && on.has(r.by) ? r.by : null, at: r.at };
    return out;
  };
  app.get('/api/taking', (req, res) => {
    const on = ids();
    res.set('Cache-Control', 'no-store').json({ takers: takers(on), me: meOf(req, on) });
  });

  // ------------------------------------------------ //
  // | Giving one out: every time, or just this one | //
  // ------------------------------------------------ //
  app.post('/api/taking', (req, res) => {
    const b = (req.body || {}) as { key?: unknown; who?: unknown; every?: unknown; title?: unknown; date?: unknown };
    const key = String(b.key ?? '');
    const m = KEY.exec(key);
    if (!m || (m[1] && m[1] !== '*' && !isRealDay(m[1])))
      return res.status(400).json({ error: 'That isn’t an event on the board' });
    const on = ids();
    const who = b.who == null || b.who === '' ? '' : String(b.who);
    if (who && !on.has(who)) return res.status(400).json({ error: 'Who’s taking it?' });
    const by = meOf(req, on);
    const own = m[1] && m[1] !== '*';
    if (b.every && own) {
      // every time it comes round: the series' key, and the ones given just once go
      const series = key.slice(0, -m[1].length) + '*';
      q.delOwn.run(key.slice(0, -m[1].length).replace(/[\\%_]/g, c => '\\' + c) + '%', series);
      if (who) q.put.run(series, who, by, Date.now());
      else q.del.run(series);
    } else if (who || own)
      q.put.run(key, who, by, Date.now()); // '' on one of a series: nobody, just this one
    else q.del.run(key);
    broadcast('taking', { at: Date.now() });
    // its name and day, for the message (only words: the board doesn't look the event up)
    const title = String(b.title ?? '').slice(0, 200);
    const date = String(b.date ?? '');
    if (who && title) void onGive({ who, by, title, date: isRealDay(date) ? date : '', every: !!(b.every && own) });
    res.json({ ok: true });
  });

  // ---------------------------------- //
  // | "I'm…": a signed-in person, once | //
  // ---------------------------------- //
  app.post('/api/account/me', (req, res) => {
    const u = userOf(req);
    if (!u) return res.status(401).json({ error: 'Sign in first' });
    const person = String((req.body || {}).person ?? '');
    if (person && !ids().has(person)) return res.status(400).json({ error: 'Pick someone on the family list' });
    q.setMe.run(u.id, person);
    broadcast('taking', { at: Date.now() });
    res.json({ me: person || null });
  });
  const people = () => q.people.all() as { id: string; name: string; kid: number }[];
  return { takers: () => takers(), people };
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
