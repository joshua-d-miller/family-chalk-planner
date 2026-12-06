# Wake on Motion Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Each screen can turn its display off when nobody's been around for a chosen number of minutes (any time,
except overnight, or only overnight), and wakes when motion is seen (Fully Kiosk, a Home Assistant motion sensor,
or the screen's own camera) or touched; motion also wakes a screen in its overnight mode.

**Architecture:** Two new per-screen settings on the server: `idleoff` (a `screenSetting`, family may set its own)
and `motion` (admin-only, its own module like screenpower.ts). The server watches chosen Home Assistant sensors
over one kept websocket, turns a really-off screen's power back on itself, and sends a live `motion` event with
the screen's id. On the screen, a pure `idleNow()` decides "off now", a `useMotion()` hook gathers motion from
the screen's source, and Board.tsx shows a black `.offCover.idle` (calling `letScreenSleep` only when something
can turn it back on).

**Tech Stack:** Node TS, Express 5, node:sqlite kv, React/Vite, node:test, Playwright.

**Spec:** docs/superpowers/specs/2026-12-06-wake-on-motion-design.md

## Global Constraints
- `idleoff` value: `{ after: 5|15|30|60, when: 'any'|'day'|'night' }`, null = Never (the default).
- `motion` value: `{ from: 'fully' } | { from: 'camera' } | { from: 'ha', entity: 'binary_sensor.<id>' }`, null = none
  (touch only). Set through `/api/devices/motion` only (admins). `ha` only when the board is the Home Assistant app.
- Touch always counts as motion. Editing, drawing or an open sheet/day view never goes idle (`busy`).
- A real off (`letScreenSleep(true, …)`) only when something can turn it on again: `from === 'fully'` in Fully
  Kiosk (`window.fully`), or `from === 'ha'` with 📴 Screen off set up for that screen. Otherwise the black cover.
- A wake at night (tap or motion) shows the calendar for `after` minutes when idleoff is set, 5 minutes when not.
- "Only overnight" (`night`) uses the board's 🌙 Overnight hours (`nightNow`), whatever the overnight mode is; with
  no overnight hours set it never turns off, and Settings / the console say "Set the overnight hours first".
- No camera frame leaves the page; nothing is stored. Camera only while `from === 'camera'` and the page is visible.
- Every outside call through the existing Home Assistant helper (Supervisor proxy, app token); no new hosts.
- File headers: `Updated 2026-12-06` and a 1.5.0 changelog row (joshua, then claude); new files get the full
  header. A CHANGELOG.md line in plain words. Spanish for every new string in shared/i18n-es.ts (aria "X on {0}"
  patterns too). Fully event names (`onMotion`, `screenOn`) are unverified: docs/kiosk.md says so.

## Review Focus
- A Home Assistant sensor that flaps on/off every second: the server relays at most one `motion` per screen per
  10 s, and the screen only restarts its minutes (no off/on flicker). Test in Task 2.
- The Home Assistant websocket drops (HA restart): the watcher reconnects after 30 s and subscribes again. Test in
  Task 2 (mock closes the socket; a motion after reconnect still arrives).
- A touch on the idle cover wakes only: it opens no day, and the next tap works as usual. Test in Task 3.
- "Only overnight" with no overnight hours set never turns the screen off. Test in Task 1 (`idleNow`).
- A motion event for another screen doesn't wake this one. The server sends the id (Task 2 asserts it); the
  screen's filter (`d.id === who.device.id`) has no e2e without Home Assistant: the reviewer checks it by reading.

---

### Task 1: The "When nobody's around" setting and its decision

**Files:**
- Create: `web/src/lib/idleOff.ts`
- Modify: `server/favorites.ts` (beside `monthin`), `server/access/access.ts` (FAMILY_POSTS)
- Test: `test/idleOff.test.ts` (unit), `test/idleoff-setting.test.ts` (server, PORT 3967)

