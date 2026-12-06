/*
===============================================================================
 Family Chalk Planner | Tests | hapage.test.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-05
 Updated:   2026-12-05

 Purpose:
     🏠 The Home Assistant page's settings, checked (only an address, the
     dashboards' paths only paths), and a dashboard's address with ?kiosk.

 Used by:
     npm test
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
import { cleanHaPage, haFrame } from '../shared/hapage.ts';

const house = { name: 'House', path: '/lovelace/0' };

test('the settings: an address and dashboards, or off', () => {
  assert.deepEqual(cleanHaPage({ url: ' http://ha.local:8123/ ', dashboards: [house] }), {
    url: 'http://ha.local:8123',
    dashboards: [house]
  });
  assert.deepEqual(cleanHaPage({ url: '', dashboards: [house] }), { url: '', dashboards: [] }, 'off');
  assert.equal(
    (cleanHaPage({ url: 'HTTP://HA.Local:8123', dashboards: [house] }) as { url: string }).url,
    'http://ha.local:8123'
  );
  assert.equal(
    (cleanHaPage({ url: 'http://[fd00::1]:8123', dashboards: [house] }) as { url: string }).url,
    'http://[fd00::1]:8123'
  );
  for (const url of [
    'javascript:alert(1)',
    'data:text/html,x',
    'ftp://ha.local',
    'http://ha.local/x',
    'http://ha.local?x=1',
    'http://u:p@ha.local',
    'ha.local:8123',
    'http://x,script-src', // (it goes into the security rules as it is)
    'http://a;sandbox',
    "http://a'b"
  ])
    assert.equal(typeof cleanHaPage({ url, dashboards: [house] }), 'string', url);
  const ok = (dashboards: unknown[]) => typeof cleanHaPage({ url: 'https://ha.example', dashboards }) !== 'string';
  assert.equal(ok([]), false, 'a dashboard at least');
  assert.equal(ok(Array(9).fill(house)), false, 'at most 8');
  assert.equal(ok(Array(8).fill(house)), true);
  assert.equal(ok([{ name: 'x'.repeat(41), path: '/a' }]), false);
  assert.equal(ok([{ name: ' ', path: '/a' }]), false);
  for (const path of ['lovelace', '//evil.example', 'https://evil.example', '/a#b', '/a\\b', '/a b'])
    assert.equal(ok([{ name: 'x', path }]), false, path);
  assert.equal(ok([{ name: 'Cameras', path: '/dashboard-cameras?edit=0' }]), true, 'its own query');
});

test('a dashboard’s address: ?kiosk added, unless it has a Kiosk Mode option', () => {
  const page = { url: 'http://ha.local:8123', dashboards: [house] };
  assert.equal(haFrame(page, '/lovelace/0'), 'http://ha.local:8123/lovelace/0?kiosk');
  assert.equal(haFrame(page, '/d?x=1'), 'http://ha.local:8123/d?x=1&kiosk');
  assert.equal(haFrame(page, '/d?hide_header'), 'http://ha.local:8123/d?hide_header');
  assert.equal(haFrame(page, '/d?hide_sidebar=true'), 'http://ha.local:8123/d?hide_sidebar=true');
});
