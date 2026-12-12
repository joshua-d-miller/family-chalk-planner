# School Lunch Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A board shows each school day's lunch on its day, from a school's Nutrislice menu or from a monthly
Google Drive PDF (read with OCR), for any number of schools, with each screen choosing which menus it shows.

**Architecture:** A new server module `server/lunch/` keeps menus (in `kv`) and their days (a `lunch_days` table).
A PDF menu's picture comes out of the PDF without a PDF library (scanned menus are JPEGs inside), is redrawn by
`remade()`, kept in the media folder, and read once by tesseract.js; a layout reader assigns each word to the
day heading above it **by position**, never by reading order. Nutrislice menus are read weekly from the data its
own pages use. Screens fetch `/api/lunch/days?ym=` and show the menus that screen picked (a `screenSetting`).

**Tech Stack:** Node (TypeScript, type stripping), `node:sqlite`, Express 5, tesseract.js 7 +
`@tesseract.js-data/eng` (new dependencies), React + Vite, `node:test`, Playwright.

**Spec:** [the 1.5.0 plan](../../../ROADMAP-HISTORY.md#150-plan--try-it-first-keep-what-the-kids-make), step 2 "School lunch" and its Decisions.

## Global Constraints

- **Never show a guessed lunch.** A day is shown only when its heading was read and it has text; a menu that
  can't be read keeps its picture and shows nothing on the days.
- **Every outside fetch goes through `safeFetch`** (`server/address.ts`). A PDF link must be a Google Drive file
  link (`drive.google.com/file/d/<id>`, `open?id=<id>`, `uc?id=<id>`; id `/^[\w-]{20,100}$/`); the board builds
  the download address itself. A Nutrislice link must be `https://<district>.nutrislice.com/menu/<school>/<menu-type>`
  (each part `/^[a-z0-9-]{1,60}$/`). Anything else: 400 `That isn’t a Google Drive or Nutrislice menu link`.
- **Limits:** a PDF at most 25 MB and must start with `%PDF`; at most 8 menus; at most 12 months of days kept
  for each (older ones go); a picture is redrawn with `remade()` before it's kept.
- **Writes are editor-only** (the rank check in `server/access/access.ts`); the wall and kids' tablets only read.
- **Nothing changes after an update** until someone adds a menu.
- **Spanish:** every new word on a screen gets its entry in `shared/i18n-es.ts` (the languages browser test
  looks for English left on the pages).
- **Each changed code file:** header `Updated` 2026-12-05 and a `1.5.0` changelog row (`joshua` then `claude`);
  new files get a full header (CONTRIBUTING.md → Comments). `NOTICE` lists tesseract.js and the English data
  (Apache-2.0).
- **Tests reach no real service:** `LUNCH_DRIVE_HOST` and `LUNCH_NUTRISLICE_HOST` (read only when
  `NODE_ENV=test`, like `PHOTO_CK_HOST`) point the fetches at stand-ins.
- Commits are authored by Joshua Miller and end with the `Co-Authored-By:` and `Claude-Session:` trailers.
- Checks: `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`, and the browser tests with
  `CHROMIUM_PATH=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome ... --trace off`.

## Review Focus

1. **A heading OCR merged across two boxes** ("Monday, November 30 Tuesday, December |" as one line): two days,
   each with its own text. Test in Task 1 (`daysFromWords`, merged heading).
2. **The last row with decorations below it** ("Warm Up with a hot lunch!"): not part of the last days. Test in
   Task 1 (box height capped at the row spacing).
3. **A Drive link that isn't a PDF, too big, or not shared publicly** (Drive answers with a sign-in page): the
   menu says why in plain words and nothing is shown on the days. Test in Task 4.
4. **A month's menu pasted twice, or next month's pasted early**: the days are replaced for that month only, never
   another month's. Test in Task 4.
5. **A kid's tablet with no choice made**: shows the menus whose people include that kid, and none of the others.
   Test in Task 5.

---

### Task 1: The picture out of a PDF, and the layout reader

**Files:**
- Create: `server/lunch/pdf.ts`, `server/lunch/layout.ts`
- Test: `test/lunch.test.ts`

**Interfaces:**
- Produces:
  - `picturesInPdf(pdf: Buffer): Buffer[]` — the bytes of each `/DCTDecode` image stream, in order; `[]` for none.
  - `type OcrWord = { text: string; x0: number; y0: number; x1: number; y1: number; line: number }`
  - `type MenuDay = { date: string /* YYYY-MM-DD */; entrees: string[]; box: string[] }`
  - `daysFromWords(words: OcrWord[], near: string /* YYYY-MM-DD */): MenuDay[]` — sorted by date.

- [ ] **Step 1: Write the failing tests** in `test/lunch.test.ts`:
  - `picturesInPdf`: a PDF built in the test around a JPEG made with `remade(PNG, 'jpg')` from
    `test/sample-pictures.ts` returns exactly those JPEG bytes; a PDF with no image returns `[]`; random bytes
    return `[]` (never throws).
  - `daysFromWords`, from words laid out in the test (two columns 450 px wide, two rows 400 px apart):
    - each heading `Tuesday, December 1` gets the words below it in its own column; `entrees` are the lines
      between a line matching `/entr[eé]e|lunch/i` and the next matching `/sides|veggie|fruit/i`, with leading
      `1.`/`2.`/`|.`/`I.` removed and a line starting `(` joined to the one before;
    - **merged heading**: `Monday, November 30` and `Tuesday, December |` on one OCR line (same `line`) become two
      days, `2026-11-30` and `2026-12-01`;
    - `|`, `I`, `l` in a day number read as `1` (`December I5` → 15, `Il` → 11);
    - **decorations**: words 600 px below the last row are in no day;
    - the year comes from `near`: `near: '2026-12-05'` makes `November 30` 2026-11-30 and `January 4` 2027-01-04;
    - a heading with no words under it gives no day.

- [ ] **Step 2: Run them to see them fail** — `node --test test/lunch.test.ts` → FAIL (modules don't exist).

- [ ] **Step 3: Implement.** `pdf.ts`: scan for `/Filter /DCTDecode` objects, read `/Length` (direct number only)
  and slice `stream\r?\n` … `endstream`; anything malformed is skipped. `layout.ts`: find headings at word level
  (a weekday word, optional `.`/`,`, a month name, a day number) so a merged line still gives two headings; a
  heading's column is its own x-span widened to the gap between it and its neighbours; its box runs down to the
  next heading in that column, or at most the median spacing between heading rows; each word goes to the box
  containing its centre, and a box's lines are rebuilt from its words by `line`.

- [ ] **Step 4: Run them to see them pass** — `node --test test/lunch.test.ts` → PASS.

- [ ] **Step 5: Commit** — `git commit -m "1.5.0: school lunch: the picture out of a PDF, and reading a menu's layout"`

### Task 2: Reading a menu picture (OCR)

**Files:**
- Create: `server/lunch/ocr.ts`
- Modify: `package.json`, `package-lock.json` (`tesseract.js@7`, `@tesseract.js-data/eng@1`), `NOTICE`
- Test: `test/lunch.test.ts`

**Interfaces:**
- Consumes: `OcrWord`, `MenuDay`, `daysFromWords` (Task 1).
- Produces: `readMenu(picture: Buffer, near: string): Promise<MenuDay[]>` — one tesseract worker at a time
  (a second call waits), page segmentation `3`, the `4.0.0_best_int` English data from `node_modules` (never a
  download), words with their `line`; the worker is ended after each menu.

- [ ] **Step 1: Write the failing test** `'a menu picture is read into its days'`: draw a small menu with
  `svgAsPng` (`server/images.ts`): 2×2 boxes, each with a heading (`Tuesday, December 1`, …), `Today's Entree
  Choices`, `1. Walking Taco`, `2. Cheese Quesadilla`, `Featured Veggie & Fruit Sides`, `Apple Slices`; make it
  a JPEG with `remade(…, 'jpg')`; `readMenu(jpg, '2026-12-05')` gives 4 days whose `entrees` are
  `['Walking Taco', 'Cheese Quesadilla']` (allow a 60-second timeout).

- [ ] **Step 2: Run it to see it fail** — FAIL (`ocr.ts` doesn't exist).

- [ ] **Step 3: Implement** `ocr.ts`; add the dependencies (`npm i tesseract.js@7 @tesseract.js-data/eng@1`) and
  their `NOTICE` entries.

- [ ] **Step 4: Run it to see it pass**, then `npm audit --omit=dev --audit-level=high` → no high findings.

- [ ] **Step 5: Commit** — `"1.5.0: school lunch: reading a menu picture (tesseract.js)"`

### Task 3: Reading a Nutrislice menu

**Files:**
- Create: `server/lunch/nutrislice.ts`
- Test: `test/lunch.test.ts`

**Interfaces:**
- Produces:
  - `nutrisliceLink(link: string): { district: string; school: string; menu: string } | null`
  - `nutrisliceWeek(n: {district,school,menu}, monday: string, host?: string): string` — the address
    `https://<district>.api.nutrislice.com/menu/api/weeks/school/<school>/menu-type/<menu>/<yyyy>/<mm>/<dd>/`
    (`host` replaces the origin in tests).
  - `daysFromNutrislice(json: unknown): MenuDay[]` — per `days[]` with a `date`: `entrees` are the
    `menu_items[].food.name` under a section title matching `/entr[eé]e|main/i`, or all food names when the
    menu has no section titles; `box` is every food name; a day with no food gives no day; anything not shaped
    like that gives `[]`.

- [ ] **Step 1: Write the failing tests**: link parsing (good link, wrong host, path tricks like `..`, upper
  case, a query string kept out); the week address; `daysFromNutrislice` on a hand-made week (sections and no
  sections, an empty day, `null`, a string).
- [ ] **Step 2: Run them to see them fail.**
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run them to see them pass.**
- [ ] **Step 5: Commit** — `"1.5.0: school lunch: reading a Nutrislice menu"`

### Task 4: The lunch module: menus, links, days, the picture

**Files:**
- Create: `server/lunch/lunch.ts`
- Modify: `server/main.ts` (set it up beside `meals`), `server/migrations.ts` (the next database step:
  `lunch_days(menu TEXT, date TEXT, entrees TEXT, box TEXT, PRIMARY KEY(menu, date))`),
  `server/access/access.ts` (the routes' ranks: GET for any paired screen, POST editor-only)
- Test: `test/lunch.test.ts` (a board started as in `test/smoke.test.ts`, with stand-in Drive and Nutrislice
  servers on 127.0.0.1 and `LUNCH_DRIVE_HOST` / `LUNCH_NUTRISLICE_HOST`)

**Interfaces:**
- Consumes: Tasks 1–3; `safeFetch`, `remade`, the media folder (as `server/media.ts` keeps uploads), `kv`,
  `broadcast`.
- Produces (routes):
  - `GET /api/lunch` → `{ menus: Menu[] }`, `Menu = { id, name, color, people: string[], kind: 'pdf'|'nutrislice',
    link?: string, months: { ym, state: 'reading'|'ok'|'problem', problem?: string, picture?: string }[] }`
  - `POST /api/lunch` `{ menus: { id?, name, color, people, kind, link? }[] }` → saves the list (≤ 8; names ≤ 40;
    colors from the calendar `PALETTE`; people that exist); a removed menu's days and pictures go too.
  - `POST /api/lunch/pdf` `{ id, link }` → 202; downloads, finds the picture, keeps it, reads it, works out the
    month from its days, replaces that month's days, broadcasts `lunch`. Problems in plain words:
    `That link isn’t shared with “Anyone with the link”` (Drive answered with a page), `That file isn’t a PDF`,
    `That PDF has no picture of a menu in it`, `No days could be read in that menu` (the picture is still kept).
  - `GET /api/lunch/days?ym=YYYY-MM` → `{ days: { menu, date, entrees, box }[] }` for the month grid's dates.
  - `GET /api/lunch/picture/:menu/:ym` → the kept JPEG.
  - Nutrislice menus: the weeks of the month asked for are read (once a day at most each, the last good copy
    kept, a problem logged and shown in `months`).
  - A per-screen choice, `screenSetting('lunchshow', …)` in `server/favorites.ts`: `null` (the board's) or an
    array of ≤ 8 menu ids; the board's own default lives in kv `lunchshow` (all menus when unset).

- [ ] **Step 1: Write the failing tests**: add and save menus (limits, a bad color, an unknown person); a PDF link
  read end to end from the stand-in Drive (the Task 2 synthetic menu wrapped in a PDF) → `months[0].state ===
  'ok'` and `/api/lunch/days` has its days; **the same month pasted again** replaces only that month; **next
  month pasted** keeps this month's; a page instead of a PDF, a 26 MB file, a PDF without a picture → each
  problem message; a link to another host → 400; a Nutrislice week from the stand-in → its days; a wall can
  GET but not POST.
- [ ] **Step 2: Run them to see them fail.**
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run them, then `npm test`** → all pass.
- [ ] **Step 5: Commit** — `"1.5.0: school lunch on the board's server: menus, links, days and pictures"`

### Task 5: On the screens

**Files:**
- Create: `web/src/lib/lunch.ts` (`useLunchDays(ym)`, `useLunchShow()`), `web/src/pages/Lunch.tsx` (🍽️ Lunch)
- Modify: the month and week day cells (where holidays are drawn) to add the lunch line; `web/src/board/Alerts.tsx`
  (the day list: a lunch entry that opens its whole box); `web/src/pages/Settings.tsx` (a `🍽️ School lunch`
  section: the menus, their links, people and colors; 🏠 Every screen / 🖥️ This screen); `web/src/routes.ts`,
  `server/pages.ts` (`APP_PAGES` and a manifest for `lunch`); `public/admin.html` (📺 Screens: the wall's menus);
  the Notes column (the reminder); `shared/i18n-es.ts`
- Test: `test/e2e/lunch.spec.ts`

**Interfaces:**
- Consumes: the routes of Task 4; `kidOf` (`web/src/lib/who.ts`) for a kid's own menus.

- [ ] **Step 1: Write the failing browser tests**: an editor adds a PDF menu in ⚙️ Settings (stand-in Drive) and
  the day shows `🍽️ Walking Taco · Cheese Quesadilla`; tapping the day shows the whole box; 🍽️ Lunch shows the
  picture; a screen that unticks the menu shows none; a kid's tablet shows only its kid's school's menu; the
  wall's choice in the console → 📺 Screens; with the clock at the 27th and no next month, a family screen shows
  `🍽️ Add January’s lunch menu` and the wall doesn't; the same pages in Spanish have no English left.
- [ ] **Step 2: Run them to see them fail.**
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run them, then the whole browser suite** → all pass.
- [ ] **Step 5: Commit** — `"1.5.0: school lunch on the screens"`

### Task 6: Docs and changelog

**Files:** `docs/user-guide.md` (a School lunch section), `docs/calendars.md` (a menu published as a calendar link
works already), `CHANGELOG.md`, `PLAN-1.5.0.md` (Progress)

- [ ] **Step 1:** write them, in plain words, with how to share a Drive file ("Anyone with the link").
- [ ] **Step 2:** `npm run typecheck && npm run lint && npm run format:check && npm test` → all pass.
- [ ] **Step 3: Commit** — `"1.5.0: school lunch in the user guide"`
