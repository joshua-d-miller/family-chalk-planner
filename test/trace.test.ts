/*
===============================================================================
 Family Chalk Planner | Tests | trace.test.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-06
 Updated:   2026-12-06

 Purpose:
     A drawing on paper traced into a chalk sticker (web/src/lib/trace.ts):
     the paper's corners found, the marks in two layers (lines over fill)
     so a line through colouring-in stays a line, shadows and blank pages
     give no sticker, and only path data comes out. Pictures drawn here in
     code.
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0     2026-12-06   joshua    New file.
                        claude
===============================================================================
*/

import test from 'node:test';
import assert from 'node:assert';
import { findCorners, masks, straighten, toSticker, trace, type Img } from '../web/src/lib/trace.ts';

type RGB = [number, number, number];
// a picture, each pixel's colour from f
function draw(width: number, height: number, f: (x: number, y: number) => RGB): Img {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const [r, g, b] = f(x, y);
      data.set([r, g, b, 255], (y * width + x) * 4);
    }
  return { width, height, data };
}
const WHITE: RGB = [245, 243, 236];
const BLACK: RGB = [30, 30, 35];
const YELLOW: RGB = [246, 214, 60];
const shapes = (d: string) => d.split('\n').filter(Boolean);
const nums = (d: string) => d.match(/-?\d*\.?\d+/g)!.map(Number);
// the box a path's points span: [x1, y1, x2, y2]
function box(d: string) {
  const n = nums(d);
  const xs = n.filter((_, i) => i % 2 === 0);
  const ys = n.filter((_, i) => i % 2 === 1);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

test('a black ring: one shape with its hole, as a line, and in the fill', () => {
  const img = draw(300, 300, (x, y) => {
    const r = Math.hypot(x - 150, y - 150);
    return r > 60 && r < 80 ? BLACK : WHITE;
  });
  const s = toSticker(img, { light: 50, line: 50 })!;
  assert.ok(s);
  assert.equal(s.width, 1000);
  assert.equal(s.height, 1000);
  assert.equal(shapes(s.lines).length, 1, 'one shape');
  assert.equal(shapes(s.lines)[0].match(/M/g)!.length, 2, 'the ring and its hole');
  assert.equal(shapes(s.fill).length, 1);
  const [x1, y1, x2, y2] = box(s.lines);
  // 70..230 of 300 → about 233..767 of 1000
  for (const [got, want] of [
    [x1, 233],
    [y1, 233],
    [x2, 767],
    [y2, 767]
  ])
    assert.ok(Math.abs(got - want) < 15, `${got} ≈ ${want}`);
});

test('a line drawn through colouring-in stays a line, over the fill', () => {
  // a yellow crayon sun with a black line across it
  const img = draw(400, 300, (x, y) =>
    y >= 148 && y <= 153 && x > 80 && x < 320 ? BLACK : Math.hypot(x - 200, y - 150) < 90 ? YELLOW : WHITE
  );
  const s = toSticker(img, { light: 50, line: 50 })!;
  const [fx1, fy1, fx2, fy2] = box(s.fill);
  assert.ok(fy2 - fy1 > 430, 'the fill is the whole sun (180 of 300 high: 450)');
  assert.ok(fx2 - fx1 > 550, 'and the line');
  assert.equal(shapes(s.lines).length, 1, 'one line');
  const [lx1, ly1, lx2, ly2] = box(s.lines);
  assert.ok(ly2 - ly1 < 40, 'the line only, not the sun');
  assert.ok(lx2 - lx1 > 550, 'the whole line');
  assert.ok(lx1 < 230 && lx2 > 770);
});

test('the two sliders: a lighter mark counted or not, a darker one a line or fill', () => {
  const GREY: RGB = [200, 198, 192];
  const img = draw(300, 300, (x, y) => (Math.hypot(x - 150, y - 150) < 50 ? GREY : WHITE));
  assert.equal(toSticker(img, { light: 0, line: 50 }), null, 'too faint to count');
  assert.ok(toSticker(img, { light: 100, line: 50 }), 'counted when it may be lighter');
  const pen = draw(300, 300, (x, y) => (Math.hypot(x - 150, y - 150) < 50 ? [90, 90, 95] : WHITE));
  assert.equal(toSticker(pen, { light: 50, line: 0 })!.lines, '', 'not dark enough to be a line');
  assert.ok(toSticker(pen, { light: 50, line: 100 })!.lines, 'a line');
});

test('a shadow on the paper, or a blank page, is no drawing', () => {
  const shadow = draw(400, 300, x => {
    const v = 245 - Math.round((x / 400) * 90); // white to a soft grey across the page
    return [v, v - 2, v - 8];
  });
  assert.equal(toSticker(shadow, { light: 50, line: 50 }), null);
  assert.equal(
    toSticker(
      draw(200, 200, () => WHITE),
      { light: 50, line: 50 }
    ),
    null
  );
  // a mark on a shadowed page is still found
  const marked = draw(400, 300, (x, y) => {
    const v = 245 - Math.round((x / 400) * 90);
    return Math.abs(x - 300) < 4 && y > 50 && y < 250 ? BLACK : [v, v - 2, v - 8];
  });
  const s = toSticker(marked, { light: 50, line: 50 })!;
  assert.equal(shapes(s.lines).length, 1);
});

test('the paper’s corners on a dark table, or the photo’s own corners when there’s no paper edge', () => {
  // a white sheet, turned and in perspective, on a brown table
  const quad: [number, number][] = [
    [120, 80],
    [520, 110],
    [480, 420],
    [90, 380]
  ];
  const inside = (x: number, y: number) =>
    quad.every((p, i) => {
      const q = quad[(i + 1) % 4];
      return (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]) >= 0;
    });
  const photo = draw(640, 480, (x, y) => (inside(x, y) ? WHITE : [92, 64, 44]));
  const c = findCorners(photo);
  c.forEach((p, i) =>
    assert.ok(Math.hypot(p[0] - quad[i][0], p[1] - quad[i][1]) < 0.03 * 640, `corner ${i}: ${p} ≈ ${quad[i]}`)
  );
  const flat = straighten(photo, c);
  assert.ok(Math.abs(flat.width / flat.height - 400 / 310) < 0.1, 'the sheet’s shape');
  // no paper edge: the whole photo
  const close = draw(300, 200, (x, y) => (Math.abs(x - y) < 3 ? BLACK : WHITE));
  assert.deepEqual(findCorners(close), [
    [0, 0],
    [300, 0],
    [300, 200],
    [0, 200]
  ]);
});

