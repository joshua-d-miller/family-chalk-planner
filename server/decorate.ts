/*
===============================================================================
 Family Chalk Planner | Server | decorate.ts
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-23
 Updated:   2026-12-23

 Purpose:
     🎀 The board decorates itself: whether it's on (🎨 Board style, off
     until turned on), birthdays too, and the holidays taken down (kv
     'decorate'). What goes up, and when, is worked out on the screens
     (web/src/lib/decorate.ts); nothing here touches the family's art.

 Routes:
     GET    /api/decorate
     POST   /api/decorate         (the board style's, as /api/theme)
     POST   /api/decorate/down    (one holiday taken down)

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
import type { Kv } from './kv.ts';

type Setting = { on: boolean; birthdays: boolean; down: string[] };
const KEEP = 30; // the holidays taken down kept (a year's and more)

export function setup({
  app,
  kv,
  broadcast
}: {
  app: Express;
  kv: Kv;
  broadcast: (event: string, data: unknown) => void;
}) {
  const get = (): Setting => ({ on: false, birthdays: false, down: [], ...(kv.get<Setting>('decorate') || {}) });
  const save = (s: Setting) => {
    kv.set('decorate', s);
    broadcast('decorate', s);
    return s;
  };

  app.get('/api/decorate', (_req, res) => res.set('Cache-Control', 'no-store').json(get()));

  app.post('/api/decorate', (req, res) => {
    const b = (req.body || {}) as Record<string, unknown>;
    const s = get();
    if (typeof b.on === 'boolean') s.on = b.on;
    if (typeof b.birthdays === 'boolean') s.birthdays = b.birthdays;
    res.json(save(s));
  });

  // taken down: this one only (its name and day), until next time
  app.post('/api/decorate/down', (req, res) => {
    const key = (req.body || {}).key;
    if (typeof key !== 'string' || !/^[^|\r\n<>]{1,120}\|\d{4}-\d{2}-\d{2}$/.test(key))
      return res.status(400).json({ error: 'Which one?' });
    const s = get();
    s.down = [...s.down.filter(k => k !== key), key].slice(-KEEP);
    res.json(save(s));
  });
}
