# Kids' Stickers Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A kid's paper drawing, photographed on a tablet, becomes a chalk sticker kept in `data/kids-drawings.db`,
placed on a month where it draws itself in; kids make and look back at their own, a grown-up approves theirs.

**Architecture:** The tablet does all the image work (`web/src/lib/trace.ts`: straighten, two-layer threshold,
outline tracing to SVG path data) and sends only the sticker. `server/kids.ts` owns the second SQLite file, its
routes and the sticker's SVG (`/api/kids/<id>.svg`, placed like any picture). Backups gain the file beside the
calendar's. The screens gain 📷 From a drawing and a Kids' drawings pack in ⭐ Pictures, and on a kid's tablet
📷 Make a sticker and My stickers.

**Tech Stack:** Node 24 TypeScript (Express 5, `node:sqlite`), React/Vite, node:test, Playwright. No new
dependency.

**Spec:** `docs/superpowers/specs/2026-12-06-kids-stickers-design.md`

## Global Constraints

- The camera photo is never kept or sent: only `{name, kid_id, width, height, fill, lines}` leaves the device.
- Local only: no route or job sends a drawing anywhere; nothing outside `server/kids.ts` and `server/backup.ts`
  opens `kids-drawings.db`.
- On by default: setting `KIDS_STICKERS` (`'on'|'off'`, `''` = on). Off hides every way in; placed stickers still
  show; nothing is deleted.
- Statuses: `'kept' | 'waiting' | 'kid'` (just for them). A kid's tablet's are always `'waiting'`, and its kid.
- Approving (`kept` ↔ `kid`, `waiting` → either): a signed-in grown-up (rank ≥ editor) only.
- Deleting: a signed-in grown-up, or a kid's tablet its own kid's (asked twice, the second with buttons swapped);
  never the family screen. A grown-up's asks once: "Delete <name> for good? It can't be brought back, except
  from a backup".
- Path data: only `M L C Z` and numbers; at most 200 KB a sticker (fill + lines); at most 500 waiting.
- The board runs without the file (missing or unreadable): the pack is empty, placed ones are empty spots, 📷
  says "Stickers can't be kept right now".
- Headers, changelog rows, a CHANGELOG line, Spanish in `shared/i18n-es.ts`, per CONTRIBUTING.md; checks:
  `npm run typecheck`, `npx eslint .`, `npm run format:check`, `npm test`, the e2e suite.

## Review Focus

- A kid's tablet asking for another kid's sticker (list, SVG, delete) gets a 403, and its POST can't set status
  or kid → Task 1 test.
- A whole-board restore of an older backup leaves stickers made since → Task 2 test.
- A sticker set to *Just for them* or deleted while placed on a month draws nothing there, and the board shows no
  error → Task 5 e2e.
- A photo with no paper edge in it (a close-up) or a blank page: corners fall back to the photo's corners; a blank
  page gives a clear "No drawing found" instead of an empty sticker → Task 3 test.
- `KIDS_STICKERS` off: no 📷 anywhere, no My stickers, the pack hidden, the routes that make one answer 403 →
  Task 1 test and Task 6 e2e.

---

### Task 1: The drawings file and its routes (`server/kids.ts`)

**Files:**
- Create: `server/kids.ts`, `test/kids.test.ts`, `docs/kids-drawings.md`
- Modify: `server/main.ts` (setup, after `art.setup`), `server/access/access.ts` (the kid's-tablet allowances
  beside `/chores/check`), `server/art.ts:89` (`MEDIA_SRC` also takes `kids\/[a-z0-9]{12}(--[0-9a-f]{6})?\.svg`),
  `server/settings.ts` (`KIDS_STICKERS: { type: 'enum', values: ['on', 'off'] }`)

**Interfaces:**
- Produces: `setup({ app, dataDir, broadcast, kidOf, rankOf, setting }): { file: string; reopen(): void }`
  (`file` = `<dataDir>/kids-drawings.db`; `reopen` after a drawings restore).