**Interfaces:**
- Produces (idleOff.ts):
  - `export type IdleOff = { after: 5 | 15 | 30 | 60; when: 'any' | 'day' | 'night' }`
  - `export const IDLE_AFTER = [5, 15, 30, 60] as const`
  - `export function idleNow(s: { set: IdleOff | null; night: boolean; hours: boolean; last: number; now: number; busy: boolean }): boolean`
    — true: the display should be off now. `night`: in the overnight hours now; `hours`: overnight hours are set.
  - `export function wakeMinutes(set: IdleOff | null): number` — `set ? set.after : 5`
  - `export const useIdleOff = () => useLive<{ mine: IdleOff | null }>('api/idleoff', ['idleoff'])`
  - `export async function setIdleOff(v: IdleOff | null): Promise<void>` (post, then `tellThisScreen('idleoff')`)
- Server: `GET/POST /api/idleoff`, `GET/POST /api/devices/idleoff` via `screenSetting`.

- [ ] **Step 1: Write the failing unit tests** in `test/idleOff.test.ts`:
```ts
const M = 60e3, base = { night: false, hours: true, last: 0, busy: false };
test('never set: never off', () => assert.equal(idleNow({ ...base, set: null, now: 999 * M }), false));
test('any: off after the minutes, not before', () => {
  const set = { after: 15, when: 'any' } as const;
  assert.equal(idleNow({ ...base, set, now: 15 * M - 1 }), false);
  assert.equal(idleNow({ ...base, set, now: 15 * M }), true);
  assert.equal(idleNow({ ...base, set, night: true, now: 15 * M }), true);
});
test('busy never goes off', () => assert.equal(idleNow({ ...base, busy: true, set: { after: 5, when: 'any' }, now: 60 * M }), false));
test('day: not in the overnight hours', () => {
  const set = { after: 5, when: 'day' } as const;
  assert.equal(idleNow({ ...base, set, night: true, now: 60 * M }), false);
  assert.equal(idleNow({ ...base, set, night: false, now: 60 * M }), true);
});
test('night: only in the overnight hours, and never with none set', () => {
  const set = { after: 5, when: 'night' } as const;
  assert.equal(idleNow({ ...base, set, night: false, now: 60 * M }), false);
  assert.equal(idleNow({ ...base, set, night: true, now: 60 * M }), true);
  assert.equal(idleNow({ ...base, set, night: true, hours: false, now: 60 * M }), false);
});
test('wakeMinutes', () => { assert.equal(wakeMinutes(null), 5); assert.equal(wakeMinutes({ after: 30, when: 'any' }), 30); });
```
- [ ] **Step 2: Run** `node --test test/idleOff.test.ts` — Expected: FAIL (module not found).
- [ ] **Step 3: Implement `web/src/lib/idleOff.ts`** (pure functions plus the two hooks above).
- [ ] **Step 4: Write the failing server test** `test/idleoff-setting.test.ts` (pattern: test/monthin.test.ts, pairWall):
  a family screen posts `{ after: 15, when: 'any' }` → `{ mine: {after:15,when:'any'} }`; posts `{ after: 7, when: 'any' }`,
  `{ after: 5, when: 'x' }`, `{ after: 5 }`, `'on'` → 400 `Pick the minutes and when`; a wall's own POST → 403; the
  admin's `POST /api/devices/idleoff { id, value }` sets the wall's, and `GET /api/devices/idleoff` lists it under
  `screens[id]`; `value: null` clears it.
- [ ] **Step 5: Run** `node --test test/idleoff-setting.test.ts` — Expected: FAIL (404).
- [ ] **Step 6: Implement** `screenSetting('idleoff', v => valid shape, 'Pick the minutes and when')` in
  server/favorites.ts and `'/idleoff'` in FAMILY_POSTS.
- [ ] **Step 7: Run** both tests — Expected: PASS. `npm run typecheck` clean.
- [ ] **Step 8: Commit** `When nobody's around: the setting, and when a screen goes off`.

### Task 2: Where motion comes from, and Home Assistant's motion relayed

