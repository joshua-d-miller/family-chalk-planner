/*
===============================================================================
 Family Chalk Planner | Tests | lunch.test.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-05
 Updated:   2026-12-05

 Purpose:
     School lunch: the picture out of a PDF menu, reading a menu's layout
     (each word goes to the day heading above it, by where it is on the
     page), reading a menu picture, Nutrislice menus, and the board's
     lunch routes.
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0    2026-12-05   joshua    New file.
                        claude
===============================================================================
*/

import test from 'node:test';
import assert from 'node:assert';
import { picturesInPdf } from '../server/lunch/pdf.ts';
import { daysFromWords } from '../server/lunch/layout.ts';
import type { OcrWord } from '../server/lunch/layout.ts';
import { readMenu } from '../server/lunch/ocr.ts';
import { nutrisliceLink, nutrisliceWeek, daysFromNutrislice } from '../server/lunch/nutrislice.ts';
import { remade, svgAsPng } from '../server/images.ts';
import { PNG } from './sample-pictures.ts';
import http from 'node:http';
import { startServer, pairAdmin, client } from './helpers.ts';

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ------------------ //
// | Building menus | //
// ------------------ //
// A PDF around a JPEG, the way a scanner makes one; and words laid out the  //
// way OCR gives them (each with its box on the page and its line).          //
export function pdfAround(jpg: Buffer): Buffer {
  return Buffer.concat([
    Buffer.from(
      '%PDF-1.4\n1 0 obj\n<< /Type /XObject /Subtype /Image /Width 2 /Height 2 /ColorSpace /DeviceRGB ' +
        `/BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n`
    ),
    jpg,
    Buffer.from('\nendstream\nendobj\ntrailer\n<< >>\n%%EOF\n')
  ]);
}
let lineNo = 0;
// one line of words starting at x, y (each word 10 px a letter, 20 px high)
function line(text: string, x: number, y: number, ln = ++lineNo): OcrWord[] {
  const out: OcrWord[] = [];
  for (const t of text.split(' ')) {
    out.push({ text: t, x0: x, y0: y, x1: x + t.length * 10, y1: y + 20, line: ln });
    x += t.length * 10 + 10;
  }
  return out;
}
// a day's box: its heading, then what's under it, 30 px a line
function box(heading: string, x: number, y: number, body: string[]): OcrWord[] {
  return [...line(heading, x, y), ...body.flatMap((b, i) => line(b, x, y + 40 + i * 30))];
}
const BODY = (a: string, b: string) => [
  'Breakfast: Mini Waffles,',
  'Today’s Entree Choices',
  '|. ' + a,
  '2. ' + b,
  'Featured Veggie & Fruit Sides',
  'Apple Slices'
];

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// --------------------------- //
// | The picture out of a PDF | //
// --------------------------- //
test('the picture out of a scanned PDF menu', async () => {
  const jpg = (await remade(PNG, 'jpg'))!.buf;
  assert.deepEqual(picturesInPdf(pdfAround(jpg)), [jpg]);
  assert.deepEqual(picturesInPdf(Buffer.from('%PDF-1.4\n1 0 obj\n<< /Type /Page >>\nendobj\n%%EOF')), []);
  assert.deepEqual(picturesInPdf(Buffer.from('not a pdf at all')), []);
  assert.deepEqual(picturesInPdf(Buffer.from('%PDF /Filter /DCTDecode /Length 999999 >>\nstream\nabc')), []);
});

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ------------------------ //
// | Reading a menu's page | //
// ------------------------ //
test('each day gets the words under its own heading', () => {
  const words = [
    ...box('Tuesday, December 1', 0, 0, BODY('Walking Taco with Beef', 'SW Veggie Cheese Quesadilla')),
    ...box('Wed., December 2', 450, 0, BODY('Toasted Turkey Sub', 'Italian Dunkers')),
    ...box('Tuesday, December 8', 0, 400, BODY('Mandarin Orange Chicken', 'Warm Cheese Pretzel')),
    ...box('Wed., December 9', 450, 400, BODY('All Beef Hot Dog', 'Cheese Pierogies'))
  ];
  const days = daysFromWords(words, '2026-12-05');
  assert.deepEqual(
    days.map(d => [d.date, d.entrees]),
    [
      ['2026-12-01', ['Walking Taco with Beef', 'SW Veggie Cheese Quesadilla']],
      ['2026-12-02', ['Toasted Turkey Sub', 'Italian Dunkers']],
      ['2026-12-08', ['Mandarin Orange Chicken', 'Warm Cheese Pretzel']],
      ['2026-12-09', ['All Beef Hot Dog', 'Cheese Pierogies']]
    ]
  );
  assert.deepEqual(days[0].box, [
    'Breakfast: Mini Waffles,',
    'Today’s Entree Choices',
    '|. Walking Taco with Beef',
    '2. SW Veggie Cheese Quesadilla',
    'Featured Veggie & Fruit Sides',
    'Apple Slices'
  ]);
});

