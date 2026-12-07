/*
===============================================================================
 Family Chalk Planner | Demo | samples | index.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-07
 Updated:   2026-12-07

 Purpose:
     The demo's sample services, by the host the board fetches them from
     (demo/address.ts answers its fetches from these). The calendar is
     the browser tests' own sample CalDAV server (test/mock-caldav.ts),
     which runs unchanged in the demo.
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0     2026-12-07   joshua    New file.
                        claude
===============================================================================
*/

import type { DemoApp } from '../express.ts';
import { app as calendar } from '../../test/mock-caldav.ts';

export function sampleApps(): Record<string, DemoApp> {
  return { 'calendar.demo': calendar as unknown as DemoApp };
}
