/*
===============================================================================
 Family Chalk Planner | Build | surfaces/build.ts
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-24
 Updated:   2026-12-24

 Purpose:
     Paints the board's surfaces ahead of time, into the pictures the
     screens show (web/surfaces/*.webp), so no screen paints one as it
     starts: each surface (a chalkboard at each wear), and the seasonal
     patterns, see-through, to go over one (a marker board's shine is
     CSS).
     The painting is web/src/lib/surface.ts, run in Chromium; the screens
     stack the pictures (web/src/lib/surfaceBg.ts). Run it after changing
     a surface, and commit the pictures:
       npm run build:surfaces
     (CHROMIUM_PATH: a Chromium of your own, if Playwright's isn't there)

 Used by:
     npm run build:surfaces
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.7.0     2026-12-24   joshua    New file.
                        claude
===============================================================================
*/

import fs from 'node:fs';
import path from 'node:path';
import { build } from 'esbuild';
import { chromium } from 'playwright';

const HERE = import.meta.dirname;
// Two sets, each screen showing the one it needs: 2x the board's size (a wall or tablet), and 3x (a 4K wall,
// a phone, a board zoomed in). shortcut: past 3x (zoomed far in on a 4K wall) the grain is a little soft; a 4x
// set if that shows.
const SCALES: [number, string][] = [
  [2, ''],
  [3, '@3x']
];
const QUALITY = 0.86;

// the painting, for the browser
const code = (
  await build({
    stdin: {
      contents: `import { SURFACES, SEASONS, paintSurface, paintSeasonLayer } from '../src/lib/surface.ts';
        window.paint = { SURFACES, SEASONS, paintSurface, paintSeasonLayer };`,
      resolveDir: HERE,
      loader: 'ts'
    },
    bundle: true,
    format: 'iife',
    write: false
  })
).outputFiles[0].text;

const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
try {
  const page = await browser.newPage();
  await page.setContent('<!doctype html><html><body></body></html>');
  await page.addScriptTag({ content: code });
  const pictures = await page.evaluate(
    ([scales, q]) => {
      type Paint = {
        SURFACES: { id: string; dust?: string }[];
        SEASONS: Record<string, string>;
        paintSurface: (sf: unknown, scale: number, wear?: number) => HTMLCanvasElement;
        paintSeasonLayer: (kind: string, light: boolean, scale: number) => HTMLCanvasElement;
      };
      const p = (window as unknown as { paint: Paint }).paint;
      const out: Record<string, string> = {};
      const save = (name: string, c: HTMLCanvasElement) => (out[name] = c.toDataURL('image/webp', q).split(',')[1]);
      for (const [scale, at] of scales) {
        for (const sf of p.SURFACES) {
          save(`base-${sf.id}${at}`, p.paintSurface(sf, scale));
          if (sf.dust)
            for (const wear of [1, 2]) save(`base-${sf.id}-wear${wear}${at}`, p.paintSurface(sf, scale, wear));
        }
        for (const kind of Object.keys(p.SEASONS))
          for (const light of [false, true])
            save(`season-${kind}-${light ? 'light' : 'dark'}${at}`, p.paintSeasonLayer(kind, light, scale));
      }
      return out;
    },
    [SCALES, QUALITY] as const
  );
  for (const f of fs.readdirSync(HERE)) if (f.endsWith('.webp')) fs.rmSync(path.join(HERE, f));
  let total = 0;
  for (const [name, b64] of Object.entries(pictures)) {
    const buf = Buffer.from(b64, 'base64');
    total += buf.length;
    fs.writeFileSync(path.join(HERE, name + '.webp'), buf);
  }
  console.log(`${Object.keys(pictures).length} pictures, ${Math.round(total / 1024)} KB, in web/surfaces/`);
} finally {
  await browser.close();
}
