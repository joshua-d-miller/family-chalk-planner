/*
===============================================================================
 Family Chalk Planner | Shared | spaces.ts
===============================================================================
 Version:   1.7.0
 Author:    Jon Schiavi, Joshua D. Miller, Claude
 Created:   2026-12-04
 Updated:   2026-12-23

 Purpose:
     The board's sections, in one place: the meal plan, the pantry, the
     jars, chores, reminders, up next, today, timers, the weather line,
     photos and room to draw. Each has a key, the name the lists here
     show (with its emoji) and the heading it writes on the board.

     A family can call a section whatever it likes ("School lunch" in
     place of "Meal Plan"): those names are the board's, kept in
     kv 'sectionnames', and this file checks them.

     And 🗓️ Week's Split View arranges its spaces on a grid, so each one
     can be moved and resized: COLS across, ROWS down, a cell per space.
     A week that has never been arranged keeps no cells at all and shows
     the two spaces it always did, so nothing changes until someone
     moves something.

 How it fits:
     The server checks what a screen sends against this file
     (server/extras.ts for the names, server/favorites.ts for the
     layout) and the screens draw from it, so the list of sections, the
     names and the grid exist once rather than three times.

 Known limitations:
     The admin console keeps its own copy of the space list, because its
     main script isn't a module and so can't import this one. It could
     be served at /spaces.js with the types stripped, the way
     shared/i18n.ts already is (server/pages.ts), once that script is a
     module.

 Used by:
     server/extras.ts
     server/favorites.ts
     web/src/lib/sectionNames.tsx
     web/src/lib/weekFrom.ts
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.6.0    2026-12-04   jon       New file: the sections in one place, the
                        joshua    names a family gives them, and the grid
                        claude    Split View arranges them on.

 1.6.0    2026-12-15   joshua    📝 This month, a section of its own.
                        claude

 1.6.0    2026-12-15   joshua    Keys a screen sends are checked against the
                        claude    board's own (CodeQL).

 1.7.0     2026-12-23   joshua    🛒 The shopping list in the Notes column;
                        claude    😄 the joke of the day.
===============================================================================
*/

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ---------------- //
// | The sections | //
// ---------------- //
// Every section the board can show, with the name the lists show (its       //
// emoji and all) and the heading it writes on the board. Three of them      //
// write no heading: the weather line, the photos and room to draw.          //
export interface Section {
  label: string; // in the lists here: "🍽️ Meal plan"
  heading?: string; // on the board: "Meal Plan"
}
export const SECTIONS: Record<string, Section> = {
  info: { label: '🌤️ Weather, trash, countdowns' },
  photos: { label: '📷 Photos' },
  draw: { label: '✏️ Room to draw' },
  meals: { label: '🍽️ Meal plan', heading: 'Meal Plan' },
  pantry: { label: '🥫 Pantry', heading: 'Pantry' },
  shopping: { label: '🛒 Shopping list', heading: 'Shopping List' },
  jars: { label: '🫙 Reward jars', heading: 'Reward Jars' },
  chores: { label: '🧹 Chores', heading: 'Chores' },
  reminders: { label: '🔔 Reminders', heading: 'Reminders' },
  upnext: { label: '📅 Up next', heading: 'Up Next' },
  today: { label: '☀️ Today', heading: 'Today' },
  timers: { label: '⏲️ Timers', heading: 'Timers' },
  monthnotes: { label: '📝 This month', heading: 'This Month' },
  joke: { label: '😄 Joke of the day', heading: 'Just for Fun' }
};

// what can go under the week in Split View, in the order the lists show them
export const SPACE_KEYS = ['photos', 'draw', 'meals', 'pantry', 'jars', 'chores', 'reminders', 'upnext'] as const;
export type Space = (typeof SPACE_KEYS)[number];
// what the Notes column can show, in its own order
export const NOTES_KEYS = [
  'info',
  'meals',
  'jars',
  'upnext',
  'today',
  'reminders',
  'chores',
  'timers',
  'pantry',
  'shopping',
  'photos',
  'monthnotes',
  'joke'
] as const;

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ------------------------------ //
// | What a family calls them | //
// ------------------------------ //
// One name per section, the board's (not each screen's): a section is the   //
// same thing wherever it shows. A name left empty is the built-in one.      //
export type SectionNames = Record<string, string>;
export const NAME_MAX = 24; // long enough for "School lunch menu", short enough to fit a heading

