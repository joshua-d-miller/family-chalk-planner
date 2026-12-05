/*
===============================================================================
 Family Chalk Planner | Tests | e2e/backup.spec.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-05
 Updated:   2026-12-05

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
