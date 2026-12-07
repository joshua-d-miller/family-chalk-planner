# The month draws itself in: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** the first time a screen shows a new month, the grid's lines and the month's name write themselves on
in chalk (about 3 seconds), then the days fill in.

**Architecture:**
- An SVG layer over the slate traces the grid's lines, measured from the real `.week`/`.day` boxes, with
  stroke-dashoffset.
- While it plays, the slate carries the class `monthin`. That class hides the real grid's lines, reveals the
  title left to right with a clip-path, and fades the days' contents in.
- At the end the layer and the class go, and the real board is untouched.
- Whether to play is a pure decision in `web/src/lib/monthDrawsIn.ts`, using the last month this screen drew in
  (localStorage), the screen's switch and the board's default.

**Tech Stack:** React, CSS animations, node:test, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-06-month-draws-in-design.md`

## Global Constraints
- About 3 seconds in all. A tap skips it, and that tap opens nothing.
- Never:
  - with `prefers-reduced-motion: reduce`;
  - while editing or drawing (an editor sheet open, or Draw on);
  - while the screen is dark or on the slideshow (it waits for the wake);
  - on a week view or another page;
  - on `boardFit.low`.
- Once per screen per month. A screen that has never recorded a month records this one silently and doesn't
  play. That makes a brand-new board, and every e2e test, start quiet.
- The switch is per screen: on, off, or the board's default (`null`). The board's default is on for a new
  board and off for a board that updates to 1.5.0. It is decided once, the first time 1.5.0 starts: off if the
  `users` table has any row.
- The real grid never moves. The animation is a layer plus a class, both removed at the end.
- CONTRIBUTING:
  - headers;
  - a CHANGELOG line in plain words;
  - Spanish in `shared/i18n-es.ts`.

## Review Focus
- **A screen asleep through midnight:** it plays on the wake, not while dark, and not twice. Task 3 e2e:
  `waits while the screen is asleep`.
- **A screen on as the month turns:** nothing at midnight; it waits for the first tap or a wake. Task 2 unit
  test: `the month turning on a screen that's on`.
- **Paging to another month and back:** only the current month (`today.ym`) ever plays; looking at a past or
  future month doesn't use it up. Task 2 unit test.
- **A light board and a hand-drawn grid (`tv.grid === 'hand'`):** the traced lines use the board's line colour
  and the hand grid is hidden while it plays, so it never shows doubled. Task 3 e2e: `on a light board`.
- **localStorage unavailable (private browsing):** the month never plays, and nothing breaks. Task 2 unit test.

---

### Task 1: The switch and the board's default (server)

**Files:**
- Modify: `server/favorites.ts`: `screenSetting` gains an optional fourth argument
  `board?: () => unknown`. When it's given, `GET /api/<name>` answers `{ mine, board }`. The new
  `screenSetting('monthin', v => typeof v === 'boolean', 'Pick on or off', () => monthinDefault())`.
