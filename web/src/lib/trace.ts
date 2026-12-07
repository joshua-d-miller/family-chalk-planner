/*
===============================================================================
 Family Chalk Planner | Screens | lib | trace.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-06
 Updated:   2026-12-06

 Purpose:
     A kid's drawing on paper, made into a chalk sticker, on the tablet
     (the photo never leaves it): the paper's corners found and the sheet
     straightened; the paper's own colour (shadows and all) taken away;
     the marks in two layers, the darker ones (pencil, pen, marker) as
     lines over the lighter ones (crayon, colouring in) as fill, so a line
     drawn through colouring-in stays a line; each traced around its edges
     into SVG path data, one shape (with its holes) a line, in reading
     order. Plain arithmetic on the picture's pixels: no browser needed.
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0     2026-12-06   joshua    New file.
                        claude
===============================================================================
*/

export type Img = { width: number; height: number; data: Uint8ClampedArray }; // RGBA
export type Pt = [number, number];
export type Sticker = { width: number; height: number; fill: string; lines: string };
export type Levels = { light: number; line: number }; // the two sliders, 0 to 100
const MAX_BYTES = 200 * 1024; // what the board keeps of one (server/kids.ts)
const lum = (r: number, g: number, b: number) => 0.299 * r + 0.587 * g + 0.114 * b;

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ----------------------- //
// | The paper's corners | //
// ----------------------- //
// The biggest bright patch in a small copy of the photo is the sheet; its  //
// corners are its points furthest out each way. A photo that's all paper   //
// (a close-up) or has no clear sheet: its own corners.                     //
export function findCorners(img: Img): Pt[] {
  const { width: W, height: H } = img;
  const whole: Pt[] = [
    [0, 0],
    [W, 0],
    [W, H],
    [0, H]
  ];
  const k = Math.max(1, Math.max(W, H) / 160);
  const w = Math.max(1, Math.floor(W / k));
  const h = Math.max(1, Math.floor(H / k));
  const L = new Float32Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (Math.min(H - 1, Math.floor((y + 0.5) * k)) * W + Math.min(W - 1, Math.floor((x + 0.5) * k))) * 4;
      L[y * w + x] = lum(img.data[i], img.data[i + 1], img.data[i + 2]);
    }
  const t = otsu(L);
  // the biggest bright patch
  const seen = new Uint8Array(w * h);
  let best: number[] = [];
  for (let s = 0; s < w * h; s++) {
    if (seen[s] || L[s] < t) continue;
    const patch: number[] = [];
    const stack = [s];
    seen[s] = 1;
    while (stack.length) {
      const p = stack.pop()!;
      patch.push(p);
      const x = p % w;
      const y = (p - x) / w;
      for (const q of [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, y > 0 ? p - w : -1, y < h - 1 ? p + w : -1])
        if (q >= 0 && !seen[q] && L[q] >= t) {
          seen[q] = 1;
          stack.push(q);
        }
    }
    if (patch.length > best.length) best = patch;
  }
  const share = best.length / (w * h);
  // a close-up: the photo's edges are mostly paper (the sheet runs off the photo)
  const rim: number[] = [];
  for (let x = 0; x < w; x++) rim.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y++) rim.push(y * w, y * w + w - 1);
  const bright = rim.filter(p => L[p] >= t).length;
  if (share > 0.92 || share < 0.15 || bright > rim.length * 0.5) return whole;
  let tl = best[0],
    tr = best[0],
    br = best[0],
    bl = best[0];
  const sum = (p: number) => (p % w) + Math.floor(p / w);
  const dif = (p: number) => (p % w) - Math.floor(p / w);
  for (const p of best) {
    if (sum(p) < sum(tl)) tl = p;
    if (sum(p) > sum(br)) br = p;
    if (dif(p) > dif(tr)) tr = p;
    if (dif(p) < dif(bl)) bl = p;
  }
  // back to the photo's own size, at the patch's outer edge
  const at = (p: number, ox: number, oy: number): Pt => [
    Math.max(0, Math.min(W, ((p % w) + ox) * k)),
    Math.max(0, Math.min(H, (Math.floor(p / w) + oy) * k))
  ];
  return [at(tl, 0, 0), at(tr, 1, 0), at(br, 1, 1), at(bl, 0, 1)];
}
// the brightness that best splits the picture in two (Otsu's method)
function otsu(L: Float32Array) {
  const hist = new Array(256).fill(0);
  for (const v of L) hist[Math.max(0, Math.min(255, Math.round(v)))]++;
  const n = L.length;
  let sum = 0;
  for (let i = 0; i < 256; i++) sum += i * hist[i];
  let sumB = 0,
    wB = 0,
    best = 0,
    t = 128;
  for (let i = 0; i < 256; i++) {
    wB += hist[i];
    if (!wB || wB === n) continue;
    sumB += i * hist[i];
    const mB = sumB / wB;
    const mF = (sum - sumB) / (n - wB);
    const between = wB * (n - wB) * (mB - mF) ** 2;
    if (between > best) {
      best = between;
      t = i + 0.5;
    }
  }
  return t;
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ------------------------- //
// | The sheet, straightened | //
// ------------------------- //
// The four corners (top left, top right, bottom right, bottom left) pulled //
// out to a rectangle the sheet's own shape, at most maxSide on its long    //
// side.                                                                    //
export function straighten(img: Img, c: Pt[], maxSide = 1200): Img {
  const d = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  let W = Math.max(d(c[0], c[1]), d(c[3], c[2]));
  let H = Math.max(d(c[0], c[3]), d(c[1], c[2]));
  const s = Math.min(1, maxSide / Math.max(W, H, 1));
  W = Math.max(1, Math.round(W * s));
  H = Math.max(1, Math.round(H * s));
  const map = squareTo(c);
  const out = new Uint8ClampedArray(W * H * 4);
  const { width: sw, height: sh, data } = img;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const [fx, fy] = map((x + 0.5) / W, (y + 0.5) / H);
      // bilinear, between the four nearest pixels
      const x0 = Math.max(0, Math.min(sw - 1, Math.floor(fx - 0.5)));
      const y0 = Math.max(0, Math.min(sh - 1, Math.floor(fy - 0.5)));
      const x1 = Math.min(sw - 1, x0 + 1);
      const y1 = Math.min(sh - 1, y0 + 1);
      const ax = Math.max(0, Math.min(1, fx - 0.5 - x0));
      const ay = Math.max(0, Math.min(1, fy - 0.5 - y0));
      const o = (y * W + x) * 4;
      for (let ch = 0; ch < 3; ch++) {
        const p = (yy: number, xx: number) => data[(yy * sw + xx) * 4 + ch];
        out[o + ch] = (p(y0, x0) * (1 - ax) + p(y0, x1) * ax) * (1 - ay) + (p(y1, x0) * (1 - ax) + p(y1, x1) * ax) * ay;
      }
      out[o + 3] = 255;
    }
  return { width: W, height: H, data: out };
}
// the perspective that takes the unit square to the four corners (Heckbert's projective mapping)
function squareTo(c: Pt[]) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = c;
  const dx3 = x0 - x1 + x2 - x3;
  const dy3 = y0 - y1 + y2 - y3;
  let a, b, d, e, g, h;
  if (Math.abs(dx3) < 1e-9 && Math.abs(dy3) < 1e-9) {
    [a, b, d, e, g, h] = [x1 - x0, x2 - x1, y1 - y0, y2 - y1, 0, 0];
  } else {
    const dx1 = x1 - x2,
      dx2 = x3 - x2,
      dy1 = y1 - y2,
      dy2 = y3 - y2;
    const det = dx1 * dy2 - dx2 * dy1 || 1e-9;
    g = (dx3 * dy2 - dx2 * dy3) / det;
    h = (dx1 * dy3 - dx3 * dy1) / det;
    a = x1 - x0 + g * x1;
    b = x3 - x0 + h * x3;
    d = y1 - y0 + g * y1;
    e = y3 - y0 + h * y3;
  }
  return (u: number, v: number): Pt => {
    const z = g * u + h * v + 1;
    return [(a * u + b * v + x0) / z, (d * u + e * v + y0) / z];
  };
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// -------------- //
// | The marks | //
// -------------- //
// The paper's own colour across the sheet (a smooth fit to the paper, so a //
// shadow or a warm lamp is taken away, but a big coloured-in area isn't)   //
// and how far each pixel is from it: far enough is a mark (fill); dark     //
// enough a line too. light: 0 only strong marks … 100 faint ones too;      //
// line: 0 only the darkest are lines … 100 most marks are.                 //
export function masks(img: Img, { light, line }: Levels) {
  const { width: W, height: H, data } = img;
  const paper = paperColour(img);
  const mark = 0.28 - 0.0022 * clamp(light);
  const dark = 0.8 - 0.006 * clamp(line);
  const fill = new Uint8Array(W * H);
  const lines = new Uint8Array(W * H);
  const edge = Math.round(Math.max(W, H) * 0.015); // a sliver of table or shadow left at the sheet's edge
  for (let y = edge; y < H - edge; y++) {
    const v = y / H;
    for (let x = edge; x < W - edge; x++) {
      const i = (y * W + x) * 4;
      const [pr, pg, pb] = paper(x / W, v);
      const r = data[i],
        g = data[i + 1],
        b = data[i + 2];
      const far = Math.hypot(pr - r, pg - g, pb - b) / 441.7;
      if (far < mark) continue;
      fill[y * W + x] = 1;
      const pl = lum(pr, pg, pb);
      if ((pl - lum(r, g, b)) / Math.max(pl, 1) >= dark) lines[y * W + x] = 1;
    }
  }
  return { fill, lines };
}
const clamp = (n: number) => Math.max(0, Math.min(100, Number.isFinite(n) ? n : 50));
// the paper's colour at (u, v) in 0..1: a smooth surface (x², xy, y² …) fitted to the paper, the marks left out
function paperColour(img: Img) {
  const { width: W, height: H, data } = img;
  const step = Math.max(1, Math.floor(Math.max(W, H) / 80));
  const S: { u: number; v: number; c: number[]; l: number }[] = [];
  for (let y = Math.floor(step / 2); y < H; y += step)
    for (let x = Math.floor(step / 2); x < W; x += step) {
      const i = (y * W + x) * 4;
      S.push({ u: x / W, v: y / H, c: [data[i], data[i + 1], data[i + 2]], l: lum(data[i], data[i + 1], data[i + 2]) });
    }
  const terms = (u: number, v: number) => [1, u, v, u * u, u * v, v * v];
  // start from the brighter half (the paper, usually), then keep what's near the fit
  const sorted = S.map(s => s.l).sort((a, b) => a - b);
  let keep = S.filter(s => s.l >= sorted[Math.floor(sorted.length / 2)]);
  let coef = [0, 1, 2].map(ch => fit(keep, s => s.c[ch]));
  const at = (u: number, v: number) => coef.map(k => terms(u, v).reduce((t, x, j) => t + x * k[j], 0));
  for (let round = 0; round < 4; round++) {
    const near = S.filter(s => {
      const p = at(s.u, s.v);
      return Math.hypot(p[0] - s.c[0], p[1] - s.c[1], p[2] - s.c[2]) < 0.09 * 441.7;
    });
    if (near.length < S.length * 0.2) break;
    keep = near;
    coef = [0, 1, 2].map(ch => fit(keep, s => s.c[ch]));
  }
  return at;
  function fit(pts: typeof S, val: (s: (typeof S)[number]) => number) {
    // least squares: (AᵀA) k = Aᵀb, solved by elimination
    const n = 6;
    const M = Array.from({ length: n }, () => new Array(n + 1).fill(0));
    for (const s of pts) {
      const t = terms(s.u, s.v);
      const b = val(s);
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) M[i][j] += t[i] * t[j];
        M[i][n] += t[i] * b;
      }
    }
    for (let i = 0; i < n; i++) M[i][i] += 1e-6; // (a flat page: the curve terms stay near nought)
    for (let i = 0; i < n; i++) {
      let p = i;
      for (let r = i + 1; r < n; r++) if (Math.abs(M[r][i]) > Math.abs(M[p][i])) p = r;
      [M[i], M[p]] = [M[p], M[i]];
      for (let r = 0; r < n; r++) {
        if (r === i || !M[i][i]) continue;
        const f = M[r][i] / M[i][i];
        for (let c = i; c <= n; c++) M[r][c] -= f * M[i][c];
      }
    }
    return M.map((row, i) => (row[i] ? row[n] / row[i] : 0));
  }
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// --------------------------- //
// | Around each mark's edge | //
// --------------------------- //
// Each mark's outline, along the pixels' edges (with the mark always on    //
// the right, so outlines go one way round and holes the other), simplified //
// to within eps pixels and softened a touch. Specks under crumb square     //
// pixels are left out. Each shape with its holes on a line of its own, in  //
// reading order, at scale.                                                 //
export function trace(mask: Uint8Array, W: number, H: number, scale = 1, crumb = 0, eps = 0.8): string {
  const V = W + 1;
  const out1 = new Int32Array(V * (H + 1)).fill(-1);
  const out2 = new Int32Array(V * (H + 1)).fill(-1);
  const add = (a: number, b: number) => {
    if (out1[a] < 0) out1[a] = b;
    else out2[a] = b;
  };
  const on = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && mask[y * W + x] === 1;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      if (!on(x, y)) continue;
      if (!on(x, y - 1)) add(y * V + x, y * V + x + 1);
      if (!on(x + 1, y)) add(y * V + x + 1, (y + 1) * V + x + 1);
      if (!on(x, y + 1)) add((y + 1) * V + x + 1, (y + 1) * V + x);
      if (!on(x - 1, y)) add((y + 1) * V + x, y * V + x);
    }
  // walk each loop; where two marks touch at a corner, turn right so they stay apart
  const loops: Pt[][] = [];
  for (let s = 0; s < out1.length; s++) {
    while (out1[s] >= 0) {
      const ring: Pt[] = [];
      let a = s;
      let b = out1[s];
      out1[s] = out2[s];
      out2[s] = -1;
      for (;;) {
        ring.push([a % V, Math.floor(a / V)]);
        if (b === s) break;
        const dx = (b % V) - (a % V);
        const dy = Math.floor(b / V) - Math.floor(a / V);
        let n = out1[b];
        if (out2[b] >= 0) {
          // the right turn first (down when going right, in screen terms)
          const rx = -dy,
            ry = dx;
          const n2 = out2[b];
          const go2 = (n2 % V) - (b % V) === rx && Math.floor(n2 / V) - Math.floor(b / V) === ry;
          if (go2) {
            n = n2;
            out2[b] = -1;
          } else {
            out1[b] = n2;
            out2[b] = -1;
          }
        } else out1[b] = -1;
        a = b;
        b = n;
        if (b < 0) break; // (never, for a closed outline)
      }
      loops.push(ring);
    }
  }
  // shapes and their holes
  type Loop = { pts: Pt[]; area: number; box: number[] };
  const all: Loop[] = loops
    .map(pts => ({ pts, area: area(pts), box: boxOf(pts) }))
    .filter(l => Math.abs(l.area) >= Math.max(crumb, 0.5));
  const outer = all.filter(l => l.area > 0).sort((p, q) => p.area - q.area);
  const holes = new Map<Loop, Loop[]>(outer.map(o => [o, []]));
  for (const h of all.filter(l => l.area < 0)) {
    const [px, py] = h.pts[0];
    const o = outer.find(
      o => o.box[0] <= px && px <= o.box[2] && o.box[1] <= py && py <= o.box[3] && within(o.pts, px + 0.5, py + 0.5)
    );
    if (o) holes.get(o)!.push(h);
  }
  const band = Math.max(1, H * 0.08);
  outer.sort((p, q) => Math.floor(p.box[1] / band) - Math.floor(q.box[1] / band) || p.box[0] - q.box[0]);
  const f = (n: number) => String(Math.round(n * scale * 10) / 10);
  const ring = (pts: Pt[]) => {
    const p = soften(simplify(pts, eps));
    return 'M' + p.map(([x, y]) => f(x) + ' ' + f(y)).join(' L') + ' Z';
  };
  return outer
    .map(o => [o, ...holes.get(o)!].map(l => ring(l.pts)).join(' '))
    .filter(Boolean)
    .join('\n');
}
function area(p: Pt[]) {
  let a = 0;
  for (let i = 0; i < p.length; i++) {
    const [x1, y1] = p[i];
    const [x2, y2] = p[(i + 1) % p.length];
    a += x1 * y2 - x2 * y1;
  }
  return a / 2;
}
function boxOf(p: Pt[]) {
  let [x1, y1, x2, y2] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, y] of p) {
    x1 = Math.min(x1, x);
    y1 = Math.min(y1, y);
    x2 = Math.max(x2, x);
    y2 = Math.max(y2, y);
  }
  return [x1, y1, x2, y2];
}
function within(p: Pt[], x: number, y: number) {
  let inside = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, yi] = p[i];
    const [xj, yj] = p[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
// fewer points, none more than eps from the outline (Ramer–Douglas–Peucker, round a closed loop)
function simplify(p: Pt[], eps: number): Pt[] {
  if (p.length < 5) return p;
  // split the loop at its first point and the point furthest from it
  let far = 0,
    fd = -1;
  for (let i = 1; i < p.length; i++) {
    const d = (p[i][0] - p[0][0]) ** 2 + (p[i][1] - p[0][1]) ** 2;
    if (d > fd) [fd, far] = [d, i];
  }
  const keep = new Uint8Array(p.length + 1);
  keep[0] = keep[far] = keep[p.length] = 1;
  const at = (i: number) => p[i % p.length];
  const stack: [number, number][] = [
    [0, far],
    [far, p.length]
  ];
  while (stack.length) {
    const [a, b] = stack.pop()!;
    const [ax, ay] = at(a);
    const [bx, by] = at(b);
    const len = Math.hypot(bx - ax, by - ay) || 1;
    let best = -1,
      bd = eps;
    for (let i = a + 1; i < b; i++) {
      const [x, y] = at(i);
      const d = Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / len;
      if (d > bd) [bd, best] = [d, i];
    }
    if (best >= 0) {
      keep[best] = 1;
      stack.push([a, best], [best, b]);
    }
  }
  const out: Pt[] = [];
  for (let i = 0; i < p.length; i++) if (keep[i]) out.push(p[i]);
  return out.length >= 3 ? out : p;
}
// the corners rounded a little (Chaikin, once): a hand's line, not a staircase
function soften(p: Pt[]): Pt[] {
  if (p.length < 3) return p;
  const out: Pt[] = [];
  for (let i = 0; i < p.length; i++) {
    const [x1, y1] = p[i];
    const [x2, y2] = p[(i + 1) % p.length];
    out.push([0.75 * x1 + 0.25 * x2, 0.75 * y1 + 0.25 * y2], [0.25 * x1 + 0.75 * x2, 0.25 * y1 + 0.75 * y2]);
  }
  return out;
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ----------------- //
// | The sticker | //
// ----------------- //
// A straightened sheet, as a sticker 1000 across its long side: or null    //
// when there's no drawing on it. Simplified more until it fits what the    //
// board keeps.                                                             //
export function toSticker(img: Img, levels: Levels): Sticker | null {
  const { width: W, height: H } = img;
  const m = masks(img, levels);
  const scale = 1000 / Math.max(W, H);
  const crumb = 0.0002 * W * H;
  let eps = 0.8;
  for (let tries = 0; ; tries++) {
    const fill = trace(m.fill, W, H, scale, crumb, eps);
    const lines = trace(m.lines, W, H, scale, crumb, eps);
    if (!fill && !lines) return null;
    if (fill.length + lines.length <= MAX_BYTES * 0.95 || tries > 8)
      return { width: Math.round(W * scale), height: Math.round(H * scale), fill, lines };
    eps *= 1.6;
  }
}