test('a line in brackets belongs to the dish above it', () => {
  const days = daysFromWords(
    box('Wed., December 2', 0, 0, [
      'Today’s Entree Choices',
      '1. Toasted Turkey Sub',
      '(with pork bacon & cheese)',
      '2. Italian Dunkers',
      'Featured Veggie & Fruit Sides'
    ]),
    '2026-12-05'
  );
  assert.deepEqual(days[0].entrees, ['Toasted Turkey Sub (with pork bacon & cheese)', 'Italian Dunkers']);
});

test('two headings read as one line are two days', () => {
  const ln = ++lineNo;
  const words = [
    ...line('Monday, November 30', 0, 0, ln),
    ...line('Tuesday, December |', 450, 0, ln),
    ...BODY('Chicken Nuggets & Roll', 'Cheesy Pull-Apart').flatMap((b, i) => line(b, 0, 40 + i * 30)),
    ...BODY('Walking Taco with Beef', 'SW Veggie Cheese Quesadilla').flatMap((b, i) => line(b, 450, 40 + i * 30))
  ];
  assert.deepEqual(
    daysFromWords(words, '2026-12-05').map(d => [d.date, d.entrees[0]]),
    [
      ['2026-11-30', 'Chicken Nuggets & Roll'],
      ['2026-12-01', 'Walking Taco with Beef']
    ]
  );
});

test('a 1 read as | or I is still a 1', () => {
  const words = [
    ...box('Tuesday, December I5', 0, 0, BODY('Sloppy Joe', 'Macaroni & Cheese')),
    ...box('Friday, December Il', 450, 0, BODY('Chicken Patty', 'French Bread Pizza'))
  ];
  assert.deepEqual(
    daysFromWords(words, '2026-12-05').map(d => d.date),
    ['2026-12-11', '2026-12-15']
  );
});

test('what’s drawn under the last row is no day’s', () => {
  const words = [
    ...box('Monday, December 14', 0, 0, BODY('Chicken Nuggets', 'Chana Masala')),
    ...box('Monday, December 21', 0, 400, BODY('Popcorn Chicken', 'Yogurt Parfait')),
    ...line('Warm Up with a hot lunch!', 0, 1000)
  ];
  const last = daysFromWords(words, '2026-12-05').at(-1)!;
  assert.equal(last.date, '2026-12-21');
  assert.ok(!last.box.some(l => /Warm Up/.test(l)), last.box.join(' / '));
});

test('the year is the one nearest the day the menu came', () => {
  const words = [
    ...box('Monday, November 30', 0, 0, BODY('A', 'B')),
    ...box('Monday, January 4', 450, 0, BODY('C', 'D'))
  ];
  assert.deepEqual(
    daysFromWords(words, '2026-12-05').map(d => d.date),
    ['2026-11-30', '2027-01-04']
  );
});

