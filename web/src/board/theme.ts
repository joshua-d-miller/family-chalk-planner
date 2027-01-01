/*
===============================================================================
 Family Chalk Planner | Screens | Board | theme.ts
===============================================================================
 Version:   1.7.1
 Author:    Joshua D. Miller, Colby Way, Claude
 Created:   2026-11-07
 Updated:   2027-01-01

 Purpose:
     The board's style ("theme"): a preset plus the family's tweaks
     (fonts, colors, lines, today's mark). The same presets and fonts as
     the current board, so a theme saved on either looks the same on both.

 Used by:
     web/src/board/Board.tsx
     web/src/board/Month.tsx
     web/src/board/editors/StyleEditor.tsx
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 0.13.0    2026-11-07   joshua    The new board: the family's style, each
                        colby     month's title and holiday border, polaroids,
                        claude    drawn jars.

 0.14.0    2026-11-07   joshua    The fonts come from shared/fonts.ts.
                        claude

 0.16.1    2026-11-11   joshua    A month's look: its own style, or the
                        claude    board's, with its tweaks.

 1.1.0    2026-11-17   joshua    A photo background (img).
                        claude

 1.1.2    2026-11-20   joshua    A month's background isn't a style value.
                        claude

 1.2.0    2026-11-21   joshua    NEED is shared, for 🎨 Board style's
                        claude    contrast warning. A Colorblind-safe style
                                  (the Okabe–Ito colors).

 1.3.0    2026-11-28   joshua    The chalk look: a grid by hand, stick
                        claude    chalk's grain over everything chalk.

 1.6.0    2026-12-13   colby     The month's event sizes (Colby Way's).
                        joshua
                        claude

 1.7.1     2027-01-01   joshua    The colors of a phone's event dots.
                        claude
===============================================================================
*/

import { BOARD_FONTS, CLASSIC_FONT, fontStack } from '../../../shared/fonts.ts';
import { lum, readable } from './color.ts';
import { GRAIN_TILE } from '../lib/chalk.ts';

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ------------- //
// | The style | //
// ------------- //
export type Theme = { p: string; o?: Record<string, string>; s?: string; z?: 1; img?: string };
export type ThemeVals = Record<string, string>;

