/*
===============================================================================
 Family Chalk Planner | Server | hapage.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-05
 Updated:   2026-12-05

 Purpose:
     🏠 The Home Assistant page's settings (kept as kv 'hapage'): every
     screen reads them, only an admin changes them (server/access/
     access.ts). Its address is the only other site the board's pages may
     show inside them (frame-src).

     GET  /api/hapage    the address and the dashboards
     POST /api/hapage    saves them (an empty address turns the page off)

 Used by:
     server/main.ts, server/access/access.ts
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0    2026-12-05   joshua    New file.
                        claude
===============================================================================
*/

import type { Express } from 'express';
import { cleanHaPage } from '../shared/hapage.ts';
import type { HaPage } from '../shared/hapage.ts';
import type { Kv } from './kv.ts';

const OFF: HaPage = { url: '', dashboards: [] };
const load = (kv: Kv) => kv.get<HaPage>('hapage') || OFF;

// the address the board's pages may show (null: none)
export const haOrigin = (kv: Kv): string | null => load(kv).url || null;

export function setup({
  app,
  kv,
  broadcast
}: {
  app: Express;
  kv: Kv;
  broadcast: (event: string, data: unknown) => void;
}) {
  app.get('/api/hapage', (_req, res) => res.json(load(kv)));
  app.post('/api/hapage', (req, res) => {
    const page = cleanHaPage(req.body);
    if (typeof page === 'string') return res.status(400).json({ error: page });
    kv.set('hapage', page);
    broadcast('hapage', {});
    res.json(page);
  });
}
