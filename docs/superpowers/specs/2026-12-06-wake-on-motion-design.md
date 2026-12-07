# Wake on motion: design

Step 9 of PLAN-1.5.0.md. Approved approach: option 1 (Josh, 2026-12-06).

## Why
A screen on the wall is either lit all day for an empty room, or dark overnight until someone taps it. Josh wants
both kinds of screen covered: an always-on screen that turns its display off when nobody's around, and any dark
screen (idle or overnight) that comes back on when someone walks in, without a tap.

## What Josh decided
- **Always-on screens count**, not only screens dark overnight.
- **Turning the display off when nobody's around is an option**, and it's up to the family: whether it happens,
  when (any time of day, or only in the overnight hours) and after how long.
- **Set from both places**: the admin console (any screen) and the screen's own ⚙️ Settings.
- **At night, off or the overnight look is the family's choice**, per screen (the "When" choice below), not a
  rule the board picks.
- **Option 1**: a new setting of its own, beside "what it does overnight", not folded into it.

## Goals
- A per-screen setting **"When nobody's around"**:
  - **Turn off after**: Never (default) / 5 / 15 / 30 / 60 minutes with no motion and no touch.
  - **When**: Any time (overnight too) / Except in the overnight hours / Only in the overnight hours. "Except in
    the overnight hours" keeps the screen's overnight look (slideshow, clock, dim…) all night, as today, and turns
    off only outside those hours. "Any time" turns off at night too, and a wake at night shows the calendar
    for the chosen minutes (as a tap does), then off again. Each family picks per screen (Josh: "up to the user").
- Motion (or a touch) turns the screen back on and starts the minutes again. The screen stays on for the
  chosen minutes after the last motion.
- **Motion also wakes a screen in its overnight mode** (dim, clock, black, off, slideshow) for the same minutes,
  as a tap does today (Slideshow.tsx `peekUntil`, 5 minutes), then it goes back to its overnight mode. With
  "Turn off after: Never", a motion wake at night lasts 5 minutes, the same as a tap.
- **Where motion comes from**, per screen, chosen in the console:
  - **Fully Kiosk**: Fully's own camera motion detection (Fully Plus), used when the screen runs in Fully.
  - **A Home Assistant motion sensor**: an entity (binary_sensor) picked in the console. Only when the board runs
    as the Home Assistant app (the same rule as 📴 Screen off through Home Assistant).
  - **This screen's camera** (Chrome): opt-in per screen, never on by default. Needs HTTPS and camera
    permission. The picture is compared on the screen itself; no frame ever leaves the screen. The console
    shows "📷 camera in use" for that screen.
  - **None**: touch only. The idle turn-off still works; a tap wakes it.
- **Off means** what the screen can do: off for real when 📴 Screen off is set up for it (Home Assistant or
  FreeKiosk), or Fully's own screen off in Fully; otherwise a black cover (`.offCover.black`). The same calls
  `letScreenSleep` already makes overnight.
- **The wake tap does nothing else**: a tap that wakes an idle-off screen only wakes it (like `.offCover.wake`).
  A motion wake counts as the "wake" the good-morning card and the month drawing in (step 8) wait for.

## Non-goals
- No people counting, faces or presence ("who's home"). Motion is only "something moved".
- No motion on kid's tablets or signed-in computers: only paired screens that keep the board up (wall and family
  screens), the same screens overnight mode applies to.
- No new motion source beyond the three in the plan.
- No schedule beyond "any time / overnight only" (no "weekdays 9 to 3").

## Anti-goals (failure even if it works)
- **A frame from the camera leaves the screen**, is saved, or is sent to the board. Never.
- **The camera turns on without someone choosing it** for that screen, or stays on with no sign in the console.
- **The screen turns off while someone is using it**: editing, drawing, a sheet open, or a touch within the
  minutes. Touch always counts as motion.
- **A screen that can't wake itself goes dark for good**: if a screen has no motion source and no way to be
  turned on again by the board (a black cover always can; a real off needs Fully, FreeKiosk or Home Assistant),
  the console says so.
- **Flapping**: a sensor that goes on/off every second must not switch the display every second (the minutes
  only restart; turning off waits the full minutes).

## Constraints
- Every outside call goes through `safeFetch`; Home Assistant only through the existing `makeHomeAssistant`
  (Supervisor proxy, app token). FreeKiosk addresses stay on the home network.
- A wall (view rank) can't set its own settings: the console sets it. A family screen sets its own in ⚙️ Settings
  (rank ≥ family, `FAMILY_POSTS`), as with overnight mode, arrows and the month drawing in. The motion source is
  set in the console only (admins), like 📴 Screen off: it names a Home Assistant entity or turns on a camera.
- Camera: Permissions-Policy is `camera=(self)` on app pages only today (server/access/access.ts APP_PATHS);
  the board page needs it for the camera source. Over plain HTTP (not localhost) the camera source can't work:
  the console says so instead of failing quietly.