export const TFONTS: Record<string, { n: string; ff: string; w: number; z: number; g: string }> = Object.fromEntries(
  [...BOARD_FONTS, CLASSIC_FONT].map(b => [
    b.id,
    { n: b.name, ff: b.id === 'classic' ? `'${b.family}', serif` : fontStack(b), w: b.weight, z: b.z, g: b.group }
  ])
);

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ------------------ //
// | The usual look | //
// ------------------ //
const BASE: ThemeVals = {
  numF: 'kalam',
  numC: '#F2D479',
  boxes: 'on',
  todayC: '#F6B3CB',
  todayS: 'ring',
  wkF: 'classic',
  wkC: '#EDE6D2',
  evF: 'kalam',
  evC: '#EDEAE0',
  evS: 'normal',
  alldayC: '#F2D479',
  holC: '#9CC9E6',
  headF: 'script',
  notesC: '#EDE6D2',
  mealsC: '#F6B3CB',
  textF: 'kalam',
  textC: '#EDEAE0',
  lineC: '#C9B47A',
  lineS: 'solid',
  lineW: 'normal',
  // the chalk look: as before until it's picked (lib/chalk.ts)
  chalk: 'clean',
  grid: 'printed',
  grain: 'normal',
  wear: 'clean'
};

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ----------- //
// | Presets | //
// ----------- //
export const PRESETS: { id: string; name: string; v: ThemeVals }[] = [
  { id: 'classic', name: 'Classic', v: {} },
  // the Okabe–Ito colors: told apart with every common kind of color blindness; today is a box, not only a color
  {
    id: 'cbsafe',
    name: 'Colorblind-safe',
    v: {
      numC: '#F0E442',
      todayC: '#56B4E9',
      todayS: 'box',
      wkC: '#FFFFFF',
      evC: '#FFFFFF',
      alldayC: '#E69F00',
      holC: '#56B4E9',
      notesC: '#FFFFFF',
      mealsC: '#E69F00',
      textC: '#FFFFFF',
      lineC: '#BBBBBB',
      lineW: 'bold'
    }
  },
  {
    id: 'pastel',
    name: 'Pastel',
    v: {
      numF: 'caveat',
      numC: '#F6B3CB',
      todayC: '#9CC9E6',
      todayS: 'heart',
      wkC: '#B49CE0',
      evF: 'caveat',
      alldayC: '#F6B3CB',
      notesC: '#B49CE0',
      textF: 'caveat',
      lineC: '#B49CE0',
      lineS: 'dashed',
      lineW: 'thin'
    }
  },
  {
    id: 'marker',
    name: 'Bold',
    v: {
      numF: 'marker',
      numC: '#FFE500',
      todayC: '#FF4FA3',
      todayS: 'circle',
      wkF: 'marker',
      wkC: '#FFFFFF',
      evC: '#FFFFFF',
      alldayC: '#FFE500',
      holC: '#3EC6F2',
      headF: 'marker',
      notesC: '#FFFFFF',
      mealsC: '#FF8C1A',
      textC: '#FFFFFF',
      lineC: '#FFFFFF',
      lineW: 'bold'
    }
  },
  {
    id: 'simple',
    name: 'Simple',
    v: {
      numF: 'classic',
      numC: '#EDEAE0',
      boxes: 'off',
      todayC: '#EDEAE0',
      todayS: 'circle',
      wkC: '#EDEAE0',
      alldayC: '#EDEAE0',
      holC: '#C8C8C0',
      headF: 'classic',
      notesC: '#EDEAE0',
      mealsC: '#EDEAE0',
      lineC: '#8E8E86',
      lineW: 'thin'
    }
  },
  {
    id: 'autumn',
    name: 'Autumn',
    v: {
      numF: 'chalk',
      numC: '#E8A35C',
      todayC: '#F07A5C',
      wkC: '#F2D479',
      alldayC: '#E8A35C',
      holC: '#F2D479',
      notesC: '#E8A35C',
      mealsC: '#F2D479',
      lineC: '#A8743F'
    }
  },
  {
    id: 'winter',
    name: 'Winter',
    v: {
      numF: 'tall',
      numC: '#9CC9E6',
      todayC: '#FFFFFF',
      todayS: 'star',
      wkF: 'tall',
      wkC: '#9CC9E6',
      alldayC: '#9CC9E6',
      holC: '#B49CE0',
      headF: 'chalk',
      notesC: '#9CC9E6',
      mealsC: '#EDEAE0',
      lineC: '#9CC9E6',
      lineS: 'dotted'
    }
  },
  {
    id: 'holiday',
    name: 'Holiday',
    v: {
      numF: 'script',
      numC: '#F26B6B',
      todayC: '#F2D479',
      todayS: 'star',
      wkC: '#A9D8A0',
      alldayC: '#F26B6B',
      holC: '#F2D479',
      notesC: '#F26B6B',
      mealsC: '#A9D8A0',
      lineC: '#6FAF6F'
    }
  },
  {
    id: 'scrawl',
    name: 'Scrawl',
    v: {
      numF: 'scratchy',
      numC: '#EDEAE0',
      todayC: '#F2D479',
      wkF: 'chalk',
      wkC: '#EDEAE0',
      evF: 'caveat',
      headF: 'scratchy',
      notesC: '#EDEAE0',
      mealsC: '#F2D479',
      textF: 'caveat',
      lineC: '#EDEAE0',
      lineS: 'dashed'
    }
  }
];

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ---------- //
// | As CSS | //
// ---------- //
export function themeVals(t: Theme | null | undefined): ThemeVals {
  const pr = PRESETS.find(x => x.id === t?.p) || PRESETS[0];
  return { ...BASE, ...pr.v, ...(t?.o || {}) };
}

// A month's look: its own style (p) with its tweaks, or the board style    //
// with its tweaks (the board's tweaks belong to the board's style)        //
export function monthVals(t: Theme | null | undefined, look?: Record<string, string> | null): ThemeVals {
  if (!look) return themeVals(t);
  const { p, s: _s, img: _img, ...o } = look; // (its background is the board's business, not a style value)
  return p ? { ...themeVals({ p, o: {} }), ...o } : { ...themeVals(t), ...o };
}

const rgba = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

// how much contrast each part needs: small text 4.5, big text 3, today's mark 2.2, lines 1.8
// how much contrast each color needs on the board's background (it's shown lighter or darker until it has it)
export const NEED: Record<string, number> = {
  evC: 4.5,
  alldayC: 4.5,
  holC: 4.5,
  textC: 4.5,
  numC: 3,
  wkC: 3,
  notesC: 3,
  mealsC: 3,
  todayC: 2.2,
  lineC: 1.8
};

export const EV_SCALE: Record<string, number> = {
  xs: 0.77,
  sm: 0.88,
  normal: 1,
  lg: 1.15
};