test('a heading with nothing under it is no day', () => {
  assert.deepEqual(daysFromWords(line('Thursday, December 24', 0, 0), '2026-12-05'), []);
});

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ----------------------- //
// | Reading a menu (OCR) | //
// ----------------------- //
// A small menu drawn here (2 × 2 days), made a JPEG like a scan, and read  //
// back: the real OCR, with no file from any school.                        //
export async function menuPicture(month = 'December', dishes = ['Walking Taco', 'Cheese Quesadilla']): Promise<Buffer> {
  const days = [
    [`Tuesday, ${month} 1`, 40, 60],
    [`Wednesday, ${month} 2`, 840, 60],
    [`Tuesday, ${month} 8`, 40, 860],
    [`Wednesday, ${month} 9`, 840, 860]
  ] as const;
  const text = (t: string, x: number, y: number, size = 34) =>
    `<text x="${x}" y="${y}" font-family="DejaVu Sans, Arial, sans-serif" font-size="${size}" fill="#000">${t}</text>`;
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1600"><rect width="1600" height="1600" fill="#fff"/>' +
    days
      .map(([h, x, y]) =>
        [
          text(h, x, y, 40),
          text('Today&#8217;s Entree Choices', x, y + 90),
          text('1. ' + dishes[0], x, y + 150),
          text('2. ' + dishes[1], x, y + 210),
          text('Featured Veggie &amp; Fruit Sides', x, y + 290),
          text('Apple Slices', x, y + 350)
        ].join('')
      )
      .join('') +
    '</svg>';
  return (await remade((await svgAsPng(Buffer.from(svg), 1600))!, 'jpg'))!.buf;
}

test('a menu picture is read into its days', { timeout: 120_000 }, async () => {
  const days = await readMenu(await menuPicture(), '2026-12-05');
  assert.deepEqual(
    days.map(d => [d.date, d.entrees]),
    ['2026-12-01', '2026-12-02', '2026-12-08', '2026-12-09'].map(d => [d, ['Walking Taco', 'Cheese Quesadilla']])
  );
});

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// -------------------- //
// | Nutrislice menus | //
// -------------------- //
test('a Nutrislice menu link', () => {
  const n = { district: 'springfield', school: 'lincoln-elementary', menu: 'lunch' };
  assert.deepEqual(nutrisliceLink('https://springfield.nutrislice.com/menu/lincoln-elementary/lunch'), n);
  assert.deepEqual(nutrisliceLink('https://springfield.nutrislice.com/menu/lincoln-elementary/lunch/2026-12-07'), n);
  assert.deepEqual(nutrisliceLink('https://Springfield.Nutrislice.com/menu/lincoln-elementary/lunch?mode=x#y'), n);
  for (const bad of [
    'https://springfield.nutrislice.com.evil.example/menu/a/lunch',
    'https://nutrislice.com/menu/a/lunch',
    'http://springfield.nutrislice.com/menu/a/lunch',
    'https://springfield.nutrislice.com/menu/../../admin/lunch',
    'https://springfield.nutrislice.com/menu/Lincoln/lunch',
    'https://user:pw@springfield.nutrislice.com/menu/a/lunch',
    'https://springfield.nutrislice.com/menu/a',
    'not a link'
  ])
    assert.equal(nutrisliceLink(bad), null, bad);
});

test('a Nutrislice week’s address', () => {
  const n = { district: 'springfield', school: 'lincoln-elementary', menu: 'lunch' };
  assert.equal(
    nutrisliceWeek(n, '2026-12-07'),
    'https://springfield.api.nutrislice.com/menu/api/weeks/school/lincoln-elementary/menu-type/lunch/2026/12/07/'
  );
  assert.equal(
    nutrisliceWeek(n, '2026-12-07', 'http://127.0.0.1:4999'),
    'http://127.0.0.1:4999/menu/api/weeks/school/lincoln-elementary/menu-type/lunch/2026/12/07/'
  );
});