- Modify: `server/main.ts` (or favorites' setup deps): at start, if kv `monthinboard` is unset, set it to
  `'off'` if `SELECT 1 FROM users LIMIT 1` finds a row, else `'on'`. `monthinDefault()` returns
  `kv.get('monthinboard') !== 'off'`.
- Modify: `server/access/access.ts`: `/monthin` is a screen's own setting, allowed wherever `/backafter` is.
- Test: `test/monthin.test.ts` (a port of its own).

**Interfaces:**
- Produces:
  - `GET /api/monthin` answers `{ mine: boolean | null, board: boolean }`.
  - `POST /api/monthin { value: boolean | null }`.
  - `GET/POST /api/devices/monthin` (for the console).
  - The event `monthin`.

- [ ] **Step 1: Write failing tests:**
  - `a new board draws the month in by default`: a fresh data dir; a paired wall's
    `GET /api/monthin` → `{ mine: null, board: true }`.
  - `a board that updates keeps it off`: a data dir with a user and with kv `monthinboard` unset, started →
    `board: false`; a restart keeps it.
  - `each screen's own switch`: POST `{value:false}` → `mine: false`, and `{value:'x'}` → 400. The console's
    `/api/devices/monthin {id, value:true}` sets a wall's.
- [ ] **Step 2: Run** `node --test test/monthin.test.ts`. Expected: FAIL (404).
- [ ] **Step 3: Implement** as in Files.
- [ ] **Step 4: Run** it again. Expected: PASS; `npm test` green.
- [ ] **Step 5: Commit** "1.5.0: a switch for the month drawing itself in".

### Task 2: When it plays (pure)

**Files:**
- Create: `web/src/lib/monthDrawsIn.ts`.
- Test: `test/monthDrawsIn.test.ts`.

**Interfaces:**
- Consumes: `GET /api/monthin` (Task 1).
- Produces:
  - `export type Moment = { ym: string; today: string; last: string | null; on: boolean; awake: boolean; busy: boolean; still: boolean; nudged: boolean }`.
    - `ym`: the month shown.
    - `today`: `today.ym`.
    - `last`: this screen's last drawn-in month; `undefined` when storage fails is passed as `null` with
      `still: true`.
    - `on`: the switch, resolved as `mine ?? board`.
    - `awake`: not asleep or covered.
    - `busy`: editing or drawing.
    - `nudged`: a tap on this screen, or its wake from dark/dim/the slideshow, since the new month began.
    - `still`: reduced motion, low power, a week view, or no storage.
  - `export function decide(m: Moment): 'play' | 'remember' | 'wait' | 'ask'`.
    - `'ask'`: a new month is due, waiting for a nudge. The board shows a clear layer that takes the first tap
      (that tap opens nothing) and nudges.
    - `'remember'`: record `today` without playing.
    - `'wait'`: do nothing yet.
  - `export function useMonthDrawsIn(m: Omit<Moment, 'last' | 'on' | 'nudged'>): { playing: boolean; asking: boolean; nudge: () => void; done: () => void }`.
    - `nudge()` comes from the first tap's layer, and from the board when the screen wakes (asleep → awake).
    - Reads and writes localStorage `chalkMonthIn`.
    - `done()` records the month and ends it.
  - `export const useMonthIn = () => useLive<{ mine: boolean | null; board: boolean }>('api/monthin', ['monthin'])`.
  - `export const setMonthIn = (value: boolean | null) => post('api/monthin', { value })`.

- [ ] **Step 1: Write failing tests** (`decide`):
  - `last` null → `'remember'`.
  - `last === today` → `'wait'`.
  - `ym !== today` (paging) → `'wait'`.
  - New month, awake, not busy, on, not still, not nudged → `'ask'`; nudged → `'play'`.
  - Not awake → `'wait'`.
  - Busy → `'wait'`.
  - Off → `'remember'`.
  - Still → `'remember'`.
  - `the month turning on a screen that's on`: `last` = the previous month, `today` changes, not nudged →
    `'ask'` (never `'play'` until a tap or a wake).
- [ ] **Step 2: Run** `node --test test/monthDrawsIn.test.ts`. Expected: FAIL (no module).
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** it again. Expected: PASS.
- [ ] **Step 5: Commit** with Task 3 (the hook has no use alone).

### Task 3: The drawing itself (screens)

**Files:**
- Create: `web/src/board/MonthDrawsIn.tsx`:
  - `MonthDrawsIn({ color, onDone }: { color: string; onDone: () => void })`.
  - It measures `.slate .cal .week` and `.day` relative to `.slate` on mount.
  - It renders `<svg className="monthin">` with one `<path>` per line: the weekday line, then each row's top
    line, then the columns left to right. Each path has a small seeded wobble (`seeded` from
    `lib/chalk.ts`), `stroke={color}`, `pathLength="1"`, and an animation delay.
  - A transparent layer over it takes a tap (`onPointerDown` → `onDone`, `stopPropagation`).
  - `onDone` runs after 3000 ms.
- Modify: `web/src/board/Board.tsx`:
  - `useMonthDrawsIn({ ym: shown, today: today?.ym, awake: !asleep && !slides.on, busy: !!editing || drawing, still: reduced || boardFit.low || !!week })`.
  - While `asking`: a clear layer `.monthask` over the slate. Its pointerdown calls `nudge()`, and that tap
    opens nothing. The screen waking calls `nudge()`.
  - While `playing`: the slate gets class `monthin`, and `<MonthDrawsIn color={tv.lineC} onDone={done} />`.
  - On the 1st after the night: the good-morning card waits until `done()`.
- Modify: `web/src/board/board.css`:
  - `.slate.monthin .day, .week` borders transparent, and the hand grid hidden.
  - `.titlerow h1` clip-path `inset(0 100% 0 0)` → `inset(0)` over 1.2 s, from 0.8 s.
  - The days' children opacity 0 → 1 from 2.2 s.
  - `.monthin path` dashoffset 1 → 0.
- Test: `test/e2e/month-drawin.spec.ts`.
  - Seed with `addInitScript(() => localStorage.setItem('chalkMonthIn', <last month>))`.
  - Use `board.admin.post('/api/devices/monthin', …)` to switch.

- [ ] **Step 1: Write failing e2e tests:**
  - `a new month draws itself in on the first tap, then the board is just there`:
    - before any tap there's no `svg.monthin`; the first tap on the family screen starts it (and opens no day);
    - `svg.monthin path` count ≥ 10;
    - `.slate.monthin` present;
    - within 5 s neither is there;
    - `localStorage.chalkMonthIn === thisMonth().ym`;
    - a reload plays nothing;
    - `errors` empty.
  - `a tap skips it, and opens nothing`: a family screen. Tap to start it, tap again mid-way, then the layer is gone at once, no
    `#daySheet`/event sheet is open, and the next tap opens a day as usual.
  - `waits while the screen is asleep`: the wall at night (the slideshow test's night clock). Nothing while it's
    dark. A tap to wake it shows the calendar, and then it plays.
  - `not with reduce motion, and not when switched off`: `reducedMotion: 'reduce'` gives none, but records the
    month. The wall's switch off gives none.
  - `on a light board`: white theme. The path stroke is the board's line colour, not `#EDEAE0`, and the hand
    grid is hidden while it plays.
  - `a screen opening for the first time records the month quietly`: no seed, no layer, and the month is
    recorded.
- [ ] **Step 2: Run** `npm run build`, then the spec. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** the spec, then the whole e2e. Expected: PASS (the rest untouched: no test seeds a last
  month).
- [ ] **Step 5: Commit** "1.5.0: the month draws itself in".

### Task 4: The switches on the screens and in the console

**Files:**
- Modify: `web/src/pages/Settings.tsx` (This screen):
  - A row `✍️ The month draws itself in`;
  - options `This board’s usual (on|off)`, `On`, `Off`;
  - like the month arrows row, using `useMonthIn` / `setMonthIn`.
- Modify: `public/admin.html` (📺 Screens):
  - `pickLine(x, '✍️ The month draws itself in:', 'monthin', monthin[x.id], [['', 'The board’s usual'], ['true', 'On'], ['false', 'Off']])`;
  - loaded from `api/devices/monthin`, with booleans sent as booleans.
- Modify: `shared/i18n-es.ts`.
- Test: `test/e2e/month-drawin.spec.ts` (`its switch on the screen and in the console`).

- [ ] **Step 1: Write the failing e2e test:**
  - On the tablet, Settings: pick Off, and `GET /api/monthin` reads `mine: false`.
  - In the console: the wall's line set to On, and `/api/devices/monthin` reads `true`.
  - The Spanish console shows no English (`languages.spec.ts` stays green).
- [ ] **Step 2–4:** FAIL → implement → PASS.
- [ ] **Step 5: Commit** "1.5.0: the month drawing itself in, on each screen's settings".

### Task 5: Words and wrap-up

**Files:**
- `docs/user-guide.md`: a line under the wall and under ⚙️ Settings → This screen.
- `CHANGELOG.md`: "The month draws itself in…; on for new boards, off on a board that updates (turn it on in
  ⚙️ Settings → This screen or the console)".
- `PLAN-1.5.0.md`: Progress, step 8.
- `shared/i18n-es.ts`.

- [ ] **Step 1:** Write them, then run every check and the full e2e.
- [ ] **Step 2: Commit** "1.5.0: the month drawing itself in, in the guide", then push.
