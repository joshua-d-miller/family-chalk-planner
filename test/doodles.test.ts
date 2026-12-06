/*
===============================================================================
 Family Chalk Planner | Tests | doodles.test.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-06
 Updated:   2026-12-06

 Purpose:
     The seasons' doodles: clipart/doodles.json is what the drawing code
     (clipart/doodles.py, clipart/seasons.py) writes, so no picture is
     changed by hand; each season's pack starts with its own doodles, one
     on its cover, and every doodle is in its season's pack and found by
     its words. (That each is served, found by Pictures' search, looks
     whole and can be placed: test/pictures.test.ts and
     test/e2e/pictures.spec.ts.)
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0     2026-12-06   joshua    New file.
                        claude
===============================================================================
*/

import test from 'node:test';
import assert from 'node:assert';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { loadPacks } from '../server/packs.ts';

type Doodles = { icons: Record<string, { body: string; width: number; height: number }>; tags: Record<string, string> };
const CLIPART = path.join(import.meta.dirname, '..', 'clipart');
const saved = JSON.parse(fs.readFileSync(path.join(CLIPART, 'doodles.json'), 'utf8')) as Doodles;
const SEASONS = ['winter', 'spring', 'summer', 'fall'];
const season = (n: string) => SEASONS.find(s => n.startsWith(s + '-'));
const seasonal = Object.keys(saved.icons).filter(n => season(n) && n !== 'fall-leaf'); // (fall-leaf: 1.3.0's)

test('the doodles are what the drawing code draws (none changed by hand)', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fcp-doodles-'));
  try {
    const out = path.join(dir, 'doodles.json');
    execFileSync('python3', [path.join(CLIPART, 'doodles.py'), out], { stdio: 'pipe' });
    const drawn = JSON.parse(fs.readFileSync(out, 'utf8')) as Doodles;
    assert.deepEqual(Object.keys(drawn.icons), Object.keys(saved.icons), 'the same pictures, in the same order');
    assert.deepEqual(drawn.tags, saved.tags);
    // the same drawings (numbers to within a rounding, as another computer's arithmetic may end a digit off)
    const nums = (s: string) => s.match(/-?\d*\.?\d+/g)!.map(Number);
    for (const [n, it] of Object.entries(saved.icons)) {
      const d = drawn.icons[n];
      assert.equal(d.body.replace(/-?\d*\.?\d+/g, '#'), it.body.replace(/-?\d*\.?\d+/g, '#'), `${n}: the same shapes`);
      const a = nums(d.body);
      const b = nums(it.body);
      assert.ok(
        a.every((v, i) => Math.abs(v - b[i]) <= 0.15),
        `${n}: run python3 clipart/doodles.py after changing a drawing`
      );
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('the season doodles: about a dozen each, every one with its words, sized and its numbers sound', () => {
  for (const s of SEASONS) {
    const n = seasonal.filter(x => season(x) === s).length;
    assert.ok(n >= 12 && n <= 13, `${s}: ${n} doodles`);
  }
  for (const n of seasonal) {
    const it = saved.icons[n];
    assert.ok(saved.tags[n]?.includes(season(n)!), `${n}: found by "${season(n)}"`);
    assert.ok(it.width > 0 && it.height > 0, `${n}: a size`);
    assert.doesNotMatch(it.body, /NaN|Infinity|undefined/, `${n}: every number is a number`);
    assert.match(it.body, /^<path /, `${n}: starts with a shape`);
    assert.equal(it.body.match(/<(path|circle) /g)!.length, it.body.match(/\/>/g)!.length, `${n}: every shape closed`);
  }
});

test('each season pack starts with its season’s doodles, one on its cover; each doodle is in its pack', () => {
  const packs = loadPacks();
  for (const s of SEASONS) {
    const pack = packs.find(p => p.id === s)!;
    const mine = seasonal.filter(n => season(n) === s).map(n => 'dd-' + n);
    const first = pack.pictures.filter(n => n !== 'dd-fall-leaf').slice(0, mine.length);
    assert.deepEqual(first, mine, `${pack.name}: its doodles first, in order`);
    assert.equal(pack.cover.filter(n => mine.includes(n)).length, 1, `${pack.name}: one doodle on the cover`);
  }
  for (const n of seasonal)
    assert.ok(
      packs.some(p => p.id === season(n) && p.pictures.includes('dd-' + n)),
      `dd-${n} is in the ${season(n)} pack`
    );
});
