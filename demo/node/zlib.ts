/*
===============================================================================
 Family Chalk Planner | Demo | node | zlib.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-07
 Updated:   2026-12-07

 Purpose:
     node:zlib for the demo. The board unpacks one gzipped picture set
     (clipart/openclipart.json.gz); the demo's build ships its sample of
     that set already unpacked, under the same name, so gunzipSync hands
     back what isn't gzipped as it is. Anything really gzipped is "Not in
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

export function gunzipSync(b: Uint8Array) {
  if (b[0] === 0x1f && b[1] === 0x8b) throw new Error('Not in the demo: a gzipped file');
  return b;
}
export default { gunzipSync };
