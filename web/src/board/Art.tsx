/*
===============================================================================
 Family Chalk Planner | Screens | Board | Art.tsx
===============================================================================
 Version:   1.5.2
 Author:    Joshua D. Miller, Claude
 Created:   2026-11-07
 Updated:   2026-12-07

 Purpose:
     The art on a month: chalk and Posca lines, fills, words, clipart and
     GIFs, drawn as SVG over the calendar. SVG is vector, so it's sharp at
     any size: a 4K wall shows the same chalk lines four times as finely
     as a 1080p one. The chalk grain is a tile made at the screen's
     resolution.

 Used by:
     web/src/board/Board.tsx
     web/src/board/Title.tsx
     web/src/board/TitlePhotos.tsx
     web/src/board/draw/Draw.tsx
     web/src/board/draw/Find.tsx
     web/src/board/draw/Library.tsx
     web/src/board/draw/Tools.tsx
     web/src/board/draw/useArt.ts
     web/src/board/editors/TitleEditor.tsx
     web/src/board/geom.ts
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 0.13.0    2026-11-07   joshua    The board in React (wall view, next/board):
                        claude    month, events, art, notes column; sharp at
                                  4K.

                                  The new board: drawing on a tablet (chalk,
                                  Posca, writing, eraser, select, stamps,
                                  GIFs).

 0.14.0    2026-11-07   joshua    The fonts come from shared/fonts.ts.
                        claude

 0.15.1    2026-11-10   joshua    Art she put behind the writing is drawn under
                        claude    the calendar.

 0.16.0    2026-11-11   joshua    Pictures and words turned.
                        claude

 1.2.0    2026-11-21   joshua    As tall as the slate on a screen that fills
                        claude    itself.

 1.2.6    2026-11-22   joshua    The art on a layer of its own over the
                        claude    calendar (layer), not painted in with it.

 1.2.8    2026-11-24   joshua    An animated emoji's still is asked for at
                        claude    the size it's shown on this screen: sharp,
                                  and light on a wall's memory.

 1.3.0    2026-11-28   joshua    A picture in its 🖍 Look (lib/pictureLook.ts),
                        claude    or the board style's. Flight paths (d); loose
                                  writing (n).

 1.4.2    2026-12-01   joshua    A picture placed on the board shows as it's
                        claude    drawn in this version (clipUrl).

 1.5.0     2026-12-06   joshua    On a light board a doodle's white chalk is
                        claude    drawn in the color the board's own white
                                  chalk turns to there.

                                  A sticker just placed stops drawing in after
                                  3 seconds, even when the art changes
                                  meanwhile.

                                  A screen that's open hides a sticker taken
                                  off the board at once, and shows it again
                                  when it's put back.

                                  A kid's sticker put on the board draws itself
                                  in, shape by shape; one taken off the board
                                  leaves an empty spot, not a broken picture.

 1.5.2     2026-12-07   joshua    A picture shows only from the board's own
                        claude    address.
===============================================================================
*/

import { fontShorthand } from '../../../shared/fonts.ts';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useLook } from '../lib/pictureLook.ts';
import { subscribe } from '../lib/live.ts';
import { seeded } from '../lib/chalk.ts';
import { readable } from './color.ts';
import { trail } from './trail.ts';
import { clipUrl } from './clip.ts';

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ------------------ //
// | A piece of art | //
// ------------------ //
export type ArtItem = {
  id: number;
  k?: 't' | 'g';
  p?: number[]; // stroke points [x, y, x, y...]
  c?: string;
  w?: number;
  m?: boolean; // Posca (solid) instead of chalk
  e?: boolean; // eraser
  fc?: string; // fill of a closed line
  d?: string; // a flight path: dashes, dots, dashes and dots, or hearts (trail.ts)
  s?: string; // words
  n?: number; // how neat the words are: none neat, 1 loose, 2 looser (each letter tipped and bobbing)
  f?: number;
  z?: number;
  x?: number;
  y?: number;
  h?: number;
  src?: string;
  still?: string;
  mode?: string;
  g?: string; // things added together (a stamp, a copy) move as one
  lk?: string; // a picture's 🖍 Look (lib/pictureLook.ts; none: the board style's, 'none': as it is)
  r?: number; // a picture or words, turned (degrees, -179 to 180)
  cv?: 'hide' | 'under'; // over events: hide them, or sit behind the writing (none: not asked yet)
};

