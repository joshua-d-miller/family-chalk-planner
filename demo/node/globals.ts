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

import { Buffer } from 'buffer';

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
