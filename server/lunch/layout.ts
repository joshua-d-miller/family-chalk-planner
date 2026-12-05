/*
===============================================================================
 Family Chalk Planner | Server | lunch/layout.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-05
 Updated:   2026-12-05

 Purpose:
     Reading a menu's page: its days, from the words OCR found and where each
     one is. A day starts at a heading ("Tuesday, December 1"), and every
     word goes to the heading above it in its own column, by position, never
     by the order OCR read them in (it reads across boxes). A box is no
     wider than the columns are apart and no taller than the rows are, so
     a heading OCR missed never hands its words to a neighbour, and what's
     drawn under the last row belongs to no day.

 Used by:
     server/lunch/ocr.ts
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0    2026-12-05   joshua    New file.
                        claude
===============================================================================
*/

export type OcrWord = { text: string; x0: number; y0: number; x1: number; y1: number; line: number };
export type MenuDay = { date: string; entrees: string[]; box: string[] };

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ------------ //
// | Headings | //
// ------------ //
// A weekday, a month and a day, next to each other on one line. Found word  //
// by word, so two headings OCR read as one line are still two. A 1 is      //
// often read as | or I or l.                                               //
const MONTHS = [
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december'
];
const WEEKDAY = /^(mon|tue|wed|thu|fri|sat|sun)[a-z]*\.?,?$/i;
const monthOf = (t: string) => {
  const w = t.toLowerCase().replace(/[.,]+$/, '');
  return w.length >= 3 ? MONTHS.findIndex(m => m.startsWith(w)) : -1;
};
const dayOf = (t: string) => {
  if (!/^[\dIl|]{1,2}[.,]?$/.test(t)) return 0;
  const n = Number(t.replace(/[.,]$/, '').replace(/[Il|]/g, '1'));
  return n >= 1 && n <= 31 ? n : 0;
};
type Heading = { x0: number; x1: number; y0: number; y1: number; cx: number; month: number; day: number; wd: number };
const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
function headingsIn(words: OcrWord[]) {
  const heads: Heading[] = [];
  const used = new Set<OcrWord>();
  const byLine = new Map<number, OcrWord[]>();
  for (const w of words) byLine.set(w.line, [...(byLine.get(w.line) || []), w]);
  for (const ws of byLine.values()) {
    ws.sort((a, b) => a.x0 - b.x0);
    for (let i = 0; i + 2 < ws.length; i++) {
      const [a, b, c] = [ws[i], ws[i + 1], ws[i + 2]];
      const month = monthOf(b.text);
      const day = dayOf(c.text);
      if (!WEEKDAY.test(a.text) || month < 0 || !day) continue;
      const x0 = a.x0;
      const x1 = c.x1;
      heads.push({
        x0,
        x1,
        y0: Math.min(a.y0, b.y0, c.y0),
        y1: Math.max(a.y1, b.y1, c.y1),
        cx: (x0 + x1) / 2,
        month,
        day,
        wd: WEEKDAYS.indexOf(a.text.slice(0, 3).toLowerCase())
      });
      used.add(a).add(b).add(c);
      i += 2;
    }
  }
  return { heads, used };
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ----------------- //
// | Each day's box | //
// ----------------- //
const median = (xs: number[]) => {
  if (!xs.length) return Infinity;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
};
// the year that puts the day nearest the day the menu came
function dateOf(month: number, day: number, near: string) {
  const ny = Number(near.slice(0, 4));
  const t = Date.parse(near + 'T12:00:00Z');
  let best = '';
  for (const y of [ny - 1, ny, ny + 1]) {
    const d = `${y}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    if (!best || Math.abs(Date.parse(d + 'T12:00:00Z') - t) < Math.abs(Date.parse(best + 'T12:00:00Z') - t)) best = d;
  }
  return best;
}
// the dishes: the lines under "Entree" (or "Lunch") up to the sides, without their numbers; a line in
// brackets belongs to the dish above it
function entreesOf(lines: string[]) {
  const out: string[] = [];
  let inside = false;
  for (const l of lines) {
    if (/entr[eé]e|lunch/i.test(l) && !inside && !out.length) {
      inside = true;
      continue;
    }
    if (!inside) continue;
    if (/\bsides?\b|^featured\b/i.test(l)) break; // (not just "veggie": a dish can be a Veggie Quesadilla)
    if (l.startsWith('(') && out.length) out[out.length - 1] += ' ' + l;
    else {
      const dish = l.replace(/^[\dIl|]{1,2}[.)]\s*/, '').trim();
      if (dish) out.push(dish);
    }
  }
  return out;
}

export function daysFromWords(words: OcrWord[], near: string): MenuDay[] {
  const { heads, used } = headingsIn(words);
  if (!heads.length) return [];
  const tall = median(heads.map(h => h.y1 - h.y0));
  // rows: headings at about the same height; how far apart the columns and the rows are
  const rows: Heading[][] = [];
  for (const h of [...heads].sort((a, b) => a.y0 - b.y0)) {
    const row = rows.find(r => Math.abs(r[0].y0 - h.y0) <= tall * 1.5);
    if (row) row.push(h);
    else rows.push([h]);
  }
  for (const r of rows) r.sort((a, b) => a.cx - b.cx);
  const colGap = median(rows.flatMap(r => r.slice(1).map((h, i) => h.cx - r[i].cx)));
  const rowGap = median(rows.slice(1).map((r, i) => r[0].y0 - rows[i][0].y0));
  const days = new Map<string, MenuDay>();
  for (const row of rows)
    row.forEach((h, i) => {
      const left = Math.max(i ? (row[i - 1].cx + h.cx) / 2 : -Infinity, h.cx - colGap / 2);
      const right = Math.min(i < row.length - 1 ? (row[i + 1].cx + h.cx) / 2 : Infinity, h.cx + colGap / 2);
      const below = heads.filter(o => o.y0 > h.y1 && Math.abs(o.cx - h.cx) < colGap / 2).sort((a, b) => a.y0 - b.y0)[0];
      const bottom = Math.min(below ? below.y0 : Infinity, h.y0 + rowGap);
      const mine = words.filter(w => {
        if (used.has(w)) return false;
        const cx = (w.x0 + w.x1) / 2;
        const cy = (w.y0 + w.y1) / 2;
        return cx >= left && cx < right && cy > h.y1 && cy < bottom;
      });
      if (!mine.length) return;
      const lines = new Map<number, OcrWord[]>();
      for (const w of mine) lines.set(w.line, [...(lines.get(w.line) || []), w]);
      const box = [...lines.values()]
        .sort((a, b) => Math.min(...a.map(w => w.y0)) - Math.min(...b.map(w => w.y0)))
        .map(ws =>
          ws
            .sort((a, b) => a.x0 - b.x0)
            .map(w => w.text)
            .join(' ')
        );
      const date = dateOf(h.month, h.day, near);
      // a day number OCR misread ("8" as "3") names a date on another weekday: no day, never the wrong one
      if (new Date(date + 'T12:00:00Z').getUTCDay() !== h.wd) return;
      if (!days.has(date)) days.set(date, { date, entrees: entreesOf(box), box });
    });
  return [...days.values()].sort((a, b) => a.date.localeCompare(b.date));
}
