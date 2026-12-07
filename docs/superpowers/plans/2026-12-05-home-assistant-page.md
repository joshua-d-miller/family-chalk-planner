# Home Assistant Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A 🏠 Home Assistant page: a Home Assistant dashboard framed full screen, tabs for the family's other
dashboards, and the board's security rules allowing only the address the admin gave.

**Architecture:** `shared/hapage.ts` checks the settings and builds the frame's address; `server/hapage.ts` keeps `{ url, dashboards }` in kv (`hapage`) and gives the origin; `server/access/access.ts` adds that origin to the app pages' `frame-src`. The screen gets a page
(`web/src/pages/HomeAssistant.tsx`), a ⚙️ Settings card (admins), and a longer quiet wait on this page in
`useSwipePages`.

**Tech Stack:** Node (TypeScript, type stripping), Express 5, `node:sqlite`, React, `node:test`, Playwright.

**Spec:** [docs/superpowers/specs/2026-12-05-home-assistant-page-design.md](../specs/2026-12-05-home-assistant-page-design.md)

## Global Constraints

- Address: `http(s)://host[:port]` only (no path, query, user or `#`); stored as its origin. Empty → page off.
- Up to 8 dashboards; name 1–40 letters; path starts with `/`, no `//`, no `#`, no `\`, at most 200 letters;
  its own `?query` kept.
- `kiosk` added to the query unless it has `kiosk`, `hide_header` or `hide_sidebar`.
- Read by any signed-in screen (view rank); changed by admins only.
- CSP: app pages get `frame-src 'self' <origin>` only when an address is set.
- Quiet wait on this page: `max(screen's minutes, 10)` from the first tap into the frame; 0 stays.
- Headers: `Updated 2026-12-05` and a `1.5.0` row (`joshua`, `claude`); new files get a full header.
  `CHANGELOG.md` line in plain words; Spanish in `shared/i18n-es.ts`.
- Commits by Joshua Miller with the `Co-Authored-By:` and `Claude-Session:` trailers.

## Review Focus

1. **An address with a path or a `javascript:`/`data:` scheme** → refused (400), nothing saved. Task 1 test.
2. **A dashboard path that is a whole address (`//evil.example`, `https://…`)** → refused. Task 1 test.
3. **A family-rank screen posting the settings** → 403. Task 1 test.
4. **No address set** → no `frame-src` other than `'self'`; the page is hidden from the menu. Tasks 1 and 2.
5. **One dashboard** → no tabs row. Task 2 test.

---

### Task 1: The settings, the route and the security rules

**Files:** Create `shared/hapage.ts` (`HaPage`, `cleanHaPage`, `haFrame`: pure, the screen uses them too) and
`server/hapage.ts` (the route, `haOrigin`); Modify `server/main.ts` (setup), `server/access/access.ts` (rank check
for `POST /api/hapage`: admin; CSP `frame-src`), `server/pages.ts` (`home-assistant` in `Kind`,
`APP_PAGES`, manifests), APP_PATHS in access.ts; Test `test/hapage.test.ts` (pure) and `test/smoke.test.ts`
(route, CSP, rank).

**Interfaces — Produces:**
- `type HaPage = { url: string; dashboards: { name: string; path: string }[] }`
- `cleanHaPage(raw: unknown): HaPage | string` (the error words on a refusal; `{url:'', dashboards:[]}` is off)
- `haFrame(page: HaPage, path: string): string` — `<url><path>` with `kiosk` added as above
- `setup({ app, kv, broadcast })`: `GET /api/hapage` → `HaPage`; `POST /api/hapage` (body `HaPage`) → saves,
  broadcasts `hapage`, answers the saved page
- `haOrigin(kv: Kv): string | null` for the CSP

- [ ] **Step 1: Tests.** hapage.test: `cleanHaPage` keeps `{url:'http://ha.local:8123/', dashboards:[{name:'House',path:'/lovelace/0'}]}`
  as url `http://ha.local:8123`; refuses `javascript:alert(1)`, `http://ha.local/x`, `http://u:p@ha.local`,
  9 dashboards, a 41-letter name, paths `lovelace`, `//evil.example`, `/a#b`; `haFrame` gives
  `…/lovelace/0?kiosk`, `…/d?x=1&kiosk`, and leaves `…/d?hide_header` alone. Smoke: a family screen's POST →
  403; admin POST then GET round-trips; `/home-assistant` answers 200 with `frame-src 'self' http://ha.local:8123`
  in its CSP; after clearing, no `ha.local` in the CSP.
- [ ] **Step 2: Run** `node --test test/hapage.test.ts test/smoke.test.ts` → fail.
- [ ] **Step 3: Implement.** Parse with `new URL`; origin must equal the input minus a trailing `/`.
- [ ] **Step 4: Run** → pass. **Step 5: Commit** `"1.5.0: the Home Assistant page: its settings and the security rules"`.

### Task 2: The page, the card and the quiet wait

**Files:** Create `web/src/pages/HomeAssistant.tsx` (`useHaPage()` beside it, from `useLive('api/hapage', ['hapage'])`);
Modify
`web/src/routes.ts` (`{ id: 'home-assistant', title: 'Home Assistant', icon: '🏠', href: 'home-assistant', need: RANK.view, group: 'pages' }`),
`web/src/lib/albums.ts` (`useHiddenPages`: hidden until an address and a dashboard), `web/src/App.tsx`
(`LATER`), `web/src/lib/swipePages.ts` (wait `max(mins,10)` on `home-assistant`; a window `blur` with the
frame focused restarts the wait), `web/src/pages/Settings.tsx` (🏠 card, `isAdmin`; https/http warning),
CSS, `shared/i18n-es.ts`, `docs/user-guide.md`, `CHANGELOG.md`, `PLAN-1.5.0.md`; Test
`test/e2e/home-assistant.spec.ts`.

- [ ] **Step 1: Test** — with the board's own `/health` standing in for Home Assistant (url = the board's
  origin): admin fills the card with two dashboards and saves; the menu shows 🏠 Home Assistant; the page
  has `iframe` with `src` ending `/lovelace/0?kiosk` and two tabs; tapping the second changes `src`; a reload
  keeps the second. With one dashboard: no tabs. A family screen's Settings has no 🏠 card.
- [ ] **Step 2: Run** → fail. **Step 3: Implement.** **Step 4: Run** the spec, typecheck, lint, `npm test`.
- [ ] **Step 5: Commit** `"1.5.0: the Home Assistant page"`.