test('a Nutrislice week read into its days', () => {
  const food = (name: string) => ({ is_section_title: false, food: { name } });
  const title = (text: string) => ({ is_section_title: true, text });
  const week = {
    days: [
      {
        date: '2026-12-07',
        menu_items: [title('Entrees'), food('Pizza'), food('Chicken Wrap'), title('Sides'), food('Corn'), food('Milk')]
      },
      { date: '2026-12-08', menu_items: [food('Tacos'), food('Rice')] },
      { date: '2026-12-09', menu_items: [] },
      { date: 'soon', menu_items: [food('X')] }
    ]
  };
  assert.deepEqual(daysFromNutrislice(week), [
    { date: '2026-12-07', entrees: ['Pizza', 'Chicken Wrap'], box: ['Pizza', 'Chicken Wrap', 'Corn', 'Milk'] },
    { date: '2026-12-08', entrees: ['Tacos', 'Rice'], box: ['Tacos', 'Rice'] }
  ]);
  for (const odd of [null, 'a string', 42, { days: 'no' }, { days: [null, { date: '2026-12-07' }] }])
    assert.deepEqual(daysFromNutrislice(odd), []);
});

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// -------------------- //
// | The board's routes | //
// -------------------- //
// A board with a stand-in Google Drive and Nutrislice (the same server):    //
// each Drive file id answers its own way.                                   //
const BOARD = 3973;
const STANDIN = 5973;
const base = `http://127.0.0.1:${BOARD}`;
// this month and next (the board reads a menu's year as the one nearest today)
const NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December'
];
const ymOf = (d: Date) => d.toISOString().slice(0, 7);
const now = new Date();
const THIS = ymOf(now);
const NEXT = ymOf(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)));
const nameOf = (ym: string) => NAMES[Number(ym.slice(5)) - 1];
const DRIVE = (id: string) => `https://drive.google.com/file/d/${id}/view?usp=sharing`;
const ID = {
  dec: 'decembermenu_aaaaaaaaaaaa',
  dec2: 'decembermenu_bbbbbbbbbbbb',
  jan: 'januarymenu_aaaaaaaaaaaaa',
  page: 'notsharedmenu_aaaaaaaaaaa',
  big: 'bigfilemenu_aaaaaaaaaaaaa',
  nopic: 'nopicturemenu_aaaaaaaaaaa',
  text: 'notapdfmenu_aaaaaaaaaaaaa'
};
let board: Awaited<ReturnType<typeof startServer>>;
let standin: http.Server;
let cookie = '';
const { api, post } = client(base, () => cookie);
const json = async (p: string) => (await api(p)).json();

test.before(async () => {
  const files: Record<string, Buffer> = {
    [ID.dec]: pdfAround(await menuPicture(nameOf(THIS))),
    [ID.dec2]: pdfAround(await menuPicture(nameOf(THIS), ['Fish Sticks', 'Bean Burrito'])),
    [ID.jan]: pdfAround(await menuPicture(nameOf(NEXT), ['Chicken Nuggets', 'Grilled Cheese'])),
    [ID.page]: Buffer.from('<!DOCTYPE html><html><body>Sign in</body></html>'),
    [ID.big]: Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(26 * 1024 * 1024)]),
    [ID.nopic]: Buffer.from('%PDF-1.4\n1 0 obj\n<< /Length 3 >>\nstream\nabc\nendstream\nendobj\n%%EOF\n'),
    [ID.text]: Buffer.from('just some words')
  };
  standin = http.createServer((req, res) => {
    const u = new URL(req.url || '/', 'http://x');
    if (u.pathname === '/uc') {
      const f = files[u.searchParams.get('id') || ''];
      if (!f) return res.writeHead(404).end();
      return res.writeHead(200, { 'Content-Type': 'application/octet-stream' }).end(f);
    }
    // a Nutrislice week: Pizza every weekday
    const m = /^\/menu\/api\/weeks\/school\/lincoln\/menu-type\/lunch\/(\d{4})\/(\d{2})\/(\d{2})\/$/.exec(u.pathname);
    if (!m) return res.writeHead(404).end();
    const monday = Date.UTC(+m[1], +m[2] - 1, +m[3]);
    const days = [0, 1, 2, 3, 4].map(i => ({
      date: new Date(monday + i * 86400e3).toISOString().slice(0, 10),
      menu_items: [{ is_section_title: false, food: { name: 'Pizza' } }]
    }));
    res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({ days }));
  });
  await new Promise<void>(r => standin.listen(STANDIN, '127.0.0.1', r));
  board = await startServer(BOARD, {
    LUNCH_DRIVE_HOST: `http://127.0.0.1:${STANDIN}`,
    LUNCH_NUTRISLICE_HOST: `http://127.0.0.1:${STANDIN}`
  });
  cookie = await pairAdmin(base, board.data);
  await post('/api/chores/people', {
    people: [
      { id: 'p1', name: 'Ava', kid: true },
      { id: 'p2', name: 'Ben', kid: true }
    ]
  });
});
test.after(async () => {
  await board?.stop();
  standin?.close();
});

