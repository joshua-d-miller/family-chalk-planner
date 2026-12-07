/*
===============================================================================
 Family Chalk Planner | Tests | e2e/backup.spec.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-05
 Updated:   2026-12-06

 Purpose:
     The admin console's 💾 Backup card: a backup downloads as one .tar,
     the copies on the board are listed, and a file that isn't a backup
     is refused with a plain message. (A whole restore, with its restart,
     is in test/backup.test.ts.)
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0    2026-12-05   joshua    New file.
                        claude

                                  Kids' stickers in the console: what's
                                  waiting, and the drawings' backup.
===============================================================================
*/

import { expect, test } from './fixtures.ts';

test('💾 Backup: download a backup, see the copies, and a photo is no backup', async ({ as }) => {
  const a = await as('admin', { path: '/admin' });
  await a.locator('[data-t="board"]').click();
  const card = a.locator('#bkCard');
  await expect(card.locator('#bkList .item').first()).toBeVisible(); // the nightly copy made when the board started

  const [download] = await Promise.all([
    a.waitForEvent('download'),
    card.getByRole('button', { name: 'Download a backup' }).click()
  ]);
  expect(download.suggestedFilename()).toMatch(/^chalk-planner-\d{4}-\d{2}-\d{2}\.tar$/);

  await card.locator('#bkFile').setInputFiles({
    name: 'beach.jpg',
    mimeType: 'image/jpeg',
    buffer: Buffer.from([0xff, 0xd8, 0xff, 0xe0, ...Array(64).fill(0)])
  });
  await expect(card.locator('#bkErr')).toHaveText('That isn’t a board backup');
  expect(a.errors).toEqual([]);
});

test('🖍️ Kids’ stickers in the console: what waits is decided there, and the drawings back up on their own', async ({
  as,
  board
}) => {
  // a kid's tablet's sticker, waiting for a grown-up
  const kid = await as('kid:k1');
  await board.admin.post('/api/chores/people', {
    people: [
      { id: 'mom', name: 'Mom' },
      { id: 'k1', name: 'Theo', kid: true }
    ]
  });
  const made = await kid.evaluate(() =>
    fetch('api/kids/drawings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Chalk': '1' },
      body: JSON.stringify({
        name: 'Theo’s rocket',
        width: 100,
        height: 100,
        fill: 'M10 10 L90 10 L90 90 Z',
        lines: ''
      })
    }).then(r => r.json())
  );
  expect(made.status).toBe('waiting');
  const a = await as('admin', { path: '/admin' });
  await a.locator('[data-t="board"]').click();
  const ks = a.locator('#ksCard');
  const row = ks.locator('#ksList .item', { hasText: 'Theo’s rocket' });
  await expect(row).toBeVisible();
  await expect(row.locator('img')).toHaveJSProperty('complete', true);
  expect(await row.locator('img').evaluate(i => (i as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  await row.getByRole('button', { name: 'Put it on the board' }).click();
  await expect(ks.locator('#ksList')).toContainText('Nothing waiting');
  // the drawings, downloaded on their own; a photo is no drawings backup
  const bk = a.locator('#bkCard');
  const [download] = await Promise.all([a.waitForEvent('download'), bk.locator('#kdNow').click()]);
  expect(download.suggestedFilename()).toMatch(/^kids-drawings-\d{4}-\d{2}-\d{2}\.db$/);
  await bk
    .locator('#kdFile')
    .setInputFiles({ name: 'beach.jpg', mimeType: 'image/jpeg', buffer: Buffer.from([0xff, 0xd8]) });
  await expect(bk.locator('#kdErr')).toHaveText('That isn’t a drawings backup');
  expect(a.errors).toEqual([]);
});
