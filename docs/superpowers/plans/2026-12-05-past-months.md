# From Past Months Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A 🗂️ From past months popup in ✏️ Draw: an earlier month's calendar and art, with a list of its
pieces; pick in either, then place them on this month like a stamp.

**Architecture:** The server lists the months that have art (`GET /api/art/months`). The screen splits a
month's items into pieces (`web/src/board/draw/pieces.ts`, pure), shows the popup
(`web/src/board/draw/PastMonths.tsx`) with the board's own `<Month>` and `<Art>`, and hands the picked items
to the existing placing step (`setPlacing({ st, k })`, as ⭐ Pictures does).

**Tech Stack:** Node (TypeScript, type stripping), Express 5, `node:sqlite`, React, `node:test`, Playwright.

**Spec:** [docs/superpowers/specs/2026-12-05-past-months-design.md](../specs/2026-12-05-past-months-design.md)

## Global Constraints

- Only month art (`YYYY-MM` keys), never a week's (`YYYY-MM-DD`). The old month is never changed.
- Order: last year's same month first, then the rest newest first; not the month being decorated.
- A piece: the items sharing a `g`; each other item with a `k` (a word `k:'t'`, a picture); all loose lines
  (no `g`, no `k`) as one piece "✏️ N lines".
- Headers: `Updated 2026-12-05` and a `1.5.0` row (`joshua`, `claude`); new files get a full header. A
  `CHANGELOG.md` line in plain words; Spanish in `shared/i18n-es.ts`.
- Commits by Joshua Miller with the `Co-Authored-By:` and `Claude-Session:` trailers.

## Review Focus

1. **No art in any other month** → the button says so in the popup ("No earlier months have art yet"), no
   error. Test in Task 2.
2. **A month whose calendar can't be read** (`api/month` fails) → the art still shows over a plain slate.
   Test in Task 2 (route the month request to a 500).
3. **Nothing picked** → Place them is disabled. Test in Task 2.
4. **Picking in the preview and in the list agree** (a tap picks a whole picture; its list entry is ticked).
   Test in Task 2.
5. **The week view** → no button there (its art is another size). Test in Task 2.

---

### Task 1: The months with art, and pieces

**Files:** Modify `server/art.ts` (route + header); Create `web/src/board/draw/pieces.ts`;
Test `test/smoke.test.ts` (route), `test/pieces.test.ts` (new)

**Interfaces — Produces:**
- `GET /api/art/months` → `{ months: { ym: string; n: number }[] }`, every month with art, n = its pieces
  (counted as in Global Constraints, in SQL with `json_extract`). View rank (a GET).
- `piecesOf(items: ArtItem[]): Piece[]` with
  `type Piece = { key: string; label: string; items: ArtItem[] }`; keys `'g:<g>'`, `'id:<id>'`, `'lines'`;
  labels `'🖼️ Picture'` (a group or picture), `'🔤 <first 20 letters of the words>'`, `'✏️ {0} lines'`
  (a pattern: the number filled in). Order: as first drawn.
- `pastOrder(months: { ym: string }[], now: string): string[]` — the order above, without `now`.

- [ ] **Step 1: Tests** — smoke: after two strokes and a grouped pair in `2025-10`, a word in `2025-09`, and
  art under a week day `2025-10-06`, `/api/art/months` has `{ym:'2025-10', n:2}` and `{ym:'2025-09', n:1}`
  and no `2025-10-06`. pieces.test: piecesOf splits a group, a word, a picture and three loose lines into 4
  pieces in drawing order; pastOrder(['2025-09','2025-10','2026-11','2024-10'], '2026-10') →
  `['2025-10','2026-11','2025-09','2024-10']`.
- [ ] **Step 2: Run** `node --test test/pieces.test.ts test/smoke.test.ts` → fail.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** → pass.
- [ ] **Step 5: Commit** — `"1.5.0: from past months: the months with art, and their pieces"`

### Task 2: The popup

**Files:** Create `web/src/board/draw/PastMonths.tsx`; Modify `web/src/board/draw/Tools.tsx` (an
`onPast?: () => void` prop: a 🗂️ button `#pastBtn` beside Pictures, only when given),
`web/src/board/Board.tsx` (`Editing` gains `{ k: 'past' }`; `onPast` only in the month view; the sheet opens
with `shown`, and its pick goes to `setPlacing({ st: { name, items }, k })` as the library's does),
`web/src/board/draw/draw.css`, `shared/i18n-es.ts`, `CHANGELOG.md`, `docs/user-guide.md` (Draw), `PLAN-1.5.0.md`
(Progress); Test `test/e2e/past-months.spec.ts`

**Interfaces — Consumes:** Task 1's route, `piecesOf`, `pastOrder`; `Sheet`, `Thumb`, `Month`, `Art`,
`hits`/`inRect`/`unionBox` (`web/src/board/geom.ts`).

- [ ] **Step 1: Test** — with art in last year's same month (a group of 2 lines, a word, 3 loose lines, put
  in with `board.admin.post('/api/art/bulk', ...)`) and in another month: a tablet in Draw taps `#pastBtn`;
  the popup (`#pastSheet`) shows last year's month name first; the list has 3 entries; Place them is
  disabled; tapping the group in the preview ticks its entry and shows "1 picked"; Place them, tap the board →
  2 new items on this month, both with the same `g`, and last year's month still has its art. The week view
  has no `#pastBtn`. Review Focus 1 and 2 as their own small tests.
- [ ] **Step 2: Run** → fail.
- [ ] **Step 3: Implement** — the preview: the month at 1252×642 scaled to the popup's width; a pointer down
  and up within 8 px is a tap (the top piece under it, via `hits`, toggles its piece), a drag draws a box and
  picks every piece with an item `inRect`. Picked items get an outline (`unionBox` of each picked piece).
- [ ] **Step 4: Run** the spec, the languages spec, `npm run typecheck`, `npm test`.
- [ ] **Step 5: Commit** — `"1.5.0: from past months in Draw"`
