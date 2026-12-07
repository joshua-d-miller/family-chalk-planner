/*
===============================================================================
 Family Chalk Planner | Demo | skipped.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-07
 Updated:   2026-12-07

 Purpose:
     The board's routes the demo leaves out on purpose, each with why
     (test/demo-routes.test.ts: every other board route must be in the
     demo, and every one here must still be a board route).
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0     2026-12-07   joshua    New file.
                        claude
===============================================================================
*/

export const SKIPPED: { route: string; why: string }[] = [
  {
    route: 'POST /api/test/clean-media',
    why: "only for the board's own tests (TEST_ROUTES), never on a family's board"
  }
];
