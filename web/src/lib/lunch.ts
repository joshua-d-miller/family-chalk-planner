/*
===============================================================================
 Family Chalk Planner | Screens | Helpers | lunch.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-05
 Updated:   2026-12-05

 Purpose:
     School lunch on the screens: the menus (server/lunch/lunch.ts), a
     month's days, and which menus this screen shows: its own choice (⚙️
     Settings → This screen), else on a kid's tablet the menus that kid is
     in, else the board's (all of them until some are picked). A day's
     lunch goes on the calendar as a read-only entry, so the month, the
     week and the day list all show it.

 Used by:
     web/src/board/Board.tsx
     web/src/board/Notes.tsx
     web/src/lib/albums.ts
     web/src/pages/Lunch.tsx
     web/src/pages/Settings.tsx
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0    2026-12-05   joshua    New file.
                        claude
===============================================================================
*/

import { useMemo } from 'react';
import { post } from './api.ts';
import { tellThisScreen, useLive } from './live.ts';
import { kidOf, useWho } from './who.ts';
import type { BoardEvent } from '../board/Month.tsx';

export type LunchMonth = { ym: string; state: 'reading' | 'ok' | 'problem'; problem?: string; picture?: string };
export type LunchMenu = {
  id: string;
  name: string;
  color: string;
  people: string[];
  kind: 'pdf' | 'nutrislice';
  link?: string;
  months: LunchMonth[];
};
export type LunchDay = { menu: string; date: string; entrees: string[]; box: string[] };
export type Lunch = { menus: LunchMenu[]; show: string[] | null };
// a menu's colors: the calendar's (server/calendar/google.ts PALETTE, which the board checks them against)
export const LUNCH_COLORS = ['#9CC9E6', '#A9D8A0', '#F2D479', '#E8A35C', '#B49CE0', '#F6B3CB', '#F26B6B', '#7FD1C7'];

export const useLunch = () => useLive<Lunch>('api/lunch', ['lunch']);
const NONE: LunchDay[] = []; // (the same list each time: the board only works its month out again on a change)
export const useLunchDays = (ym: string | null) =>
  useLive<{ days: LunchDay[] }>(ym ? 'api/lunch/days?ym=' + ym : '', ['lunch']).data?.days || NONE;

// this screen's own choice (null: the board's)
export const useMyLunchShow = () =>
  useLive<{ mine: string[] | null }>('api/lunchshow', ['lunchshow']).data?.mine ?? null;
export async function setMyLunchShow(value: string[] | null) {
  await post('api/lunchshow', { value });
  tellThisScreen('lunchshow');
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ------------------------ //
// | The menus shown here | //
// ------------------------ //
export function useShownMenus(): LunchMenu[] {
  const lunch = useLunch().data;
  const mine = useMyLunchShow();
  const kid = kidOf(useWho().data);
  return useMemo(() => {
    const menus = lunch?.menus || [];
    const own = mine?.length && !menus.some(m => mine.includes(m.id)) ? null : mine; // (only menus since removed: as usual)
    const pick = own ?? (kid ? menus.filter(m => m.people.includes(kid)).map(m => m.id) : lunch?.show);
    return pick ? menus.filter(m => pick.includes(m.id)) : menus;
  }, [lunch, mine, kid]);
}

// a day's lunch as a read-only entry on the calendar ("🍽️ Walking Taco · Cheese Quesadilla"); with more
// than one menu shown, each says whose it is
export function lunchEvents(menus: LunchMenu[], days: LunchDay[]): BoardEvent[] {
  const out: BoardEvent[] = [];
  for (const d of days) {
    const m = menus.find(x => x.id === d.menu);
    if (!m || !d.box.length) continue;
    // no dishes found in the box (no "Entree" line): just the menu's name, its box in the day list
    const food = d.entrees.join(' · ');
    out.push({
      title: '🍽️ ' + (!food ? m.name : menus.length > 1 ? m.name + ': ' + food : food),
      start: d.date,
      end: d.date,
      allDay: true,
      time: null,
      readOnly: true,
      color: m.color,
      lunch: { name: m.name, box: d.box }
    });
  }
  return out;
}
