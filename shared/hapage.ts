/*
===============================================================================
 Family Chalk Planner | Shared | hapage.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-05
 Updated:   2026-12-05

 Purpose:
     🏠 The Home Assistant page's settings: Home Assistant's address and
     the family's dashboards (a name and a path each), checked; and the
     address a dashboard is shown at, with Kiosk Mode's ?kiosk added (Home
     Assistant ignores it without the add-on). Plain data with no browser
     code, so the server and the screens both use it.

 Used by:
     server/hapage.ts, web/src/pages/HomeAssistant.tsx,
     web/src/pages/Settings.tsx
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0    2026-12-05   joshua    New file.
                        claude
===============================================================================
*/

export type HaDashboard = { name: string; path: string };
export type HaPage = { url: string; dashboards: HaDashboard[] }; // url '': the page is off
export const MAX_DASHBOARDS = 8;
const KIOSK = ['kiosk', 'hide_header', 'hide_sidebar']; // Kiosk Mode's own options

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ------------------------ //
// | The settings, checked | //
// ------------------------ //
// The address is only http(s)://host[:port]: it's what the board's        //
// security rules let it show, so nothing else may ride along in it.       //
export function cleanHaPage(raw: unknown): HaPage | string {
  const v = (raw || {}) as { url?: unknown; dashboards?: unknown };
  const typed = String(v.url ?? '')
    .trim()
    .replace(/\/$/, '');
  const list = Array.isArray(v.dashboards) ? v.dashboards : [];
  if (!typed) return { url: '', dashboards: [] };
  let u: URL | null = null;
  try {
    u = new URL(typed);
  } catch {
    /* (said below) */
  }
  // (a name of plain letters, digits, dots and dashes, or an IP: it goes into the security rules as it is)
  if (
    !u ||
    !/^https?:$/.test(u.protocol) ||
    u.origin !== typed.toLowerCase() ||
    !/^([a-z0-9-]+\.)*[a-z0-9-]+$|^\[[0-9a-f:.]+\]$/.test(u.hostname)
  )
    return 'Home Assistant’s address is like http://homeassistant.local:8123, with nothing after it';
  if (!list.length) return 'Add a dashboard';
  if (list.length > MAX_DASHBOARDS) return `At most ${MAX_DASHBOARDS} dashboards`;
  const dashboards: HaDashboard[] = [];
  for (const d of list) {
    const it = (d || {}) as { name?: unknown; path?: unknown };
    const name = String(it.name ?? '').trim();
    const path = String(it.path ?? '').trim();
    if (!name || name.length > 40) return 'A dashboard needs a name of up to 40 letters';
    if (!/^\/(?!\/)[^#\\\s]{0,199}$/.test(path)) return 'A dashboard’s path starts with / (like /home/overview)';
    dashboards.push({ name, path });
  }
  return { url: u.origin, dashboards };
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ---------------------- //
// | A dashboard's address | //
// ---------------------- //
export function haFrame(page: HaPage, path: string): string {
  const [p, q = ''] = path.split(/\?(.*)/s);
  const opts = new URLSearchParams(q);
  const kiosk = KIOSK.some(k => opts.has(k)) ? '' : 'kiosk';
  const query = [q, kiosk].filter(Boolean).join('&');
  return page.url + p + (query ? '?' + query : '');
}
