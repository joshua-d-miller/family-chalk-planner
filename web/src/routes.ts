/*
===============================================================================
 Family Chalk Planner | Screens | routes.ts
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Colby Way, Claude
 Updated:   2026-12-23

 Purpose:
     Every page, for the router and the ☰ menu. `href` is relative to the
     board's address.
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 0.13.0    2026-11-07   joshua    The new screens (React + TypeScript): meal
                        colby     plan, reminders, timers, pantry, jars and
                        claude    chores.

                                  The new screens take over: /, /edit and
                                  /chores are the React board; the old one
                                  stays at /classic.

 0.14.0    2026-11-07   joshua    Where 📅 Calendar goes on each screen.
                        claude

 0.15.0    2026-11-08   joshua    🗓️ Week, a page you can pin.
                        claude

 1.2.0    2026-11-21   joshua    ⚙️ Settings for a family screen too.
                        claude

 1.3.0    2026-11-28   joshua    📷 Albums (with more than one album).
                        claude

 1.4.0     2026-11-28   joshua    🌟 My day.
                        claude

                                  ✏️ Chalk note.

 1.5.0    2026-12-05   joshua    🍎 School lunch.
                        claude
                                  🏠 Home Assistant.

                                  🖍️ My stickers (/stickers), a kid's tablet's
                                  own; not in the ☰ menu.

 1.6.0    2026-12-13   colby     📆 The 6 month outlook (Colby Way's).
                        joshua
                        claude

 1.6.0    2026-12-15   joshua    🖨️ Print the month in the menu.
                        claude

 1.7.0     2026-12-23   joshua    🛒 The shopping list; 📋 My rundown; 📚
                        claude    Reading.
===============================================================================
*/

import { RANK, kidOf } from './lib/who.ts';
import type { Who } from './lib/who.ts';
import { pageOf } from './lib/nav.ts';

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// -------------- //
// | Every page | //
// -------------- //
// For the router and the ☰ menu: its title, icon, address (relative to the  //
// board's address), who may open it, and its group in the menu.             //
export interface PageDef {
  id: string;
  title: string;
  icon: string;
  href: string;
  need: number; // who may open it (RANK)
  group: 'pages' | 'board' | 'account';
}
export const PAGES: PageDef[] = [
  { id: 'board', title: 'The board', icon: '🗓️', href: './', need: RANK.view, group: 'board' },
  { id: 'edit', title: 'Edit the board', icon: '✏️', href: 'edit', need: RANK.family, group: 'board' },
  { id: 'week', title: 'Week', icon: '🗓️', href: 'week', need: RANK.view, group: 'pages' },
  { id: 'outlook', title: '6 month outlook', icon: '📆', href: 'outlook', need: RANK.view, group: 'pages' },
  { id: 'print', title: 'Print the month', icon: '🖨️', href: 'outlook?print=1', need: RANK.family, group: 'pages' },
  { id: 'chores', title: 'Chores', icon: '🧹', href: 'chores', need: RANK.view, group: 'pages' },
  { id: 'myday', title: 'My day', icon: '🌟', href: 'myday', need: RANK.view, group: 'pages' },
  { id: 'note', title: 'Chalk note', icon: '✏️', href: 'note', need: RANK.family, group: 'pages' },
  { id: 'meals', title: 'Meal plan', icon: '🍽️', href: 'meals', need: RANK.view, group: 'pages' },
  // (only once a school lunch menu is added: lib/albums.ts)
  { id: 'lunch', title: 'School lunch', icon: '🍎', href: 'lunch', need: RANK.view, group: 'pages' },
  // (only once an admin adds Home Assistant: lib/albums.ts)
  {
    id: 'home-assistant',
    title: 'Home Assistant',
    icon: '🏠',
    href: 'home-assistant',
    need: RANK.view,
    group: 'pages'
  },
  { id: 'reminders', title: 'Reminders', icon: '🔔', href: 'reminders', need: RANK.view, group: 'pages' },
  { id: 'timers', title: 'Timers', icon: '⏲️', href: 'timers', need: RANK.view, group: 'pages' },
  { id: 'rundown', title: 'My rundown', icon: '📋', href: 'rundown', need: RANK.family, group: 'pages' },
  { id: 'pantry', title: 'Pantry', icon: '🥫', href: 'pantry', need: RANK.view, group: 'pages' },
  { id: 'shopping', title: 'Shopping list', icon: '🛒', href: 'shopping', need: RANK.view, group: 'pages' },
  { id: 'jars', title: 'Reward jars', icon: '🫙', href: 'jars', need: RANK.view, group: 'pages' },
  { id: 'reading', title: 'Reading', icon: '📚', href: 'reading', need: RANK.view, group: 'pages' },
  // (only with more than one album: lib/albums.ts)
  { id: 'albums', title: 'Albums', icon: '📷', href: 'albums', need: RANK.view, group: 'pages' },
  // a kid's tablet only, from its chores (not in the ☰ menu)
  { id: 'stickers', title: 'My stickers', icon: '🖍️', href: 'stickers', need: RANK.view, group: 'board' },
  { id: 'settings', title: 'Settings', icon: '⚙️', href: 'settings', need: RANK.family, group: 'account' },
  { id: 'admin', title: 'Admin console', icon: '🛡️', href: 'admin', need: RANK.admin, group: 'account' }
];

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ------------------- //
// | The Calendar tab | //
// ------------------- //
// Where Calendar goes on this screen: the board it may change, the board it //
// shows, or (a kid's tablet) their own chores.                              //
export function homeHref(who: Who | null) {
  if (kidOf(who)) return 'chores';
  return (who?.rank || 0) >= RANK.family ? 'edit' : './';
}
export const isHome = (here: string, who: Who | null) =>
  kidOf(who) ? here === 'chores' : here === 'board' || here === 'edit';

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ------------------------------ //
// | Which page this address is | //
// ------------------------------ //
// Which page this address is (relative to the board's <base>)               //
export const pageHere = (): string => pageOf();

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
