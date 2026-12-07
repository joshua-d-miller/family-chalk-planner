/*
===============================================================================
 Family Chalk Planner | Server | lunch/ocr.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-05
 Updated:   2026-12-05

 Purpose:
     Reading a menu picture (OCR, tesseract.js): its words and where each one
     is, handed to layout.ts for the days. The English data comes with the
     board (node_modules), so nothing is downloaded, and one menu is read at
     a time (it's slow on a Raspberry Pi, and it only happens when a new menu
     is pasted).

 Used by:
     server/lunch/lunch.ts
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0    2026-12-05   joshua    New file.
                        claude
===============================================================================
*/

import path from 'node:path';
import { createRequire } from 'node:module';
import { createWorker } from 'tesseract.js';
import { daysFromWords } from './layout.ts';
import type { MenuDay, OcrWord } from './layout.ts';

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ------------------- //
// | Reading a menu | //
// ------------------- //
// The page read as a whole (its own columns found: segmentation 3), every  //
// word with its box and its line, then its days. A worker is started for   //
// each menu and ended after it, so nothing stays in memory between menus.  //
const LANG = path.join(
  path.dirname(createRequire(import.meta.url).resolve('@tesseract.js-data/eng/package.json')),
  '4.0.0_best_int'
);
let queue: Promise<unknown> = Promise.resolve();

export function readMenu(picture: Buffer, near: string): Promise<MenuDay[]> {
  const run = queue.then(async () => {
    const worker = await createWorker('eng', 1, { langPath: LANG, cacheMethod: 'none' });
    try {
      await worker.setParameters({ tessedit_pageseg_mode: '3' as never });
      const { data } = await worker.recognize(picture, {}, { blocks: true });
      const words: OcrWord[] = [];
      let line = 0;
      for (const b of data.blocks || [])
        for (const p of b.paragraphs)
          for (const l of p.lines) {
            line++;
            for (const w of l.words) words.push({ text: w.text, ...w.bbox, line });
          }
      return daysFromWords(words, near);
    } finally {
      await worker.terminate();
    }
  });
  queue = run.catch(() => {});
  return run;
}
