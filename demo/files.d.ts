/*
===============================================================================
 Family Chalk Planner | Demo | files.d.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-07
 Updated:   2026-12-07

 Purpose:
     The board's own files the demo ships (demo/build.ts puts them in the
     bundle as 'demo:files'), by their path in the board's folder.
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0     2026-12-07   joshua    New file.
                        claude
===============================================================================
*/

declare module 'demo:files' {
  const files: Record<string, string>;
  export default files;
}
