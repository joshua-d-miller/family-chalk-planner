/*
===============================================================================
 Family Chalk Planner | Demo | ocr.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-07
 Updated:   2026-12-07

 Purpose:
     server/lunch/ocr.ts for the demo: reading a menu from a PDF's picture
     needs tesseract and its English data (~10 MB). The demo's school
     menu is a Nutrislice one (demo/samples/), so a PDF menu is "Not in
     the demo".
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0     2026-12-07   joshua    New file.
                        claude
===============================================================================
*/

import type { MenuDay } from '../server/lunch/layout.ts';

export async function readMenu(_picture: Uint8Array, _near: string): Promise<MenuDay[]> {
  throw new Error('Not in the demo: reading a PDF menu works on your own board');
}
