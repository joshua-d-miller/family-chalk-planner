/*
===============================================================================
 Family Chalk Planner | Server | screenpower.ts
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-11-30
 Updated:   2026-12-23

 Purpose:
     Turning a screen off for real in its overnight hours ("Turn the
     screen off"), for screens that can't do it from the page (Fully Kiosk
     can, web/src/lib/wallScreen.ts). The admin console says how, for each
     screen:
       - Home Assistant (the Home Assistant app): an entity it turns off
         and on again, such as the tablet's screen from its FreeKiosk or
         Fully Kiosk integration, a TV or a smart plug
       - FreeKiosk: the tablet's own REST API on the home network
         (POST /api/screen/off and /api/screen/on, its X-Api-Key)
     The screen only says when its overnight hours start and end; the
     board makes the call, so a screen can never make it call anything
     else. A FreeKiosk address must be on the home network, and its key is
     kept encrypted (the same key as the calendar passwords).

 Routes:
     POST   /api/screen/power             (a paired screen: its own)
     GET    /api/devices/screenpower      (admins)
     POST   /api/devices/screenpower      (admins)

 Used by:
     server/main.ts
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.4.0     2026-11-30   joshua    New file.
                        claude

 1.5.0     2026-12-06   joshua    A screen that's off, turned on now when its
                        claude    motion sensor sees someone.

 1.7.0     2026-12-23   joshua    Says the board isn't connected to Home
                        claude    Assistant (not "isn't the app").
===============================================================================
*/

import net from 'node:net';
import type { Express, Request } from 'express';
import type { Kv } from './kv.ts';
import type { HomeAssistant } from './homeassistant.ts';
import { privateIp } from './media.ts';