**Files:**
- Create: `server/motion.ts`
- Modify: `server/homeassistant.ts` (a kept subscription), `server/screenpower.ts` (export a way to turn a
  screen on now), `server/main.ts` (wire it), `test/mock-homeassistant.ts` (a motion sensor, `subscribe_trigger`)
- Test: `test/motion.test.ts` (PORT 3968, mock HA 5968)

**Interfaces:**
- homeassistant.ts: `watchOn(entities: string[], on: (entity: string) => void): () => void` — one kept websocket,
  `{ type: 'subscribe_trigger', trigger: { platform: 'state', entity_id: entities, to: 'on' } }`; each event's
  `event.variables.trigger.entity_id` → `on(entity)`. On close or error: reconnect after 30 s (`RECONNECT_MS`,
  overridable by env `HA_RECONNECT_MS` for the test). The returned function stops it for good.
  Also `binarySensors(): Promise<{ id: string; name: string }[]>` (from `/states`, `binary_sensor.` only, sorted).
- screenpower.ts `setup` returns `{ wakeNow(id: string): Promise<void> }`: if that screen has a pending wake
  (`screenwake`, i.e. it's off), turn it on now through `inTurn` and clear the wake; else nothing.
- motion.ts:
  - `export type Motion = { from: 'fully' } | { from: 'camera' } | { from: 'ha'; entity: string }`
  - `export function cleanMotion(raw: unknown, haApp: boolean): Motion | null | string` — errors:
    `'Pick where motion comes from'`, `'Home Assistant motion needs the board to be the Home Assistant app'`,
    `'Pick a motion sensor (binary_sensor.…)'` (entity must match `/^binary_sensor\.[a-z0-9_]{1,80}$/`).
  - `export function setup({ app, kv, ha, deviceOf, broadcast, wakeNow }): void` with routes:
    `GET /api/motion` (a paired screen: `{ mine: Motion | null, power: boolean }`, power = 📴 Screen off set up),
    `GET /api/devices/motion` (`{ screens, ha: boolean, sensors: {id,name}[] }`, sensors [] without HA),
    `POST /api/devices/motion` (`{ id, value }`). Kept in kv `motion`. (Re)subscribes `watchOn` with every chosen
    entity whenever the map changes. On an entity going on: for each screen with that entity, at most once per
    10 s: `await wakeNow(id)` (errors logged), then `broadcast('motion', { id })`.
  - `/api/devices/*` is already admin-only; `GET /api/motion` needs a paired screen (401 otherwise).

- [ ] **Step 1: Extend the mock**: a `binary_sensor.hall_motion` in `/api/states`; `subscribe_trigger` replies
  success and keeps the socket in a list; `start()` also returns `motion(entity: string)` (sends
  `{ id, type: 'event', event: { variables: { trigger: { entity_id, to_state: { state: 'on' } } } } }` to each kept
  socket) and `dropSockets()` (ends them all).
- [ ] **Step 2: Write the failing tests** in `test/motion.test.ts` (board with SUPERVISOR_TOKEN, HA_API_URL,
  HA_WS_URL, HA_RECONNECT_MS=300, as test/homeassistant.test.ts):
  - `cleanMotion`: `{from:'fully'}` ok; `{from:'ha',entity:'light.x'}` → the sensor error; `{from:'ha',...}` with
    haApp false → the app error; `{from:'x'}` → the pick error; null → null.
  - `GET /api/devices/motion` lists `sensors: [{ id: 'binary_sensor.hall_motion', name: … }]`, `ha: true`.
  - A paired wall reads `GET /api/motion` → `{ mine: null, power: false }`; after the admin sets
    `{from:'ha',entity:'binary_sensor.hall_motion'}`, `{ mine: {…}, power: false }`.
  - Relay: the wall listens on `/api/stream`; `mock.motion('binary_sensor.hall_motion')` → an `event: motion` with
    `{"id":"<wall id>"}` within 2 s; a second within 10 s → no second event.
  - Power: with 📴 Screen off `{how:'ha',entity:'switch.hall_screen'}` and the wall having posted
    `/api/screen/power {off:true}`, a motion → the mock's calls include `turn_on switch.hall_screen` before the event.
  - Reconnect: `mock.dropSockets()`, wait 1 s, `mock.motion(…)` (after the 10 s gap: use a second screen with its
    own sensor) → its event still arrives.
- [ ] **Step 3: Run** `node --test test/motion.test.ts` — Expected: FAIL.
- [ ] **Step 4: Implement** watchOn/binarySensors, wakeNow, motion.ts, and wire in main.ts
  (`const power = screenPower.setup(…)`; `motion.setup({ …, wakeNow: power.wakeNow })`).
- [ ] **Step 5: Run** `node --test test/motion.test.ts test/screenpower.test.ts test/homeassistant.test.ts` — PASS.
- [ ] **Step 6: Commit** `Wake on motion: where it comes from, and Home Assistant's sensors relayed`.

### Task 3: The screen goes off, and wakes

**Files:**
- Create: `web/src/lib/motion.ts`
- Modify: `web/src/board/Slideshow.tsx` (`useSlides`: wake minutes, `wake()`, `inHours`, `hasHours`),
  `web/src/board/Board.tsx`, `web/src/board/board.css` (`.offCover.idle`)
- Test: `test/motion-frames.test.ts` (unit), `test/e2e/wake-on-motion.spec.ts`

**Interfaces:**
- Consumes: Task 1 `idleNow`, `wakeMinutes`, `useIdleOff`; Task 2 `GET /api/motion`, live `motion` `{ id }`.
- Produces (motion.ts):
  - `export function changed(a: Uint8ClampedArray, b: Uint8ClampedArray, level = 24): number` — the fraction
    (0..1) of pixels whose grey differs by more than `level`; RGBA input, grey = (r+g+b)/3.
  - `export const MOVED = 0.04`
  - `export function useMotion(onMove: () => void): { from: Motion['from'] | null; power: boolean }` — reads
    `api/motion`; `ha`: `subscribe('motion', d => d.id === who.device.id && onMove())`; `fully`: when
    `window.fully`, `fully.bind('onMotion', 'window.__chalkMoved&&window.__chalkMoved()')` and the same for
    `'screenOn'`, with `window.__chalkMoved = onMove`; `camera`: getUserMedia `{ video: { width: 64, height: 48 } }`,
    a canvas 64×48 read every 500 ms while visible, `changed(prev, cur) > MOVED` → onMove; stops its tracks on
    unmount or when hidden.
- useSlides gains a 4th parameter `wakeMin = 5` (peek length) and returns `wake()` (a peek now, without the
  1.5 s guard), `inHours` (`nightNow(cfg)` whatever the mode), `hasHours` (`!!cfg?.night`).
- Board.tsx: `last` (ms) updated on every pointerdown on the board and every onMove; `busy = !!editing || drawing
  || !!day || morning === 'open'`; a 30 s tick; `idle = idleNow({ set, night: slides.inHours, hours: slides.hasHours,
  last, now, busy })`. When idle: `<button className="offCover idle" aria-label="Wake the screen">` over everything
  (above `slides.cover`), whose click only sets `last = now` (and `slides.wake()` when `slides.inHours`). `realOff =
  (from === 'fully' && 'fully' in window) || (from === 'ha' && power)`; when `idle && realOff`:
  `letScreenSleep(true, null)`, cleanup `letScreenSleep(false)`. onMove: `last = now`; at night `slides.wake()`.
  A wake from idle counts as the wake the good-morning card and the month drawing in wait for (nudge them as a tap
  does). The screen's status reports `shows: 'idle'` while idle.

- [ ] **Step 1: Write the failing unit test** `test/motion-frames.test.ts`: two equal 4-pixel frames → 0; one pixel
  of four changed by 100 → 0.25; changed by 20 → 0 (under the level).
- [ ] **Step 2: Run** — Expected: FAIL. **Step 3:** implement `changed`/`MOVED` and `useMotion`. **Step 4:** PASS.
- [ ] **Step 5: Write the failing e2e** `test/e2e/wake-on-motion.spec.ts` (use `page.clock.install()` then
  `reload()`, then `clock.fastForward`; set settings through `board.admin.post('/api/devices/…')`):
  - idle any 5: after 4:59 no `.offCover.idle`; after 5:01 one; a tap on it → gone, and `#dayView` count 0; the
    next tap on a day opens `#dayView`.
  - busy: a family screen with the day view open after 5:01 → no `.offCover.idle`.
  - Fully: an init script defines `window.fully = { bind(e, js) { (window.__fb ||= {})[e] = js }, turnScreenOff(){},
    turnScreenOn(){} }`; motion `{from:'fully'}`; after 5:01 idle; `eval(window.__fb.onMotion)` → no idle cover.
  - overnight: offhours `black`, `?slides`, a Fully motion → `.offCover.black` gone (the calendar) and back after
    5 minutes.
  - day: `{after:5, when:'day'}` with `?slides` and offhours `clock` → after 5:01 the night clock, no idle cover.
- [ ] **Step 6: Run** `npm run build` then the spec — Expected: FAIL. **Step 7:** implement Board/useSlides/css.
  **Step 8:** PASS; `npm run typecheck`, `npx eslint .`.
- [ ] **Step 9: Commit** `Wake on motion: the screen goes off when nobody's around, and wakes`.

### Task 4: Setting it: the console and the screen's Settings, docs and Spanish

**Files:**
- Modify: `public/admin.html` (screen lines), `web/src/pages/Settings.tsx`, `shared/i18n-es.ts`, `docs/kiosk.md`,
  `docs/` page that lists screen settings (grep "Overnight:"), `CHANGELOG.md`, `PLAN-1.5.0.md` (step 9 progress)
- Test: `test/e2e/wake-on-motion.spec.ts` (two more), the Spanish console e2e already in the suite

**Interfaces:** Consumes Task 1 (`useIdleOff`, `setIdleOff`, `IDLE_AFTER`), Task 2 (`/api/devices/motion`,
`/api/motion`).

- Console, each screen's line, after 🌙 Overnight: `🚶 When nobody's around:` a select (Never, Off after 5 / 15 /
  30 / 60 min) and a select (Any time / Except in the overnight hours / Only in the overnight hours), the second
  hidden on Never; aria "When nobody's around on {0}", "When, on {0}". `🚶 Wakes on motion from:` (None (a tap) /
  Fully Kiosk / Home Assistant (only when `ha`) / This screen's camera), a sensor select from `sensors` for HA, Save.
  Notes beside it: `📷 camera in use` when camera; `Goes black, not off: nothing could turn it back on` when
  📴 Screen off is set and the source is none or camera; `Set the overnight hours first` when when=night and
  no overnight hours.
- Settings (rank ≥ family, after "The month draws itself in"): a Segs "🚶 When nobody's around" (Never / 5 / 15 /
  30 / 60 min) and, when set, a Segs "When" (Any time / Except overnight / Only overnight); a line
  "Wakes on motion: set in the admin console" (or the source's name).

- [ ] **Step 1: Write the failing e2e**: the console sets a screen's `Off after 15 min` + `Only in the overnight
  hours` → `GET /api/devices/idleoff` has it; a family screen's Settings sets 5 min → `GET /api/idleoff` mine
  `{after:5,when:'any'}`.
- [ ] **Step 2: Run** — FAIL. **Step 3:** implement, Spanish strings, docs (kiosk.md: Fully Plus motion detection
  on, `onMotion` unverified, its own "screen on on motion" also wakes the board; the camera needs HTTPS),
  CHANGELOG line. **Step 4:** PASS, then the full checks: `npm run typecheck`, `npx eslint .`,
  `npm run format:check`, `npm test`, full e2e in the background.
- [ ] **Step 5: Commit** `Wake on motion: set from the console and the screen, with docs`.
