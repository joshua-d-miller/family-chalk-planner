# Add a Language Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Adding a language to the board is one new dictionary file plus one line in a list, with a test that
reports what's left to translate.

**Architecture:** One list, `LANGUAGES` in `shared/i18n.ts`, replaces every place that names Spanish today (server
settings, the language routes, the screens, the admin console). Each dictionary is `shared/i18n-<code>.ts` with a
default export, loaded by its code. `test/i18n.test.ts` checks every dictionary against the Spanish one: missing
entries are reported, broken placeholders and unlisted files fail.

**Tech Stack:** TypeScript run by Node (type stripping), `node:test`, React + Vite (dynamic import with a variable
path), Playwright for the existing `test/e2e/languages.spec.ts`.

**Spec:** [the 1.5.0 plan](../../../ROADMAP-HISTORY.md#150-plan--try-it-first-keep-what-the-kids-make), step 1 ("How to add a language") and its Decisions.

## Global Constraints

- Nothing changes for families: English and Spanish look and behave exactly as before (same words, same choices,
  same stored values `'en'` / `'es'`).
- A partial dictionary is allowed: a missing entry stays English and the test **reports** it, it doesn't fail.
- Every changed code file: bump `Updated` to 2026-12-05 and add a changelog row under `1.5.0` (`joshua` then
  `claude`), as CONTRIBUTING.md describes. `test/headers.test.ts` checks headers.
- Commits are authored by Joshua Miller (`git config` as CLAUDE.md says) and end with the `Co-Authored-By:` and
  `Claude-Session:` trailers.
- One line in the top section of `CHANGELOG.md`, in plain words (start a `## 1.5.0 — not released yet` section).
- A language code is checked against `LANGUAGES` wherever it comes from a request or a setting; anything else is
  refused (routes) or falls back to `'en'` (settings, a browser's remembered choice).
- CI checks must pass: `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`, `npm run test:e2e`
  (here: `CHROMIUM_PATH=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome`).

## Review Focus

1. **A code that isn't a language in a request** (`POST /api/lang {lang:'xx'}`, `/i18n-../config.js`): refused
   with the same `Pick a language` error / a 404, never a file read outside `shared/`. Test in Task 2.
2. **A browser that remembered a language that's since been taken off the list** (localStorage `chalkLang: 'fr'`):
   the screen starts in English, no error. Covered by `isLanguage` in Task 3; test in Task 1 (`isLanguage('fr')`).
3. **The console's ⚙️ Board → Language when the board is set to Spanish**: the select shows Español selected
   after load, even though its options are now filled by script. Checked by the existing console test in
   `test/e2e/languages.spec.ts` plus the assertion added in Task 3.
4. **A pattern whose translation drops or renames a placeholder** (`'{#0} days': 'días'`): fails the test,
   naming the entry. Test in Task 1.
5. **A dictionary file added without its line in the list**: fails the test, naming the file. Test in Task 1.

---

### Task 1: The list of languages, and the dictionary test

**Files:**
- Modify: `shared/i18n.ts` (after `export type Dict`, line 43; header comment lines 15 and 26)
- Modify: `shared/i18n-es.ts:47` (default export)
- Modify: `test/i18n.test.ts` (import at line 29, new tests at the end)
- Modify: `web/src/lib/lang.ts:64` (`.default` instead of `.ES`, so the build keeps working)
- Modify: `public/admin.html:1646` (`m.default` instead of `m.ES`)

**Interfaces:**
- Produces (in `shared/i18n.ts`):
  - `export const LANGUAGES: readonly (readonly [code: string, name: string])[]` — exactly
    `[['en', 'English'], ['es', 'Español']]`, English first. Each name is in its own language.
  - `export const isLanguage = (v: unknown): v is string` — true only for a code in `LANGUAGES`.
  - `export const languageName = (code: string): string` — the name from `LANGUAGES`, `'English'` for unknown.
- Produces: every dictionary `shared/i18n-<code>.ts` has `export default` a `Dict` (Spanish keeps no named export).

- [ ] **Step 1: Write the failing tests** in `test/i18n.test.ts` (change line 29 to `import ES from '../shared/i18n-es.ts';`
  and import `LANGUAGES, isLanguage` from `../shared/i18n.ts`):

```ts
test('the list of languages', () => {
  assert.deepEqual(LANGUAGES.map(([c]) => c).slice(0, 2), ['en', 'es']);
  assert.ok(isLanguage('es') && isLanguage('en'));
  assert.ok(!isLanguage('fr') && !isLanguage('') && !isLanguage(null) && !isLanguage('../x'));
});

test('every dictionary file is in the list, and every listed language has one', () => {
  // files: readdirSync('shared') matching /^i18n-([a-z]{2,3}(?:-[a-z]{2})?)\.ts$/
  // assert each file's code isLanguage(code), message `shared/i18n-${code}.ts: add ['${code}', '<name>'] to LANGUAGES`
  // assert each listed code except 'en' has its file
});

test('placeholders survive translation, in every dictionary', async () => {
  // for each listed code except 'en': (await import(`../shared/i18n-${code}.ts`)).default
  // for each [en, tr] with a value: digits of /\{#?(\d)\}/g in en, sorted === same in tr
  // failure message names the code and the English entry
});

test('what each language still needs (reported, not failed)', async (t) => {
  // for each listed code except 'en' and 'es': keys of ES missing from it -> t.diagnostic(`${code}: ${n} of ${total} to translate, e.g. "${first}"`)
  // keys it has that ES doesn't -> t.diagnostic(`${code}: ${n} entries no longer used`)
  // never assert on the counts
});
```

  Write the two placeholder-shaped test bodies as real code; the comments say exactly what they assert.

- [ ] **Step 2: Run them to see them fail**

  Run: `node --test test/i18n.test.ts`
  Expected: FAIL — `LANGUAGES` / `isLanguage` not exported, `ES` has no default export.

- [ ] **Step 3: Implement** `LANGUAGES`, `isLanguage`, `languageName` in `shared/i18n.ts` (no imports, no DOM at
  load: the server imports this file too); change `export const ES: Dict = {` to `const ES: Dict = {` and add
  `export default ES;` at the end of `shared/i18n-es.ts`; update the two `.ES` uses (`web/src/lib/lang.ts:64`,
  `public/admin.html:1646`). Update the header comment in `shared/i18n.ts` (lines 15, 26: dictionaries are
  `shared/i18n-<code>.ts`, listed in `LANGUAGES`).

- [ ] **Step 4: Run them to see them pass**

  Run: `node --test test/i18n.test.ts`
  Expected: PASS, all tests, including the four existing ones. If the placeholder test finds a real mismatch in
  Spanish, fix the Spanish entry (it's a bug a family would see) and say so in the commit.

- [ ] **Step 5: Typecheck and commit**

  Run: `npm run typecheck` — Expected: no errors.

```bash
git add shared/i18n.ts shared/i18n-es.ts test/i18n.test.ts web/src/lib/lang.ts public/admin.html
git commit -m "1.5.0: one list of languages, and a test of every dictionary"
```

### Task 2: The server reads the list

**Files:**
- Modify: `server/config.ts:97`
- Modify: `server/settings.ts:113`
- Modify: `server/favorites.ts:56, 188, 647` (the `LANGS` const goes)
- Modify: `server/pages.ts:443-458` (the `/i18n-es.js` route)
- Test: `test/smoke.test.ts` (a new test at the end; it already starts a board)

**Interfaces:**
- Consumes: `LANGUAGES`, `isLanguage` from `shared/i18n.ts` (Task 1).
- Produces: `GET /i18n-<code>.js` serves `shared/i18n-<code>.ts` with types stripped for every listed code except
  `en`; any other path of that shape is a 404 and reads no file. `boardLanguage` and `cfg.language` are `string`.

- [ ] **Step 1: Write the failing test** in `test/smoke.test.ts`:

```ts
test('languages: the list decides what a screen may pick and what the console can load', async () => {
  // as an admin client on the smoke board:
  // POST /api/lang {lang:'es'} -> 200; POST /api/lang {lang:'xx'} -> 400 { error: 'Pick a language' }
  // GET /i18n-es.js -> 200, text/javascript, body includes 'export default'
  // GET /i18n-xx.js -> 404; GET /i18n-en.js -> 404; GET /i18n-..%2Fconfig.js -> 404
  // POST /api/lang {lang:null} afterwards (leave the board as it was)
});
```

- [ ] **Step 2: Run it to see it fail**

  Run: `node --test --test-name-pattern=languages test/smoke.test.ts`
  Expected: FAIL on the `/i18n-es.js` body (still `export const ES`) or the `/i18n-xx.js` status.

- [ ] **Step 3: Implement.** `config.ts`: `language: isLanguage(env.LANGUAGE) ? env.LANGUAGE : 'en'`. `settings.ts`:
  `values: LANGUAGES.map(([c]) => c)`. `favorites.ts`: `isLanguage(v)` replaces `LANGS.includes(v)` (both routes),
  types `'en' | 'es'` become `string`, the kv comment on line 56 says "a code from LANGUAGES". `pages.ts`: keep
  `/i18n.js`; replace the `/i18n-es.js` entry with one route `/i18n-:code.js` that 404s unless
  `isLanguage(code) && code !== 'en'`, then reads `i18n-${code}.ts` (same strip-and-cache as now).

- [ ] **Step 4: Run it to see it pass, and the whole server suite**

  Run: `npm test`
  Expected: PASS, every file.

- [ ] **Step 5: Commit**

```bash
git add server/config.ts server/settings.ts server/favorites.ts server/pages.ts test/smoke.test.ts
git commit -m "1.5.0: the server takes its languages from the list"
```

### Task 3: The screens and the console read the list

**Files:**
- Modify: `web/src/lib/lang.ts:37-72` (the `Lang` type, `LANGUAGES` moves out, `remembered`, `startLanguage`)
- Modify: `web/src/pages/Settings.tsx:114, 1154`
- Modify: `public/admin.html:279` (⚙️ Board → Language), `:1232` (📺 Screens → each screen's), `:1642-1647`
- Test: `test/e2e/languages.spec.ts` (one assertion in `'the admin console in Spanish'`)

**Interfaces:**
- Consumes: `LANGUAGES`, `isLanguage`, `languageName` (Task 1); `GET /i18n-<code>.js` (Task 2).
- Produces: `web/src/lib/lang.ts` re-exports `LANGUAGES` (so `Settings.tsx`'s import still works) and keeps
  `type Lang = string`.

- [ ] **Step 1: Add the failing assertion** to `'the admin console in Spanish'`: with the board set to Spanish,
  `⚙️ Board`'s Language select (`#bfLang`) has the value `es` and an option for every entry of `LANGUAGES`
  (import it from `../../shared/i18n.ts`), and a screen's language select in 📺 Screens lists the same codes plus
  the board's own.

- [ ] **Step 2: Run it**

  Run: `CHROMIUM_PATH=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome npx playwright test languages --trace off`
  Expected: PASS already (the options are hard-coded today). It's the guard for Step 3, not a red test; note that.

- [ ] **Step 3: Implement.**
  - `lang.ts`: `remembered()` returns the stored code if `isLanguage` and not `'en'`, else `'en'`; `startLanguage`
    loads `(await import(\`../../../shared/i18n-${code}.ts\`)).default` for any non-English code, and `want` is
    `isLanguage(d?.lang) ? d.lang : 'en'`. Vite turns the variable import into one chunk per dictionary file.
  - `Settings.tsx:1154`: `The board’s (${languageName(lang.board)})`.
  - `admin.html`: the module script at the end imports `LANGUAGES` and `languageName` from `./i18n.js`, fills
    `#bfLang` (keeping `(default: English)` first) and then sets its value from the loaded settings again; it
    loads the dictionary with `import('./i18n-' + d.lang + '.js')` and `m.default` for any non-English
    `d.lang`. `langLine()` (a classic script) builds its options from `window.chalkLanguages`, which that module
    sets; until then it shows English only. Remove the hard-coded `<option value="es">`s.

- [ ] **Step 4: Run the language browser tests and the build**

  Run: `npm run build && CHROMIUM_PATH=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome npx playwright test languages --trace off`
  Expected: build OK (a `i18n-es-*.js` chunk in `web/dist/assets`), all language tests PASS.

- [ ] **Step 5: Commit**

```bash
git add web/src/lib/lang.ts web/src/pages/Settings.tsx public/admin.html test/e2e/languages.spec.ts
git commit -m "1.5.0: the screens and the console take their languages from the list"
```

### Task 4: The guide, the changelog, and a dry run

**Files:**
- Modify: `CONTRIBUTING.md` (a new `## Adding a language` section after `## The screens`)
- Modify: `CHANGELOG.md` (new top section `## 1.5.0 — not released yet`)
- Modify: `PLAN-1.5.0.md` (a Progress line for step 1)

- [ ] **Step 1: Dry run as a contributor.** Copy `shared/i18n-es.ts` to `shared/i18n-fr.ts`, keep only 3 entries
  translated to French, add `['fr', 'Français']` to `LANGUAGES`, and run `node --test test/i18n.test.ts`.
  Expected: PASS, with a diagnostic like `fr: 1,7xx of 1,7xx to translate, e.g. "…"`. Then
  `npm run build` and pick Français in ⚙️ Settings on a running board: those 3 entries show in French, the rest
  English. **Delete `i18n-fr.ts` and the list line**; nothing of the dry run is committed.

- [ ] **Step 2: Write the guide** — in plain words, 5 steps: copy `shared/i18n-es.ts` to `shared/i18n-<code>.ts`
  (the code: two letters, ISO 639-1); translate the text on the right of each line, never the left; keep
  `{0}` / `{#0}` and emoji where they are; add `['<code>', '<the name in that language>']` to `LANGUAGES` in
  `shared/i18n.ts`; run `node --test test/i18n.test.ts` to see what's left; open a pull request (a partial
  language is welcome). Mention that what the family writes is never translated.

- [ ] **Step 3: Changelog and plan.** `CHANGELOG.md`: "**Adding a language is easier**: one file and one line (see
  CONTRIBUTING.md), and a check lists the words still to translate. Nothing changes on your board." Add the
  Progress line to `PLAN-1.5.0.md`.

- [ ] **Step 4: All the checks**

  Run: `npm run typecheck && npm run lint && npm run format:check && npm test`
  Expected: all pass.

- [ ] **Step 5: Commit**

```bash
git add CONTRIBUTING.md CHANGELOG.md PLAN-1.5.0.md
git commit -m "1.5.0: how to add a language"
```