// a menu's newest month, once it's been read
async function readOf(id: string) {
  for (let i = 0; i < 600; i++) {
    const m = (await json('/api/lunch')).menus.find((x: { id: string }) => x.id === id);
    const newest = m.months[0];
    if (newest && newest.state !== 'reading') return newest;
    await new Promise(r => setTimeout(r, 200));
  }
  throw new Error('never read');
}
const menu = (over: Record<string, unknown> = {}) => ({
  name: 'Lincoln',
  color: '#9CC9E6',
  people: ['p1'],
  kind: 'pdf',
  ...over
});

test('menus are saved with their limits', async () => {
  assert.deepEqual(await json('/api/lunch'), { menus: [], show: null }, 'nothing until a menu is added');
  const bad = async (menus: unknown, error: RegExp) => {
    const r = await post('/api/lunch', { menus });
    assert.equal(r.status, 400, JSON.stringify(menus));
    assert.match((await r.json()).error, error);
  };
  await bad(
    Array.from({ length: 9 }, () => menu()),
    /8/
  );
  await bad([menu({ name: '' })], /name/);
  await bad([menu({ name: 'x'.repeat(41) })], /name/);
  await bad([menu({ color: '#123456' })], /color/);
  await bad([menu({ people: ['nobody'] })], /people/);
  await bad([menu({ kind: 'fax' })], /link/);
  await bad([menu({ kind: 'nutrislice', link: 'https://evil.example/menu/a/lunch' })], /Google Drive or Nutrislice/);
  const r = await post('/api/lunch', { menus: [menu(), menu({ name: 'Ridge', people: ['p2'] })], show: null });
  assert.equal(r.status, 200);
  const { menus } = await r.json();
  assert.deepEqual(
    menus.map((m: { name: string; people: string[]; months: unknown[] }) => [m.name, m.people, m.months]),
    [
      ['Lincoln', ['p1'], []],
      ['Ridge', ['p2'], []]
    ]
  );
  assert.ok(menus.every((m: { id: string }) => /^[a-z0-9]{1,16}$/.test(m.id)));
  await post('/api/lunch', { menus: [] });
});

test(
  'a Drive PDF menu is read into its month; another paste replaces only that month',
  { timeout: 300_000 },
  async () => {
    const { menus } = await (await post('/api/lunch', { menus: [menu()] })).json();
    const id = menus[0].id;
    const paste = (file: string) => post('/api/lunch/pdf', { id, link: DRIVE(file) });

    assert.equal((await paste(ID.dec)).status, 202);
    const dec = await readOf(id);
    assert.equal(dec.state, 'ok', dec.problem);
    assert.equal(dec.ym, THIS);
    const pic = await api(dec.picture);
    assert.equal(pic.status, 200);
    assert.equal(pic.headers.get('content-type'), 'image/jpeg');
    const days = async (ym: string) =>
      (await json('/api/lunch/days?ym=' + ym)).days.map((d: { date: string; entrees: string[] }) => [
        d.date,
        d.entrees
      ]);
    assert.deepEqual(
      await days(THIS),
      ['01', '02', '08', '09'].map(d => [`${THIS}-${d}`, ['Walking Taco', 'Cheese Quesadilla']])
    );

    // next month pasted early: this month's stay
    await paste(ID.jan);
    assert.equal((await readOf(id)).ym, NEXT);
    assert.equal((await days(THIS)).length, 4);
    assert.deepEqual((await days(NEXT))[0], [`${NEXT}-01`, ['Chicken Nuggets', 'Grilled Cheese']]);

    // this month pasted again: its days are the new ones, next month's stay
    await paste(ID.dec2);
    assert.equal((await readOf(id)).ym, THIS);
    assert.deepEqual((await days(THIS))[0], [`${THIS}-01`, ['Fish Sticks', 'Bean Burrito']]);
    assert.equal((await days(THIS)).length, 4);
    assert.equal((await days(NEXT)).length, 4);
    const months = (await json('/api/lunch')).menus[0].months.map((m: { ym: string }) => m.ym);
    assert.deepEqual(months, [THIS, NEXT], 'one entry a month');

    // a removed menu takes its days and pictures with it
    await post('/api/lunch', { menus: [] });
    assert.deepEqual(await days(THIS), []);
    assert.equal((await api(dec.picture)).status, 404);
  }
);

