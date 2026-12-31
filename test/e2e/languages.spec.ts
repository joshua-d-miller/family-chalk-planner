/*
===============================================================================
 Family Chalk Planner | Tests | Browser | languages.spec.ts
===============================================================================
 Version:   1.7.1
 Author:    Joshua D. Miller, Claude
 Created:   2026-11-21
 Updated:   2026-12-31

 Purpose:
     The board in Spanish: a screen picks its language (⚙️ Settings → This
     screen), and the board, Settings, the app pages and the admin console
     come up in it, with no English left in the words the board wrote
     (what the family wrote stays as they wrote it). Back to English the
     same way.
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.2.0    2026-11-21   joshua    New file.
                        claude

 1.4.0     2026-11-28   joshua    🌟 My day in Spanish too.
                        claude

                                  ✏️ Chalk note in Spanish too.

                                  Changing the language waits for the screen
                                  to reload itself.

 1.5.0    2026-12-05   joshua    The console lists every language.
                        claude    🍎 School lunch in Spanish too.

 1.7.0     2026-12-23   joshua    😄 The joke of the day, in Spanish.
                        claude

 1.7.1     2026-12-31   joshua    The Spanish question of the day can start
                        claude    with "Si…, ¿…?", so its ¿ can be anywhere.
===============================================================================
*/

import { test, expect } from './fixtures.ts';
import { LANGUAGES } from '../../shared/languages.ts';

// this screen's language; a screen reloads itself in its new language, and the test waits for that and for it to
// settle (in Firefox, opening another page right then is sometimes cut short). The admin console doesn't reload.
const setLang = async (p, lang: string | null, reloads = true) => {
  const reloaded = reloads ? p.waitForEvent('load') : null;
  await p.evaluate(
    l =>
      fetch('api/lang', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Chalk': '1' },
        body: JSON.stringify({ lang: l })
      }),
    lang
  );
  await reloaded;
  // and settles, as when a test opens a screen: no request on its way for a moment (<html data-busy> is gone)
  if (reloads)
    await p.waitForFunction(
      () =>
        new Promise<boolean>(done => {
          let quiet = 0;
          const t = setInterval(() => {
            quiet = document.documentElement.dataset.busy ? 0 : quiet + 1;
            if (quiet >= 3) {
              clearInterval(t);
              done(true);
            }
          }, 100);
        })
    );
};

// English words still on the page (outside translate="no"), leaving out names, brands and addresses
const english = p =>
  p.evaluate(() => {
    const EN =
      /\b(the|to|and|your|this|that|tap|add|with|from|until|days|sleeps|done|pick|change|show|hide|screen|board|photos|calendar|week|month|today|tomorrow|events|settings|save|cancel|close)\b/i;
    const KEEP = /Family Chalk Planner|Google Calendar|https?:|webcal:|\/|@/;
    const out: string[] = [];
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      const el = n.nodeType === 1 ? (n as Element) : n.parentElement!;
      if (el.closest('script,style,svg,textarea,[translate="no"]')) continue;
      if ((el as HTMLElement).offsetParent === null && getComputedStyle(el).position !== 'fixed') continue;
      const vals =
        n.nodeType === 3
          ? [(n as Text).data]
          : ['placeholder', 'title', 'aria-label'].map(a => (n as Element).getAttribute(a) || '');
      for (const v of vals) {
        const t = v.trim();
        if (t && EN.test(t) && !KEEP.test(t) && !/[áéíóúñ¿¡]/i.test(t)) out.push(t);
      }
    }
    return out;
  });

