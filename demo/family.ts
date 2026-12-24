/*
===============================================================================
 Family Chalk Planner | Demo | family.ts
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-07
 Updated:   2026-12-23

 Purpose:
     The sample family (the Millers: Mom, Dad, Lily and Sam), put on a new
     demo board through the board's own routes, as a family setting up
     would: the admin, the chores and jars, a month of events placed from
     the visitor's today, art, meals, reminders, a timer, the pantry, a
     note, a sticker, the lunch menu. Made up, every word of it.
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0     2026-12-07   joshua    New file.
                        claude

 1.7.0     2026-12-23   joshua    A shopping list, the meals' ingredients
                        claude    and packed lunches; 🦷 check-ups due; 📚
                                  books read; 🎀 the board decorating
                                  itself.
===============================================================================
*/

import { totpAt } from '../server/access/secrets.ts';
import { addDays } from '../server/dates.ts';
import type { DemoBoard } from './board.ts';
import { setCookiesOf } from './express.ts';
import { LUNCH_LINK } from './samples/lunch.ts';

// the admin's cookie, for screens() (demo/screens.ts)
export const admins = new WeakMap<DemoBoard, string>();
export const PASSWORD = 'chalk board demo';

export async function call(board: DemoBoard, path: string, body?: unknown, cookie = '', ua?: string) {
  const r = await board.app.handle(
    new Request('https://demo.local/' + path.replace(/^\//, ''), {
      method: body === undefined ? 'GET' : 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Chalk': '1', ...(ua ? { 'User-Agent': ua } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body)
    }),
    '/',
    cookie
  );
  if (!r.ok) throw new Error(`The sample family couldn't be set up: ${path} answered ${r.status} ${await r.text()}`);
  return r;
}
export const cookieOf = (r: Response) =>
  setCookiesOf(r)
    .map(c => c.split(';')[0])
    .filter(c => !/=$/.test(c))
    .join('; ');

const PEOPLE = [
  { id: 'mom', name: 'Mom' },
  { id: 'dad', name: 'Dad' },
  { id: 'lily', name: 'Lily', kid: true },
  { id: 'sam', name: 'Sam', kid: true }
];
const CHORES = [
  { id: 'teeth', title: 'Brush teeth', who: ['lily'], every: 'day', routine: 'morning', icon: '🪥' },
  { id: 'dress', title: 'Get dressed', who: ['lily'], every: 'day', routine: 'morning', icon: '👕' },
  { id: 'bed', title: 'Make the bed', who: ['lily'], every: 'day', routine: 'morning', icon: '🛏️' },
  { id: 'pjs', title: 'Pajamas on', who: ['sam'], every: 'day', routine: 'bedtime', icon: '🌙' },
  { id: 'book', title: 'Read a book', who: ['sam'], every: 'day', routine: 'bedtime', icon: '📚' },
  { id: 'cat', title: 'Feed the cat', who: ['lily', 'sam'], every: 'day' },
  { id: 'toys', title: 'Put away toys', who: ['lily', 'sam'], every: 'day', each: true },
  { id: 'dishes', title: 'Load the dishwasher', who: ['mom', 'dad'], every: 'day' },
  { id: 'trash', title: 'Take out the trash', who: ['dad'], every: 'week' },
  { id: 'room', title: 'Tidy bedroom', who: ['lily'], every: 'week' },
  { id: 'room2', title: 'Tidy bedroom', who: ['sam'], every: 'week' },
  { id: 'fridge', title: 'Clean out the fridge', who: ['mom'], every: 'month' }
];
// [days from today, title, time (none: all day), minutes]
const EVENTS: [number, string, string?, number?][] = [
  [-6, 'Soccer practice', '17:30', 90],
  [-3, 'Dentist: Sam', '09:00', 60],
  [-1, 'Grandma visits'],
  [0, 'Piano lesson', '16:00', 45],
  [1, 'Soccer practice', '17:30', 90],
  [2, 'Library day'],
  [4, 'Movie night', '19:00', 120],
  [5, 'Lily’s birthday party', '14:00', 180],
  [8, 'Soccer practice', '17:30', 90],
  [11, 'Book club: Mom', '19:30', 90],
  [14, 'Piano recital', '18:00', 60],
  [19, 'Swim lessons', '10:00', 60],
  [26, 'Family trip', undefined, 0],
  [33, 'Soccer practice', '17:30', 90]
];
export const DOODLES: Record<string, string[]> = {
  winter: ['winter-snowman', 'winter-snowflakes', 'winter-cocoa', 'winter-mittens'],
  spring: ['daisy', 'tulip', 'bee', 'flower'],
  summer: ['sun', 'sparkles', 'star', 'heart'],
  fall: ['fall-leaf', 'leaf', 'swirl', 'stars']
};
const season = (m: number) => (m === 12 || m <= 2 ? 'winter' : m <= 5 ? 'spring' : m <= 8 ? 'summer' : 'fall');

