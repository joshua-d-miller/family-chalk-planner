/*
===============================================================================
 Family Chalk Planner | Demo | samples/calendar.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-07
 Updated:   2026-12-07

 Purpose:
     The sample family's calendar: test/mock-caldav.ts's CalDAV server,
     emptied as the demo starts (demo/family.ts puts the month's events in
     through the board, as a family adding them would).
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
import { app, store } from '../../test/mock-caldav.ts';

export function calendar(): DemoApp & { reset(): void } {
  const reset = () => store.clear();
  reset();
  return Object.assign(app as unknown as DemoApp, { reset });
}
