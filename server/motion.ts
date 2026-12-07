/*
===============================================================================
 Family Chalk Planner | Server | motion.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-06
 Updated:   2026-12-06

 Purpose:
     Where each screen's motion comes from, so it can wake when someone
     walks in (and turn itself off when nobody's around: lib/idleOff.ts):
       - Fully Kiosk: its own camera motion detection, heard by the page
       - a Home Assistant motion sensor: the board watches it and tells the
         screen, after turning the screen on if it's really off
         (server/screenpower.ts), because a tablet whose display is off may
         not run its page
       - the screen's own camera: compared on the screen, never sent here
     Set by an admin in the console for each screen; nothing chosen: a tap
     wakes it.

 Routes:
     GET    /api/motion                  (a paired screen: its own)
     GET    /api/devices/motion          (admins)
     POST   /api/devices/motion          (admins)

 Used by:
     server/main.ts
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0     2026-12-06   joshua    New file.
                        claude
===============================================================================
*/

import type { Express, Request } from 'express';
import type { HomeAssistant } from './homeassistant.ts';
import type { Kv } from './kv.ts';

export type Motion = { from: 'fully' } | { from: 'camera' } | { from: 'ha'; entity: string };

// ------------------------- //
// | What may be kept | //
// ------------------------- //
// a source, null (none: a tap wakes it), or what's wrong with it
export function cleanMotion(raw: unknown, haApp: boolean): Motion | null | string {
  if (raw === null || raw === undefined) return null;
  const o = (typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  if (o.from === 'fully' || o.from === 'camera') return { from: o.from };
  if (o.from !== 'ha') return 'Pick where motion comes from';
  if (!haApp) return 'Home Assistant motion needs the board to be the Home Assistant app';
  if (typeof o.entity !== 'string' || !/^binary_sensor\.[a-z0-9_]{1,80}$/.test(o.entity))
    return 'Pick a motion sensor (binary_sensor.…)';
  return { from: 'ha', entity: o.entity };
}

const GAP_MS = 10e3; // a sensor that flaps: one wake per screen in this long

export function setup({
  app,
  kv,
  ha,
  deviceOf,
  broadcast,
  wakeNow,
  reconnectMs,
  log = console
}: {
  app: Express;
  kv: Kv;
  ha: HomeAssistant | null;
  deviceOf: (req: Request) => { id: string; name: string } | null;
  broadcast: (event: string, data: unknown) => void;
  wakeNow: (id: string) => Promise<void>;
  reconnectMs?: number;
  log?: Pick<Console, 'log'>;
}) {
  const all = () => kv.get<Record<string, Motion>>('motion') || {};
  const power = () => kv.get<Record<string, unknown>>('screenpower') || {};

  // ------------------------------------------ //
  // | Home Assistant's sensors, to screens | //
  // ------------------------------------------ //
  const last = new Map<string, number>();
  let stop = () => {};
  function watch() {
    stop();
    stop = () => {};
    if (!ha) return;
    const entities = [
      ...new Set(
        Object.values(all())
          .filter(m => m.from === 'ha')
          .map(m => (m as { entity: string }).entity)
      )
    ];
    if (!entities.length) return;
    stop = ha.watchOn(
      entities,
      entity => {
        for (const [id, m] of Object.entries(all())) {
          if (m.from !== 'ha' || m.entity !== entity) continue;
          if (Date.now() - (last.get(id) || 0) < GAP_MS) continue;
          last.set(id, Date.now());
          void wakeNow(id)
            .catch(e => log.log(`Chalk Planner: couldn't turn a screen on for motion: ${(e as Error).message}`))
            .then(() => broadcast('motion', { id }));
        }
      },
      reconnectMs
    );
  }
  watch();

  // a paired screen: its own source, and whether the board can turn its screen off and on (📴 Screen off)
  app.get('/api/motion', (req, res) => {
    const dev = deviceOf(req);
    if (!dev) return res.status(401).json({ error: 'Pair this screen first', pair: true });
    res.json({ mine: all()[dev.id] || null, power: !!power()[dev.id] });
  });

  // ---------------------------- //
  // | The admin console's side | //
  // ---------------------------- //
  app.get('/api/devices/motion', async (_req, res) => {
    let sensors: { id: string; name: string }[] = [];
    if (ha) sensors = await ha.binarySensors().catch(() => []);
    res.json({ screens: all(), ha: !!ha, sensors });
  });
  app.post('/api/devices/motion', (req, res) => {
    const id = String(req.body?.id || '');
    if (!/^[\w-]{1,40}$/.test(id)) return res.status(400).json({ error: 'Screen not found' });
    const m = cleanMotion(req.body?.value, !!ha);
    if (typeof m === 'string') return res.status(400).json({ error: m });
    const map = all();
    if (m) map[id] = m;
    else delete map[id];
    kv.set('motion', map);
    watch();
    broadcast('motion-source', {});
    res.json({ ok: true });
  });
}
