/*
===============================================================================
 Family Chalk Planner | Demo | samples/school.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-07
 Updated:   2026-12-07

 Purpose:
     The school's calendar link (an iCal feed, as a school's website has):
     days off and school events, placed from the visitor's today.
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0     2026-12-07   joshua    New file.
                        claude
===============================================================================
*/

import express from '../express.ts';
import { addDays } from '../../server/dates.ts';

const DAYS: [number, string][] = [
  [-4, 'Picture day'],
  [3, 'Book fair'],
  [9, 'Winter concert'],
  [12, 'No school: teacher planning day'],
  [16, 'Early dismissal'],
  [23, 'Field trip forms due'],
  [30, 'Science fair']
];

export function school(today: () => string) {
  const app = express();
  app.get('/school.ics', (_req, res) => {
    const day = (n: number) => addDays(today(), n).replace(/-/g, '');
    const events = DAYS.map(
      ([n, title], i) =>
        `BEGIN:VEVENT\r\nUID:school-${i}@school.demo\r\nDTSTAMP:20260801T000000Z\r\n` +
        `DTSTART;VALUE=DATE:${day(n)}\r\nDTEND;VALUE=DATE:${day(n + 1)}\r\nSUMMARY:${title}\r\nEND:VEVENT\r\n`
    );
    res
      .type('text/calendar')
      .send(`BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Maple Elementary//EN\r\n${events.join('')}END:VCALENDAR\r\n`);
  });
  return app;
}