- Reduced motion and low-power walls are unaffected (this changes nothing they draw).
- English and Spanish (shared/i18n-es.ts) for every new string.

## Approaches considered
1. **A new setting of its own beside overnight mode** (chosen). Clean for always-on screens; nothing changes until
   someone turns it on; overnight mode keeps its meaning.
2. **Fold it into overnight mode** (when nobody's around, do the overnight look). Fewer settings, but a slideshow
   to an empty room defeats the point, and an overnight mode of "none" has nothing to fall back on.

## The how, as decided
- **Settings** (server/favorites.ts `screenSetting`):
  - `idleoff`: `{ after: 5|15|30|60, when: 'any'|'day'|'night' }` (null: Never). Family may post it (FAMILY_POSTS).
  - `motion`: `{ from: 'fully'|'ha'|'camera', entity?: string }` or null. Admin-only, set through
    `/api/devices/motion` (validation like `cleanPower`: `ha` needs the app and a `binary_sensor.` entity).
- **On the screen** (a new `web/src/lib/motion.ts`): one `useMotion()` that reports "moved" from whichever source
  the screen has, plus the board's own touches; Board.tsx combines it with `idleoff` into "idle-off now" and
  shows the off cover / calls `letScreenSleep`, and wakes overnight modes through the existing `peekUntil`.
- **Home Assistant motion reaches the screen from the board**: the server watches the chosen entities (the
  websocket API through the existing Home Assistant helper) and broadcasts a live `motion` event to that screen
  only (`server/live.ts`). The screen never talks to Home Assistant.
- **Fully**: the page binds to Fully's JavaScript interface motion event and its screen-on event (Fully's own
  "screen on on motion" can turn the screen on by itself: the board treats that as a wake).
- **Camera**: a small, low-resolution frame comparison in the page (a few frames a second, a changed-pixel
  threshold), only while the source is `camera` and the page is visible. Nothing is kept.
- **Console** (public/admin.html, the screen's line): "🚶 When nobody's around" (turn off after / when), and
  "Wakes on motion from" (none / Fully Kiosk / a Home Assistant sensor [picker] / this screen's camera), with
  "📷 camera in use" when it is.
- **Screen's ⚙️ Settings** (web/src/pages/Settings.tsx, rank ≥ family): the "When nobody's around" row (Segs, like
  "The month draws itself in"). The motion source shows there read-only ("Wakes on motion: set in the admin
  console").

## Settled after the builder check (my calls; Josh may change them)
- **Who turns a really-off screen back on.** A tablet may pause the page while its display is off, so the page
  can't be relied on to wake itself. With Home Assistant motion, the server turns the power back on itself
  (server/screenpower.ts) as soon as motion arrives, and tells the screen. In Fully, `turnScreenOff(true)` keeps
  the page running, so Fully's motion wakes it from the page. Any other pairing (the camera or touch only, with
  📴 Screen off through FreeKiosk or Home Assistant) uses the black cover instead of a real off when idle, so
  the screen can always see someone again; the console notes it ("goes black, not off: nothing could turn it
  back on").
- **"Only in the overnight hours" uses the board's overnight hours** (🌙 Overnight hours, `nightNow`), whatever
  the screen's overnight mode is, even "none". With no overnight hours set, it never turns off, and the console
  and ⚙️ Settings say "Set the overnight hours first".
- **A tap at night**: wakes for the chosen minutes when "Turn off after" is set, and 5 minutes (as today) when
  it's Never. Motion does the same.
- **Sending motion to one screen**: `server/live.ts` only broadcasts to every screen today; the builder adds a
  per-screen send (or broadcasts `motion` with the screen's id and each screen ignores others').

## Left to the builder (my calls; Josh may change them)
- Exact Fully event names (believed `fully.bind('onMotion', …)` and `'screenOn'`, Fully Plus with motion detection
  on in Fully's settings). Fully's docs site couldn't be reached from the build machine: check on a real tablet,
  and if the event doesn't fire while Fully's screen is off, say so in docs/kiosk.md (use Fully's own "screen on
  on motion" setting, which the board notices as a wake).
- The camera threshold and frame rate (start: 64×48 grey frames, 2 a second, wake when over 4% of pixels change
  by more than 24 levels); turn it down on a low-power wall.
- Home Assistant: subscribe over the websocket (`subscribe_trigger` on the chosen entities going to `on`), or
  poll `/states/<entity>` every 2 s if the websocket helper doesn't fit. Reconnect when it drops.
- How motion reaches a screen: a live event named for the screen, or a per-screen channel: whatever
  `server/live.ts` already supports.
- Tests: unit tests for the idle decision (a pure function like `monthDrawsIn.decide`), server tests for the
  settings' validation and the HA relay against test/mock-homeassistant.ts, and e2e for idle-off → black cover →
  a touch wakes it, and a fake motion event waking an overnight cover. The camera via Playwright's fake camera.
- Docs (docs/kiosk.md, the console's help), CHANGELOG, Spanish.