// The theme as style rules, inside the board only (".slate ...")
export function themeCss(v0: ThemeVals, bg: number) {
  const v: ThemeVals = {};
  for (const k in v0) v[k] = NEED[k] ? readable(v0[k], bg, NEED[k]) : v0[k];
  const evScale = EV_SCALE[v.evS] ?? 1;
  const F = (k: string, px: number, light = false) => {
    const f = TFONTS[v[k]] || TFONTS.kalam;
    return (
      `font-family:${f.ff};font-weight:${light && v[k] === 'kalam' ? 400 : f.w};` +
      (px ? `font-size:${Math.round(px * f.z * 10) / 10}px;` : '')
    );
  };
  const B = `${{ thin: '1px', normal: '1.5px', bold: '2.5px' }[v.lineW] || '1.5px'} ${v.lineS} ${v.lineC}`;
  const S = '.slate ';
  return [
    `${S}#grid{border-top:${B};border-left:${B}}`,
    `${S}.day{border-right:${B};border-bottom:${B}}`,
    `${S}.notes{border-left:${B}}`,
    `${S}.rule{background:${rgba(v.lineC, 0.6)}}`,
    `${S}.day .num{${F('numF', 17)}color:${v.numC};${v.boxes === 'off' ? 'border:none' : `border-left:${B};border-bottom:${B}`}}`,
    `${S}.day.other .num{color:${rgba(v.numC, 0.35)}}`,
    `${S}.day.todaybox .num{color:${lum(v.todayC) > 0.18 ? '#141414' : '#FFFFFF'};background:${v.todayC};border-radius:6px}`,
    `${S}.day.todaybg{background:${rgba(v.todayC, 0.16)}}`,
    `${S}.weekdays div{${F('wkF', 17)}color:${v.wkC}}`,
    `${S}.day .ev{${F('evF', 13 * evScale, true)}color:${v.evC}}`,
    `${S}.evdots{color:${v.evC}}`,
    `${S}.bar span{${F('evF', 13 * evScale)}}`,
    ...(evScale !== 1 ? [`${S}.day .more{font-size:${Math.round(12 * evScale * 10) / 10}px}`] : []),
    `${S}.day .ev.allday,${S}.evdots .allday{color:${v.alldayC}}`,
    `${S}.day .ev.holiday,${S}.evdots .holiday{color:${v.holC}}`,
    `${S}.notes h2{${F('headF', 40)}color:${v.notesC}}`,
    `${S}.mh{${F('headF', 26)}color:${v.mealsC}}`,
    `${S}.meals .mh{${F('headF', 32)}}`,
    `${S}.nlist li,${S}.cd .ct{${F('textF', 0, true)}color:${v.textC}}`,
    `${S}.info .lbl,${S}.cd b,${S}.njar span:first-child{${F('textF', 0, true).replace(/font-weight:\d+;/, '')}}`,
    // a grid by hand: the straight lines give way to chalk ones (Month.tsx draws them)
    ...(v.grid === 'hand'
      ? [
          `${S}#grid{border-color:transparent}`,
          `${S}.day{border-right-color:transparent;border-bottom-color:transparent}`
        ]
      : []),
    // stick chalk: everything chalk catches the board's grain (--grain: the tile, set by the board)
    ...(v.chalk === 'stick'
      ? [
          `${S}.cal,${S}.notes,${S}.artSvg{-webkit-mask-image:var(--grain);mask-image:var(--grain);` +
            `-webkit-mask-size:${GRAIN_TILE}px;mask-size:${GRAIN_TILE}px}`
        ]
      : [])
  ].join('\n');
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ---------------- //
// | Today's mark | //
// ---------------- //
// Today's mark, 46x42, centered on the day number (23,21); 'box' and 'bg'   //
// are drawn by the day itself                                               //
export const TODAY_MARKS: Record<string, string> = {
  ring: 'M11 12C16 7 31 6 37 12s3 17-5 20S11 34 8 26 9 14 14 10',
  circle: 'M38 21a15 15 0 1 1-30 0a15 15 0 1 1 30 0',
  heart: 'M23 38.5C11.5 30.5 4 23.5 4 14.5a9 9 0 0 1 19-4 9 9 0 0 1 19 4C42 23.5 34.5 30.5 23 38.5z',
  star: 'M23.0 3.5L27.6 15.7L40.6 16.3L30.4 24.4L33.9 37.0L23.0 29.8L12.1 37.0L15.6 24.4L5.4 16.3L18.4 15.7z'
};

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