// a picture (clipart, an emoji, a GIF), in its 🖍 Look (lib/pictureLook.ts); one that's gone (a kid's
// sticker deleted, or kept just for them) leaves an empty spot, never a broken picture. A sticker is
// asked for again whenever the stickers change, so a screen that's open hides it, or shows it again, then
function Picture({ it, src: asked, look, res }: { it: ArtItem; src: string; look: string; res: number }) {
  const src = ours(asked);
  const kid = KIDS.test(src);
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!kid) return;
    const off = subscribe('kids', () => setV(n => n + 1));
    return () => void off();
  }, [kid]);
  const shown = useLook(v ? `${src}?v=${v}` : src, look, it.w || 0, it.h || 0, res);
  const [gone, setGone] = useState('');
  return (
    <img
      alt=""
      decoding="async"
      src={shown}
      onError={() => setGone(shown)}
      style={{ ...placed(it), visibility: gone === shown ? 'hidden' : undefined }}
    />
  );
}
// only a picture from the board itself: any other address (typed or pasted in) shows nothing
const ours = (s: string) => {
  try {
    return new URL(s, document.baseURI).origin === location.origin ? s : '';
  } catch {
    return '';
  }
};
const placed = (it: ArtItem) => ({
  left: (it.x || 0) - (it.w || 0) / 2,
  top: (it.y || 0) - (it.h || 0) / 2,
  width: it.w,
  height: it.h,
  transform: it.r ? `rotate(${it.r}deg)` : undefined
});

