/*
===============================================================================
 Family Chalk Planner | Tests | jokes.test.ts
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-23
 Updated:   2026-12-23

 Purpose:
     😄 The joke or question of the day (shared/jokes.ts): the same all day
     on every screen, a joke one day and a question the next, from a list
     in English and one in Spanish. Each entry is filled in, and short
     enough for the Notes column.
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.7.0     2026-12-23   joshua    New file.
                        claude
===============================================================================
*/

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JOKES, QUESTIONS, ofTheDay } from '../shared/jokes.ts';

test('a joke one day, a question the next; the same all day', () => {
  const a = ofTheDay('2027-03-09', 'en'),
    b = ofTheDay('2027-03-10', 'en');
  assert.notEqual(a.kind, b.kind);
  assert.deepEqual(ofTheDay('2027-03-09', 'en'), a);
  // Spanish has its own jokes; a question is the same one in both
  const q = a.kind === 'question' ? '2027-03-09' : '2027-03-10';
  assert.equal(
    QUESTIONS.findIndex(x => x[0] === ofTheDay(q, 'en').text),
    QUESTIONS.findIndex(x => x[1] === ofTheDay(q, 'es').text)
  );
  // a language without a list of its own: English
  assert.deepEqual(ofTheDay('2027-03-09', 'fr'), a);
  // round the whole list without a repeat
  const seen = new Set<string>();
  for (let i = 0; i < JOKES.en.length * 2; i++) {
    const d = new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10);
    const j = ofTheDay(d, 'en');
    if (j.kind === 'joke') seen.add(j.text);
  }
  assert.equal(seen.size, JOKES.en.length);
});

test('every entry filled in, and short', () => {
  for (const [q, a] of [...JOKES.en, ...JOKES.es]) {
    assert.ok(q.trim() && a.trim());
    assert.ok(q.length + a.length <= 120, q);
  }
  for (const [en, es] of QUESTIONS) assert.ok(en.trim() && es.trim() && en.length <= 90 && es.length <= 100, en);
  assert.ok(JOKES.en.length >= 25 && JOKES.es.length >= 20 && QUESTIONS.length >= 25);
});