- Routes (JSON unless noted):
  - `GET /api/kids/drawings` → `{ on: boolean, ok: boolean, drawings: Drawing[] }` where
    `Drawing = { id, name, kid_id, kid, made, status, width, height }` (no path data). Kid's tablet: its kid's, all
    statuses. Rank ≥ editor: all. Else: `kept` only.
  - `POST /api/kids/drawings` `{ name, kid_id?, width, height, fill, lines }` → `Drawing`. Kid's tablet: status
    `waiting`, `kid_id` its own; else `kept`. `kid` = that person's name from `people`, or null.
  - `POST /api/kids/drawings/:id/status` `{ status: 'kept' | 'kid' }` (editor).
  - `POST /api/kids/drawings/:id/name` `{ name }` (editor).
  - `DELETE /api/kids/drawings/:id` (editor, or the kid's tablet of its kid).
  - `GET /api/kids/:id.svg` and `/api/kids/:id--rrggbb.svg` → `image/svg+xml`: the fill paths in a `<g
    class="fill" opacity="0.55">`, the lines in `<g class="lines">`, each path `data-n` its draw-in order, fill
    `#EDEAE0` or the given colour. Kid's tablet: its kid's only. Others: `kept` only (a `kid`/`waiting` one is a
    404, so it draws nothing on a month). `Cache-Control: no-store`.
- Live event: `broadcast('kids', {})` on every change.
- Schema as the spec, plus `meta('version','1')`. ids: 12 of `[a-z0-9]`.

- [ ] **Step 1: Write the failing tests** in `test/kids.test.ts` (start a board as `test/lists.test.ts` does; two
  kids `k1` Theo, `k2` Nora; a tablet paired `kid:k1`):
  - `a grown-up's sticker is kept, a kid's tablet's waits, and only a grown-up decides`: editor POST →
    `status 'kept'`; tablet POST with `kid_id:'k2', status:'kept'` → `status 'waiting'`, `kid_id 'k1'`, `kid
    'Theo'`; family screen POST `/status` → 403; tablet `/status` → 403; editor `/status {status:'kid'}` → 200.
  - `a kid's tablet sees only its own, and the family only kept ones`: tablet list has only `kid_id 'k1'` (all
    statuses); family list only `kept`; tablet GET of Nora's SVG → 403/404; family GET of a `kid` one → 404.
  - `deleting: a grown-up or the kid's own tablet, never the family screen`: family DELETE → 403; tablet DELETE
    Nora's → 403; tablet DELETE its own → 200 and gone from the file.
  - `a sticker carries only path data, and not too much`: `fill: '<script>'` → 400; `fill` 201 KB → 400; the
    501st waiting → 400 with "too many waiting".
  - `the file stands on its own`: open `kids-drawings.db` with `DatabaseSync`, `meta.version === '1'`, a row has
    `kid 'Theo'`; delete the file while running → `GET /api/kids/drawings` → `{ ok: false, drawings: [] }`, no 500.
  - `KIDS_STICKERS off`: admin sets it `off` → list `{ on: false }`, POST → 403, a kept one's SVG still 200.
  - `placed on a month`: `POST /api/art/bulk` with `src: '/api/kids/<id>.svg'` → kept (MEDIA_SRC).
- [ ] **Step 2:** `node --test test/kids.test.ts` → FAIL (no routes).
- [ ] **Step 3:** Implement `server/kids.ts` (open lazily, create tables on first write; every route survives a
  missing file), the access allowances (kid's tablet: `GET /kids/drawings`, `POST /kids/drawings`,
  `DELETE /kids/drawings/:id`, its SVGs; ownership checked in the route as chores does), the setting,
  `MEDIA_SRC`. Write `docs/kids-drawings.md`: the file, the tables, the statuses, the path data's box, "read it
  with any SQLite tool".
- [ ] **Step 4:** `node --test test/kids.test.ts` → PASS; `npm test` → all pass.
- [ ] **Step 5: Commit** "1.5.0: kids' drawings kept in their own file".

### Task 2: Backups of the drawings

**Files:**
- Modify: `server/backup.ts`, `public/admin.html` (💾 Backup: the drawings' download and restore; ⚙️ Board:
  🖍️ Kids' stickers switch; a *Waiting* list with Put it on the board / Just for them / Delete), `server/main.ts`
- Test: `test/backup.test.ts`

**Interfaces:**
- Consumes: `kids.file`, `kids.reopen()` (Task 1).
- Produces: nightly `kids-drawings-YYYY-MM-DD.db` (14 kept, made only when the file exists);
  `GET /api/backup/drawings/download` (the file now, or `?copy=`); `POST /api/backup/drawings/restore` (raw body:
  a drawings `.db` or a whole-board `.tar` holding `kids-drawings.db`; checked: opens, `quick_check`, has
  `drawings` and `meta`, version ≤ 1; keeps `kids-drawings-before-restore-<date>-<time>[-n].db`; swapped in at
  once with `reopen()`, no restart). The whole-board tar gains `kids-drawings.db`; a whole-board restore ignores
  that entry.

- [ ] **Step 1: Failing tests:** `the drawings get their own nightly copy`; `a whole-board backup holds the
  drawings, and restoring it leaves the stickers made since` (make A, download tar, make B, restore tar →
  restarted, A and B both there); `the drawings restored on their own, from either file, and undone` (restore
  the tar's drawings → only A; undo with the before-restore copy → A and B); `a file that isn't the drawings is
  refused` (a chalkboard.db → 400 "That isn't a drawings backup").
- [ ] **Step 2:** `node --test test/backup.test.ts` → FAIL.
- [ ] **Step 3:** Implement; the console's parts in `public/admin.html` (the switch saved like `AUTO_UPDATE`).
- [ ] **Step 4:** `node --test test/backup.test.ts` → PASS.
- [ ] **Step 5: Commit** "1.5.0: the kids' drawings backed up and restored on their own".

### Task 3: Paper to sticker (`web/src/lib/trace.ts`)

**Files:**
- Create: `web/src/lib/trace.ts`, `test/trace.test.ts`

**Interfaces:**
- Produces (pure, no DOM; images as `{ width, height, data: Uint8ClampedArray }` RGBA):
  - `findCorners(img): [x, y][]` — the paper's four corners (TL, TR, BR, BL), or the image's own corners.
  - `straighten(img, corners, maxSide = 1200): Img` — perspective-warped to a rectangle.
  - `masks(img, { light: number, line: number }): { fill: Uint8Array; lines: Uint8Array }` — `light` (0–100,
    default 50): how dark a mark must be at all, against the paper's own local brightness (so shadows fade);
    `line` (0–100, default 50): how dark a mark must be to be a line. `fill` holds every mark; `lines` the darker.
  - `trace(mask, width, height): string` — SVG path data: outlines by marching squares, holes kept (for
    `fill-rule="evenodd"`), simplified (Ramer–Douglas–Peucker, 1 px), crumbs under 0.02 % of the area dropped,
    scaled into the 1000-unit box, each closed shape one `M…Z`, ordered top to bottom, left to right.
  - `toSticker(img, opts): { width, height, fill, lines } | null` — the above together; `null` for no marks.
- [ ] **Step 1: Failing tests** in `test/trace.test.ts` with drawn-in-code images: a black ring on white →
  `lines` one shape with a hole (two subpaths), `fill` the same; a yellow disc with a black line through it →
  `fill` covers the disc, `lines` only the line (the line survives the colour: the spec's "deliberate lines");
  a grey gradient shadow with no marks → `toSticker` null; a white page → null; a skewed paper quad on a dark
  table → `findCorners` within 3 % of it; no paper edge → the image's corners; output uses only `[MLCZ0-9 .-]`.
- [ ] **Step 2:** `node --test test/trace.test.ts` → FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** PASS; time a 1200×900 page in the test (< 1.5 s on CI).
- [ ] **Step 5: Commit** "1.5.0: a drawing on paper traced into a chalk sticker".

### Task 4: Making one (`web/src/board/draw/StickerMaker.tsx`)

**Files:**
- Create: `web/src/board/draw/StickerMaker.tsx`
- Modify: `web/src/board/draw/Library.tsx` (Home: a 📷 From a drawing button and a 🖍️ Kids' drawings pack, a
  *Waiting* section and badge for rank ≥ editor; hidden when `on` is false), `web/src/board/draw/draw.css`,
  `shared/i18n-es.ts`
- Test: `test/e2e/stickers.spec.ts`

**Interfaces:**
- Consumes: `toSticker`, `findCorners`, `straighten` (Task 3); the routes (Task 1).
- Produces: `StickerMaker({ kid, onDone, onClose }: { kid: string | null; onDone: (d: Drawing) => void; onClose:
  () => void })`. Steps: camera (`window.isSecureContext && navigator.mediaDevices` → live `getUserMedia({ video:
  { facingMode: 'environment' } })`, a shutter; else `<input type="file" accept="image/*"
  capture="environment">` with "Works best over HTTPS" linking `docs/install.md#5-https-and-a-nice-name-recommended`
  on the project site) → corners (four handles) → *Lighter / darker* and *Lines / fill* sliders with the preview on
  the board's colour → name ("<Kid>'s …" when `kid`) and, off a kid's tablet, *Whose* (the family's kids, or
  nobody) → **Keep it**. The stream is stopped and every canvas cleared on Keep, Close or unmount.
- In the pack, for rank ≥ editor only, each sticker has a ⋯ menu: Rename, Just for them / Put it on the board,
  Delete (asks once, showing the sticker, the spec's words). The family screen gets no menu.
- A kept sticker in the pack places as `{ k: 'g', src: '/api/kids/<id>.svg', still: same, w, h, mode: 'still' }`
  (96 across on its long side, like a picture).
- [ ] **Step 1: Failing e2e** (Playwright's fake camera: `--use-fake-device-for-media-stream
  --use-file-for-fake-video-capture=test/e2e/drawing.y4m`, a drawing made in code by the test; the board over
  plain http in tests, so also the file input with `setInputFiles` of a PNG):
  `a grown-up makes a sticker from a drawing and places it` (tablet signed in as editor: Pictures → 📷 → file →
  Keep it → in Kids' drawings → placed → the wall shows `img[src*="/api/kids/"]`, loaded);
  `the family screen's is kept straight away`; `a grown-up renames one, sets it Just for them (gone from the pack), and deletes one after one question`; `the family screen has no ⋯ menu`; `a waiting one shows to a grown-up with a badge, and Put it on the
  board moves it to the pack`; `the photo never leaves the tablet` (every request during making: none with an
  image body except the final JSON POST; no `/api/media` upload).
- [ ] **Step 2:** run → FAIL. **Step 3:** implement. **Step 4:** run → PASS.
- [ ] **Step 5: Commit** "1.5.0: 📷 a sticker from a drawing, in ⭐ Pictures".

### Task 5: On the board: chalk, light boards, draw-in, empty spots

**Files:**
- Modify: `web/src/board/Art.tsx` (`onBoard()`: `/api/kids/<id>.svg` gets `--rrggbb` on light boards, as doodles
  do; the draw-in), `server/kids.ts` (the coloured SVG)
- Test: `test/e2e/stickers.spec.ts`

**Interfaces:**
- Draw-in: a picture whose src is `/api/kids/…` and whose id this screen first sees from a live update (not in
  the month as first loaded) is shown inline (fetched SVG text, parsed with `DOMParser`, only `path`/`g` kept)
  with each `[data-n]` path revealed in order over 3 s (fill first, then lines), then swapped to the `<img>`.
  None with `prefers-reduced-motion` or `boardFit.low`.
- [ ] **Step 1: Failing e2e:** `a sticker reads on a light board` (white theme: src has `--`, no `#EDEAE0` in the
  SVG); `a new sticker draws itself in on the wall watching, and is just there after a reload` (wall open; tablet
  places → wall shows `.drawin` then the `<img>`; reload → no `.drawin`); `one set to Just for them, or deleted,
  leaves an empty spot` (no broken-image icon: the `<img>` hidden on error; `w.errors` empty).
- [ ] **Step 2–4:** FAIL → implement → PASS.
- [ ] **Step 5: Commit** "1.5.0: a sticker draws itself in on the board".

### Task 6: A kid's tablet: 📷 Make a sticker and My stickers

**Files:**
- Create: `web/src/pages/MyStickers.tsx`
- Modify: `web/src/pages/Chores.tsx` (on a kid's tablet: 📷 Make a sticker and 🖍️ My stickers buttons, when
  `on`), `web/src/routes.ts` / `web/src/App.tsx` (`/stickers`, a kid's tablet only), `shared/i18n-es.ts`
- Test: `test/e2e/stickers.spec.ts`

**Interfaces:**
- Consumes: `StickerMaker` with `kid` = the tablet's kid's name; `GET /api/kids/drawings`; `DELETE`.
- `MyStickers`: their stickers, newest first, big thumbnails, name and date; waiting ones marked *Waiting for a
  grown-up*; delete: "Delete your <name>?" [Keep it] [Delete] → "Are you really sure? It'll be gone for good"
  [Delete it for good] [No, keep it] (the order swapped).
- [ ] **Step 1: Failing e2e:** `a kid makes a sticker: it waits, and shows in My stickers` (`as('kid:k1')`);
  `a kid sees only their own`; `a kid deletes one only after saying yes twice` (first Delete then Keep → still
  there; Delete twice → gone); `with Kids' stickers off, a kid's tablet shows neither button`.
- [ ] **Step 2–4:** FAIL → implement → PASS.
- [ ] **Step 5: Commit** "1.5.0: a kid makes stickers and looks back at theirs".

### Task 7: Words and wrap-up

**Files:** `docs/user-guide.md` (⭐ Pictures → 📷 From a drawing; a kid's tablet; the admin's switch and
backup), `CHANGELOG.md`, `PLAN-1.5.0.md` (Progress, step 7), `shared/i18n-es.ts` (`test/i18n.test.ts` passes).

- [ ] **Step 1:** Write them; run every check and the full e2e.
- [ ] **Step 2: Commit** "1.5.0: kids' stickers in the guide", push.
