/*
===============================================================================
 Family Chalk Planner | Server | shopping.ts
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-23
 Updated:   2026-12-23

 Purpose:
     The 🛒 shopping list. One list, never two copies: with Home Assistant
     and a to-do list picked in ⚙️ Board, that list is it (Home Assistant
     keeps it); otherwise the board keeps its own (the shopping table).
     Meals remember their ingredients by name (meal_ingredients), and the
     meal plan's go on the list, skipping what's on it already and what
     🥫 Pantry has. Ticking one off can put it in the pantry. Each thing
     can say how much (Home Assistant keeps that as the item's
     description), and the board remembers each thing's aisle by its name
     (aisles), so the list is grouped the way the store is.

 Routes:
     GET    /api/shopping
     POST   /api/shopping/item
     POST   /api/shopping/check
     POST   /api/shopping/change
     POST   /api/shopping/clear
     POST   /api/shopping/from-meals
     GET    /api/meals/ingredients
     POST   /api/meals/ingredients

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

import crypto from 'node:crypto';
import type { Express } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import type { HomeAssistant } from './homeassistant.ts';

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ----------------------------- //
// | What a list item is, and | //
// | where the list is kept   | //
// ----------------------------- //
export interface ShopItem {
  id: string;
  name: string;
  done: boolean;
  amount?: string; // how much ("2 lb"), if anyone said
  aisle?: string; // where it is in the store (kept by its name, not with the item)
}
export interface ShopStore {
  items(): Promise<ShopItem[]>;
  add(name: string, amount: string): Promise<void>;
  check(id: string, done: boolean): Promise<void>;
  amount(id: string, amount: string): Promise<void>;
  clear(): Promise<void>; // the ticked ones
}
const MAX = 300;
const name = (v: unknown) =>
  String(v ?? '')
    .replace(/[\r\n<>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);
const short = (v: unknown) => name(v).slice(0, 30); // how much, an aisle
// shortcut: "egg" and "eggs" are different things; a plural rule when families ask
export const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

// ---------------------- //
// | The board's own list | //
// ---------------------- //
export function boardStore(db: DatabaseSync): ShopStore {
  const q = {
    all: db.prepare('SELECT id, name, done, amount FROM shopping ORDER BY sort, rowid'),
    add: db.prepare(
      'INSERT INTO shopping (id, name, done, amount, sort) VALUES (?, ?, 0, ?, COALESCE((SELECT MAX(sort) + 1 FROM shopping), 0))'
    ),
    check: db.prepare('UPDATE shopping SET done = ? WHERE id = ?'),
    amount: db.prepare('UPDATE shopping SET amount = ? WHERE id = ?'),
    clear: db.prepare('DELETE FROM shopping WHERE done = 1')
  };
  return {
    items: async () =>
      (q.all.all() as { id: string; name: string; done: number; amount: string | null }[]).map(r => ({
        id: r.id,
        name: r.name,
        done: !!r.done,
        ...(r.amount ? { amount: r.amount } : {})
      })),
    add: async (n, amount) => void q.add.run('s' + crypto.randomBytes(5).toString('hex'), n, amount || null),
    check: async (id, done) => void q.check.run(done ? 1 : 0, id),
    amount: async (id, amount) => void q.amount.run(amount || null, id),
    clear: async () => void q.clear.run()
  };
}

// ------------------------------------------------------- //
// | Home Assistant's to-do list (it keeps it: no copy here) | //
// ------------------------------------------------------- //
export function haStore(ha: HomeAssistant, entity: string): ShopStore {
  return {
    items: async () =>
      (await ha.todoItems(entity)).map(i => ({
        id: i.uid,
        name: i.summary,
        done: i.status === 'completed',
        ...(i.description ? { amount: i.description } : {}) // how much: the item's description there
      })),
    add: async (n, amount) => void (await ha.addTodo(entity, n, amount)),
    check: async (id, done) => void (await ha.setTodo(entity, id, done)),
    amount: async (id, amount) => void (await ha.describeTodo(entity, id, amount)),
    clear: async () => void (await ha.clearTodos(entity))
  };
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// -------------- //
// | The routes | //
// -------------- //
export function setup({
  app,
  db,
  store,
  ha,
  toPantry,
  broadcast
}: {
  app: Express;
  db: DatabaseSync;
  store: ShopStore;
  ha: boolean; // the list is Home Assistant's
  toPantry: (name: string) => void; // server/pantry.ts
  broadcast: (event: string, data: unknown) => void;
}) {
  // each thing's aisle, by its name (the same flour next week is in Baking too)
  const aisle = {
    all: db.prepare('SELECT name, aisle FROM aisles'),
    put: db.prepare(
      'INSERT INTO aisles (name, aisle) VALUES (?, ?) ON CONFLICT(name) DO UPDATE SET aisle = excluded.aisle'
    ),
    del: db.prepare('DELETE FROM aisles WHERE name = ?')
  };
  const view = async () => {
    const aisles = new Map(
      (aisle.all.all() as { name: string; aisle: string }[]).map(r => [r.name.toLowerCase(), r.aisle])
    );
    const items = (await store.items()).map(i => {
      const a = aisles.get(i.name.toLowerCase());
      return a ? { ...i, aisle: a } : i;
    });
    return { items, ha, aisles: [...new Set(aisles.values())].sort((x, y) => x.localeCompare(y)) };
  };
  const changed = async () => {
    const v = await view();
    broadcast('shopping', v);
    return v;
  };
  // the list, for a route: Home Assistant not answering is a 502, said plainly
  const guard =
    (fn: (body: Record<string, unknown>) => Promise<unknown>) =>
    async (req: { body?: unknown }, res: import('express').Response) => {
      try {
        res.set('Cache-Control', 'no-store').json(await fn((req.body || {}) as Record<string, unknown>));
      } catch (e) {
        const err = e as Error & { status?: number };
        res.status(err.status || 502).json({ error: err.message });
      }
    };
  const refuse = (message: string) => Object.assign(new Error(message), { status: 400 });

  // adds the names not on the list yet (a ticked one comes back unticked); says which were there
  async function addAll(names: string[], amount = '') {
    const items = await store.items();
    const already: string[] = [];
    const added: string[] = [];
    for (const n of names) {
      const there = items.find(i => same(i.name, n));
      if (there && amount && amount !== there.amount) await store.amount(there.id, amount); // (how much now)
      if (there && !there.done) already.push(there.name);
      else if (there) {
        await store.check(there.id, false);
        added.push(there.name);
      } else {
        if (items.length + added.length >= MAX) throw refuse(`Up to ${MAX} things on the shopping list`);
        await store.add(n, amount);
        added.push(n);
      }
    }
    return { added, already };
  }

  app.get('/api/shopping', guard(view));
  app.post(
    '/api/shopping/item',
    guard(async b => {
      const n = name(b.name);
      if (!n) throw refuse('What is it?');
      await addAll([n], short(b.amount));
      return changed();
    })
  );
  // how much, and its aisle (kept by its name)
  app.post(
    '/api/shopping/change',
    guard(async b => {
      const it = (await store.items()).find(i => i.id === b.id);
      if (!it) throw refuse('That isn’t on the list');
      if (b.amount !== undefined && short(b.amount) !== (it.amount || '')) await store.amount(it.id, short(b.amount));
      if (b.aisle !== undefined) {
        const a = short(b.aisle);
        if (a) aisle.put.run(it.name, a);
        else aisle.del.run(it.name);
      }
      return changed();
    })
  );
  app.post(
    '/api/shopping/check',
    guard(async b => {
      const it = (await store.items()).find(i => i.id === b.id);
      if (!it) throw refuse('That isn’t on the list');
      await store.check(it.id, !!b.done);
      if (b.done && b.pantry) toPantry(it.name);
      return changed();
    })
  );
  app.post(
    '/api/shopping/clear',
    guard(async () => {
      await store.clear();
      return changed();
    })
  );

  // ------------------------------- //
  // | Meals and their ingredients | //
  // ------------------------------- //
  const ing = {
    get: db.prepare('SELECT items FROM meal_ingredients WHERE meal = ?'),
    put: db.prepare(
      'INSERT INTO meal_ingredients (meal, items) VALUES (?, ?) ON CONFLICT(meal) DO UPDATE SET items = excluded.items'
    ),
    del: db.prepare('DELETE FROM meal_ingredients WHERE meal = ?')
  };
  const ingredientsOf = (meal: string): string[] =>
    JSON.parse((ing.get.get(name(meal)) as { items: string } | undefined)?.items || '[]');

  app.get('/api/meals/ingredients', (req, res) => {
    res.set('Cache-Control', 'no-store').json({ items: ingredientsOf(String(req.query.meal || '')) });
  });
  app.post('/api/meals/ingredients', (req, res) => {
    const b = (req.body || {}) as { meal?: unknown; items?: unknown };
    const meal = name(b.meal);
    if (!meal) return res.status(400).json({ error: 'Which meal?' });
    const items: string[] = [];
    for (const raw of Array.isArray(b.items) ? b.items.slice(0, 40) : []) {
      const n = name(raw);
      if (n && !items.some(i => same(i, n))) items.push(n);
    }
    if (items.length) ing.put.run(meal, JSON.stringify(items));
    else ing.del.run(meal);
    res.json({ items });
  });

  // names for the list, less what the pantry has (the meal plan's, packed lunches': server/packed.ts)
  async function shop(names: string[]) {
    const pantry = (db.prepare('SELECT name FROM pantry').all() as { name: string }[]).map(p => p.name);
    const want: string[] = [];
    const inPantry: string[] = [];
    for (const n of names) {
      if (want.some(w => same(w, n)) || inPantry.some(w => same(w, n))) continue;
      (pantry.some(p => same(p, n)) ? inPantry : want).push(n);
    }
    const r = await addAll(want);
    return { ...r, inPantry, ...(await changed()) };
  }

  // the meal plan's (not the ones ticked off as eaten)
  app.post(
    '/api/shopping/from-meals',
    guard(async () => {
      const meals = (db.prepare('SELECT title FROM meals WHERE done = 0').all() as { title: string }[]).map(
        m => m.title
      );
      return shop(meals.flatMap(ingredientsOf));
    })
  );
  return { shop, guard, refuse };
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
