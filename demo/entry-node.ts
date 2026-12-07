/*
===============================================================================
 Family Chalk Planner | Demo | entry-node.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-07
 Updated:   2026-12-07

 Purpose:
     The demo's server code as the Node tests load it (test/demo-
     bundle.ts): the same bundle as the browser's, with its own way in.
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0     2026-12-07   joshua    New file.
                        claude
===============================================================================
*/

import { ready } from './sqlite.ts';
import { addFiles } from './node/fs.ts';
import { startBoard as start, type StartOptions } from './board.ts';
import files from 'demo:files';

export { samples } from './samples/index.ts';
export { seedFamily } from './family.ts';
export { screens } from './screens.ts';
export { safeFetch } from './address.ts';

// the board's repeating checks (a new day, tonight's backup…) don't keep a test's process running
const every = globalThis.setInterval;
globalThis.setInterval = ((...a: Parameters<typeof every>) => {
  const t = every(...a);
  (t as unknown as { unref?: () => void }).unref?.();
  return t;
}) as typeof every;

export async function startBoard(o: StartOptions) {
  await ready();
  addFiles(files);
  return start(o);
}
