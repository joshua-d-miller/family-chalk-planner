/*
===============================================================================
 Family Chalk Planner | Screens | Lib | schoolDays.ts
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-23
 Updated:   2026-12-23

 Purpose:
     🎒 The next school days, for packed lunches: Monday to Friday, less
     the days off. A day off is a public holiday schools close for, a day
     the kids' school menu says is "no school", or one it leaves out in a
     month it covers.

 Used by:
     web/src/pages/Packed.tsx
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.7.0     2026-12-23   joshua    New file.
                        claude
===============================================================================
*/

const SCHOOL_DAYS = 5;

// the public holidays schools close for (the board's lists have days like Valentine's too)
// shortcut: a district's own days off (breaks, teacher days) are skipped only when its menu leaves them out or
// says so; a "no school" list of its own if families ask
const CLOSED = new Set([
  "New Year's Day",
  'Martin Luther King Jr. Day',
  "Presidents' Day",
  'Good Friday',
  'Easter Monday',
  'Memorial Day',
  'Juneteenth',
  'Independence Day',
  'Labor Day',
  'Labour Day',
  'Thanksgiving',
  'Christmas Eve',
  'Christmas',
  'Christmas Day',
  'Boxing Day',
  'Family Day',
  'Victoria Day',
  'Canada Day',
  'Civic Holiday',
  'National Day for Truth and Reconciliation',
  'Early May bank holiday',
  'Spring bank holiday',
  'Summer bank holiday'
]);
const NO_SCHOOL = /\bno (school|lunch)\b|\bschool(s)? closed\b/i;

// the next school days from today (Monday to Friday, less the days off)
export function schoolDays(today: string, off: (date: string) => boolean = () => false): string[] {
  const out: string[] = [];
  const d = new Date(today + 'T12:00:00Z');
  for (let n = 0; out.length < SCHOOL_DAYS && n < 31; n++, d.setUTCDate(d.getUTCDate() + 1)) {
    const ds = d.toISOString().slice(0, 10);
    if (d.getUTCDay() % 6 && !off(ds)) out.push(ds);
  }
  return out;
}

// a day off, by the holidays the board knows and the kids' school menus (their days, this month and next)
export function dayOff(
  holidays: { title: string; date: string }[],
  menuDays: { date: string; entrees: string[]; box: string[] }[]
) {
  return (ds: string) =>
    holidays.some(h => h.date === ds && CLOSED.has(h.title)) ||
    menuDays.some(d => d.date === ds && [...d.entrees, ...d.box].some(t => NO_SCHOOL.test(t))) ||
    (menuDays.some(d => d.date.slice(0, 7) === ds.slice(0, 7)) && !menuDays.some(d => d.date === ds));
}