test('a screen in Spanish: the board, Settings and the menu', async ({ as, board }) => {
  await board.admin.post('/api/jars', { jars: [{ id: 'nora', name: 'Nora', pieces: ['star'], count: 3, goal: 10 }] });
  const f = await as('family', { context: { viewport: { width: 1920, height: 1080 } } });
  await setLang(f, 'es'); // (the screen reloads itself in its new language)
  await expect(f.locator('html')).toHaveAttribute('lang', 'es');
  await expect(f.locator('#editBtn')).toBeVisible();
  expect(await english(f)).toEqual([]);
  await f.locator('#menuBtn').click();
  await expect(f.getByText('Ajustes', { exact: true }).first()).toBeVisible();
  expect(await english(f)).toEqual([]);
  await f.locator('#tile-settings').click();
  for (const t of ['holidays', 'lunch', 'photos', 'week', 'screen']) {
    await f.locator('#setTab-' + t).click();
    expect(await english(f), t).toEqual([]);
  }
  // what the family wrote stays as it is
  await expect(f.locator('.notes').getByText('Nora').first()).toBeVisible();
  await setLang(f, null);
  await expect(f.locator('html')).toHaveAttribute('lang', 'en');
  await board.admin.post('/api/jars', { jars: [] });
  expect(f.errors).toEqual([]);
});

test('a tablet in Spanish: the app pages', async ({ as, board }) => {
  const t = await as('tablet');
  await setLang(t, 'es');
  await expect(t.locator('html')).toHaveAttribute('lang', 'es');
  for (const page of ['/chores', '/myday', '/note', '/meals', '/lunch', '/reminders', '/timers', '/pantry']) {
    await t.goto(board.url + page);
    await expect(t.locator('html')).toHaveAttribute('lang', 'es');
    await t.waitForTimeout(300);
    expect(await english(t), page).toEqual([]);
  }
  await setLang(t, null);
  expect(t.errors).toEqual([]);
});

test('the admin console in Spanish', async ({ as }) => {
  const a = await as('admin', { path: '/admin' });
  await setLang(a, 'es', false);
  await a.reload(); // (the console doesn't follow along live: it's read when it opens)
  await expect(a.locator('html')).toHaveAttribute('lang', 'es');
  for (const tab of ['screens', 'people', 'security', 'board']) {
    await a.locator(`[data-t="${tab}"]`).click();
    await a.waitForTimeout(300);
    expect(await english(a), tab).toEqual([]);
  }
  // every language in the list, in ⚙️ Board and for each screen in 📺 Screens, and the board's own kept
  const codes = LANGUAGES.map(([c]) => c);
  await expect(a.locator('#bfLang option')).toHaveCount(codes.length + 1);
  expect(await a.locator('#bfLang option').evaluateAll(os => os.map(o => (o as HTMLOptionElement).value))).toEqual([
    '',
    ...codes
  ]);
  await expect(a.locator('#bfLang')).toHaveValue('');
  await a.locator('[data-t="screens"]').click();
  const screenLang = a.locator('select[aria-label^="Language on"]').first();
  await expect(screenLang).toBeVisible();
  expect(await screenLang.locator('option').evaluateAll(os => os.map(o => (o as HTMLOptionElement).value))).toEqual([
    '',
    ...codes
  ]);
  await setLang(a, null, false);
  expect(a.errors).toEqual([]);
});

test('😄 the joke or question of the day: in the Notes column, in the screen’s language', async ({ as, board }) => {
  await board.admin.post('/api/right-pages', { view: 'month', pages: ['info', 'joke'] });
  try {
    const f = await as('family', { context: { viewport: { width: 1920, height: 1080 } } });
    const slot = f.locator('.nslot-joke');
    await expect(slot).toContainText('Just for Fun');
    const en = (await slot.locator('.jq').textContent()) || '';
    expect(en).toMatch(/\?$/);
    await setLang(f, 'es');
    await expect(slot).toContainText('Para divertirse');
    await expect(slot.locator('.jq')).toHaveText(/¿/); // (a Spanish one, never the English one put through the dictionary; "Si…, ¿…?" has it mid-way)
    await setLang(f, null);
    expect(f.errors).toEqual([]);
  } finally {
    await board.admin.post('/api/right-pages', { view: 'month', pages: ['info', 'meals', 'jars'] });
  }
});