test('a link that isn’t a readable PDF menu says why', { timeout: 60_000 }, async () => {
  const { menus } = await (await post('/api/lunch', { menus: [menu()] })).json();
  const id = menus[0].id;
  for (const [file, problem] of [
    [ID.page, 'That link isn’t shared with “Anyone with the link”'],
    [ID.text, 'That file isn’t a PDF'],
    [ID.big, 'That PDF is bigger than 25 MB'],
    [ID.nopic, 'That PDF has no picture of a menu in it']
  ]) {
    assert.equal((await post('/api/lunch/pdf', { id, link: DRIVE(file) })).status, 202);
    const m = await readOf(id);
    assert.deepEqual([m.state, m.problem], ['problem', problem], file);
  }
  assert.deepEqual((await json('/api/lunch/days?ym=' + THIS)).days, [], 'nothing shown');
  for (const link of [
    'https://evil.example/file/d/decembermenu_aaaaaaaaaaaa/view',
    'https://drive.google.com/file/d/short/view',
    `http://127.0.0.1:${STANDIN}/uc?id=${ID.dec}`
  ]) {
    const r = await post('/api/lunch/pdf', { id, link });
    assert.equal(r.status, 400, link);
    assert.equal((await r.json()).error, 'That isn’t a Google Drive or Nutrislice menu link');
  }
  for (const link of [
    `https://drive.google.com/open?id=${ID.page}`,
    `https://drive.google.com/uc?id=${ID.page}&export=download`
  ])
    assert.equal((await post('/api/lunch/pdf', { id, link })).status, 202, link);
  await readOf(id);
  assert.equal((await post('/api/lunch/pdf', { id: 'nope', link: DRIVE(ID.dec) })).status, 404);
  await post('/api/lunch', { menus: [] });
});

test('a Nutrislice menu’s weeks are read', { timeout: 30_000 }, async () => {
  const link = 'https://springfield.nutrislice.com/menu/lincoln/lunch';
  const { menus } = await (await post('/api/lunch', { menus: [menu({ kind: 'nutrislice', link })] })).json();
  assert.equal(menus[0].link, link);
  // this month's first Monday
  let first = new Date(THIS + '-01T12:00:00Z');
  while (first.getUTCDay() !== 1) first = new Date(+first + 86400e3);
  const date = first.toISOString().slice(0, 10);
  let days: { menu: string; date: string; entrees: string[] }[] = [];
  for (let i = 0; i < 100 && !days.some(d => d.date === date); i++) {
    days = (await json('/api/lunch/days?ym=' + THIS)).days;
    await new Promise(r => setTimeout(r, 100));
  }
  const monday = days.find(d => d.date === date);
  assert.deepEqual(monday && [monday.menu, monday.entrees], [menus[0].id, ['Pizza']]);
  await post('/api/lunch', { menus: [] });
});

test('each screen picks its menus; a wall reads but changes nothing', async () => {
  const { menus } = await (await post('/api/lunch', { menus: [menu()], show: [] })).json();
  assert.deepEqual((await json('/api/lunch')).show, [], 'the board’s own choice');
  assert.equal((await post('/api/lunchshow', { value: [menus[0].id] })).status, 200);
  assert.deepEqual((await json('/api/lunchshow')).mine, [menus[0].id]);
  assert.equal((await post('/api/lunchshow', { value: 'all' })).status, 400);

  // a wall
  const start = await fetch(base + '/api/pair/start', { method: 'POST', headers: { 'X-Chalk': '1' } });
  const pairCookie = (start.headers.get('set-cookie') || '').split(';')[0];
  const { code } = await start.json();
  assert.equal((await post('/api/devices/approve', { code, name: 'Wall', role: 'view' })).status, 200);
  const st = await fetch(base + '/api/pair/status', { headers: { cookie: pairCookie } });
  const wall = client(base, st.headers.getSetCookie()[0].split(';')[0]);
  assert.equal((await wall.api('/api/lunch')).status, 200);
  assert.equal((await wall.api('/api/lunch/days?ym=' + THIS)).status, 200);
  assert.equal((await wall.post('/api/lunch', { menus: [] })).status, 403);
  assert.equal((await wall.post('/api/lunch/pdf', { id: menus[0].id, link: DRIVE(ID.dec) })).status, 403);
  assert.equal((await wall.post('/api/lunchshow', { value: [] })).status, 403);
  await post('/api/lunch', { menus: [], show: null });
});
