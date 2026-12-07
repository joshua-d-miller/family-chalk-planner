/*
===============================================================================
 Family Chalk Planner | Demo | samples/lunch.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-07
 Updated:   2026-12-07

 Purpose:
     The school lunch menu, as Nutrislice answers a week (server/lunch/
     nutrislice.ts): made-up dishes on school days, in turn.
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

// the menu link the sample family set up (a real Nutrislice address: the board's own check takes it)
export const LUNCH_LINK = 'https://maple.nutrislice.com/menu/maple-elementary/lunch';
export const LUNCH_HOST = 'https://lunch.demo';

const MAINS = [
  ['Cheese pizza', 'Garden salad'],
  ['Chicken tacos', 'Black beans'],
  ['Pasta with meat sauce', 'Green beans'],
  ['Turkey and cheese sandwich', 'Tomato soup'],
  ['Pancakes', 'Turkey sausage'],
  ['Bean and cheese burrito', 'Corn'],
  ['Baked chicken', 'Mashed potatoes'],
  ['Mac and cheese', 'Steamed broccoli']
];
const SIDES = ['Apple slices', 'Milk'];

export function lunch() {
  const app = express();
  app.get('/menu/api/weeks/school/:school/menu-type/:menu/:y/:m/:d/', (req, res) => {
    const monday = `${req.params.y}-${req.params.m}-${req.params.d}`;
    const n0 = Math.round(Date.parse(monday + 'T12:00:00Z') / 864e5);
    const days = [0, 1, 2, 3, 4].map(i => {
      const [main, side] = MAINS[(n0 + i) % MAINS.length];
      const food = (name: string) => ({ food: { name } });
      return {
        date: addDays(monday, i),
        menu_items: [
          { is_section_title: true, text: 'Entrees' },
          food(main),
          { is_section_title: true, text: 'Sides' },
          food(side),
          ...SIDES.map(food)
        ]
      };
    });
    res.json({ days });
  });
  return app;
}
