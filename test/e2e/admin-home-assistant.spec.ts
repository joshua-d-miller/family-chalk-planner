/*
===============================================================================
 Family Chalk Planner | Tests | e2e | admin-home-assistant.spec.ts
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-23
 Updated:   2026-12-23

 Purpose:
     Admin console → ⚙️ Board → 🏠 Home Assistant, on a board that isn't
     its app: its address and a long-lived token (hidden in the app, which
     has its own); and once connected, Home Assistant's copies of the
     board's calendars, to switch to, and ↩︎ Switch back. The shared test
     board can't restart mid-test, so what the console sends is checked and
     the board's answers stand in (the server's side: test/ha-docker.test.ts).

 Used by:
     npm run test:e2e
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.7.0     2026-12-23   joshua    New file.
                        claude
===============================================================================
*/

import type { Page } from '@playwright/test';
import { expect, test } from './fixtures.ts';

// the board's settings as the console gets them, with some of it changed
const settingsAs = (page: Page, change: Record<string, unknown>) =>
  page.route('**/api/board-settings', async r => {
    if (r.request().method() !== 'GET') return r.fallback();
    const res = await r.fetch();
    await r.fulfill({ response: res, json: { ...(await res.json()), ...change } });
  });
const openBoardTab = async (page: Page) => {
  await page.reload();
  await page.locator('#tabs button[data-t="board"]').click();
};

test('a board that isn’t the app connects with an address and a token', async ({ as }) => {
  const page = await as('admin', { path: '/admin' });
  await page.locator('#tabs button[data-t="board"]').click();
  await expect(page.locator('#bfHaCard')).toBeVisible();
  await expect(page.locator('#bfHaCard')).toContainText('Long-lived access tokens');
  await expect(page.locator('#bfHaToken')).toHaveAttribute('type', 'password');
  await page.locator('#bfHaUrl').fill('http://homeassistant.local:8123');
  await page.locator('#bfHaToken').fill('a-long-lived-token');
  let sent: Record<string, string> = {};
  await page.route('**/api/board-settings', async r => {
    if (r.request().method() !== 'POST') return r.fallback();
    sent = r.request().postDataJSON().values;
    await r.fulfill({ json: { ok: true, restarting: false } });
  });
  await page.locator('#bfSave').click();
  await expect(page.locator('#bfErr')).toContainText('Nothing changed');
  expect(sent.HA_URL).toBe('http://homeassistant.local:8123');
  expect(sent.HA_TOKEN).toBe('a-long-lived-token');
});

test('the Home Assistant app has its own connection: no card', async ({ as }) => {
  const page = await as('admin', { path: '/admin' });
  await settingsAs(page, { haApp: true, homeAssistant: true });
  await openBoardTab(page);
  await expect(page.locator('#bfTodoCard')).toBeVisible();
  await expect(page.locator('#bfHaCard')).toBeHidden();
});

test('connected after the fact: Home Assistant’s copies of the calendars, to switch to', async ({ as }) => {
  const page = await as('admin', { path: '/admin' });
  await settingsAs(page, { haApp: false, homeAssistant: true });
  await page.route('**/api/board-settings/ha-switch', async r => {
    if (r.request().method() === 'GET')
      return r.fulfill({
        json: {
          provider: 'caldav',
          before: null,
          pairs: [
            { board: 'main', name: 'Family', ha: 'calendar.smith_family', haName: 'Smith family' },
            { board: 'cal:Kids', name: 'Kids', ha: null, haName: null }
          ]
        }
      });
    sent = r.request().postDataJSON();
    await r.fulfill({ json: { ok: true, restarting: true } });
  });
  let sent: { calendars?: { id: string; main: boolean }[] } = {};
  await openBoardTab(page);
  const sw = page.locator('#bfHaSwitch');
  await expect(sw).toContainText('Family → Smith family');
  await expect(sw).toContainText('Kids: not in Home Assistant');
  await page.locator('#bfHaUse').click();
  await expect.poll(() => sent.calendars?.map(c => [c.id, c.main])).toEqual([['calendar.smith_family', true]]);
});

test('switched: the old calendar is kept, with ↩︎ Switch back', async ({ as }) => {
  const page = await as('admin', { path: '/admin' });
  await settingsAs(page, { haApp: false, homeAssistant: true });
  let back = false;
  await page.route('**/api/board-settings/ha-switch', r =>
    r.fulfill({ json: { provider: 'homeassistant', before: { provider: 'caldav', at: '2026-12-23' }, pairs: [] } })
  );
  await page.route('**/api/board-settings/ha-switch-back', r => {
    back = true;
    return r.fulfill({ json: { ok: true, restarting: true } });
  });
  await openBoardTab(page);
  await expect(page.locator('#bfHaSwitch')).toContainText('kept, switched off');
  await page.locator('#bfHaBack').click();
  await expect.poll(() => back).toBe(true);
});

test('🛒 a Home Assistant to-do list picked as the shopping list', async ({ as }) => {
  const page = await as('admin', { path: '/admin' });
  await settingsAs(page, { homeAssistant: true });
  await page.route('**/api/board-settings/ha-todos', r =>
    r.fulfill({
      json: {
        lists: [
          { id: 'todo.chores', name: 'Chores' },
          { id: 'todo.shopping_list', name: 'Shopping List' }
        ]
      }
    })
  );
  await openBoardTab(page);
  await expect(page.locator('#bfShop')).toHaveValue('');
  await page.locator('#bfTodoList').click();
  await page.locator('#bfShop').selectOption({ label: 'Shopping List' });
  let sent: Record<string, string> = {};
  await page.route('**/api/board-settings', async r => {
    if (r.request().method() !== 'POST') return r.fallback();
    sent = r.request().postDataJSON().values;
    await r.fulfill({ json: { ok: true, restarting: false } });
  });
  await page.locator('#bfSave').click();
  await expect(page.locator('#bfErr')).toContainText('Nothing changed');
  expect(sent.HA_SHOPPING_LIST).toBe('todo.shopping_list');
});

test('🙋 a phone for each grown-up, and when tomorrow’s events go out', async ({ as }) => {
  const page = await as('admin', { path: '/admin' });
  await settingsAs(page, { homeAssistant: true });
  await page.route('**/api/board-settings/ha-notify', r =>
    r.fulfill({
      json: {
        services: ['mobile_app_dads_phone', 'mobile_app_moms_phone'],
        people: [
          { id: 'dad', name: 'Dad' },
          { id: 'mom', name: 'Mom' }
        ]
      }
    })
  );
  await openBoardTab(page);
  await page.locator('#bfNotifyList').click();
  await page.getByLabel('Mom', { exact: true }).selectOption('mobile_app_moms_phone');
  await page.locator('#bfTomorrow').selectOption({ label: '7pm' });
  let sent: Record<string, string> = {};
  await page.route('**/api/board-settings', async r => {
    if (r.request().method() !== 'POST') return r.fallback();
    sent = r.request().postDataJSON().values;
    await r.fulfill({ json: { ok: true, restarting: false } });
  });
  await page.locator('#bfSave').click();
  await expect(page.locator('#bfErr')).toContainText('Nothing changed');
  expect(JSON.parse(sent.HA_NOTIFY)).toEqual([{ person: 'mom', service: 'mobile_app_moms_phone' }]);
  expect(sent.TOMORROW_AT).toBe('19:00');
});