export async function seedFamily(board: DemoBoard, today: string): Promise<void> {
  // the admin, as on any new board: the setup code, then an authenticator code
  const s1 = await call(board, '/api/account/setup', {
    code: board.setupCode(),
    username: 'mom',
    name: 'Mom',
    password: PASSWORD
  });
  const { enroll, secret } = (await s1.json()) as { enroll: string; secret: string };
  const code = totpAt(secret.replace(/\s/g, ''), Math.floor(Date.now() / 30000));
  const admin = cookieOf(await call(board, '/api/account/enroll', { enroll, code }));
  admins.set(board, admin);
  const post = (path: string, body: unknown) => call(board, path, body, admin);

  await post('/api/chores/save', { people: PEOPLE, chores: CHORES });
  await post('/api/jars', {
    jars: [
      { id: 'jar-lily', name: 'Lily', pieces: ['star'], count: 6, goal: 10, who: 'lily' },
      { id: 'jar-sam', name: 'Sam', pieces: ['rainbow'], count: 3, goal: 10, who: 'sam' }
    ]
  });
  // Lily's morning routine, done today (a piece in her jar) and the four days before: a streak. No route
  // writes a day gone by, so those are put in its table.
  for (const id of ['teeth', 'dress', 'bed']) await post('/api/chores/check', { id });
  const day = board.db.prepare('INSERT OR IGNORE INTO routine_days (person, routine, day) VALUES (?, ?, ?)');
  for (let n = 1; n <= 4; n++) day.run('lily', 'morning', addDays(today, -n));
  await post('/api/chores/check', { id: 'cat' });

  for (const [n, title, time, minutes] of EVENTS)
    await post('/api/events', {
      title,
      date: addDays(today, n),
      ...(time ? { time, minutes } : { allDay: true }),
      ...(title === 'Family trip' ? { through: addDays(today, n + 3) } : {})
    });

  const ym = today.slice(0, 7);
  const pics = DOODLES[season(Number(ym.slice(5)))];
  await post('/api/art/bulk', {
    ym,
    items: [
      ...pics.map((n, i) => ({
        k: 'g',
        src: `/api/clip/dd-${n}.svg`,
        x: 60 + i * 330,
        y: 520 - (i % 2) * 40,
        w: 90,
        h: 90
      })),
      { k: 't', s: 'We ❤ our family!', c: '#F4B6C2', x: 880, y: 40, z: 34, f: 1 },
      // a chalk swirl under the month's name
      { c: '#FFE29A', w: 5, p: [460, 70, 520, 60, 580, 75, 640, 62, 700, 72, 760, 60] }
    ]
  });
  await post('/api/meals', {
    items: [
      { t: 'Tacos', day: 'mon' },
      { t: 'Spaghetti and meatballs', day: 'tue' },
      { t: 'Chicken soup', day: 'wed' },
      { t: 'Breakfast for dinner', day: 'thu' },
      { t: 'Pizza night', day: 'fri' },
      { t: 'Grilled cheese' }
    ]
  });
  await post('/api/reminders/item', { reminder: { title: 'Library books due', mode: 'always' } });
  await post('/api/reminders/item', {
    reminder: { title: 'Pack Lily’s soccer bag', mode: 'time', time: '15:30', repeat: 'once' }
  });
  await post('/api/timers/item', {
    timer: { name: 'Cookies in the oven', duration: 12 * 60e3, state: 'paused', left: 7 * 60e3 }
  });
  for (const item of [
    { name: 'Milk', loc: 'fridge', qty: '1 gal', date: addDays(today, 5) },
    { name: 'Eggs', loc: 'fridge', qty: '12' },
    { name: 'Rice', loc: 'pantry' },
    { name: 'Peas', loc: 'freezer' }
  ])
    await post('/api/pantry/item', { item });
  // 🛒 what the tacos and the soup need, and what's on the list already
  await post('/api/meals/ingredients', { meal: 'Tacos', items: ['Tortillas', 'Ground beef', 'Cheese', 'Salsa'] });
  await post('/api/meals/ingredients', {
    meal: 'Chicken soup',
    items: ['Chicken', 'Carrots', 'Celery', 'Egg noodles']
  });
  for (const name of ['Bananas', 'Coffee', 'Tortillas']) await post('/api/shopping/item', { name });
  // 🎒 the next school day's packed lunches: Lily's, with Dad packing it; Sam's, to pack by whoever gets to it
  let school = today;
  while ([0, 6].includes(new Date(school + 'T12:00:00Z').getUTCDay())) school = addDays(school, 1);
  await post('/api/packed', {
    kid: 'lily',
    date: school,
    items: ['Turkey wrap', 'Grapes', 'Cheese stick'],
    who: 'dad'
  });
  await post('/api/packed', { kid: 'sam', date: school, items: ['PB&J', 'Apple', 'Pretzels'] });
  // 🎀 the board decorates itself for the holidays and birthdays (off on a real board until turned on)
  await post('/api/decorate', { on: true, birthdays: true });
  // 📚 a few books on each shelf
  for (const [kid, title] of [
    ['sam', 'Dog Man'],
    ['lily', 'The Very Hungry Caterpillar'],
    ['sam', 'Charlotte’s Web'],
    ['lily', 'Where the Wild Things Are']
  ])
    await post('/api/books', { kid, title });
  // 🦷 the dentist, due (nothing on the sample calendar), and haircuts every 6 weeks
  await post('/api/duefor', { title: 'Dentist', words: 'dentist, dental', every: 6, unit: 'months' });
  await post('/api/duefor', { title: 'Haircuts', words: 'haircut', every: 6, unit: 'weeks' });
  await post('/api/chalknotes', { text: 'Sam: great job on your spelling test! ⭐' });
  // a sticker Lily drew (a rocket), kept on her tablet
  await post('/api/kids/drawings', {
    kid_id: 'lily',
    name: 'Rocket',
    width: 1000,
    height: 750,
    fill: 'M500 80 C620 200 640 420 600 560 L400 560 C360 420 380 200 500 80 Z',
    lines:
      'M440 560 L380 680 L460 620 Z\nM560 560 L620 680 L540 620 Z\nM450 260 C450 195 550 195 550 260 C550 325 450 325 450 260 Z'
  });
  await post('/api/lunch', {
    menus: [
      { name: 'Maple Elementary', color: '#9CC9E6', people: ['lily', 'sam'], kind: 'nutrislice', link: LUNCH_LINK }
    ]
  });
}
