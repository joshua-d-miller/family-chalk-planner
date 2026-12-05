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
export async function menuPicture(): Promise<Buffer> {
  const days = [
    ['Tuesday, December 1', 40, 60],
    ['Wednesday, December 2', 840, 60],
    ['Tuesday, December 8', 40, 860],
    ['Wednesday, December 9', 840, 860]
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
          text('1. Walking Taco', x, y + 150),
          text('2. Cheese Quesadilla', x, y + 210),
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
