/*
===============================================================================
 Family Chalk Planner | Tests | demo-bundle.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-07
 Updated:   2026-12-07

 Purpose:
     The demo's server code bundled the way the browser gets it (with the
     demo's swaps for Node's parts), for the Node tests to load. Built
     once per test file.
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0     2026-12-07   joshua    New file.
                        claude
===============================================================================
*/

import { bundleForNode } from '../demo/build.ts';

type DemoApp = {
  handle(r: Request, base?: string, cookie?: string): Promise<Response>;
  routes(): string[];
  unhandled(): string[];
};
export type DemoBoard = { app: DemoApp; setupCode(): string; reset(): Promise<void> };
type Bundle = {
  startBoard(o: { today?: () => string; timeZone: string; samples: Record<string, DemoApp> }): Promise<DemoBoard>;
  samples(today: () => string): Record<string, DemoApp>;
  seedFamily(board: DemoBoard, today: string): Promise<void>;
  screens(board: DemoBoard): Promise<{ jar(name: 'wall' | 'family' | 'kid' | 'admin'): string }>;
  safeFetch(address: string): Promise<Response>;
};
let built: Promise<Bundle> | null = null;
export function demoBundle(): Promise<Bundle> {
  return (built ||= (async () => {
    return (await import(await bundleForNode())) as Bundle;
  })());
}
