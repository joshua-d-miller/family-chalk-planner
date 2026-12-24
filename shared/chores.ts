/*
===============================================================================
 Family Chalk Planner | Shared types | chores.ts
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Claude
 Updated:   2026-12-24

 Purpose:
     Chores as the server stores them and the screens show them. Shared by
     both, so a change on one side that the other doesn't expect fails the
     build instead of the wall.
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 0.13.0    2026-11-06   joshua    TypeScript groundwork: type-check, lint and
                        claude    format in CI; chores is the first TypeScript
                                  module.

 1.4.0     2026-11-28   joshua    Routines (morning, bedtime) with a time and
                        claude    a picture for each step; streaks.

 1.6.0    2026-12-15   joshua    Each person's color; whose turn a chore that
                        claude    rotates is.

 1.6.0    2026-12-15   joshua    The chore chart's days in the chores view.
                        claude
 1.7.0     2026-12-24   joshua    What's on the chores page (entries), here so
                        claude    the board can count chores without the page.
===============================================================================
*/

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ------------ //
// | The list | //
// ------------ //
export type Every = 'day' | 'week' | 'month';
export type Routine = 'morning' | 'bedtime';
export const ROUTINES: Routine[] = ['morning', 'bedtime'];

export interface Person {
  id: string;
  name: string;
  kid?: boolean;
  color?: string; // '#rrggbb': their color on the board (their events, their chores); unset: one from PERSON_COLORS
}

export interface Chore {
  id: string;
  title: string;
  who: string[]; // person ids
  every: Every;
  times: number; // how many times per day / week / month (1-7)
  each?: boolean; // with several people: everyone does their own
  rotate?: boolean; // with several people: they take turns, one each day / week / month, in this order
  routine?: Routine; // a daily chore: a step of this routine, in order
  at?: string; // 'HH:MM': when (routine steps are in this order)
  icon?: string; // a picture from ⭐ Pictures (its name), for kids who can't read yet
}

// what a person's color is when none was picked: chalk colors, in the order people are listed
export const PERSON_COLORS = ['#e8a35c', '#a9d8a0', '#9cc9e6', '#b49ce0', '#f6b3cb', '#f2d479', '#f7a1a1', '#c9b47a'];
export const colorOf = (people: Person[], id: string) => {
  const i = people.findIndex(p => p.id === id);
  return i < 0 ? undefined : people[i].color || PERSON_COLORS[i % PERSON_COLORS.length];
};

// whose turn a chore that rotates is, in a period: the people in order, one period each, counted from 1970
// (so every screen agrees, and it moves on by itself)
export function whoseTurn(c: Chore, period: string): string {
  const n =
    c.every === 'month'
      ? Number(period.slice(0, 4)) * 12 + Number(period.slice(5, 7)) - 1
      : Math.round(Date.parse(period + 'T00:00:00Z') / 864e5 / (c.every === 'week' ? 7 : 1));
  return c.who[((n % c.who.length) + c.who.length) % c.who.length];
}

export interface ChoreList {
  people: Person[];
  chores: Chore[];
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// --------------- //
// | This period | //
// --------------- //
// The current day / week / month, as keys: '2026-10-28', the date the week  //
// starts, '2026-10'                                                         //
export type Periods = Record<Every, string>;

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ------------------------ //
// | What the screens get | //
// ------------------------ //
// What GET /api/chores sends: each chore with how far along it is this      //
// period                                                                    //
// (a chore that rotates: who is just whose turn it is now, everyone all of them)
export type ChoreProgress = Chore & { everyone?: string[] } & (
    { done: number; by: string | null } | { doneEach: Record<string, number> }
  );

export interface ChoresView {
  people: Person[];
  periods: Periods;
  chores: ChoreProgress[];
  mine: string | null; // on a kid's tablet: whose it is
  streaks: Record<string, number>; // 'person:routine' -> days in a row it was finished (from today or yesterday)
  chart?: Record<string, string[]>; // 'person:chore' -> the days this week a daily chore was done
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //

// the Home Assistant app: its to-do lists on the Chores page (server/ha-todos.ts)
export interface HaTodoView {
  lists: { id: string; name: string; items: { uid: string; title: string; done: boolean }[]; problem?: string }[];
}

// what's on the chores page: shared chores once, "each their own" chores once per person
export interface Entry {
  c: ChoreProgress;
  who: string[];
  person?: string; // an "each their own" chore: whose this one is
  done: number;
}
export function entries(d: ChoresView, every: Every): Entry[] {
  const out: Entry[] = [];
  for (const c of d.chores) {
    if (c.every !== every || (d.mine && !c.who.includes(d.mine))) continue;
    if ('doneEach' in c)
      for (const id of c.who) {
        if (!d.mine || id === d.mine) out.push({ c, who: [id], person: id, done: c.doneEach[id] || 0 });
      }
    else out.push({ c, who: c.who, done: c.done || 0 });
  }
  return out;
}
