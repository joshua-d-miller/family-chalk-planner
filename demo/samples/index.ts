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
import { calendar } from './calendar.ts';
import { school } from './school.ts';
import { weather } from './weather.ts';
import { lunch } from './lunch.ts';
import { photos } from './photos.ts';
import { openverse } from './openverse.ts';
import { emoji } from './emoji.ts';

// by the host the board asks (demo/board.ts demoEnv() points the board at them); today: the visitor's
export function samples(today: () => string): Record<string, DemoApp> {
  return {
    'calendar.demo': calendar(),
    'school.demo': school(today),
    'weather.demo': weather(),
    'lunch.demo': lunch(),
    'photos.demo': photos(),
    'openverse.demo': openverse(),
    'fonts.gstatic.com': emoji()
  } as Record<string, DemoApp>;
}
