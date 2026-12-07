/*
===============================================================================
 Family Chalk Planner | Demo | node | module.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-07
 Updated:   2026-12-07

 Purpose:
     node:module's createRequire for the demo: the board reads a few of its
     packages' files by name (the picture library's sets and versions).
     Here they're the demo's own copies (setPackages, from demo/build.ts),
     and resolve() gives where each would be in the board's folder (its
     file is in the demo's files, demo/node/fs.ts).
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0     2026-12-07   joshua    New file.
                        claude
===============================================================================
*/

import fs from './fs.ts';

const where = (id: string) => '/app/node_modules/' + id;
export function createRequire(_from: string | URL) {
  const require = (id: string): unknown => {
    try {
      return JSON.parse(String(fs.readFileSync(where(id), 'utf8')));
    } catch {
      throw Object.assign(new Error(`Cannot find module '${id}' (not in the demo)`), { code: 'MODULE_NOT_FOUND' });
    }
  };
  require.resolve = (id: string) => {
    if (!fs.existsSync(where(id)))
      throw Object.assign(new Error(`Cannot find module '${id}' (not in the demo)`), { code: 'MODULE_NOT_FOUND' });
    return where(id);
  };
  return require;
}
// (server/pages.ts: the demo's pages are written out at build time, where Node does this)
export const stripTypeScriptTypes = (code: string) => code;
export default { createRequire, stripTypeScriptTypes };