test('only path data comes out, in its box, each shape on a line of its own', () => {
  const img = draw(300, 200, (x, y) =>
    Math.hypot(x - 80, y - 100) < 30 || Math.hypot(x - 220, y - 60) < 25 || (y > 150 && y < 160) ? BLACK : WHITE
  );
  const s = toSticker(img, { light: 50, line: 50 })!;
  assert.deepEqual([s.width, s.height], [1000, 667]);
  assert.match(s.fill + s.lines, /^[MLCZ0-9 .\n-]+$/);
  assert.equal(shapes(s.lines).length, 3);
  for (const d of shapes(s.lines)) {
    assert.match(d, /^M.*Z$/);
    const [x1, y1, x2, y2] = box(d);
    assert.ok(x1 >= 0 && y1 >= 0 && x2 <= 1000 && y2 <= 667);
  }
  // in reading order: the top-right circle, then the left one, then the bar along the bottom
  const tops = shapes(s.lines).map(d => box(d));
  assert.ok(tops[0][0] > 600 && tops[1][0] < 400 && tops[2][1] > 450, JSON.stringify(tops));
});

test('trace on its own: a square of pixels is one square shape', () => {
  const w = 10;
  const m = new Uint8Array(w * w);
  for (let y = 3; y < 7; y++) for (let x = 3; x < 7; x++) m[y * w + x] = 1;
  const d = trace(m, w, w, 1, 0);
  assert.equal(shapes(d).length, 1);
  const [x1, y1, x2, y2] = box(d);
  assert.deepEqual([x1, y1, x2, y2].map(Math.round), [3, 3, 7, 7]);
  assert.equal(
    masks(
      draw(4, 4, () => WHITE),
      { light: 50, line: 50 }
    ).fill.some(Boolean),
    false
  );
});

test('a page-sized drawing is traced quickly', () => {
  const img = draw(1200, 900, (x, y) =>
    Math.sin(x / 37) + Math.cos(y / 23) > 1.2 ? YELLOW : (x * 7 + y * 3) % 97 < 3 ? BLACK : WHITE
  );
  const t = performance.now();
  const s = toSticker(img, { light: 50, line: 50 });
  const ms = performance.now() - t;
  assert.ok(s);
  assert.ok((s.fill + s.lines).length <= 200 * 1024, 'within what the board keeps');
  assert.ok(ms < 1500, `${Math.round(ms)} ms`);
});