// ------------------------------- //
// | A sticker drawing itself in | //
// ------------------------------- //
// A kid's sticker just put on the board: its shapes appear one by one,     //
// the fill and then the lines (server/kids.ts numbers them), over about 3  //
// seconds; then it's the picture as usual.                                 //
const KIDS = /\/api\/kids\/[a-z0-9]{12}(--[0-9a-f]{6})?\.svg/;
export const DRAW_IN_MS = 3000;
function DrawIn({ it, src }: { it: ArtItem; src: string }) {
  const [svg, setSvg] = useState<{ box: string; paths: { d: string; fill: boolean; ink: string }[] } | null>(null);
  useEffect(() => {
    let on = true;
    fetch(src)
      .then(r => (r.ok ? r.text() : Promise.reject()))
      .then(t => {
        const doc = new DOMParser().parseFromString(t, 'image/svg+xml');
        const root = doc.documentElement;
        // (only the shapes are taken from it: nothing else in it is drawn)
        const paths = [...doc.querySelectorAll('path')].map(p => ({
          d: p.getAttribute('d') || '',
          fill: !!p.closest('g.fill'),
          ink: (p.closest('g')?.getAttribute('fill') || '#EDEAE0').replace(/[^#0-9a-fA-F]/g, '')
        }));
        if (on) setSvg({ box: (root.getAttribute('viewBox') || '0 0 1 1').replace(/[^0-9. ]/g, ''), paths });
      })
      .catch(() => {});
    return () => {
      on = false;
    };
  }, [src]);
  if (!svg) return null;
  const step = DRAW_IN_MS / Math.max(1, svg.paths.length);
  return (
    <svg className="drawin" viewBox={svg.box} preserveAspectRatio="xMidYMid meet" style={placed(it)}>
      {svg.paths.map((p, i) => (
        <path
          key={i}
          d={p.d}
          fill={p.ink}
          fillRule="evenodd"
          style={{ ['--op' as string]: p.fill ? 0.55 : 1, animationDelay: Math.round(i * step) + 'ms' }}
        />
      ))}
    </svg>
  );
}
// The stickers that arrive while this month is on the screen (not those already there when it opened)
function useJustPlaced(items: ArtItem[], at: string, on: boolean) {
  const known = useRef<{ at: string; ids: Set<number>; since: number } | null>(null);
  const [fresh, setFresh] = useState<number[]>([]);
  // (its own timers: the art changing again meanwhile, as when the placed sticker comes back saved, mustn't
  // cancel them, or the sticker stays drawing in for good)
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  useEffect(() => {
    const all = timers.current;
    return () => all.forEach(clearTimeout);
  }, []);
  useEffect(() => {
    const ids = items.filter(it => it.k === 'g' && it.id >= 0 && KIDS.test(it.src || '')).map(it => it.id);
    const k = known.current;
    // a month just opened, or its art still arriving: what's there is just there
    if (!k || k.at !== at || Date.now() - k.since < 1500) {
      known.current = {
        at,
        ids: new Set([...(k?.at === at ? k.ids : []), ...ids]),
        since: k?.at === at ? k.since : Date.now()
      };
      return;
    }
    const added = ids.filter(id => !k.ids.has(id));
    added.forEach(id => k.ids.add(id));
    if (!added.length || !on) return;
    setFresh(f => [...f, ...added]);
    const t = setTimeout(() => {
      timers.current.delete(t);
      setFresh(f => f.filter(id => !added.includes(id)));
    }, DRAW_IN_MS + 600);
    timers.current.add(t);
  }, [items, at, on]);
  return fresh;
}

// words written loosely: each letter tipped a little and up or down (dy is from the letter before)
function loose(line: string, n: number, z: number, seed: number) {
  const r = seeded(seed * 7 + line.length);
  const k = n * 0.5;
  let last = 0;
  const rot: string[] = [];
  const dy: string[] = [];
  for (let i = 0; i < [...line].length; i++) {
    const off = (r() - 0.5) * z * 0.12 * k;
    rot.push(((r() - 0.5) * 16 * k).toFixed(1));
    dy.push((off - last).toFixed(1));
    last = off;
  }
  return { rotate: rot.join(' '), dy: dy.join(' ') };
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// -------------------- //
// | Colors and fonts | //
// -------------------- //
export const CHALK = ['#EDEAE0', '#F6B3CB', '#F2D479', '#9CC9E6', '#A9D8A0', '#E8A35C', '#B49CE0'];
// the fonts are numbered in shared/fonts.ts (words and month titles keep the number)
export const fontCss = (f = 0, z = 40) => fontShorthand(f, z);

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// --------------- //
// | Chalk grain | //
// --------------- //
// The speckled chalk grain for a color, as an image tile (`res` pixels per  //
// board pixel)                                                              //
const grains = new Map<string, string>();
function grain(color: string, res: number) {
  const key = color + res;
  if (grains.has(key)) return grains.get(key)!;
  const n = Math.round(64 * res);
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const g = c.getContext('2d')!;
  g.fillStyle = color;
  g.fillRect(0, 0, n, n);
  const img = g.getImageData(0, 0, n, n);
  const d = img.data;
  let seed = 7;
  // the same speckles as the board's 64x64 tile, each one res x res pixels
  const cell = new Uint8Array(64 * 64);
  for (let i = 0; i < cell.length; i++) {
    seed = (seed * 16807) % 2147483647;
    const r = seed / 2147483647;
    cell[i] = r < 0.08 ? 60 : r < 0.3 ? 185 : 250;
  }
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) d[(y * n + x) * 4 + 3] = cell[Math.floor(y / res) * 64 + Math.floor(x / res)];
  g.putImageData(img, 0, 0);
  const out = c.toDataURL('image/png');
  grains.set(key, out);
  return out;
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// --------- //
// | Lines | //
// --------- //
const r1 = (n: number) => Math.round(n * 10) / 10;
export function strokePath(p: number[]) {
  let d = `M${r1(p[0])} ${r1(p[1])}`;
  if (p.length === 2) return d + ` L${r1(p[0] + 0.1)} ${r1(p[1] + 0.1)}`;
  for (let i = 2; i < p.length - 2; i += 2)
    d += ` Q${r1(p[i])} ${r1(p[i + 1])} ${r1((p[i] + p[i + 2]) / 2)} ${r1((p[i + 1] + p[i + 3]) / 2)}`;
  return d + ` L${r1(p[p.length - 2])} ${r1(p[p.length - 1])}`;
}
const isClosed = (s: ArtItem) => {
  const p = s.p;
  return (
    !s.k &&
    !!p &&
    p.length >= 8 &&
    Math.hypot(p[0] - p[p.length - 2], p[1] - p[p.length - 1]) <= Math.max(2.5, (s.w || 4) * 0.8)
  );
};

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ----------------- //
// | Moving gently | //
// ----------------- //
// "Gentle" GIFs rest on a still frame and play for about 6 seconds every    //
// 2.5-4 minutes, each on its own schedule so they don't all go at once      //
function useGentle(items: ArtItem[], on: boolean) {
  const [playing, setPlaying] = useState<Set<number>>(new Set());
  const plan = useRef(new Map<number, { next: number; stop: number }>());
  const ids = items.filter(it => it.k === 'g' && it.mode === 'gentle').map(it => it.id);
  const key = ids.join(',');
  useEffect(() => {
    if (!on || !key) return;
    const t = setInterval(() => {
      const now = Date.now();
      const p = plan.current;
      const play = new Set<number>();
      for (const id of key.split(',').map(Number)) {
        let s = p.get(id);
        if (!s) p.set(id, (s = { next: now + 20000 + Math.random() * 120000, stop: 0 }));
        if (s.stop > now) play.add(id);
        else if (s.stop && s.stop <= now) {
          s.stop = 0;
          s.next = now + 150000 + Math.random() * 90000;
        } else if (now >= s.next) {
          s.stop = now + 6000;
          play.add(id);
        }
      }
      setPlaying(cur => (cur.size === play.size && [...play].every(x => cur.has(x)) ? cur : play));
    }, 1000);
    return () => clearInterval(t);
  }, [on, key]);
  return playing;
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ------------------ //
// | The art, drawn | //
// ------------------ //
// Stored addresses are /api/...; shown relative to the board's address      //
const src = (s?: string) => (s ? clipUrl(s) : '');
// An animated emoji's still picture, asked for at the size it's shown on this screen (its longer side in
// board pixels × res, the screen's pixels per board pixel): 256, 512, 1024 or 2048 across (server/clipart.ts).
// Sharp on any screen, and a small emoji never holds a big picture in the screen's memory.
const STILL = /^\/?api\/anim\/[0-9a-f_]{2,48}\/svg$/;
// A doodle's white chalk, on a light board, in the color the board's own white chalk turns to there
// (server/clipart.ts: "dd-snowman--5a5a55"); on a dark board, as it is.
// A kid's sticker the same way (server/kids.ts: "/api/kids/<id>--5a5a55.svg").
const onBoard = (s: string, bg: number) => {
  const c = readable('#EDEAE0', bg, 3).toLowerCase();
  return c === '#edeae0'
    ? s
    : s
        .replace(/(\/api\/clip\/dd-[a-z0-9-]+)\.svg/, `$1--${c.slice(1)}.svg`)
        .replace(/(\/api\/kids\/[a-z0-9]{12})\.svg/, `$1--${c.slice(1)}.svg`);
};
const stillSrc = (s: string | undefined, w: number, h: number, res: number) => {
  if (!s || !STILL.test(s)) return src(s);
  const need = Math.max(w, h) * res;
  const px = [256, 512, 1024].find(p => p >= need) || 2048;
  return src(s) + '?px=' + px;
};

export function Art({
  items,
  bg,
  res,
  gifsPlay,
  under = false,
  layer = false,
  h = 642,
  look = '',
  looks = true,
  at = ''
}: {
  at?: string; // which month (or week) this is: a kid's sticker placed while it's showing draws itself in
  look?: string; // the board style's look for pictures (🎨 Board style → Chalk): each picture's own 🖍 Look first
  looks?: boolean; // looks drawn at all (not on a low-power screen: as they are there)
  items: ArtItem[];
  bg: number;
  res: number;
  gifsPlay: boolean;
  under?: boolean; // the art she put behind the writing (drawn under the calendar's words)
  layer?: boolean; // on a layer of its own, over (or under) the calendar: see board.css
  h?: number; // the slate's height on this screen (taller where it fills the screen)
}) {
  const colors = useMemo(() => {
    const set = new Set<string>();
    for (const it of items) {
      if (!it.m && it.c && !it.e && it.k !== 'g') set.add(readable(it.c, bg, 3));
      if (it.fc && CHALK.includes(it.fc)) set.add(readable(it.fc, bg, 1.5));
    }
    return [...set];
  }, [items, bg]);
  const playing = useGentle(items, gifsPlay);
  const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fresh = useJustPlaced(items, at, looks && !reduced);
  const pid = (c: string) => 'g' + c.slice(1);
  const paint = (c: string, chalk: boolean) => (chalk ? `url(#${pid(c)})` : c);
  return (
    <>
      <svg
        className={'artSvg' + (under ? ' under' : '') + (layer ? ' own' : '')}
        width="1252"
        height={h}
        viewBox={`0 0 1252 ${h}`}
        aria-hidden="true"
      >
        <defs>
          {colors.map(c => (
            <pattern key={c} id={pid(c)} patternUnits="userSpaceOnUse" width="64" height="64">
              <image href={grain(c, res)} width="64" height="64" />
            </pattern>
          ))}
        </defs>
        <g className="fills">
          {items.map(it =>
            it.fc && isClosed(it) ? (
              <path
                key={it.id}
                d={strokePath(it.p!) + ' Z'}
                stroke="none"
                fill={paint(readable(it.fc, bg, 1.5), CHALK.includes(it.fc))}
              />
            ) : null
          )}
        </g>
        <g className="lines">
          {items.map(it => {
            if (it.e || it.k === 'g') return null;
            const ic = readable(it.c || '#EDEAE0', bg, 3);
            const p = paint(ic, !it.m);
            if (it.k === 't') {
              const ls = String(it.s).split('\n');
              const lh = (it.z || 40) * 1.2;
              const y0 = (it.y || 0) - ((ls.length - 1) * lh) / 2;
              const text = (fill: string, op?: number) => (
                <text
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill={fill}
                  opacity={op}
                  style={{ font: fontCss(it.f, it.z) }}
                >
                  {ls.map((l, i) => (
                    <tspan key={i} x={it.x} y={y0 + i * lh} {...(it.n ? loose(l, it.n, it.z || 40, it.id + i) : {})}>
                      {l}
                    </tspan>
                  ))}
                </text>
              );
              return (
                <g key={it.id} data-id={it.id} transform={it.r ? `rotate(${it.r} ${it.x} ${it.y})` : undefined}>
                  {!it.m && text(ic, 0.4)}
                  {text(p)}
                </g>
              );
            }
            if (!it.p || it.p.length < 2) return null;
            if (it.d) {
              // seeded by where it starts, so it looks the same while drawn and once saved
              const t = trail(it.p, it.w || 4, it.d, Math.floor(it.p[0] / 8) * 31 + Math.floor(it.p[1] / 8) + 1);
              return (
                <g key={it.id} data-id={it.id} className="trail">
                  {t.line && (
                    <path
                      d={t.line}
                      fill="none"
                      stroke={p}
                      strokeWidth={it.w}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}
                  {t.fill && <path d={t.fill} fill={p} />}
                </g>
              );
            }
            const d = strokePath(it.p);
            return (
              <g key={it.id} data-id={it.id}>
                {!it.m && (
                  <path
                    d={d}
                    fill="none"
                    stroke={ic}
                    opacity={0.4}
                    strokeWidth={it.w}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}
                <path d={d} fill="none" stroke={p} strokeWidth={it.w} strokeLinecap="round" strokeLinejoin="round" />
              </g>
            );
          })}
        </g>
      </svg>
      <div className={'gifLayer' + (under ? ' under' : '') + (layer ? ' own' : '')}>
        {items
          .filter(it => it.k === 'g')
          .map(it => {
            const moving = gifsPlay && (it.mode === 'loop' || (it.mode === 'gentle' && playing.has(it.id)));
            if (fresh.includes(it.id)) return <DrawIn key={it.id} it={it} src={onBoard(src(it.src), bg)} />;
            return (
              <Picture
                key={it.id}
                it={it}
                src={onBoard(moving ? src(it.src) : stillSrc(it.still, it.w || 0, it.h || 0, res), bg)}
                // (moving, a GIF is as it is: its look is for its still)
                look={moving || !looks ? '' : it.lk === 'none' ? '' : it.lk || look}
                res={res}
              />
            );
          })}
      </div>
    </>
  );
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
