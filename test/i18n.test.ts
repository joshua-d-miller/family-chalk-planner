/*
===============================================================================
 Family Chalk Planner | Tests | i18n.test.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-11-21
 Updated:   2026-12-05

 Purpose:
     The board's wording in Spanish (shared/i18n.ts with shared/i18n-es.ts):
     exact wording, wording with numbers or names in it, parts joined with
     " · ", and words after an emoji. A number-only pattern never catches
     words ("Bottom of Notes" isn't "3 of 10"), the most particular pattern
     wins, and every pattern in the dictionary can be used.
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.2.0    2026-11-21   joshua    New file.
                        claude

 1.5.0    2026-12-05   joshua    Every language's file: in the list, its
                        claude    placeholders kept, what's left to translate.
                                  A line still in Spanish is still to
                                  translate.
===============================================================================
*/

import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { setDictionary, tr, language } from '../shared/i18n.ts';
import { LANGUAGES, isLanguage } from '../shared/languages.ts';
import type { Dict } from '../shared/i18n.ts';
import ES from '../shared/i18n-es.ts';

test('Spanish: exact wording, patterns, parts and emoji', () => {
  setDictionary(ES, 'es');
  assert.equal(language(), 'es');
  assert.equal(tr('Settings'), 'Ajustes');
  assert.equal(tr('  Settings '), '  Ajustes ', 'the spaces around it are kept');
  assert.equal(tr('3 of 10'), '3 de 10');
  assert.equal(tr('Bottom of Notes'), 'Parte de abajo de Notas', 'a number-only pattern never catches words');
  assert.equal(tr('Bottom of Notes on Kitchen'), 'Parte de abajo de Notas en Kitchen', 'a name stays as it is');
  assert.equal(tr('The board’s (English)'), 'La del tablero (English)', 'the most particular pattern wins');
  assert.equal(tr('Chrome on Android'), 'Chrome en Android');
  assert.equal(tr('Today · Tomorrow'), 'Hoy · Mañana');
  assert.equal(tr('🌤️ Weather'), '🌤️ El tiempo');
  assert.equal(tr('Ajustes'), 'Ajustes', 'already Spanish: left as it is');
  assert.equal(tr('Grandma’s birthday dinner'), 'Grandma’s birthday dinner', 'nothing for it: left as it is');
});

test('every pattern in the Spanish dictionary can be used', () => {
  const esc = (s: string) => s.replace(/[.*+?^$()|[\]\\]/g, '\\$&');
  for (const [en, es] of Object.entries(ES)) {
    if (!/\{#?\d\}/.test(en)) continue;
    assert.doesNotThrow(() => new RegExp(esc(en).replace(/\{#?(\d)\}/g, '(?<g$1>.+?)')), 'pattern: ' + en);
    const want = (en.match(/\{#?\d\}/g) || []).map(x => x.replace('#', '')).sort();
    const got = (es.match(/\{\d\}/g) || []).sort();
    assert.deepEqual(got, want, 'the same places in: ' + en);
  }
});

test('English: everything as it is', () => {
  setDictionary(null);
  assert.equal(language(), 'en');
  assert.equal(tr('Settings'), 'Settings');
});

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ------------------------ //
// | Every language's file | //
// ------------------------ //
// One list says which languages there are; each has its dictionary file.    //
// Spanish is the complete one, so the others are checked against it: what's //
// missing is reported (it stays English), never failed.                     //
const SHARED = path.join(import.meta.dirname, '..', 'shared');
const others = () => LANGUAGES.map(([c]) => c).filter(c => c !== 'en');
const dictOf = async (code: string) => (await import(`../shared/i18n-${code}.ts`)).default as Dict;

test('the list of languages', () => {
  assert.deepEqual(LANGUAGES.map(([c]) => c).slice(0, 2), ['en', 'es']);
  assert.ok(isLanguage('es') && isLanguage('en'));
  assert.ok(!isLanguage('xx') && !isLanguage('') && !isLanguage(null) && !isLanguage('../x'));
});

test('every dictionary file is in the list, and every listed language has one', () => {
  for (const f of fs.readdirSync(SHARED)) {
    const m = /^i18n-([a-z]{2,3}(?:-[a-z]{2})?)\.ts$/.exec(f);
    if (m)
      assert.ok(isLanguage(m[1]), `shared/${f}: add ['${m[1]}', '<its name>'] to LANGUAGES in shared/languages.ts`);
  }
  for (const c of others())
    assert.ok(fs.existsSync(path.join(SHARED, `i18n-${c}.ts`)), `shared/i18n-${c}.ts is missing`);
});

test('placeholders survive translation, in every dictionary', async () => {
  const digits = (s: string) => (s.match(/\{#?(\d)\}/g) || []).map(x => x.replace('#', '')).sort();
  for (const c of others())
    for (const [en, to] of Object.entries(await dictOf(c)))
      if (to) assert.deepEqual(digits(to), digits(en), `${c}: the same {0}, {1} … in "${en}"`);
});

// still to translate: missing, or still the Spanish it was copied from (a family would see Spanish, not English)
const stillToTranslate = (d: Dict, ref: Dict) => Object.keys(ref).filter(k => !d[k] || d[k] === ref[k]);

test('a line left as the Spanish it was copied from is still to translate', () => {
  assert.deepEqual(stillToTranslate({ a: 'A fr', b: 'B es' }, { a: 'A es', b: 'B es', c: 'C es' }), ['b', 'c']);
});

test('what each language still needs (reported, not failed)', async t => {
  const all = Object.keys(ES);
  for (const c of others().filter(c => c !== 'es')) {
    const d = await dictOf(c);
    const missing = stillToTranslate(d, ES);
    const unused = Object.keys(d).filter(k => !(k in ES));
    t.diagnostic(
      `${c}: ${missing.length} of ${all.length} to translate` + (missing.length ? `, e.g. "${missing[0]}"` : '')
    );
    if (unused.length) t.diagnostic(`${c}: ${unused.length} entries no longer used, e.g. "${unused[0]}"`);
  }
});
