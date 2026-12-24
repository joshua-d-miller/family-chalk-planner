/*
===============================================================================
 Family Chalk Planner | Server | settings-routes.ts
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-11-06
 Updated:   2026-12-23

 Purpose:
     Admin console → ⚙️ Board: the settings that used to need .env (the
     fields are in settings.ts). Saving restarts the board (a few seconds)
     so everything picks the new values up; screens reconnect.

 Routes:
     GET    /api/board-settings
     POST   /api/board-settings
     POST   /api/board-settings/caldav-test
     GET    /api/board-settings/geocode
     GET    /api/board-settings/ha-switch
     POST   /api/board-settings/ha-switch
     POST   /api/board-settings/ha-switch-back

 Used by:
     server/main.ts
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 0.13.0    2026-11-06   joshua    Move photos, pages and the console's board
                        claude    settings into TypeScript modules.

                                  Server and tests are all TypeScript (ES
                                  modules).

 1.7.0     2026-12-23   joshua    Says whether the board is connected to Home
                        claude    Assistant, and whether it is the app.

                                  Switching to Home Assistant's calendars, the
                                  old one kept, and switching back.
===============================================================================
*/

import type { Express, Request } from 'express';
import { caldavCalendars } from './calendar/source.ts';
import { haApp } from './access/ingress.ts';

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// -------------- //
// | The routes | //
// -------------- //
export function registerSettingsRoutes(
  app: Express,
  {
    settings,
    env,
    version,
    problems,
    proxySeen,
    keyInfo,
    audit,
    connected,
    calendarSwitch
  }: {
    settings: {
      view: () => Record<string, unknown>;
      save: (
        v: Record<string, unknown> | null | undefined
      ) => { errors: Record<string, string> } | { changed: string[] };
    };
    env: NodeJS.ProcessEnv;
    version: string;
    problems: () => Record<string, string>; // what's wrong (calendar, fonts), shown at the top
    proxySeen: () => unknown;
    keyInfo: () => unknown;
    audit: (req: Request, what: string, info: Record<string, string>) => void;
    connected: boolean; // to Home Assistant: as its app, or with an address and token
    // switching to Home Assistant's calendars and back (server/calendar/match.ts); null in the demo
    calendarSwitch: {
      provider: string; // the board's calendar now: 'caldav' | 'google' | 'homeassistant'
      pairs: (() => Promise<{ board: string; name: string; ha: string | null; haName: string | null }[]>) | null;
      kv: { get: <T>(k: string) => T | null; set: (k: string, v: unknown) => void };
    } | null;
  }
) {
  // --------------------------- //
  // | Restarting after a save | //
  // --------------------------- //
  // A second later, so the console gets its answer first. systemd (or       //
  // Docker) starts the board again with the new settings.                   //
  function restartSoon(why: string) {
    // the service manager starts it again
    setTimeout(() => {
      console.log(`Chalk Planner: restarting to apply ${why}`);
      process.exit(3);
    }, 400);
  }

  app.get('/api/board-settings', (req, res) => {
    res.set('Cache-Control', 'no-store').json({
      ...settings.view(),
      version,
      problems: problems(),
      proxySeen: proxySeen(),
      key: keyInfo(),
      here: `${req.protocol}://${req.get('host')}`,
      homeAssistant: connected, // its calendars, to-do lists and alerts can be picked
      haApp: haApp(), // the board is the Home Assistant app (its sign-in, its people's roles)
      timezones: typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('timeZone') : []
    });
  });

  app.post('/api/board-settings', (req, res) => {
    const r = settings.save((req.body || {}).values);
    if ('errors' in r) return res.status(400).json({ error: 'Some settings need fixing', errors: r.errors });
    if (!r.changed.length) return res.json({ ok: true, restarting: false });
    audit(req, 'settings.changed', { target: 'board settings', detail: r.changed.join(', ') }); // names only, never values
    res.json({ ok: true, restarting: true, changed: r.changed });
    restartSoon('new settings');
  });

  // ------------------------------------------------- //
  // | Home Assistant's calendars, the old one kept | //
  // ------------------------------------------------- //
  // A board connected to Home Assistant after the fact can read its        //
  // calendars instead of its own account's. The account's settings (and   //
  // password) stay as they were, switched off, and calendarBefore says    //
  // what to switch back to. Calendar links are never touched.             //
  type Before = { provider: string; at: string };
  app.get('/api/board-settings/ha-switch', async (_req, res) => {
    if (!calendarSwitch) return res.status(404).json({ error: 'Not on this board' });
    const before = calendarSwitch.kv.get<Before>('calendarBefore');
    const { provider, pairs } = calendarSwitch;
    try {
      res.json({ provider, before, pairs: provider !== 'homeassistant' && pairs ? await pairs() : [] });
    } catch (e) {
      res.status(502).json({ error: (e as Error).message });
    }
  });
  app.post('/api/board-settings/ha-switch', (req, res) => {
    if (!calendarSwitch?.pairs || calendarSwitch.provider === 'homeassistant')
      return res.status(409).json({ error: 'The board already reads Home Assistant’s calendars, or isn’t connected' });
    const r = settings.save({
      CALENDAR_PROVIDER: 'homeassistant',
      HA_CALENDARS: JSON.stringify((req.body || {}).calendars ?? null)
    });
    if ('errors' in r) return res.status(400).json({ error: 'Some settings need fixing', errors: r.errors });
    calendarSwitch.kv.set('calendarBefore', { provider: calendarSwitch.provider, at: new Date().toISOString() });
    audit(req, 'settings.changed', { target: 'board settings', detail: 'calendars: Home Assistant’s' });
    res.json({ ok: true, restarting: true });
    restartSoon('Home Assistant’s calendars');
  });
  app.post('/api/board-settings/ha-switch-back', (req, res) => {
    const before = calendarSwitch?.kv.get<Before>('calendarBefore');
    if (!calendarSwitch || !before) return res.status(409).json({ error: 'Nothing to switch back to' });
    const r = settings.save({ CALENDAR_PROVIDER: before.provider });
    if ('errors' in r) return res.status(400).json({ error: 'Some settings need fixing', errors: r.errors });
    calendarSwitch.kv.set('calendarBefore', null);
    audit(req, 'settings.changed', { target: 'board settings', detail: `calendars: back to ${before.provider}` });
    res.json({ ok: true, restarting: true });
    restartSoon('the board’s own calendar again');
  });

  // --------------------- //
  // | Find my calendars | //
  // --------------------- //
  // "Find my calendars": try a CalDAV account and list its calendars (the   //
  // password may be the saved one)                                          //
  app.post('/api/board-settings/caldav-test', async (req, res) => {
    const b = req.body || {};
    const url = String(b.url || env.CALDAV_URL || 'https://caldav.icloud.com/').trim();
    const user = String(b.user ?? env.CALDAV_USER ?? '').trim();
    const pass = b.password ? String(b.password) : env.CALDAV_PASSWORD || env.ICLOUD_APP_PASSWORD || '';
    try {
      if (!/^https?:$/.test(new URL(url).protocol)) throw new Error('not http');
    } catch {
      return res.status(400).json({ error: 'The server address should start with https://' });
    }
    if (!user || !pass) return res.status(400).json({ error: 'Enter the username and password first' });
    try {
      const cals = await caldavCalendars(url, 'Basic ' + Buffer.from(`${user}:${pass}`).toString('base64'));
      res.json({ calendars: cals.map(c => c.name), list: cals });
    } catch (e) {
      const err = e as Error;
      res.status(400).json({ error: err.name === 'TimeoutError' ? 'The calendar server didn’t answer' : err.message });
    }
  });

  // -------------------- //
  // | Weather location | //
  // -------------------- //
  // Weather location: search a town (Open-Meteo geocoding, no account)      //
  app.get('/api/board-settings/geocode', async (req, res) => {
    const q = String(req.query.q || '')
      .trim()
      .slice(0, 80);
    if (q.length < 2) return res.json({ places: [] });
    try {
      const r = await fetch(
        `${env.GEOCODE_URL || 'https://geocoding-api.open-meteo.com'}/v1/search?count=6&language=en&format=json&name=${encodeURIComponent(q)}`,
        { signal: AbortSignal.timeout(10000) }
      );
      const j = (await r.json()) as {
        results?: {
          name: string;
          admin1?: string;
          country?: string;
          latitude: number;
          longitude: number;
          timezone?: string;
        }[];
      };
      res.json({
        places: (j.results || []).map(p => ({
          name: [p.name, p.admin1, p.country].filter(Boolean).join(', '),
          lat: Math.round(p.latitude * 1e4) / 1e4,
          lon: Math.round(p.longitude * 1e4) / 1e4,
          timezone: p.timezone || null
        }))
      });
    } catch {
      res.status(502).json({ error: 'Couldn’t search right now - you can type the latitude and longitude instead' });
    }
  });
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
