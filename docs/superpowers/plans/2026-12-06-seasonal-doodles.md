# Seasonal Doodles Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** About 12 chalk doodles for each season in the existing season packs, and stamps that can be saved into
any pack, where they show first as "Yours".

**Architecture:** A new `clipart/seasons.py` draws the season doodles with `doodles.py`'s helpers; `doodles.py`
writes them into `clipart/doodles.json` (prefix `dd`) with the rest; `clipart/packs.json` lists them first in
each season pack. The stamps table gets a `pack` column; the save card picks it; a pack's view shows its
stamps above its pictures.

**Tech Stack:** Python 3 (drawing script), Node (TypeScript), Express 5, `node:sqlite`, React, `node:test`,
Playwright.

**Spec:** [docs/superpowers/specs/2026-12-06-seasonal-doodles-design.md](../specs/2026-12-06-seasonal-doodles-design.md)

## Global Constraints

- Doodles drawn in code in the 1.3.0 style (`Pic.line`: wobble, second lighter pass, soft fill), `dd-` names,
  CC0; never traced. Season packs: `winter`, `spring`, `summer`, `fall`; doodles first in `pictures`, one in
  `cover` (of 4). Doodles pack unchanged.
- `stamps.pack`: text or null; `POST /api/stamps` refuses a `pack` not in `packs.json`; `GET /api/stamps` gives
  `pack: null` for a pack no longer there.
- Ranks unchanged. Headers `Updated 2026-12-06` and a `1.5.0` row; English and Spanish; CHANGELOG; user guide.
- Commits by Joshua Miller with the `Co-Authored-By:` and `Claude-Session:` trailers.

## Review Focus

1. **A stamp saved into a pack that's later removed from `packs.json`** → shows in Your designs. Task 2 test.
2. **A made-up pack id posted** → 400, nothing saved. Task 2 test.
3. **A board from before this (stamps without the column)** → opens, its stamps in Your designs. Task 2 test
   (the column added on start, old rows null).
4. **Every new `dd-` name in packs.json is served** → the existing pictures test (every name checked). Task 1.
5. **Deleting a "Yours" stamp in a pack** → gone from the pack. Task 2 e2e.

---

### Task 1: The season doodles

**Files:** Create `clipart/seasons.py` (`PICTURES: dict[str, Callable]`, `TAGS: dict[str, str]`, 48 doodles:
the spec's sets, names like `winter-snowman`, `spring-umbrella`, `summer-ice-cream`, `fall-pumpkin`); Modify
`clipart/doodles.py` (`main()` adds `seasons.PICTURES`/`TAGS`), `clipart/doodles.json` (regenerated),
`clipart/packs.json` (each season pack: its doodles first, one cover swapped). Check: `npm test`
(test/pictures.test.ts checks every name) and a contact sheet of the 48 rendered for a look.

- [ ] Draw, generate (`python3 clipart/doodles.py`), look at the sheet, fix what doesn't read, list in packs.
- [ ] Run `node --test test/pictures.test.ts` → pass. Commit `"1.5.0: seasonal doodles in each season's pack"`.

### Task 2: Stamps saved into a pack

**Files:** Modify `server/art.ts` (column `pack TEXT` added if missing; `POST /api/stamps` body `pack?: string`;
`GET` returns `pack`), `server/packs.ts` (export `packIds(): Set<string>` if not there), `web/src/board/draw/Tools.tsx`
(save card: `<select>` *Where it goes*: "Your designs" then the packs from `api/clip/packs`), `Library.tsx`
(`MinePane({ pick, bg, pack })`: `pack` null → stamps with no pack; a pack id → its stamps, under "Yours",
nothing when none; PackView shows it first), `shared/i18n-es.ts`, docs, CHANGELOG, PLAN progress; Test
`test/smoke.test.ts` and `test/e2e/pictures.spec.ts` (or a new spec).

- [ ] **Tests.** Smoke: POST a stamp with `pack: 'winter'` → GET has it with `pack: 'winter'`; `pack: 'nope'` →
  400; one with no pack → `pack: null`; a row with `pack: 'gone'` put in the database directly → GET gives
  `pack: null`. e2e: select part of a drawing, ★ Save as stamp, Where it goes = Winter, save; ⭐ Pictures →
  Winter shows it under "Yours" first; Favorites → Your designs doesn't; ✕ deletes it from Winter.
- [ ] Run → fail. Implement. Run the specs, typecheck, lint, `npm test` → pass.
- [ ] Commit `"1.5.0: a stamp can be saved into any pack"`.
