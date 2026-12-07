/*
===============================================================================
 Family Chalk Planner | Demo | samples/photos.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-07
 Updated:   2026-12-07

 Purpose:
     The family's photo album: an Immich server (what server/photos/
     immich.ts asks), one album of the demo's own photos (demo/photos.ts).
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

export const PHOTO_KEY = 'demo';
export const ALBUM = 'Family';
const ALBUM_ID = '11111111-1111-4111-8111-111111111111';
const jpg = (name: string) => fs.readFileSync(`/app/demo/photos/${name}.jpg`);
const asset = ([id]: (typeof PHOTOS)[number], i: number) => ({
  id,
  type: 'IMAGE',
  checksum: 'demo-' + id,
  localDateTime: `2026-0${(i % 9) + 1}-1${i}T12:00:00Z`,
  exifInfo: { exifImageWidth: 800, exifImageHeight: 600 }
});

export function photos() {
  const app = express();
  app.use((req, res, next) =>
    req.get('x-api-key') === PHOTO_KEY ? next() : res.status(401).json({ message: 'Invalid API key' })
  );
  app.get('/api/albums', (_req, res) => res.json([{ id: ALBUM_ID, albumName: ALBUM, assetCount: PHOTOS.length }]));
  app.get('/api/albums/:id', (req, res) =>
    req.params.id === ALBUM_ID
      ? res.json({ id: ALBUM_ID, albumName: ALBUM, assets: PHOTOS.map(asset) })
      : res.status(404).json({})
  );
  app.get('/api/assets/:id/thumbnail', (req, res) =>
    PHOTOS.some(([n]) => n === req.params.id)
      ? res.type('image/jpeg').send(jpg(req.params.id))
      : res.status(404).json({})
  );
  app.get('/api/memories', (_req, res) => res.json([]));
  app.get('/api/people', (_req, res) => res.json({ people: [], total: 0 }));
  app.post('/api/search/metadata', (_req, res) => res.json({ assets: { items: PHOTOS.map(asset) } }));
  return app;
}
