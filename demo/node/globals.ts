/*
===============================================================================
 Family Chalk Planner | Demo | node | globals.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-07
 Updated:   2026-12-07

 Purpose:
     What the board's server code finds everywhere in Node and a browser
     hasn't got: Buffer, and a process with its environment (the demo's
     settings; nothing from the visitor's machine). Put in front of the
     demo's bundle by demo/build.ts.
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0     2026-12-07   joshua    New file.
                        claude
===============================================================================
*/

import { Buffer } from 'buffer/index.js';

// Node's base64url, which the buffer package lacks (the board's sign-in uses it)
const toUrl = (s: string) => s.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromUrl = (s: string) => s.replace(/-/g, '+').replace(/_/g, '/');
const { from, isEncoding } = Buffer;
const { toString, write } = Buffer.prototype;
const isUrl = (e: unknown) => typeof e === 'string' && e.toLowerCase() === 'base64url';
Buffer.from = function (v: unknown, e?: unknown, n?: unknown) {
  return isUrl(e)
    ? from.call(Buffer, fromUrl(v as string), 'base64')
    : (from as (...a: unknown[]) => Buffer).call(Buffer, v, e, n);
} as typeof Buffer.from;
Buffer.isEncoding = (e: string) => isUrl(e) || isEncoding(e);
Buffer.prototype.toString = function (this: Buffer, e?: string, s?: number, end?: number) {
  return isUrl(e) ? toUrl(toString.call(this, 'base64', s, end)) : toString.call(this, e as never, s, end);
};
Buffer.prototype.write = function (this: Buffer, str: string, ...a: unknown[]) {
  const e = a.find(x => typeof x === 'string');
  if (!isUrl(e)) return (write as (...x: unknown[]) => number).call(this, str, ...a);
  return (write as (...x: unknown[]) => number).call(this, fromUrl(str), ...a.map(x => (x === e ? 'base64' : x)));
};

// A Node timer's unref() and ref() (the board calls them so a timer never keeps it running): a browser's timers
// are numbers, which never keep anything running
for (const k of ['unref', 'ref'] as const)
  if (!(k in Number.prototype))
    Object.defineProperty(Number.prototype, k, {
      value(this: number) {
        return this;
      },
      configurable: true
    });

const env: Record<string, string | undefined> = {};
const proc = {
  env,
  argv: [] as string[],
  platform: 'browser',
  version: 'v26.0.0',
  versions: { node: '26.0.0' },
  exitCode: 0,
  cwd: () => '/app',
  uptime: () => performance.now() / 1000,
  hrtime: Object.assign(
    (t?: [number, number]) => {
      const n = performance.now() * 1e6,
        s = Math.floor(n / 1e9);
      const now: [number, number] = [s, Math.floor(n - s * 1e9)];
      return t ? [now[0] - t[0], now[1] - t[1]] : now;
    },
    { bigint: () => BigInt(Math.floor(performance.now() * 1e6)) }
  ),
  memoryUsage: () => ({ rss: 0, heapUsed: 0, heapTotal: 0, external: 0 }),
  on: () => proc,
  once: () => proc,
  emitWarning: () => {},
  nextTick: (f: (...a: unknown[]) => void, ...a: unknown[]) => queueMicrotask(() => f(...a)),
  exit: (code?: number) => {
    throw new Error(`The board stopped (exit ${code ?? 0})`);
  }
};
export { Buffer, proc as process };
