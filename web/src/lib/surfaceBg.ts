/*
===============================================================================
 Family Chalk Planner | Screens | Lib | surfaceBg.ts
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-24
 Updated:   2026-12-24

 Purpose:
     The board's surface as a CSS background, from pictures painted ahead
     of time (web/surfaces/build.ts), so a screen shows it as it starts
     instead of painting it: the surface (a chalkboard at its wear), then
     over it a chalk-marker board's shine and the month's seasonal
     pattern, each its own layer. The pictures are fetched once and kept.

 Used by:
     web/src/App.tsx, web/src/board/Board.tsx
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.7.0     2026-12-24   joshua    New file.
                        claude
===============================================================================
*/

import type { Surface } from './surface.ts';

const PICTURES = import.meta.glob('../../surfaces/*.webp', { eager: true, query: '?url', import: 'default' });
const picture = (name: string) => PICTURES[`../../surfaces/${name}.webp`] as string | undefined;
// a chalk-marker board: glossy, a soft reflection across it (along the board's diagonal: 1252 x 642)
const GLOSS = 'linear-gradient(117.15deg, transparent 25%, rgba(255,255,255,0.045) 45%, transparent 60%)';

// wear: how used a chalkboard looks (🎨 Board style → Chalk: 0 clean, 1 lightly used, 2 well used); a month's
// season ('' for none); res: screen pixels per board pixel, so it's as sharp as the screen (the 3x set past 2)
export function surfaceBg(sf: Surface, season = '', wear = 0, gloss = false, res = 1) {
  const at = res > 2 ? '@3x' : '';
  const top = (s: string | undefined) => (s ? `url(${s})` : '');
  return [
    season && top(picture(`season-${season}-${sf.lum > 0.18 ? 'light' : 'dark'}${at}`)),
    sf.dust && gloss ? GLOSS : '',
    top(picture('base-' + sf.id + (sf.dust && wear ? '-wear' + wear : '') + at))
  ]
    .filter(Boolean)
    .join(', ');
}
