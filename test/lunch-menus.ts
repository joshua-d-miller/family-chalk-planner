/*
===============================================================================
 Family Chalk Planner | Tests | lunch-menus.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-05
 Updated:   2026-12-05

 Purpose:
     School lunch menus made for the tests: a small menu drawn here (2 × 2
     days, each with its dishes and sides), made a JPEG like a scan, and a
     PDF around a JPEG the way a scanner makes one. No file from any school.

 Used by:
     test/lunch.test.ts
     test/e2e/fixtures.ts
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0    2026-12-05   joshua    New file.
                        claude
===============================================================================
*/

import { remade, svgAsPng } from '../server/images.ts';

export function pdfAround(jpg: Buffer): Buffer {
  return Buffer.concat([
    Buffer.from(
      '%PDF-1.4\n1 0 obj\n<< /Type /XObject /Subtype /Image /Width 2 /Height 2 /ColorSpace /DeviceRGB ' +
        `/BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n`
    ),
    jpg,
    Buffer.from('\nendstream\nendobj\ntrailer\n<< >>\n%%EOF\n')
  ]);
}

// ym: the month the menu is for (its headings name the real weekday of each day)
export async function menuPicture(ym = '2026-12', dishes = ['Walking Taco', 'Cheese Quesadilla']): Promise<Buffer> {
  const heading = (d: number) =>
    new Date(`${ym}-${String(d).padStart(2, '0')}T12:00:00Z`).toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      timeZone: 'UTC'
    });
  const days = [
    [heading(1), 40, 60],
    [heading(2), 840, 60],
    [heading(8), 40, 860],
    [heading(9), 840, 860]
  ] as const;
  const text = (t: string, x: number, y: number, size = 34) =>
    `<text x="${x}" y="${y}" font-family="DejaVu Sans, Arial, sans-serif" font-size="${size}" fill="#000">${t}</text>`;
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1600"><rect width="1600" height="1600" fill="#fff"/>' +
    days
      .map(([h, x, y]) =>
        [
          text(h, x, y, 40),
          text('Today&#8217;s Entree Choices', x, y + 90),
          text('1. ' + dishes[0], x, y + 150),
          text('2. ' + dishes[1], x, y + 210),
          text('Featured Veggie &amp; Fruit Sides', x, y + 290),
          text('Apple Slices', x, y + 350)
        ].join('')
      )
      .join('') +
    '</svg>';
  return (await remade((await svgAsPng(Buffer.from(svg), 1600))!, 'jpg'))!.buf;
}
