/*
===============================================================================
 Family Chalk Planner | Tests | Browser | events.spec.ts
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Colby Way, Claude
 Updated:   2026-12-30

 Purpose:
     Events on the tablet: add one, see it on its day, tap the day for the
     list, change it, delete it.
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 0.13.0    2026-11-07   joshua    Browser tests for the board as each screen
                        claude    sees it (Playwright).
                        colby
                                  Server and tests are all TypeScript (ES
                                  modules).

                                  Database migrations; chores, meals and jars
                                  in their own tables.

                                  The new screens take over: /, /edit and
                                  /chores are the React board; the old one
                                  stays at /classic.

 1.7.0     2026-12-30   bear      Adding an event focuses the title; opening
                        claude    an existing one doesn't.

 1.7.0     2026-12-30   bear      On a short screen, the event card scrolls
                        claude    and Save stays in view.
===============================================================================
*/

import { test, expect, thisMonth } from './fixtures.ts';

const day = (page, date) => page.locator(`#grid [data-date="${date}"]`);

test('add, open from the day list, change and delete an event', async ({ as }) => {
  const page = await as('tablet');
  const { date } = thisMonth();
  // an empty day goes straight to Add; this one may have events, so use the button
  await page.locator('#addBtn').click();
  await expect(page.locator('#evSheet')).toBeVisible();
  await expect(page.locator('#evTitle')).toBeFocused(); // a new event: ready to type
  await page.locator('#evTitle').fill('Dentist for Nora');
  await page.locator('#evDate').fill(date);
  await page.locator('#evTime').fill('15:30');
  await page.locator('#evSave').click();
  await expect(page.locator('#evSheet')).toHaveCount(0);
  await expect(day(page, date)).toContainText('Dentist for Nora');

  // tap the day: its events, with Add at the bottom; tap the event to change it
  // (the bottom corner of the day, clear of its events)
  const box = await day(page, date).boundingBox();
  await day(page, date).click({ position: { x: 6, y: box!.height - 5 } });
  await expect(page.locator('#dayView')).toBeVisible();
  await page.locator('#dayView .daylist button', { hasText: 'Dentist for Nora' }).click();
  await expect(page.locator('#evSheet')).toBeVisible();
  await expect(page.locator('#evSheet h3')).toHaveText('Change this event');
  await expect(page.locator('#evTitle')).not.toBeFocused(); // no cursor: a touch screen's keyboard would cover the event
  await page.locator('#evTitle').fill('Dentist for Nora and Theo');
  await page.locator('#evSave').click();
  await expect(day(page, date)).toContainText('Dentist for Nora and Theo');

  // delete
  await day(page, date).locator('.ev', { hasText: 'Dentist for Nora and Theo' }).click();
  await page.locator('#evDelete').click();
  await expect(day(page, date)).not.toContainText('Dentist for Nora');
  expect(page.errors).toEqual([]);
});

test('on a short screen the event card scrolls and Save stays in view', async ({ as }) => {
  const page = await as('tablet');
  await page.setViewportSize({ width: 800, height: 420 });
  await page.locator('#addBtn').click();
  await expect(page.locator('#evSheet')).toBeVisible();
  const scrolls = await page.locator('#evSheet').evaluate(el => el.scrollHeight > el.clientHeight);
  expect(scrolls, 'the card is taller than this screen, so it must scroll').toBe(true);
  const save = await page.locator('#evSave').boundingBox();
  expect(save!.y + save!.height).toBeLessThanOrEqual(420);
  expect(page.errors).toEqual([]);
});

test('an all-day event, larger on the board', async ({ as }) => {
  const page = await as('tablet');
  const { date } = thisMonth();
  await page.locator('#addBtn').click();
  await page.locator('#evTitle').fill('Grandma visits');
  await page.locator('#evDate').fill(date);
  await page.locator('#evAllDay').check();
  await page.locator('#evSize').getByRole('radio', { name: 'Large', exact: true }).click();
  await page.locator('#evSave').click();
  const ev = day(page, date).locator('.ev', { hasText: 'Grandma visits' });
  await expect(ev).toHaveClass(/allday/);
  await expect(ev).toHaveClass(/sz-l/);
});

test('a new event shows up on the wall without reloading', async ({ as, board }) => {
  const wall = await as('wall');
  const { date } = thisMonth();
  await board.admin.post('/api/events', { title: 'Pizza night', date, allDay: true });
  await expect(wall.locator(`#grid [data-date="${date}"]`)).toContainText('Pizza night', { timeout: 10_000 });
});
