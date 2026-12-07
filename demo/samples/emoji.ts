/*
===============================================================================
 Family Chalk Planner | Demo | samples/emoji.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-07
 Updated:   2026-12-07

 Purpose:
     The moving emoji (Google's Noto, from fonts.gstatic.com): not
     shipped yet, so each answers 404 and the board shows the still one it
     has (server/clipart.ts).
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0     2026-12-07   joshua    New file.
                        claude
===============================================================================
*/

import express from '../express.ts';

export function emoji() {
  const app = express();
  app.use((_req, res) => res.status(404).send('Not in the demo'));
  return app;
}
