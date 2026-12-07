/*
===============================================================================
 Family Chalk Planner | Demo | address.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-07
 Updated:   2026-12-07

 Purpose:
     server/address.ts for the demo: every outside fetch the board makes
     (safeFetch) is answered by a sample service inside the demo (the
     calendar, photos, lunch, weather: demo/samples/), by its host. Any
     other host is "Not in the demo": nothing ever leaves the browser.
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0     2026-12-07   joshua    New file.
                        claude
===============================================================================
*/

import type { DemoApp } from './express.ts';

let samples: Record<string, DemoApp> = {};
export const setSamples = (s: Record<string, DemoApp>) => void (samples = s);

// (the same checks as the board's: only http and https, written out in full)
export function checkedAddress(address: string): string | null {
  try {
    const u = new URL(address);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : null;
  } catch {
    return null;
  }
}
export const ipv4Inside = (ip: string): string | null => (/^\d+\.\d+\.\d+\.\d+$/.test(ip) ? ip : null);
export const unusableIp = (_ip: string) => false;
export const sameServer = (from: URL, to: URL) => from.protocol === to.protocol && from.host === to.host;
export const checkedLookup = () => () => {
  throw new Error('Not in the demo');
};

// The board's other fetches (the weather, pictures, photo albums…), the same way: the samples answer, nothing
// else is reached (demo/board.ts puts this in fetch's place)
export async function sampleFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const req = new Request(input, init);
  const host = new URL(req.url).host;
  const app = samples[host];
  if (!app) throw new TypeError('Not in the demo: ' + host);
  const r = await app.handle(req, '/');
  const to = r.headers.get('location');
  if (r.status >= 300 && r.status < 400 && to && req.redirect !== 'manual')
    return sampleFetch(new URL(to, req.url), { headers: req.headers });
  return r;
}

type Init = { method?: string; headers?: Record<string, string>; body?: string | Uint8Array; signal?: AbortSignal };
export async function safeFetch(address: string, init: Init = {}): Promise<Response> {
  const url = checkedAddress(address);
  if (!url) throw new Error('That isn’t an address the board fetches from');
  const host = new URL(url).host;
  const app = samples[host];
  if (!app) throw new Error('Not in the demo: ' + host);
  const r = await app.handle(
    new Request(url, { method: init.method || 'GET', headers: init.headers, body: init.body as BodyInit | undefined }),
    '/'
  );
  // a sample that sends the board on (as a real server would) is followed, to another sample
  const to = r.headers.get('location');
  if (r.status >= 300 && r.status < 400 && to) return safeFetch(new URL(to, url).toString(), { headers: init.headers });
  return r;
}
