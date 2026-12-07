/*
===============================================================================
 Family Chalk Planner | Server | lunch/nutrislice.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-05
 Updated:   2026-12-05

 Purpose:
     A Nutrislice school menu: its link (the menu page a parent sees), the
     address of a week's menu (the data Nutrislice's own pages read; it
     isn't documented, so anything that doesn't look as expected reads as
     no days), and that week read into its days.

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

import type { MenuDay } from './layout.ts';

export type Nutrislice = { district: string; school: string; menu: string };

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ------------ //
// | The link | //
// ------------ //
// https://<district>.nutrislice.com/menu/<school>/<menu>[/<date>]: each     //
// part plain lower-case letters, numbers and dashes, nothing else.          //
const PART = /^[a-z0-9-]{1,60}$/;
export function nutrisliceLink(link: string): Nutrislice | null {
  let u: URL;
  try {
    u = new URL(link);
  } catch {
    return null;
  }
  if (u.protocol !== 'https:' || u.username || u.password || u.port) return null;
  const host = /^([a-z0-9-]{1,60})\.nutrislice\.com$/.exec(u.hostname);
  const [menuWord, school, menu, date, ...rest] = u.pathname.split('/').filter(Boolean);
  if (!host || menuWord !== 'menu' || rest.length) return null;
  if (!PART.test(school || '') || !PART.test(menu || '') || (date && !/^\d{4}-\d{2}-\d{2}$/.test(date))) return null;
  return { district: host[1], school, menu };
}

// the week that starts on monday (YYYY-MM-DD); host stands in for Nutrislice's in tests
export const nutrisliceWeek = (n: Nutrislice, monday: string, host = `https://${n.district}.api.nutrislice.com`) =>
  `${host}/menu/api/weeks/school/${n.school}/menu-type/${n.menu}/${monday.replace(/-/g, '/')}/`;

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ---------------- //
// | A week's days | //
// ---------------- //
// Each day's food names; the dishes are the ones under a section called     //
// Entrees (or Main), or all of them when the menu has no sections.          //
type Item = { is_section_title?: boolean; text?: string; food?: { name?: string } | null };
export function daysFromNutrislice(json: unknown): MenuDay[] {
  const days = (json as { days?: unknown } | null)?.days;
  if (!Array.isArray(days)) return [];
  const out: MenuDay[] = [];
  for (const d of days as { date?: unknown; menu_items?: unknown }[]) {
    if (!d || typeof d.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(d.date) || !Array.isArray(d.menu_items))
      continue;
    const box: string[] = [];
    const entrees: string[] = [];
    let sections = false;
    let inMain = false;
    for (const it of d.menu_items as Item[]) {
      if (!it || typeof it !== 'object') continue;
      if (it.is_section_title) {
        sections = true;
        inMain = /entr[eé]e|main/i.test(String(it.text || ''));
        continue;
      }
      const name = typeof it.food?.name === 'string' ? it.food.name.trim().slice(0, 80) : '';
      if (!name) continue;
      box.push(name);
      if (inMain) entrees.push(name);
    }
    if (box.length) out.push({ date: d.date, entrees: sections ? entrees : box, box });
  }
  return out;
}