export type Power = { how: 'ha'; entity: string } | { how: 'freekiosk'; address: string; key?: string };

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ----------------------------------------- //
// | Checking what the admin console sends | //
// ----------------------------------------- //
// A Home Assistant entity ("switch.kitchen_tablet_screen"), or a FreeKiosk  //
// address on the home network ("192.168.1.40" or "192.168.1.40:8080").      //
// Anything else is refused with what's wrong.                               //
export function cleanPower(raw: unknown, haApp: boolean): Power | null | string {
  if (raw === null) return null;
  const v = (raw || {}) as Record<string, unknown>;
  if (v.how === 'ha') {
    if (!haApp) return 'Home Assistant can turn screens off only when the board is the Home Assistant app';
    const entity = String(v.entity || '').trim();
    if (!/^[a-z_]{1,30}\.[a-z0-9_]{1,80}$/.test(entity)) return 'Type the entity, like switch.kitchen_tablet_screen';
    return { how: 'ha', entity };
  }
  if (v.how === 'freekiosk') {
    const address = String(v.address || '').trim();
    const m = /^([0-9.]+|\[[0-9a-fA-F:]+\])(?::(\d{1,5}))?$/.exec(address);
    const ip = m?.[1].replace(/^\[|\]$/g, '') || '';
    const port = Number(m?.[2] || 8080);
    // on the home network: a private address (not "any", nor a multicast one)
    const home = net.isIP(ip) && privateIp(ip) && !/^(0\.|22[4-9]\.|2[3-5]\d\.|::$|ff)/i.test(ip);
    if (!m || !home || port < 1 || port > 65535)
      return 'Type the tablet’s address on your home network, like 192.168.1.40 (FreeKiosk shows it)';
    const key = String(v.key ?? '').trim();
    if (key.length > 200 || /[\r\n]/.test(key)) return 'That key doesn’t look right';
    return { how: 'freekiosk', address: m[2] ? address : `${address}:8080`, ...(key ? { key } : {}) };
  }
  return 'Pick Home Assistant or FreeKiosk';
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// -------------- //
// | The routes | //
// -------------- //
export function setup({
  app,
  kv,
  ha,
  deviceOf,
  seal,
  reveal,
  log = console
}: {
  app: Express;
  kv: Kv;
  ha: HomeAssistant | null;
  deviceOf: (req: Request) => { id: string; name: string } | null;
  seal: (v: string) => string;
  reveal: (v: string) => string;
  log?: Pick<Console, 'log'>;
}) {
  const all = () => kv.get<Record<string, Power>>('screenpower') || {};

  // ----------------------------------- //
  // | On again when the night is over | //
  // ----------------------------------- //
  // A screen that's really off may not run its page until it's on again, so //
  // the board turns it on itself when that screen said its night ends. The  //
  // wake keeps the screen's way as it was when it went off (an admin may    //
  // change it overnight), and if the tablet can't be reached it tries       //
  // again: after 1, 2, 4, 8, 16 minutes, then every 30 for about two hours. //
  // Kept in kv 'screenwake', so a board started again overnight still does  //
  // it.                                                                     //
  type Wake = { at: number; p: Power; tries?: number };
  const RETRY_MIN = [1, 2, 4, 8, 16, 30, 30, 30];
  const wakes = () => kv.get<Record<string, Wake>>('screenwake') || {};
  const timers = new Map<string, NodeJS.Timeout>();
  function setWake(id: string, w: Wake | null) {
    clearTimeout(timers.get(id));
    timers.delete(id);
    const map = wakes();
    if (w) map[id] = w;
    else delete map[id];
    kv.set('screenwake', map);
    if (!w) return;
    const t = setTimeout(() => void inTurn(id, () => wake(id)), Math.max(0, w.at - Date.now()));
    t.unref?.();
    timers.set(id, t);
  }
  async function wake(id: string) {
    const w = wakes()[id];
    if (!w) return; // (turned on meanwhile)
    try {
      await turn(w.p, false);
      setWake(id, null);
    } catch (e) {
      const tries = (w.tries || 0) + 1;
      log.log(`Chalk Planner: couldn't turn a screen on again (try ${tries}): ${(e as Error).message}`);
      if (tries > RETRY_MIN.length) setWake(id, null);
      else setWake(id, { ...w, at: Date.now() + RETRY_MIN[tries - 1] * 60e3, tries });
    }
  }

  // --------------------------------- //
  // | One screen's commands in turn | //
  // --------------------------------- //
  // Off and on for one screen go one after the other, never at once: an    //
  // "on" can't overtake a slower "off" and leave the screen dark.           //
  const queues = new Map<string, Promise<unknown>>();
  function inTurn<T>(id: string, fn: () => Promise<T>): Promise<T> {
    const next = (queues.get(id) || Promise.resolve()).then(fn, fn);
    queues.set(
      id,
      next.catch(() => {})
    );
    return next;
  }
  for (const [id, w] of Object.entries(wakes())) if (w && typeof w === 'object') setWake(id, w);

  // -------------------------------------- //
  // | Off, or on again: one screen's way | //
  // -------------------------------------- //
  async function turn(p: Power, off: boolean) {
    if (p.how === 'ha') {
      if (!ha) throw new Error('The board isn’t connected to Home Assistant');
      await ha.service('homeassistant', off ? 'turn_off' : 'turn_on', { entity_id: p.entity });
      return;
    }
    const r = await fetch(`http://${p.address}/api/screen/${off ? 'off' : 'on'}`, {
      method: 'POST',
      headers: p.key ? { 'X-Api-Key': reveal(p.key) } : {},
      redirect: 'error', // (only the tablet itself, never somewhere it points to)
      signal: AbortSignal.timeout(8000)
    });
    if (r.status === 401) throw new Error('FreeKiosk didn’t accept the key');
    if (r.status === 403) throw new Error('FreeKiosk’s control commands are turned off');
    if (!r.ok) throw new Error(`FreeKiosk answered ${r.status}`);
  }

  // a paired screen: its overnight hours started ({ off: true }) or ended ({ off: false })
  app.post('/api/screen/power', async (req, res) => {
    const dev = deviceOf(req);
    if (!dev) return res.status(401).json({ error: 'Pair this screen first', pair: true });
    const { off, until } = (req.body || {}) as { off?: unknown; until?: unknown };
    if (typeof off !== 'boolean') return res.status(400).json({ error: 'Off or on' });
    const p = all()[dev.id];
    if (!p) return res.json({ how: null }); // nothing set up: the page's own way (black, the device's sleep)
    // when to turn it on again by itself: within the next day, else in 12 hours
    const soon = typeof until === 'number' && until > Date.now() && until <= Date.now() + 864e5;
    const at = soon ? until : Date.now() + 12 * 3600e3;
    try {
      await inTurn(dev.id, async () => {
        if (off) setWake(dev.id, { at, p });
        try {
          await turn(p, off);
          if (!off) setWake(dev.id, null);
        } catch (e) {
          // (an "on" that didn't get through: the board keeps trying, as when the night ends)
          if (!off) setWake(dev.id, { at: Date.now() + RETRY_MIN[0] * 60e3, p, tries: 1 });
          throw e;
        }
      });
      res.json({ how: p.how });
    } catch (e) {
      log.log(`Chalk Planner: couldn't turn ${dev.name}'s screen ${off ? 'off' : 'on'}: ${(e as Error).message}`);
      res.status(502).json({ error: (e as Error).message, how: p.how });
    }
  });

  // ---------------------------- //
  // | The admin console's side | //
  // ---------------------------- //
  // Each screen's way, without its key (only whether it has one)            //
  app.get('/api/devices/screenpower', (_req, res) => {
    const out: Record<string, unknown> = {};
    for (const [id, p] of Object.entries(all()))
      out[id] = p.how === 'freekiosk' ? { how: p.how, address: p.address, hasKey: !!p.key } : p;
    res.json({ screens: out, ha: !!ha });
  });
  app.post('/api/devices/screenpower', (req, res) => {
    const id = String(req.body?.id || '');
    if (!/^[\w-]{1,40}$/.test(id)) return res.status(400).json({ error: 'Screen not found' });
    const before = all()[id];
    const raw = req.body?.value;
    // a FreeKiosk key left empty keeps the one already saved for that tablet
    const keep = raw?.how === 'freekiosk' && !raw.key && before?.how === 'freekiosk' ? before.key : undefined;
    const p = cleanPower(raw, !!ha);
    if (typeof p === 'string') return res.status(400).json({ error: p });
    const map = all();
    if (!p) delete map[id];
    else if (p.how === 'freekiosk' && (p.key || keep)) map[id] = { ...p, key: p.key ? seal(p.key) : keep };
    else map[id] = p;
    kv.set('screenpower', map);
    res.json({ ok: true });
  });

  // a screen that's off, turned on now (motion: server/motion.ts); nothing when it isn't off
  async function wakeNow(id: string) {
    if (!wakes()[id]) return;
    await inTurn(id, () => wake(id));
  }
  return { wakeNow };
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