// Anything a family typed, made safe to show: one line, no odd characters,
// trimmed, and no longer than a heading can hold. An empty name is dropped,
// so the built-in one comes back.
export function cleanName(s: unknown): string {
  if (typeof s !== 'string') return '';
  // one line, nothing a terminal or a heading can't draw, and counted in characters
  // rather than bytes, so an emoji in a name is never cut in half
  let out = '';
  for (const ch of s) {
    const c = ch.codePointAt(0) as number;
    out += c < 0x20 || (c >= 0x7f && c <= 0x9f) ? ' ' : ch;
  }
  return [...out.trim()].slice(0, NAME_MAX).join('').trim();
}
export function cleanNames(body: unknown): SectionNames | null {
  if (!body || typeof body !== 'object') return null;
  const out: SectionNames = {};
  for (const [k, v] of Object.entries(body as Record<string, unknown>)) {
    if (!Object.hasOwn(SECTIONS, k)) return null; // (not `in`: "constructor" is in every object)
    const name = cleanName(v);
    // a name the same as the built-in one is no name at all (so Spanish still translates it)
    if (name && name !== SECTIONS[k].label && name !== SECTIONS[k].heading) out[k] = name;
  }
  return out;
}
// the name to show for a section: the family's, else the built-in one. `own` says which,
// because a name a family typed is never translated (shared/i18n.ts).
export function sectionName(names: SectionNames | undefined, key: string, which: 'label' | 'heading') {
  const mine = names?.[key];
  if (mine) return { text: mine, own: true };
  const s = SECTIONS[key];
  return { text: (which === 'heading' ? s?.heading : s?.label) || key, own: false };
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ------------------------------------ //
// | The grid Split View arranges on | //
// ------------------------------------ //
// COLS across and ROWS down, with a cell per space: where it sits (x, y)    //
// and how big it is (w, h). Whole columns and rows only, so a space always  //
// lines up with the ones beside it and nothing lands half off the board.    //
export const COLS = 12;
export const ROWS = 6;
export const CELL_MIN_W = 2; // narrower than this and a list can't be read across the room
export const CELL_MIN_H = 1;
export const CELLS_MAX = 6; // more than six spaces under one week is unreadable on a wall
export interface Cell {
  s: Space;
  x: number;
  y: number;
  w: number;
  h: number;
}

const whole = (n: unknown) => typeof n === 'number' && Number.isInteger(n);
// Cells a screen sent, checked: each one a space the board has, only once, a whole
// number of columns and rows, inside the grid, and not on top of another. Anything
// else is turned away whole rather than patched, so a screen never gets back a
// layout it didn't ask for.
export function cleanCells(v: unknown): Cell[] | null {
  if (!Array.isArray(v) || !v.length || v.length > CELLS_MAX) return null;
  const out: Cell[] = [];
  const seen = new Set<string>();
  const taken = new Set<string>();
  for (const raw of v) {
    if (!raw || typeof raw !== 'object') return null;
    const { s, x, y, w, h } = raw as Record<string, unknown>;
    if (typeof s !== 'string' || !(SPACE_KEYS as readonly string[]).includes(s) || seen.has(s)) return null;
    if (![x, y, w, h].every(whole)) return null;
    const c = { s: s as Space, x: x as number, y: y as number, w: w as number, h: h as number };
    if (c.w < CELL_MIN_W || c.h < CELL_MIN_H) return null;
    if (c.x < 0 || c.y < 0 || c.x + c.w > COLS || c.y + c.h > ROWS) return null;
    for (let i = c.x; i < c.x + c.w; i++)
      for (let j = c.y; j < c.y + c.h; j++) {
        const at = i + ',' + j;
        if (taken.has(at)) return null; // two spaces over the same square
        taken.add(at);
      }
    seen.add(s);
    out.push(c);
  }
  return out;
}

// The layout a week starts from when someone first arranges it: the two spaces it
// already shows, side by side (or one across the whole width). Even halves, where
// before the left one was a little wider — the first arrangement is the moment a
// family takes the widths over.
export function cellsFromSplit(a: Space, b: Space | 'none'): Cell[] {
  if (b === 'none') return [{ s: a, x: 0, y: 0, w: COLS, h: ROWS }];
  const half = COLS / 2;
  return [
    { s: a, x: 0, y: 0, w: half, h: ROWS },
    { s: b, x: half, y: 0, w: COLS - half, h: ROWS }
  ];
}
