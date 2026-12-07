# 1.5.0 plan — Try it first, keep what the kids make

The working plan for 1.5.0, from a brainstorm with Josh (2026-12-03 to 12-05). The headline is **a demo that runs
in the browser**, so people can try the board before adding it to their homelab. After 1.5.0 ships, we ask for
feedback (Reddit and the Home Assistant forum).

Same rules as 1.3.0 and 1.4.0: nothing changes after an update unless someone turns it on, everything a screen
sends is checked on the server, and each feature comes with Spanish words, a test, the user guide and the
changelog. Each piece gets its own short design when we reach it; this plan holds what's already decided.

## Already there before 1.5.0
- **Nightly backup**: `server/backup.ts` copies `chalkboard.db` into `data/backup` each night (14 kept), with
  the encryption key. Uploaded pictures and GIFs already live in `data/backup/media`. What's missing is getting
  a backup out, or putting one back, without a terminal.
- **Every month's drawings are kept**: the `strokes` table holds each month's (and week's) art under its key
  (`2025-10`), and nothing deletes old months. The stamp library (`stamps`) already offers saved pieces to place.
- **Calendar links**: any iCal / webcal feed works (`docs/calendars.md`), so a school that publishes its lunch
  menu as a calendar already works.
- **Swiping through pinned pages** (1.3.0) and the **good-morning card** after the overnight hours: the
  Home Assistant page and the month drawing itself in build on them.
- **The chalk looks** for pictures and **uploads** in ⭐ Pictures: stickers from kids' drawings build on them.
- **Spanish** is one file, `shared/i18n-es.ts`, typed against the English words.
- **`deploy/install.sh`** sets up a Debian machine: the Proxmox script calls it.

## What 1.5.0 holds, in order
Easiest first; the demo last so it shows everything else. **Step 0 comes first anyway.**

0. **A throwaway demo spike.** Run the board in a browser with no server, to learn how much of the server the
   demo has to stand in for. It's the riskiest part of the release, and what it finds may change how the rest is
   built. Thrown away after; its findings go in this plan.
1. **How to add a language.** Today Spanish is named in about 8 places (`server/config.ts`, `server/settings.ts`,
   `server/favorites.ts`, `web/src/lib/lang.ts`, the console's `/i18n-es.js`), and a word missing from a
   dictionary quietly stays English (the dictionary is plain text → text, so the type check can't see gaps).
   - **One list of languages** in `shared/languages.ts` (`en` English, `es` Español): everything that names `'es'`
     reads it, and a dictionary is loaded by its code (`shared/i18n-<code>.ts`) on the screens and in the console.
   - **A completeness test**: each dictionary is checked against the Spanish one (the complete one); missing
     entries are **reported, not failed**, so a partial language can come in (the rest stays English). Patterns
     must keep their placeholders (`{#0}`, `{0}`).
   - **The guide** in CONTRIBUTING.md: copy `shared/i18n-es.ts`, translate, add one line to the list, run
     `npm test` for what's left, open a pull request.
   - Nothing changes for families: English and Spanish work as now.
2. **School lunch** (designed with Josh, 2026-12-05). Two kinds of menu, any number of them (one per school):
   - **A menu** has a name ("Lincoln Elementary"), a color, the kids it's for (the board's people), and a source:
     - **A Nutrislice menu link** (`https://<district>.nutrislice.com/menu/<school>/lunch`): read each week from the
       data Nutrislice's own pages use (undocumented: it keeps the last good menu and says why in the log).
     - **A Google Drive PDF link**: downloaded once and kept, read by OCR (tesseract.js: nothing to install, Pi,
       Docker and the Home Assistant add-on alike). A new link each month, pasted by a parent; the month comes
       from the menu itself. Josh's school's menu is a scanned picture, Monday–Friday boxes headed "Tuesday,
       December 1" with Breakfast, "Today's Entree Choices" (1., 2.) and "Featured Veggie & Fruit Sides";
       Tesseract read all 18 days (`|`, `I` for `1` are fixed where a number must be).
   - **On the days**: "🍽️ Walking Taco · SW Veggie Quesadilla"; tapping the day shows the whole box. **🍽️ Lunch**,
     a page, shows a PDF menu's picture. When reading fails the days stay empty and the picture still shows: a
     guessed lunch is never shown.
   - **Where it's set**: on the board's screens, ⚙️ Settings → 🍽️ School lunch (anyone who can edit), not the
     admin console. **Which menus a screen shows**: 🏠 every screen, or 🖥️ this screen's own; a kid's tablet shows
     their school's by itself; the wall's in the console → 📺 Screens.
   - **A reminder**: in a month's last days, editors' screens show "🍽️ Add January's lunch menu" in Notes when a PDF
     menu has nothing for the next month.
   - **Not in it**: the school's own website (behind a bot check the board mustn't get round), menus already
     published as calendar links (they work today: say so in `docs/calendars.md`), other file kinds.
3. **Backup and restore in the admin console.**
   - **Download backup**: the newest nightly copy, or one made now, with the key.
   - **Restore**: upload a backup or pick a nightly copy. It replaces everything and restarts the board, so it
     says so plainly and asks once more. Never a merge.
   - Works in Docker and the Home Assistant add-on (check how the add-on's own backups see the files).
4. **🗂️ From past months, in Draw.** A menu in ✏️ Draw with the pieces from earlier months, last year's same
   month first (last October's when decorating October). You place each piece yourself, as with a stamp, so
   nothing lands on the wrong day. Nothing is copied automatically.
5. **A Home Assistant page.** One more page to swipe to: a Home Assistant dashboard, full screen, with no
   menu on the left (Home Assistant's kiosk mode). The board's security rules allow framing only the Home
   Assistant address the admin gives.
6. **A seasonal doodle pack.** New doodles ship with the release (the coming season's), as the 1.3.0 Doodles
   pack did. Each release after brings one, so the board keeps feeling new. No download service.
7. **Kids' drawings become stickers, kept in `kids-drawings.db`.**
   - **📷 From a drawing** in ✏️ Draw → ⭐ Pictures, on a tablet or phone (a kid's tablet too): the back camera
     opens; drag the corners onto the paper and it's straightened; the paper goes and the lines turn to chalk;
     a lighter / darker slider fixes shadows before saving; pick a chalk look and a name ("Nora's dragon"); it
     draws itself onto the board stroke by stroke.
   - **The camera photo is never kept.** Only the finished sticker (it may show a hand, a face or a room).
   - **`data/kids-drawings.db`**, a second SQLite file holding **only the drawings**: each sticker's picture
     (inside the file), its name, the kid's first name and the date. Nothing about the calendar: where a sticker
     sits on a month stays in `chalkboard.db`, which points to the drawing's id.
   - **An independent feature**: one documented table with a version number, so another project (a photo frame,
     a printed yearbook) can read it with any SQLite tool without the board.
   - **Local only.** Nothing is ever sent anywhere: no sharing to the project.
   - Its own nightly copy beside the calendar's (`kids-drawings-2026-12-05.db`), and its own download and
     restore in the console; restoring one never touches the other.
   - With the file missing, the board still works; placed stickers show as an empty spot.
8. **The month draws itself in.** The first time anyone looks at the board in a new month (the first tap or
   wake after the 1st begins, like the good-morning card), the grid and the month's name write themselves on
   in chalk: about 3 seconds, a tap skips it, none with reduced motion, and a switch for each screen.
9. **Wake on motion.** A screen that's dark in the overnight hours (or dimmed) wakes when someone walks in:
   - **In Fully Kiosk**: Fully's own motion event (its camera motion detection, a Fully Plus feature), with no
     Home Assistant needed.
   - **Anywhere else**: a Home Assistant motion entity chosen for the screen in the console.
   - **Chrome's camera**: opt-in for each screen only, never on by default. Needs HTTPS and camera permission;
     no frame ever leaves the screen, and the console says the camera is in use.
10. **A Proxmox helper script, and a name for the board.**
    - An LXC script in the community-scripts style that calls `deploy/install.sh`, submitted to their testing
      repo (DevScripts) first, as their rules ask; it needs testing by others there before it's promoted.
    - A guide to giving the board a name on the home network (`chalk.home.lan`): a DNS entry in Pi-hole,
      AdGuard or the router, and HTTPS through a reverse proxy. HTTPS is what keeps screens awake and lets
      the camera features work.
11. **The demo in the browser** (the headline). Built on what step 0 learned: sample family data, the real
    board, nothing to install. **A stand-in inside the page** answers the board's requests and remembers the
    visitor's changes in their own browser ("Start over" clears them); plain files on Josh's site, no server.
    A test runs the demo in CI so it keeps up with the server. Its languages come from the same list, so a new
    language pack shows up in the demo by itself. It needs a home on Josh's site (still to decide).

**Alongside the whole release:** the hardware checks still to do (sharpness at 1440p, 4K and on the Apolosign, the
processor-use budget, the screen off on a real FreeKiosk tablet).

**After it ships:** ask for feedback on r/homeassistant and the Home Assistant forum. r/selfhosted takes projects
younger than three months only in its weekly New Project thread (the first commit was 2026-10-20): check its
rules then, and post the demo link.

## Decisions
- **The demo is the headline**, and the call for feedback waits for it.
- **Replaced 2026-12-07 (Josh: nothing is kept, a reload starts over; Progress, 11):** **The demo remembers changes in the visitor's browser** (chosen over a look-only demo and a hosted board that
  resets nightly: people can try it, and there's no public server to look after).
- **Replaced 2026-12-07, as above:** **The demo keeps a visitor's changes until they tap Start over** (or clear the site's data): no reset after a
  while. (Whether a new demo version clears them is left to the demo's design.)
- **A partial language is welcome**: the test reports what's missing instead of failing.
- **Kids' drawings stay on the family's board.** Sharing them with the project was dropped: too dicey.
- **Only the drawings move to `kids-drawings.db`.** Routines, streaks, jars and chalk notes stay in
  `chalkboard.db`.
- **Past months are placed by hand** from a menu, never copied onto the new month, because the days move
  (October 1 is a Wednesday in 2025, a Thursday in 2026).
- **New doodle packs ship with releases**, not downloaded.
- **TypeScript stays.** Node runs it as plain JavaScript and the wall's browser only runs JavaScript; the speed
  that matters is what a wall draws and downloads, which the hardware checks measure.
- **The month drawing itself in is off on boards that update** (the rule above) and on for new boards (my call:
  Josh may flip it).

## Left to each piece's design
- The demo: where it's hosted, and how the stand-in is kept in step with the server.
- Restore in the Home Assistant add-on, and how a restore checks a file really is a board backup.
- From past months: how far back it looks, and whether it shows the week views' art too.
- Stickers from drawings: whether a kid's tablet needs a grown-up's OK before a sticker is kept.
- Wake on motion: how long a screen stays awake after the last motion.

## Not in 1.5.0
- Big-day mode with the person's Immich photos, and Live Photos (left from the old 1.5.0 Photos list).
- An agenda view (phones already have one), grocery lists, carpools, jar payouts, board history, year at a
  glance, print the month, a read-only link, a health line in the console, a beta channel.

## Progress
- **2026-12-05: the demo spike** (0), thrown away after. A sample board (the browser tests' `startBoard`) was
  opened on a tablet and taken through 11 pages (/edit, /week, /chores, /meals, /jars, /myday, /timers,
  /pantry, /reminders, /albums, /settings), keeping every answer from the server: **42 answers, 19 KB**. The
  built page (`web/dist`) was then served with only those answers (a stand-in for `/api/stream` that just says
  hello, and "ok" for anything sent). **The board, Notes, meal plan, jars and pages all showed, with no script
  errors and no missing answers.** Everything a screen asks goes through `web/src/lib/api.ts` and one
  `/api/stream`, which is why so little stands in for the server.
  - **What doesn't work that way:** changes. Adding an event sent `POST /api/events`, the stand-in said "ok",
    and the board read the month again and got the old one back, so the event vanished. A demo where visitors
    can add, draw and tick things needs a stand-in that remembers what they did.
  - Not tried: ⭐ Pictures and ✏️ Draw (the picture library, clipart), the admin console, a wall and a kid's
    tablet.
- **2026-12-05: how to add a language** (1). `shared/languages.ts` lists the languages (no browser code, so the
  server reads it too); everything that named Spanish reads it: the board's and a screen's language, the
  console's `/i18n-<code>.js`, the screens (one chunk per dictionary). The console's language options are
  written into its page by the server as it's sent, so they're there before its settings are. Every dictionary
  is its file's default export. `test/i18n.test.ts` checks every dictionary file is listed and keeps its
  placeholders, and reports what's left to translate. A dry run with a partial French (3 lines) worked on a
  board, then was removed. Guide: CONTRIBUTING.md → Adding a language. Build plan:
  `docs/superpowers/plans/2026-12-05-add-a-language.md`.
- **2026-12-05: school lunch** (2). `server/lunch/`: a Google Drive PDF menu is downloaded (the board builds the
  address from the file's id), its picture taken out of the PDF without a PDF library, redrawn, kept in the
  backup folder and read once with tesseract.js (English data shipped with the board, nothing downloaded); each
  word goes to the day heading above it by where it is on the page. Only the pasted month's days are replaced.
  A Nutrislice menu is read a week at a time, at most once a day. Up to 8 menus; each screen picks its own (a
  kid's tablet its kid's, the wall's in the console). On the screens: the day line ("🍽️ Walking Taco · Cheese
  Quesadilla"), the whole box in the day list, 🍎 School lunch, ⚙️ Settings → 🍎 School lunch, and a reminder in
  a month's last days. Checked on the real December menu (scratch, not committed): all 18 days with the right
  dishes. The school's own site (behind a bot check) is never read. Build plan:
  `docs/superpowers/plans/2026-12-05-school-lunch.md`.
- **2026-12-05: backups in the admin console** (3). `server/tar.ts` writes and reads plain tar files (no new
  library; streamed, so a big backup is never held in memory). ⚙️ Board → 💾 Backup: **Download a backup** (made
  then, or any copy on the board) and restore an uploaded file (at most 2 GB) or a copy. A restore is checked
  (opens, `quick_check`, the board's tables, not from a newer board), the board as it is is kept as
  `chalkboard-before-restore-<date>-<time>.db` (listed, so a restore can be undone), pictures are added to
  `media/`, and the database and key are set aside in `data/restore/` and swapped in when the board starts
  again (exit 3: systemd, Docker and the Home Assistant app all start it again; no Supervisor call needed).
  Only `chalkboard.db`, `secret.key`, `media/<name>` and `media/lunch/<name>` are taken from a file. Build
  plan: `docs/superpowers/plans/2026-12-05-backup-restore.md`. After the review: addresses are checked in
  lower case, as the routes match them (`/api/Users` used to slip past the admin check: fixed for every admin
  route, and `/Admin`, `/Edit` still open); a cancelled download ends and cleans up; undoing a restore brings
  back its key.
- **2026-12-05: 🗂️ Past months, in ✏️ Draw** (4). A popup beside ⭐ Pictures in the drawing tools (on the
  month, not the week): an earlier month, last year's same month first, then newest first
  (`GET /api/art/months`, only months with art), drawn with the board's own calendar and art, the Notes
  column's room kept so the days are where the art was placed. A tap picks a piece with the rest of its
  picture, a drag picks what's in the box; beside it, its pieces (each picture, each word, all loose lines as
  one), ticked as they're picked. **Place them** hands them to the same placing as a stamp: one picture. The
  old month is never changed. Build plan: `docs/superpowers/plans/2026-12-05-past-months.md`.
- **2026-12-06: 🏠 a Home Assistant page** (5). `/home-assistant`, pinnable like any page: a Home Assistant
  dashboard framed full screen with `?kiosk` (the Kiosk Mode add-on from HACS hides Home Assistant's header and
  menu; Home Assistant has no kiosk mode of its own), and tabs for the family's other dashboards (the admin lists
  them: a name and a path each; no Home Assistant token on the board). Kept as kv `hapage`, read by every screen,
  changed by admins. The app pages' CSP gets `frame-src 'self' <that address>` only while one is set. Home
  Assistant must allow it (`http: use_x_frame_options: false`). A swiped-to page waits at least 10 minutes,
  counted from a tap into the dashboard (the board sees nothing after it). Build plan:
  `docs/superpowers/plans/2026-12-05-home-assistant-page.md`. **Checked against a real Home Assistant** (2026.2.3, in a scratch Python
  environment here, on another site than the board): its sign-in works inside the page and holds after the
  browser is closed and opened again (a kept profile), both dashboards show, the tabs switch them, a tap into the
  dashboard is seen by the board (the frame takes the focus), and no security-rule errors. Found: a new Home
  Assistant sends `/lovelace/0` on to `/home/overview`, losing `?kiosk`, so the card and guide now say to copy the
  address Home Assistant shows; its sign-in reloads itself once a few seconds after a first visit. Not checked:
  the Kiosk Mode add-on (HACS needs a GitHub sign-in) and a real wall or tablet.
- **2026-12-06: 🍂 seasonal doodles** (6). Josh chose doodles in the existing season packs, with their pictures
  ("so they are together and have options"), and the family's own saved into any pack. 49 chalk doodles drawn in
  code (`clipart/seasons.py`, with `doodles.py`'s helpers; `dd-winter-…`, `dd-spring-…`, `dd-summer-…`,
  `dd-fall-…`), first in Winter, Easter & spring, Summer and Fall leaves, one on each cover. ★ Save as stamp has
  *Where it goes* (Your designs or a pack); the stamps table gets a `pack` column (added on start for older
  boards), checked against `packs.json`; a pack no longer there reads as Your designs. A pack shows the family's
  first, under "Yours". Build plan: `docs/superpowers/plans/2026-12-06-seasonal-doodles.md`. Josh found the
  first drawings sloppy ("they need to look like a human drew them"): redrawn as smooth outlines written like SVG
  paths, with a slow wobble of the hand instead of a jitter, lines that run a touch past their start, and nothing
  crossing where a person would stop the line. Tested: `doodles.json` is what the code draws (test/doodles.test.ts),
  each pack starts with its doodles, each is served and found by its words, and in a browser each loads, isn't
  blank and isn't cut off at its edges (that found four: icicles, the nest, the sunglasses, the ice cream's cherry),
  and one placed stays after a reload.
  Then used as a family would (scratch browser runs, not committed): all 49 at real size on the wall on slate,
  white, cork, kraft and linen; on a tablet placed, made bigger, turned and copied; one placed from a family
  screen. Found and fixed: on the white board the doodles' white chalk vanished (snowflakes, mugs, the wave), so
  on a light board it's drawn in the color the board's own white chalk turns to there
  (`/api/clip/dd-…--rrggbb.svg`); "Tap the board where …" named them "dd …"; and, older than the doodles, while
  the board asked "This covers 2 events… Hide them?", picking any picture showed neither the question nor "Tap
  the board", so nothing could be placed. Each pinned in test/e2e/pictures.spec.ts.
- **2026-12-06: 🖍️ kids' stickers** (7). Josh's calls: HTTPS where it can (a live camera there; the camera app on
  http); a kid's tablet's stickers wait for a signed-in grown-up, a grown-up's and the family screen's are kept at
  once; turned down is *Just for them* (the kid still sees it, the board doesn't); only a parent deletes from the
  board, a kid deletes their own after two questions (the second with its buttons swapped); on by default, off in
  the admin console (`KIDS_STICKERS`). Traced in the browser (`web/src/lib/trace.ts`, no library): the paper's
  corners found and straightened, the paper's colour fitted as a surface (shadows go), marks in two layers (fill
  at 0.55 under the lines), so a pen line through colouring-in survives; only path data leaves the tablet, never
  the photo. `server/kids.ts` keeps them in `data/kids-drawings.db`, opened per request, with its own nightly
  copies, download and restore in 💾 Backup (a board restore leaves it alone). On the board a new one draws itself
  in on screens watching; one taken off leaves an empty spot. A kid's tablet: 📷 Make a sticker and 🖍️ My
  stickers (`/stickers`). Spec: `docs/superpowers/specs/2026-12-06-kids-stickers-design.md`; build plan:
  `docs/superpowers/plans/2026-12-06-kids-stickers.md`.
- **2026-12-06: ✍️ the month draws itself in** (8). Josh's call: never at midnight to an empty room ("Doesn't make
  sense for it to play at midnight really does it"): a new month waits for a screen's first tap, like the
  good-morning card, and on the 1st it goes first, then good morning. A see-through layer traces the grid's lines,
  measured from the real grid (rows, then columns, a little bowed), the title is revealed left to right and the
  days and art fade in; the real grid is never moved. The decision is one small function
  (`web/src/lib/monthDrawsIn.ts`, unit-tested); the month last drawn in is kept in the screen's storage, and a
  screen's very first look only remembers it. Each screen's switch is `/api/monthin` (a family screen's own, the
  wall's in the console); the board's default (`kv monthinboard`) is decided once: off if anyone had signed up.
  Spec: `docs/superpowers/specs/2026-12-06-month-draws-in-design.md`; build plan:
  `docs/superpowers/plans/2026-12-06-month-draws-in.md`.
- **2026-12-06: 🚶 when nobody's around, and wake on motion** (9). Josh's calls: always-on screens count, turning
  the display off is an option, and how is up to each family ("They configure it the way they want"), from the
  console and from the screen. Each screen picks the quiet minutes (5/15/30/60, or never) and when: any time, except
  overnight (its overnight look stays all night) or only overnight. Motion comes from Fully Kiosk, a Home Assistant
  motion sensor (the board watches it over one kept websocket and turns a really-off screen on first), or the
  screen's camera (compared on the screen). Off for real only where something can turn it back on; else black. The
  decision is `idleNow` in `web/src/lib/idleOff.ts` (unit-tested). Fully's event names (`onMotion`, `screenOn`) are
  still to try on a real tablet. Spec: `docs/superpowers/specs/2026-12-06-wake-on-motion-design.md`; build plan:
  `docs/superpowers/plans/2026-12-06-wake-on-motion.md`. Also: the lint tools' minimatch and cross-spawn updated
  past two Dependabot alerts.
- **2026-12-06: the demo, decided with Josh, and a second spike** (11, thrown away after). Josh's calls: **a full
  demo** (every screen and page: the wall, a family screen, a kid's tablet, the admin console); **nothing saved**
  (changes work while the page is open and are gone after; this replaces "remembers changes until Start over"
  above); **outside services shown with sample ones** (a sample calendar, not a note); **the board's own server
  code runs in the demo** (not a hand-written stand-in); **on Josh's site beside the docs, the way they get there now** (the release's `demo.zip`, which the
  site's own build downloads: PLAN-1.3.0.md). The spike: a service
  worker ran the board's own `migrate`, kv, month, art, meals, jars, chores, styles, Notes, holidays, reminders,
  timers, pantry, chalk notes, favorites and the **calendar** code, on SQLite for the browser (in memory), behind
  the built page under `/demo/` (as GitHub Pages would serve it). What it took: a small stand-in for the part of
  Express the routes use (one `handle(Request) → Response`, `/api/stream` as a stream), `DatabaseSync` over
  `@sqlite.org/sqlite-wasm`, shims for `node:crypto` (`buffer`, `@noble/hashes`), `node:path`, and `node:fs` with
  the files the board ships built in (`clipart/packs.json`); `server/address.ts` swapped for a `safeFetch` that
  answers sample services inside the page. **The browser tests' `test/mock-caldav.ts` is an Express app and ran
  unchanged in the worker as the sample calendar**: the month showed its events, the school feed and holidays,
  and an added event went through the real CalDAV code and stayed (step 0's failure, gone). Sizes: the worker
  148 KB and SQLite 400 KB, gzipped. **Found:** a service worker outlives a reload, so changes survived it: the
  demo has to start its data over on a fresh load itself. Not tried: the access rules (scrypt, sessions; needed
  to switch between screens), uploads and pictures (`sharp`, files), the picture library (reads `node_modules`),
  lunch (tesseract), photos, `/fonts.css` and the console's page (both made by `server/pages.ts`). **In every
  browser** (Josh: "make sure it works in all types of browsers"): the same check passed in Chromium 158, Firefox
  159 and WebKit 27 (Safari's engine, which every iPhone and iPad browser uses), with the worker built as a
  classic script for the board's targets (firefox100, safari15): a module service worker is too new for those.
  The added event showed on the board in WebKit too (the live stream through the worker). Not tried: the old
  versions themselves, and private windows (where a browser may turn service workers off): the demo needs a
  fallback that runs the same code in the page.
- **2026-12-07: the demo in the browser** (11). Josh's calls: a full demo (the wall, the family screen, a kid's
  tablet and the admin console), nothing kept ("a simple demo that doesn't save data and works as designed": a
  reload starts over, which replaces the earlier decision to remember changes), a sample calendar, the board's own
  server code in the browser, every kind of browser, and a home on Josh's site
  (`/projects/family-chalk-planner/demo/`). `demo/build.ts` bundles `server/` with esbuild, swapping Node's parts
  for small stand-ins (`demo/node/`), Express for `demo/express.ts` and SQLite for sqlite-wasm in memory; it runs
  in a service worker (`demo/worker.ts`), each tab one screen with its own cookies, or in the page where there's no
  service worker. The sample family (`demo/family.ts`) is made through the board's own routes; the calendar,
  school feed, weather, lunch and photos are samples by host (`demo/samples/`), and anything else is refused.
  Tested in CI in Chromium, Firefox and WebKit; each release attaches `demo.zip`, which the site's workflow
  unpacks (`docs/demo-on-the-site.md`). Spec: `docs/superpowers/specs/2026-12-06-demo-design.md`; build plan:
  `docs/superpowers/plans/2026-12-06-demo.md`.
- **2026-12-07: a Proxmox helper script and a name with HTTPS** (10). `deploy/proxmox/`: the two community-scripts
  files (their current template, checked against ProxmoxVE's Pi-hole and Actual Budget scripts and their core's
  `get_latest_github_release` / `check_for_gh_release`): Debian 13, 1 CPU, 512 MB, 4 GB, arm64; the newest release
  cloned to `/opt/family-chalk-planner`, `deploy/install.sh --no-face` after `confirm_external_installer`, the setup
  code shown; `update_script` runs `deploy/update.sh`. ShellCheck in CI (their template's first lines excepted).
  Not run on a Proxmox host here: Josh's run is the first, then the pull request to community-scripts/DevScripts
  (`deploy/proxmox/README.md` has the steps and the text). `docs/a-name-and-https.md`: the name (Pi-hole, AdGuard
  Home, the router), a real domain with Let's Encrypt's DNS challenge (Nginx Proxy Manager, Caddy), or
  `chalk.home.lan` with Caddy's `tls internal` and its root certificate on each screen, and the catch with kiosk
  apps; linked from install.md §5 and Getting started. Spec: `docs/superpowers/specs/2026-12-06-proxmox-and-a-name-design.md`.
- **2026-12-07: ready to ship.** Version 1.5.0 in package.json; CHANGELOG's 1.5.0 heading, the demo first. Post-quantum
  checked on Josh's Nginx Proxy Manager (Firefox: mlkem768x25519); the board's own code needs nothing (scrypt,
  AES-256-GCM, HMAC; Node's TLS out offers X25519MLKEM768 by default); `docs/a-name-and-https.md` §6 shows the check.
  Still Josh's: the Proxmox script's first run and its pull request, the site's demo step, the hardware checks, and the
  Home Assistant tester's details (two sets of admins).

