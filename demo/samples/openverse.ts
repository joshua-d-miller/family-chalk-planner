/*
===============================================================================
 Family Chalk Planner | Demo | samples/openverse.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-07
 Updated:   2026-12-07

 Purpose:
     ⭐ Pictures' search on the web (Openverse's answers, as server/
     webclip.ts asks them): the demo's own photos (demo/photos.ts), CC0,
     whatever is searched for.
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
import fs from '../node/fs.ts';
import { PHOTOS } from '../photos.ts';

const ID = (i: number) => `dddddddd-0000-4000-8000-${String(i + 1).padStart(12, '0')}`;
const pic = ([, title]: (typeof PHOTOS)[number], i: number) => ({
  id: ID(i),
  title,
  creator: 'Family Chalk Planner demo',
  source: 'demo',
  license: 'cc0',
  width: 800,
  height: 600,
  mature: false
});

export function openverse() {
  const app = express();
  app.get('/v1/images/', (_req, res) => res.json({ result_count: PHOTOS.length, results: PHOTOS.map(pic) }));
  app.get('/v1/images/:id/', (req, res) => {
    const i = PHOTOS.findIndex((_, k) => ID(k) === req.params.id);
    return i < 0 ? res.status(404).json({ detail: 'Not found.' }) : res.json(pic(PHOTOS[i], i));
  });
  app.get('/v1/images/:id/thumb/', (req, res) => {
    const i = PHOTOS.findIndex((_, k) => ID(k) === req.params.id);
    if (i < 0) return res.status(404).json({ detail: 'Not found.' });
    res.type('image/jpeg').send(fs.readFileSync(`/app/demo/photos/${PHOTOS[i][0]}.jpg`));
  });
  return app;
}
