/*
===============================================================================
 Family Chalk Planner | Server | packed.ts
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-23
 Updated:   2026-12-23

 Purpose:
     🎒 Packed lunches: what goes in each kid's lunch on a school day. Nobody
     is given one unless someone chooses who's packing it; until then it's
     "to pack" for every grown-up, and whoever gets to it ticks it packed.
     Their items go on the 🛒 shopping list, less what the pantry has.
     Kept in the packed table; a kid taken off the board takes theirs
     along, and a grown-up taken off leaves theirs to nobody.

 Routes:
     GET    /api/packed
     POST   /api/packed
     POST   /api/packed/check
     POST   /api/packed/shop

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
import { addDays, isRealDay as isDay } from './dates.ts';
import { same } from './shopping.ts';
import type * as shopping from './shopping.ts';

export interface Packed {
  kid: string;
  date: string;
  items: string[];
  packed: boolean;
  who: string | null; // the grown-up packing it; null: whoever gets to it
}
const item = (v: unknown) =>
  String(v ?? '')
    .replace(/[\r\n<>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);
const MAX_DAYS = 31;

export function setup({
  app,
  db,
  shop,
  broadcast
}: {
  app: Express;
  db: DatabaseSync;
  broadcast: (event: string, data: unknown) => void;
  shop: ReturnType<typeof shopping.setup>; // the shopping list: adding to it, and its route helpers
}) {
  const q = {
    people: db.prepare('SELECT id, name, kid FROM people ORDER BY sort, rowid'),
    range: db.prepare('SELECT kid, date, items, packed, who FROM packed WHERE date >= ? AND date < ? ORDER BY date'),
    put: db.prepare(
      `INSERT INTO packed (kid, date, items, packed, who) VALUES (?, ?, ?, 0, ?)
       ON CONFLICT(kid, date) DO UPDATE SET items = excluded.items, who = excluded.who`
    ),
    del: db.prepare('DELETE FROM packed WHERE kid = ? AND date = ?'),
    check: db.prepare('UPDATE packed SET packed = ? WHERE kid = ? AND date = ?'),
    // each kid's last lunch before a day (same as last time)
    last: db.prepare(
      'SELECT kid, items FROM packed p WHERE date = (SELECT MAX(date) FROM packed WHERE kid = p.kid AND date < ?)'
    )
  };
  const people = () => q.people.all() as { id: string; name: string; kid: number }[];
  // the days asked for, of the people on the board now
  function lunches(from: string, days: number): Packed[] {
    const ps = people();
    const kids = new Set(ps.filter(p => p.kid).map(p => p.id));
    const grown = new Set(ps.filter(p => !p.kid).map(p => p.id));
    return (
      q.range.all(from, addDays(from, days)) as {
        kid: string;
        date: string;
        items: string;
        packed: number;
        who: string | null;
      }[]
    )
      .filter(r => kids.has(r.kid))
      .map(r => ({
        kid: r.kid,
        date: r.date,
        items: JSON.parse(r.items),
        packed: !!r.packed,
        who: r.who && grown.has(r.who) ? r.who : null
      }));
  }
  const range = (b: Record<string, unknown>) => {
    const from = isDay(b.from) ? (b.from as string) : '';
    const days = Math.min(MAX_DAYS, Math.max(1, Math.round(Number(b.days) || 7)));
    return { from, days };
  };

  app.get('/api/packed', (req, res) => {
    const { from, days } = range(req.query as Record<string, unknown>);
    if (!from) return res.status(400).json({ error: 'Which day?' });
    const ps = people();
    res.set('Cache-Control', 'no-store').json({
      kids: ps.filter(p => p.kid).map(p => ({ id: p.id, name: p.name })),
      grownups: ps.filter(p => !p.kid).map(p => ({ id: p.id, name: p.name })),
      lunches: lunches(from, days),
      last: Object.fromEntries(
        (q.last.all(from) as { kid: string; items: string }[])
          .filter(r => ps.some(p => p.kid && p.id === r.kid))
          .map(r => [r.kid, JSON.parse(r.items)])
      )
    });
  });

  // ------------------------------------ //
  // | What goes in it, and who packs it | //
  // ------------------------------------ //
  app.post('/api/packed', (req, res) => {
    const b = (req.body || {}) as Record<string, unknown>;
    const ps = people();
    if (!ps.some(p => p.kid && p.id === b.kid)) return res.status(400).json({ error: 'Whose lunch?' });
    if (!isDay(b.date)) return res.status(400).json({ error: 'Which day?' });
    const who = b.who == null || b.who === '' ? null : String(b.who);
    if (who && !ps.some(p => !p.kid && p.id === who)) return res.status(400).json({ error: 'Who’s packing it?' });
    const items: string[] = [];
    for (const raw of Array.isArray(b.items) ? b.items.slice(0, 20) : []) {
      const n = item(raw);
      if (n && !items.some(i => same(i, n))) items.push(n);
    }
    if (items.length) q.put.run(String(b.kid), b.date as string, JSON.stringify(items), who);
    else q.del.run(String(b.kid), b.date as string);
    broadcast('packed', { at: Date.now() });
    res.json({ ok: true });
  });
  app.post('/api/packed/check', (req, res) => {
    const b = (req.body || {}) as Record<string, unknown>;
    const r = q.check.run(b.packed ? 1 : 0, String(b.kid), String(b.date));
    if (!r.changes) return res.status(404).json({ error: 'That lunch isn’t on the board' });
    broadcast('packed', { at: Date.now() });
    res.json({ ok: true });
  });

  // the ones still to pack, on the shopping list
  app.post(
    '/api/packed/shop',
    shop.guard(async b => {
      const { from, days } = range(b);
      if (!from) throw shop.refuse('Which day?');
      return shop.shop(
        lunches(from, days)
          .filter(l => !l.packed)
          .flatMap(l => l.items)
      );
    })
  );
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
