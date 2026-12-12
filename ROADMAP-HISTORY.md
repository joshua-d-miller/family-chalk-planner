# Roadmap history

How each release was planned, kept as it was written: the plans, the decisions and the progress notes, including
what changed along the way. What's planned next is in [ROADMAP.md](ROADMAP.md); what each release actually
brought is in [CHANGELOG.md](CHANGELOG.md). Newest first.

## Where things went
- **1.3.0: the screens, the photos and the chalk look**: released. Details: [the 1.3.0 plan](#130-plan).
  Most of "1.5.0 — Photos" below came in it too (more albums, Immich people, 📷 Albums, an album for a month,
  videos and memories).
- **1.4.0: kids & family** (below): routines and picture chores, jars that fill themselves with streaks, 🌟 My
  day, countdowns between activities, big days and chalk notes are built; Firefox and WebKit run in CI.
  Details: [the 1.4.0 plan](#140-plan--kids--family).
- **1.5.0: try it first, keep what the kids make**: planned. A demo in the browser, backup and restore in the
  console, pieces from past months in Draw, kids' drawings as stickers (kept in their own `kids-drawings.db`),
  school lunch, a Home Assistant page, wake on motion, a Proxmox script and more. Details: [the 1.5.0 plan](#150-plan--try-it-first-keep-what-the-kids-make).
- **Still to do from 1.3.0:** trying the screen off on a real FreeKiosk tablet (built and tested in 1.4.0, against
  FreeKiosk's API and a real Home Assistant), a processor-use budget, and the design pass at 1440p, 4K and on the
  Apolosign (each needs hardware), and the demo on the site.

## 1.5.0 plan — Try it first, keep what the kids make

The working plan for 1.5.0, from a brainstorm with Josh (2026-12-03 to 12-05). The headline is **a demo that runs
in the browser**, so people can try the board before adding it to their homelab. After 1.5.0 ships, we ask for
feedback (Reddit and the Home Assistant forum).

Same rules as 1.3.0 and 1.4.0: nothing changes after an update unless someone turns it on, everything a screen
sends is checked on the server, and each feature comes with Spanish words, a test, the user guide and the
changelog. Each piece gets its own short design when we reach it; this plan holds what's already decided.

### Already there before 1.5.0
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

### What 1.5.0 holds, in order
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

### Decisions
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

### Left to each piece's design
- The demo: where it's hosted, and how the stand-in is kept in step with the server.
- Restore in the Home Assistant add-on, and how a restore checks a file really is a board backup.
- From past months: how far back it looks, and whether it shows the week views' art too.
- Stickers from drawings: whether a kid's tablet needs a grown-up's OK before a sticker is kept.
- Wake on motion: how long a screen stays awake after the last motion.

### Not in 1.5.0
- Big-day mode with the person's Immich photos, and Live Photos (left from the old 1.5.0 Photos list).
- An agenda view (phones already have one), grocery lists, carpools, jar payouts, board history, year at a
  glance, print the month, a read-only link, a health line in the console, a beta channel.

### Progress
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

## 1.4.0 plan — Kids & family

The working plan for 1.4.0. The ideas are in [the roadmap as first planned](#the-roadmap-before-140-130-and-after-as-first-planned) (Kids & family). Same rules as 1.3.0:
nothing changes after an update unless someone turns it on, everything a screen sends is checked on the server,
and each feature comes with Spanish words, a test, the user guide and the changelog.

### Already there before 1.4.0
- **"How many sleeps"**: a kid's tablet counts down in sleeps, big, with a paper chain (1.1.0).
- **Birthdays**: a cake and a countdown to every one (0.16.0). Big-day mode builds on them.

### What 1.4.0 holds, in order
1. **Routines and picture chores.** A daily chore can belong to the *morning* or *bedtime* routine, have a time
   ("7:15") and a picture from ⭐ Pictures. A kid's tablet shows a routine as steps in order, the next one big,
   with its picture, so a kid who can't read yet can follow it. Kept in the chores table (new columns), so
   ticking, resetting each day and the kid-only rule all work as they do for chores.
2. **Jars that fill themselves.** A jar can belong to a person. Each chore they finish puts a piece in; a whole
   routine finished puts one in too. Undoing takes it back out. **Streaks**: each day a routine is finished is
   kept, and the kid's tablet shows "5 mornings in a row ⭐".
3. **My day**: a kid's own page, extra large: today's events that are theirs (their name in the title, or a
   calendar named for them), their routine, and the next countdown in sleeps.
4. **Countdowns between activities**: a timer can count to a clock time ("until we leave at 8:15"), drawn as
   a shrinking chalk ring; the kid's tablet shows the running ones.
5. **Big-day mode**: on a birthday (and any event starred for it) the board shows a border, the name big,
   confetti (not with reduced motion) and a "🎂 Today" card in Notes.
6. **Chalk notes from a phone**: a phone writes or draws a note; the wall shows it, and it's wiped after a day.
7. **Firefox and WebKit in CI** (moved from 1.3.1): GitHub's runners install them; this container can't.

### Decisions
- An event is a kid's when their name is a word in its title or its calendar is named for them. Calendars
  have no owner of their own, so this is the honest way to know without asking for more setup.
- A shared chore for several people puts its piece in the jar of whoever ticked it on their own tablet; on a
  family screen, only when the chore is for one person (or "each their own").
- Streaks count days the routine was *finished*; today not done yet doesn't break the streak until tomorrow.

### Progress
- **2026-11-28: routines and picture chores, jars that fill themselves, streaks** (1 and 2). Database step 2
  (`server/migrations.ts`) adds the chores' routine, time and picture, a jar's owner and `routine_days`.
  `server/chores.ts` gives a piece to the person's jar when a chore or whole routine is finished (and takes
  it back on undo); `web/src/pages/Routines.tsx` shows the steps. The jar editor picks whose jar it is.
  Tested: `test/lists.test.ts` (rewards, streaks), `chores-jars-meals.spec.ts` (a kid's routine, the editor).
- **2026-11-28: 🌟 My day** (3). `web/src/pages/MyDay.tsx`; `/api/upnext?today=1` gives all of today's events
  with their calendar's name. Also fixed: `/albums` (1.3.0) was served with the looser security rules, as the
  list of pages in `server/access/access.ts` had drifted; `test/smoke.test.ts` now checks every page in
  `APP_PAGES`. Tested: `chores-jars-meals.spec.ts` (a kid's own events, another kid's not; a tablet picks).
- **2026-11-28: countdowns between activities** (4). `web/src/ui/TimerRing.tsx`: the ring, and the running
  timers on a kid's tablet (Chores and My day). **+ Timer → Until a time** works out the minutes on the
  screen, so the server's timers didn't change. Tested: `app-pages.spec.ts` (until a time, a kid's tablet).
- **2026-11-28: big days** (5). `/api/bigday` (`server/calendar/routes.ts`, with `bigName()` for the name in a
  birthday's title), `web/src/board/BigDay.tsx` (the border, confetti) and the Notes heading. A setting in
  Birthdays, off by default. The person's photos are left for the photos work (ROADMAP 1.5.0 already lists
  "big-day mode uses the person's Immich photos"). The Notes heading is the name, rather than a page of its
  own, so the column keeps its room. Also fixed: removing a starred event left its countdown (and so a big
  day) behind. Tested: `test/lists.test.ts`, `countdowns.spec.ts`.
- **2026-11-28: chalk notes from a phone** (6). `server/chalknotes.ts` (database step 3: `chalk_notes`),
  `web/src/pages/Note.tsx` (/note: write or draw), `web/src/ui/NoteArt.tsx` (the newest at the top of the Notes
  column; it leaves by itself when its day is up). A drawing is kept as strokes, checked on the server (size,
  points on the board, chalk colors only). Family screens and signed-in people send them; the wall and kids'
  tablets only show them. Tested: `test/lists.test.ts`, `app-pages.spec.ts`.
- **2026-11-29: after a first look** (Josh): the paper chain under a kid's countdown is a festive garland now
  (lights for Christmas, eggs for Easter, pumpkins, hearts, balloons for a birthday, flags otherwise:
  `garlandOf()` in `web/src/board/Countdown.tsx`), and the chore picture picker keeps to one style (Colorful:
  Fluent's flat emoji, or Chalk: the chalk drawings), using the set of each look that `/api/clip/search` now
  sends. Seen in screenshots; `countdowns.spec.ts` checks the garland's kind.
- **Known:** in the whole browser suite, `screens.spec.ts` (the wall's tapped day) once found the overnight
  slideshow over the wall, left on by an earlier test on the same board; it passes on its own (3 of 3) and CI
  retries once. Worth isolating.
- **2026-11-30: the screen off through FreeKiosk or Home Assistant** (from the 1.3.1 list). `server/screenpower.ts`:
  the admin console sets each screen's way (a Home Assistant entity in the Home Assistant app, or a FreeKiosk
  address on the home network and its key, kept encrypted); the screen only says when its night starts and ends
  (`POST /api/screen/power`, with when it ends), and the board turns it on again by itself then, in case the
  page is paused with the screen off. Tested: `test/screenpower.test.ts` (a stand-in following FreeKiosk's
  docs/rest-api.md), `test/homeassistant.test.ts` (the mock), and `homeassistant.spec.ts` against the real
  Home Assistant in CI (`input_boolean.board_screen`). A real FreeKiosk tablet is still to try.
- **2026-11-30: Firefox and WebKit in CI, first run:** Firefox 133 passed, 4 failed. Fixed: drawing a chalk note
  (Firefox can refuse the pointer capture), and the slow-screen test is Chromium-only (CDP). Still to look at in
  Firefox: pinning with a long press (More), the console's photo thumbnails (no width), and a board that didn't
  start in time once. WebKit: 135 passed, 2 failed (the slow-screen test, now Chromium-only, and the slideshow's
  swipe: the page closed mid-swipe, still to look at); Spanish was flaky because WebKit reports requests cut
  short by going to another page as errors, which the tests now leave out.
- **2026-11-30: every browser test passes in Chromium, Firefox and WebKit.** With `cdn.playwright.dev` allowed
  in this session's environment, Firefox and WebKit ran here too. The causes: the test phone's `isMobile`, which
  Firefox doesn't have, stopped the mouse sending pointer events there (so drawing and the long press "failed");
  the mock album's photo was an arithmetic-coded JPEG, which Firefox and Safari don't decode; and in WebKit a
  swipe over the slideshow started dragging the photo, which crashed the page (a real bug for Safari:
  `-webkit-user-drag: none` in `slides.css`). Firefox's link drag also cancelled a long press on a menu tile
  (real: tiles aren't draggable now). The Firefox and WebKit job in CI is required now.
- **2026-11-30: CodeRabbit's review of #52** (20 items). Fixed: undoing a shared chore takes the piece from
  whoever got it (a check-off keeps `credit`); a jar save keeps pieces added while it was open; too big a drawing
  is refused, not cut short; the screen's wake keeps its target, tries again if the tablet can't be reached, and
  one screen's off and on go in turn; a timer starts from a fresh clock (also Go on and Again); big-day confetti
  has its own class (it was changing the countdown's), and comes at 6 for a big day found before then; when the
  night ends is stepped on the clock itself (the night the clocks go back); an old picture search's late answer is
  ignored; My day forgets a kid taken off the list; a chalk note can't change while it's being sent, and the
  phone's list lets old notes go too; routine steps show "1 of 3"; today's events keep each calendar's own; only
  pinnable menu tiles don't drag; CHROMIUM_PATH only for Chromium; the roadmap says what's left for screen off.
  Left as it is: taking back a piece that a full jar (200) never got: a jar's goal is at most 100.
- **2026-11-30: Colby Way's v1-Cleanup, merged in (his commits keep his name).** Quick buttons beside the ☰ in a
  corner (up to 6, replacing the single ✏️ checkbox; a screen that had ✏️ keeps it), 📍 Back to today, ⚙️ Settings
  and ⛶ Full screen for those and the Notes column's row, and the holiday border on a taller board. Touched up
  here: Prettier, a byte-order mark at the start of Month.tsx, ⛶ when the browser says no, ⚙️ opening the Settings
  card as the menu does, the server still refusing a `draw` that isn't true or false, Spanish, headers. Tested:
  `household.test.ts` (the quick buttons), `menu-drawer.spec.ts` (📍 back to this month, ⚙️, ⛶, the row of 4).

## 1.3.0 plan

The working plan for 1.3.0: what gets built, in what order, where in the code, and how we know each part is done.
The ideas behind it are in [the roadmap as first planned](#the-roadmap-before-140-130-and-after-as-first-planned). The chalk mockups are at
https://claude.ai/artifact/ELWuftRLPTaEZ5muo7zQEJ.

**Rules for everything in this release**
- **Fast on any screen.** Nothing runs every frame unless something is moving. Effects are made once at the
  screen's real resolution and kept. No canvas `filter` (Safari before 18 ignores it). Everything pauses while
  the screen is off or hidden.
- **Sharp on any screen.** Lines, lettering, paths and doodles are drawn as shapes. Anything made as a picture
  (grain, colored-in pictures) is made at the screen's real pixel count.
- **Nothing changes after an update unless someone turns it on.** The exception is the month arrows fading on
  family screens.
- **Every feature comes with:** Spanish words (`shared/i18n-es.ts`), a Playwright test, the user guide, the
  changelog, and checks in the Home Assistant add-on and on older wall browsers (`chrome100`, `safari15`,
  `firefox100`, the build's targets).
- **Security:** anything a screen sends is checked on the server (`server/art.ts` `cleanItem` and the like),
  and nothing loosens the security rules in `server/access/access.ts`.

**Order:** three betas, each tried on our board and Colby's for a few days before the next. The full release
comes after beta 3. The 1.4.0 photo work (several albums, 📷 Albums) stays out of this release.

### What 1.3.0 holds (decided 2026-11-28)
- **All of it, as first planned:** the screens work (done), **the photos** (more albums, which album shows where,
  📷 Albums: done 2026-11-28), and **the chalk look** (beta 2 below: board styles, picture looks, lettering,
  flight paths, doodles: done 2026-11-28). 1.3.0 is released when the chalk look is done. Kids and family come after.
- **The demo** on the site comes with or right after it.

### Saturday: start here (before the release)
- **Betas 1 and 2 are combined** (decided 2026-11-26): one beta with the screens work and the chalk look.
  Kids and family stay a later beta (or 1.3.1).
- **Built (2026-11-28):** the board styles and the grain (6 below), picture looks (7), lettering (8), flight
  paths (9), doodles (10). Next: the pull request to `main`; merging it (version 1.3.0) publishes the release.
- **Left over from the screens work, done 2026-11-28:** the console's page list for walls, its month arrows and
  how soon pages go back (`/api/devices/favorites`, `backafter`); the quiet minutes for each screen (⚙️ Settings);
  a speed budget (test/e2e/speed.spec.ts: the wall's code under 480 KB, about 430 now, with no editor code);
  `?perf` (web/src/ui/perf.ts); screen care (a pixel's move every 15 minutes).
- **Moved to 1.3.1 (they need what this container doesn't have):** Firefox and WebKit tests (their browsers
  can't be installed here, so CI couldn't be checked before merging); Home Assistant and FreeKiosk turning the
  screen off (needs a real Home Assistant and a FreeKiosk tablet; Fully Kiosk and the device's own sleep work
  now); a processor-use budget (needs a steady machine to measure; `?perf`'s "busy" on the wall is the check
  for now); the design pass at 1440p, 4K and on the Apolosign (needs those screens).
- **Everything so far is on `claude/funny-hamilton-ajxqcw`**, each step tested (code checks, server tests, all
  browser tests). The left-over items above move to 1.3.1 unless they're done before the merge.

### Progress
- **2026-11-26: walls download less** (part of 1). The Spanish dictionary loads only on Spanish screens, and
  the pages besides the board (jars, meals, pantry, reminders, timers, chores) load on their own. Screens that
  can open pages fetch them right after the board is up, so they open without a blank moment. A screen left
  over from before an update reloads instead of failing.
  - Then the board's editors, picture library and drawing tools (`web/src/lib/later.tsx` loads a part on its
    own, and shows it straight away once it's here; a screen that edits fetches them ahead).
  - The wall's main file went from 180 KB to 128 KB compressed (555 KB to 396 KB uncompressed), 29% less.
  - Still to split: Settings (wired into the page shell).
  - The Home Assistant browser tests need a real Home Assistant, so they run in CI only.
- **2026-11-26: the month arrows can fade** (part of 2). On a family screen they fade after 10 quiet seconds
  and come back with any tap; ⚙️ Settings → This screen → The month arrows: Always there / Fade. Kept per
  screen with a new helper in `server/favorites.ts` (`screenSetting`: read, set, and the console's for any
  screen), which the next per-screen settings (swipe pages, off hours, board style) can use. The test fixture
  keeps its family screen at Always there, so a slow test can still tap the arrows.
  - Then the **month picker** (a tap on the month's name: year ‹ ›, 12 months, This month, ↻ Start the board
    again) and **None** for the arrows. The week keeps its arrows, and a tap on its title still reloads.
  - Still to do for 2: the console's control for a screen's arrows (the routes exist: `/api/devices/arrows`).
- **2026-11-26: swiping between pages** (part of 3). From the calendar a swipe to the left goes to the first
  pinned page (Chores when nothing's pinned), on through the pins, and a swipe to the right goes back, the last
  one to the calendar; it doesn't go round. A page opened from the menu doesn't swipe (as Chores before). Shared
  code: `web/src/lib/swipePages.ts`. A mouse swipe's selected words are cleared as the next swipe starts (else
  that swipe dragged them).
  - Then **every page swiped to goes back** to the calendar after 2 quiet minutes (it was Chores' alone).
  - Then **the chalk dots**: after a swipe, a row of dots (the calendar, then each page) with this one lit, fading
    after about 2 seconds; on the calendar too, swiped back to.
  - Still to do for 3: a page list for view-only walls (console), the
    2 minutes set for each screen, and checking pages that scroll sideways.
- **2026-11-26: what each screen does overnight** (first part of 4). In the board's existing overnight hours
  (⚙️ Settings → Photos & slideshow) each screen shows the slideshow (nothing picked: as before), the calendar
  dimmed, a black screen, or nothing; a tap shows the calendar for 5 minutes. ⚙️ Settings → This screen on a
  family screen, the admin console → 📺 Screens for any screen (the wall). Kept with `screenSetting('offhours')`.
  - Then **Turn the screen off (where it can)**: Fully Kiosk's `turnScreenOff` (and on again after); elsewhere the
    board stops keeping the screen awake, so the device's own sleep turns it off (black meanwhile). Under a black
    or turned-off screen, the moving weather and GIFs stop (the "asleep" switch, for what moves).
  - Then **days and more times**: the overnight hours on chosen days, and up to 3 more times with their own
    days (`web/src/board/night.ts`, with a unit test; past midnight belongs to the day it starts). Saved
    settings without days mean every day, as before.
  - Then **a night clock**: a sixth overnight choice, big and dim with the date, moved a little every 10
    minutes (burn-in); nothing else moves under it. (Tomorrow's first event on it: later, if wanted.)
  - Then **📡 Now** in the admin console → 📺 Screens: each paired screen says what it shows (the calendar, the
    slideshow, the night clock…) and whether it's kept awake (kept, refused: needs HTTPS, no way to ask, or let
    sleep for the night), when that changes and every 10 minutes. Kept in memory only.
  - Then **Good morning**: when the overnight hours end, the first tap shows today's events and the weather in
    the day's card for 30 seconds; a clear layer takes that tap, so it opens nothing else. (The first routine on
    it comes with routines, in beta 3.)
  - Then **a fresh start once a night**: a screen nobody's signed in on that's been up 20 hours reloads while
    it's asleep (not dimmed), only while it can reach the board (never into an error page). Reconnecting after
    the board restarts was already handled (the live connection retries, and a new version reloads).
  - Burn-in shift: left out for now. Wall tablets are LCD, the night clock already moves, and shifting the
    whole board by a pixel or two would blur its lines (it's laid out on the screen's own pixels).
  - Then **🌙 Overnight hours** got its own section in ⚙️ Settings (on or off, the times, the days, more
    times, and where each screen picks what it does then). Same saved settings, so nothing to move over.
  - Still to do for 4: the Good morning card, Home Assistant
    and FreeKiosk turning the screen off, pausing the slideshow's own timers and photo checks, and
    moving the overnight times out of the photo settings into an Off hours section (with the old ones moved
    over).
- **2026-11-28: audit before the pull request.** Fixed: a pinned 🗓️ Week was in the swipe order, so its own
  swipe and drawing clashed with the page swipe (Week is the calendar: it's left out now); a drag in a field,
  on a slider or in an open card counted as a swipe (now ignored); Good morning armed on a screen someone was
  using as the hours ended (now only on one that was asleep). Noted, not changed: the console's status list
  keeps unpaired screens until the server restarts (only paired ones are shown).
- **2026-11-28: board styles (6).** 🎨 Board style → Chalk: Clean / Chalk marker (gloss) / Stick chalk (the
  grain, a CSS mask over the calendar, Notes and art, Light/Normal/Heavy), the grid Printed / By hand (chalk
  lines on a layer), how used it looks (eraser swipes, faint ghosts, dust, in the background). All in
  `web/src/lib/chalk.ts`, made once; off on a low-power screen. Board color and gloss strength as separate
  choices: not done (the backgrounds already have colors; the marker board has one gloss).
- **2026-11-28: picture looks (7).** A picture's 🖍 Look (`lk`, checked on the server): Board style's, As is,
  Chalk marker, Marker + highlight, White outline, Colored outline, Stick chalk; the board style picks the usual
  (Chalk marker / Stick chalk). Drawn once per picture, look and size, one at a time when the screen is idle, kept
  as a blob (`web/src/lib/pictureLook.ts`); a moving GIF and a low-power screen show pictures as they are.
  - To tune on a real screen: Stick chalk on pictures is still a little blotchy (the grain's coarse part).
- **2026-11-28: lettering (8).** 🔤 Month title → Lettering (Outline as before, White outline with a gap, Inline,
  Drop shadow, Neon) and Marker streaks; CSS only (board.css), saved with the title (`l`, `s`). Big events'
  lettering: not done (they have their own large and extra-large writing).
- **2026-11-28: flight paths (9).** ✏️ Draw → **Path** (each tap: Dashes, Dots, Dash dot, Hearts, off) draws a
  stroke with `d` (checked on the server; an unknown one is a plain line). Drawn by `web/src/board/trail.ts`, mark
  by mark with a little variation, as SVG (sharp, seeded by where the line starts). A selected picture's **✈ Add a
  path**: draw it, and the picture lands at its end, turned along it and kept upright, grouped with it (`g`).
  Spacing is set by the line's size (no separate gap setting). Riders: any picture (bee, plane, butterfly are in
  the library already). Tested: test/trail.test.ts and the browser test "flight paths".
- **2026-11-28: doodles and decorations (10).** `clipart/doodles.py` draws 29 chalk doodles (`dd-`, the
  "Doodles" set and pack, CC0, not traced): flowers, bee, hearts, stars, sparkles, sun, cloud, swirl, leaves, a
  vine; circle, squiggle, underline, arrow (the small touches); two frames, three ribbon banners and five corners
  (curl, spring, fall, winter, Valentine's). The month's name can have a ribbon banner behind it (`b`, CSS mask,
  in the outline's color). Words can be written Neat, Loose or Very loose (`n`: each letter tipped and bobbing,
  SVG `rotate`/`dy`). A frame round a multi-day event is a picture placed and sized by hand (not tied to the
  event). Tested: smoke (the set), browser tests "doodles" and the title test (ribbon).
- **Timers and loops (part of 1):** checked all 17. Each is slow or stops by itself; the one fast one (250 ms)
  runs only while a timer counts down. Nothing to fix until off hours, which needs one "asleep" switch that the
  slideshow, weather, GIFs, Split View, title photos and Notes rotation respect while the screen is black. A
  **low-power screen** setting already exists (`boardfit` `low`: no moving weather, GIFs or fades, plainer
  chalk), and the chalk look must respect it.
- **Testing here:** `CHROMIUM_PATH=/opt/pw-browsers/chromium-1243/real/chrome-linux64/chrome npx playwright test
  --trace off`, because the project's Playwright doesn't match the browser installed in this container.

### To check on the runners (real screens), once built
- **Fully Kiosk (the Apolosign):** Turn the screen off really switches it off overnight, and back on when the hours
  end.
- **Chrome on a Pi or a mini PC with a short screen sleep:** the screen goes to sleep overnight and stays awake
  in the daytime. Over plain `http://` it can't be kept awake: that screen should say so.
- **Touch:** the fading arrows (the first tap only brings them back), the month picker, swiping through the
  pinned pages and back, and the 7 day buttons in Settings on a phone (they may wrap onto two lines).
- **Older wall browsers (Chrome 100, Safari 15, Firefox 100):** pages and editors load on their own, with no blank
  moment when one opens.
- **The Home Assistant add-on:** its own browser tests (they need a real Home Assistant).
- **A real Immich (Colby's):** more albums, `person:` and `memories` albums, and videos (Videos too): that they
  copy, play in the slideshow on the wall (H.264 MP4s play in Chrome, Fully Kiosk and Safari), and move on when
  they end. The tests used a stand-in Immich and a WebM clip.
- **The chalk look on the Apolosign:** board styles (Stick chalk's grain and wear), picture looks (Stick chalk is
  still a little blotchy: tune `STICK` in `web/src/lib/pictureLook.ts`), lettering and the ribbon, flight paths
  drawn with a finger and a Pencil (dots on the thickest size may sit close), doodles at full size, and loose
  writing in a script font. A wall with 30 pictures in looks shows no slowdown (`?perf`).

---

### Beta 1: foundations and screens

#### 1. Groundwork (first: everything else builds on it)
- **One way to store settings for each screen.**
  - Generalize what the Notes column does (`server/extras.ts`, `web/src/lib/notesCol.ts`): a board-wide
    default, each screen's own override, and the console editing any screen.
  - It then carries the arrows, swipe pages, return-to-calendar time, off hours and board style.
- **Walls don't load the editor.** The build has no code splitting today. Load the drawing tools, the picture
  library and the settings pages only where they're used (`lazy()` imports).
  - Done when a view-only wall's download is smaller, measured before and after.
- **Test in more browsers.** Add Firefox and WebKit to `playwright.config.ts`. Today it runs only Chromium.
- **A speed budget in CI.**
  - A size limit on the wall's code.
  - Close to 0% processor use with nothing changing, measured on the wall with the faked clock
    (`test/fakenow.mjs`).
- **Pause when nobody's looking.** Go through the 17 timers and animation loops in `web/src`, and stop each one
  while the page is hidden or the screen is off.
- **A `?perf` overlay** like the other `?` test switches: frame rate, memory, and what's being drawn.

#### 2. Month arrows that fade, and a month picker
- **Arrows:** `NavBtn` in `web/src/board/Month.tsx`, with a setting for each screen: Always / Fade / Never.
  - Fade is the default on family screens: the arrows show after any tap and fade after about 10 s.
- **Month picker:** tapping the month name opens a 12-month grid with a year switcher.
  - Tapping the name currently reloads the page while editing (`Board.tsx:951`). The reload moves into ☰.
- **Done when:** with Never set, every month is still reachable. Tests cover the fade, the picker and the
  reload's new place.

#### 3. Swiping between pages
- **Where:** today a swipe in `Board.tsx` (line 574) goes only to Chores.
- **The order:** Calendar → the screen's pinned pages, in pin order.
  - Nothing pinned = today's behavior (left goes to Chores).
  - View-only walls get a page list in the console → 📺 Screens.
- **The rest:**
  - It doesn't wrap around at the end.
  - Chalk dots fade in to show where you are.
  - Every page returns to the calendar after N quiet minutes, set for each screen.
- **Swipes that keep their own meaning:**
  - Swiping stays off in Draw / Decorate.
  - The Notes column's little switch, Split View and the slideshow keep their own swipes (the slideshow
    already changes photos).
  - Pages that scroll sideways take a swipe only from their edges.
- **Done when:** a test covers each of those cases.

#### 4. Off hours (replaces the overnight slideshow)
- **Moving the existing setting over:** today's overnight window (`nightNow` in `Slideshow.tsx`) becomes
  window #1 with mode Slideshow, keeping its brightness and speed. A settings migration does this, and an
  existing board looks the same after updating.
- **Windows:** several, each on chosen days (for example weekdays 9–3).
- **Each window has a mode:** Slideshow · Night clock · Dimmed calendar · Black · Screen off.
- **Settings:** a board-wide default, each screen's own override, and a "🛏 Bedtime" preset for kids' tablets.
- **Screen off,** tried in this order:
  1. Fully Kiosk's `fully.turnScreenOff()` / `turnScreenOn()`.
  2. FreeKiosk's control API (to check: does it have screen on/off?).
  3. A Home Assistant action at the start and end of a window (`server/homeassistant.ts`).
  4. Stop asking Chrome to keep the screen awake (`web/src/lib/wallScreen.ts`), so the device's own sleep
     turns it off.
  5. Black.
- **Waking up:**
  - A tap shows the calendar for N minutes, as now.
  - Optionally, motion through Home Assistant or Fully Kiosk.
- **Night clock:** a big chalk clock, optionally with tomorrow's first event.
- **Good morning card:** the first tap after off hours shows the weather, today's events and the first routine
  for about 30 s.
- **Console:** a line for each screen showing how it turns its screen off, whether keeping it awake worked, and
  which window it's in now.
- **Screen care:**
  - Move everything by a pixel or two now and then (burn-in).
  - Reload if the page stops getting updates, and a quiet reload once a night during off hours.
- **Docs:** `docs/kiosk.md` (lines 72 and 83) says to set the device's screen sleep to 1–2 minutes, not never,
  and that keeping the screen awake needs HTTPS or `localhost`.
- **Done when:**
  - A test with the faked clock walks through a day of windows.
  - The board's work really stops while black or off.
  - Checked on Fully Kiosk, plain Chrome on a Pi, and Home Assistant.

#### 5. Design checks (findings guide everything after this)
- **Screenshots** at 1080p, 1440p, 4K and on the Apolosign. List everything that looks soft.
- **A contrast check script:** every chalk and event color on every background (whiteboard and kraft paper
  especially).
- **Calmer motion:** follow the screen's "reduce motion" setting.
- **Tablet, console and phone:** buttons at least 44 px, labels for screen readers, visible keyboard focus.

---

### Beta 2: the chalk look

Built the way the mockups are: made once, kept, no live effects.

#### 6. Board styles
- **Style:** Chalk marker (Tarin's) · Stick chalk · Clean (today's), in 🎨 Style. The style sets the grid, the
  writing and the default look for pictures.
- **Grid:** Printed (thin cream lines, serif day names, numbers in small boxes) or Hand-drawn (chalk-stamped
  lines on their own layer, drawn once per screen size).
- **Stick chalk:** one grain tile for the whole board, made at the screen's resolution and used as a mask over
  the whole chalk layer. It replaces the speckle tile in `web/src/board/Art.tsx` (`grain()`).
- **The board** (`web/src/lib/surface.ts`):
  - Its color: black, green, gray-blue or navy.
  - Gloss: none, soft or strong.
  - How used it looks: clean, lightly used or well used, made of eraser swipes, faint old writing and dust.
- **Chalk texture:** Light / Normal / Heavy / Off.

#### 7. Looks for pictures
- **The looks:** As is · Chalk marker · Marker + highlight · Marker + white outline · Colored outline · Stick chalk.
- **How:** each picture is colored in once with short strokes, each taking its color from the original.
- **Kept, not redone:** the result is stored for each picture, look and size on the screen (in memory). It's
  shown straight from memory, so the security rules don't change.
- **GIFs** stay as they are.
- **Done when:** a wall with 30 pictures shows no slowdown on the Apolosign, measured with `?perf`.

#### 8. Lettering
- **Styles** for the month title and big events: contrasting outline · white outline like a sticker · inline ·
  drop shadow · neon, each with marker streaks.
- **How:** it's all lettering with outlines (SVG), so it costs nothing to show.

#### 9. Flight paths
- **Data:** strokes get one new setting, how they're dashed: `d: { style, gap }`, with style one of dash, dots,
  dashdot, hearts, line. It's added to `ArtItem` in `Art.tsx` and checked in `cleanItem` (`server/art.ts`).
- **Drawing:** each dash is laid down one at a time with a little variation, as in the mockup. Old boards
  without `d` draw as before.
- **A path pen** in the drawing tools, with style, color, thickness and spacing.
- **Attach to a picture:**
  - Tap a picture → **Add a path** → draw.
  - The picture is placed at the end, turned with `r` to face along the path and kept upright.
  - The two are added together with `g`, so they move as one.
- **Riders to start with:** bee, paper plane, butterfly.
- **Later, not 1.3.0:** a path from one picture to another, and paths that reshape when a picture moves.
- **Done when:** a path survives a reload and shows on the wall, and the server refuses a bad `d`.

#### 10. Doodles and decorations
- **Doodle pictures:** flowers, bees, a heart, a star, a sun, a swirl, leaves, in her style, as a pack in the
  picture library. We draw them (no tracing of Tarin's), with a proper art pass.
- **Decorations:**
  - A ribbon banner behind the month.
  - A doodle frame around an event that spans days.
  - Curly and seasonal corners.
- **Small touches:**
  - A hand-drawn circle around a day, a squiggle under an event.
  - Stars and sparkles next to big days.
  - How neat the writing is, from neat to loose.

---

### Beta 3: kids and family

#### 11. Routines on kids' tablets
- **Routines:** morning and bedtime steps in order, with times and picture icons. They build on chores
  (`server/chores.ts`, `shared/chores.ts`).
- **Picture chores** for kids who can't read yet.
- **Jars:** finished routines and chores add marbles automatically (`server/jars.ts`), with streaks
  ("5 mornings in a row ⭐").
- **Countdowns between activities:** "10 minutes until we leave", on the existing timers (`server/timers.ts`).
- **Done when:** a routine resets each day, its marbles land once (not twice when two screens tick it), and it
  works on a kid's tablet paired as one.

#### 12. A kid's day
- **"My day" page:** just that kid's events, extra large.
- **"How many sleeps" countdown.**

#### 13. Big-day mode
- **What it is:** for any starred event, and birthdays automatically.
- **What shows for the day:** a border, a giant name, confetti and a "🎂 Today" Notes page. The person's Immich
  photos come with 1.4.0.

#### 14. Chalk notes from a phone
- **What it is:** write or draw a note on a phone, it shows on the wall and wipes itself after a day.
- **Rules:**
  - Signed-in people only.
  - Checked on the server like any other drawing.
  - A parent can remove any note.

---

### Alongside the release (not board code)
- **The demo:** in the browser, with sample data and no server, on GitHub Pages next to the docs.
  - **Where:** www.joshua-d-miller.com/projects/family-chalk-planner/demo/ (repo
    `joshua-d-miller/joshua-d-miller.github.io`, Eleventy, deploys from `master`). The planner's release attaches
    a `demo.zip`; the site's Pages workflow downloads the latest at each build. Nothing built is committed there.
  - **The site updates itself:** since 2026-11-28 (branch `claude/chalk-planner-latest` there) the project page's
    version comes from the latest release at build time, and the site rebuilds every night.
  - **How it's made:** record the real board's answers (with the test suite's sample calendar and album, and a
    made-up family) plus its fonts, icons and some clip art; a small stand-in in the browser answers from them,
    keeping what a visitor changes in memory (events, drawing, chores, meals, jars, settings).
  - **Each visitor has their own copy, and a reload resets it.** Nothing is sent anywhere or shared, so there's
    nothing to abuse, overload or pay for.
  - Off in the demo, with a short "Works on your own board" note: GIF links, searching the web for pictures,
    weather, calendar and photo connections, signing in, pairing and the admin console.
- **Docs on the site,** with a "Try it" button.
- **Screenshots:** extend `test/docs-shots.ts` (it already makes the getting-started screenshots) to take the
  README's and the user guide's from the demo each release.
- **For the repo:** a description, topics and a social preview image.
- **Security:** see whether `script-src 'unsafe-inline'` can come out of the board page's rules
  (`server/access/access.ts:135`).

---

### Decisions still open
1. **FreeKiosk:** can it turn the screen off itself, or does that go through Home Assistant?
2. **Fonts:** which of the board's 63 fonts come closest to Tarin's lettering?
3. **Size:** if it runs long, beta 3 (kids and family) can ship as 1.3.1 without holding up the rest.

## The roadmap before 1.4.0: 1.3.0 and after, as first planned
Ship as betas first (beta.1: Screens, beta.2: Kids & family) on our board and Colby's.

### Screens
- **Month arrows fade:** they show after a tap and fade after about 10 s when nobody's touching the screen (Tarin
  confirmed). A setting for each screen: Always / Fade / Never.
- **Tap the month name to pick a month:** a 12-month grid with a year switcher. This replaces the title tap's
  reload while editing (move the reload into ☰).
- **Swiping moves between pages:** Calendar → the screen's pinned pages, in the order they're pinned. It doesn't
  wrap around at the end, and chalk dots fade in to show where you are.
  - With nothing pinned it behaves as today (left = Chores).
  - View-only walls get their own page list, set in the console → 📺 Screens.
  - Swiping stays off in Draw / Decorate. The Notes switch, Split View and slideshow keep their own swipes (the
    slideshow already changes photos). Pages that scroll sideways take a swipe only from their edges.
  - Every page goes back to the calendar after a few quiet minutes, the time set for each screen.
  - Optional, off by default: swipe up or down to change the month.
- **Off hours (replaces the overnight slideshow):**
  - On update, the current overnight window becomes window #1 with mode Slideshow, keeping its brightness and speed.
  - Several windows, each on chosen days (for example weekdays 9–3).
  - Each window has a mode: Slideshow · Night clock · Dimmed calendar · Black · Screen off.
  - A board-wide default, overridden for each screen and editable in the console, the same way as the Notes column.
  - A "🛏 Bedtime" preset for kids' tablets.
  - While black or off, the board's work pauses (no updates, no GIFs, no photo checks).
  - The existing double tap for the photo frame stays.
- **Screen off, tried in this order:**
  1. Fully Kiosk: `fully.turnScreenOff()` / `turnScreenOn()`.
  2. FreeKiosk: its control API, if it has screen on/off (check), else through Home Assistant.
  3. A Home Assistant action at the start and end of a window (FreeKiosk or Fully integration, a TV, a smart plug).
  4. Chrome kiosk: stop asking to keep the screen awake, so the device's own screen sleep turns it off.
     - Change `docs/kiosk.md` (lines 72 and 83): set the device's screen sleep to 1–2 minutes instead of never.
     - Chrome only keeps a screen awake on HTTPS or `localhost`. Warn when it isn't possible.
  5. Anything else: black.
- **Night clock:** a big chalk clock, optionally with tomorrow's first event.
- **"Good morning" card:** the first tap after off hours shows the weather, today's events and the first routine
  for about 30 s, then the calendar.
- **A console line for each screen:** how it turns its screen off, whether keeping it awake worked, and which off-hours
  window it's in now.
- Optional: wake on motion through Home Assistant or Fully Kiosk.

### Kids & family
- **Morning and bedtime routines on kids' tablets:** steps in order with times and picture icons.
- **Picture chores for kids who can't read yet:** use the existing picture library.
- **Finished routines and chores add marbles to jars automatically.** Streaks too ("5 mornings in a row ⭐").
- **A kid's "My day" page:** just their events, extra large.
- **"How many sleeps" countdown** in big, simple text.
- **Countdowns between activities:** "10 minutes until we leave", as a shrinking chalk timer built on the existing
  timers.
- **Big-day mode:** for any starred event, and birthdays automatically. A border, a giant name, confetti, the
  person's photos and a "🎂 Today" Notes page.
- **Chalk notes from a phone:** written or drawn on a phone, shown on the wall, wiped after a day.

### Design, accessibility & sharpness (do the checks first; new 1.3.0 screens follow the results)
- **How sharp is it really (the low-resolution worry):** the board is laid out at a fixed 1252 × 692 and enlarged
  to fit (1.2.1), so a 1080p screen shows it at 1.5× and a 4K screen at 3×.
  - Take screenshots at 1080p, 1440p, 4K and on the Apolosign, and list everything that looks soft.
  - Likely soft spots to check: clipart, chalk drawings and emoji that are pictures rather than drawn shapes,
    photo and polaroid sizes, the background textures, and drawings saved as pictures rather than as strokes.
  - Fixes: shapes drawn as SVG where possible, a sharper copy of each picture for each screen size, and photos
    fetched at the size the screen shows them.
  - Consider letting big screens show more room (a bigger layout) instead of just enlarging the same one.
- **Readable from across the room:** a minimum text size at wall viewing distance, and an optional
  "Bigger writing" for each screen.
- **Contrast:** check every chalk and event color against every background (whiteboard and kraft paper especially).
  Add a check script; add a "clear chalk" high-contrast look.
- **Not color alone:** each calendar gets a small mark or pattern as well as its color.
- **Calmer motion:** follow the screen's "reduce motion" setting (confetti, GIFs, fades, the new arrow fade).
- **Tablets, the console and phones:** buttons at least 44 px, labels for screen readers, keyboard focus that
  shows, and an easy-to-read font option.
- **Board styles, from Tarin's real board** (mockups: https://claude.ai/artifact/ELWuftRLPTaEZ5muo7zQEJ):
  - Chalk marker (her look), Stick chalk, or Clean (today's).
  - Grid: Printed (thin cream lines, numbers in small boxes) or Hand-drawn.
  - A look for each picture: As is · Chalk marker · Marker + white outline · Colored outline · Stick chalk.
    Pictures are colored in once with short strokes and kept.
  - Lettering with an outline in a second color, or a white outline like a sticker, with marker streaks.
  - Ideas from her board: a dashed-line pen for flight paths, and doodle flowers and bees as pictures.
  - Extras (all in the mockups):
    - Pictures: a white highlight on colored-in pictures.
    - Lettering: inline, drop shadow and neon chalk marker.
    - Doodle pictures: flowers, bees, a heart, a star, a sun, a swirl, leaves.
    - Decorations: a ribbon banner behind the month, a doodle frame around a trip that spans days, curly and
      seasonal corners.
    - Small touches: a hand-drawn circle around a day, a squiggle under an event, stars and sparkles, and how neat
      the writing is (neat to loose).
    - The board: its color (black, green, gray-blue, navy), gloss (none, soft, strong), and how used it looks
      (clean, lightly used, well used).
  - Erasing is drawn with a soft eraser along curved swipes, never with a canvas blur. Safari before 18 ignores
    the blur, which left hard white blobs.
- **Look even better:** a design review of the board, with more realistic chalk (slightly hand-drawn grid lines,
  eraser smudges, dust at the edges), one icon style (chalk icons instead of mixed emoji in the controls), and
  clearer spacing and sizes for titles, days and events.

### Fast and sharp on any screen ("it's just a website")
- **The chalk look, done cheaply** (mockups: one grain for the whole board, clipart redrawn once): nothing is
  recalculated while the board shows. The grain tile and each redrawn picture are made once at the screen's real
  resolution and kept. Live SVG filters are not used.
- **A speed budget, checked in CI:** a size limit for the wall's code, the time to first show the board on a
  Raspberry Pi 4, and close to 0% processor use while nothing changes.
- **Walls don't load the editor:** the build has no code splitting today, so a view-only wall downloads the
  drawing tools and the picture library too. Split them out.
- **A week-long soak test:** run a wall with a faked clock for days and check that memory and the page's size stay
  flat. Screens stay up for weeks, and the stray-dots bugs showed that long uptime finds problems.
- **Test in more browsers:** Playwright runs only Chromium. Add Firefox and WebKit (Safari), matching the build's
  targets (`chrome100`, `safari15`, `firefox100`).
- **Pause when nobody's looking:** in off hours, while hidden, or with the screen off, stop drawing, GIFs, weather
  motion and checking for photos. Check every animation loop and timer (there are 17 to go through).
- **Pictures sized for the screen:** photos and polaroids fetched at the size shown (WebP), cached for good on
  the screen.
- **A `?perf` overlay** like the other `?` test switches: frame rate, memory, and what's being drawn.
- **Looking after the screen:**
  - Burn-in protection: move everything by a pixel or two now and then.
  - Reload the page if it stops getting updates, and a quiet nightly reload during off hours.
- **Security:** the board page's security rules still allow inline scripts (`script-src 'unsafe-inline'`,
  `access.ts:135`). See whether that can be removed as the other pages did.

### Alongside the release
- **A demo that runs in the browser** with sample data and no server. It needs a home on Josh's site (still to
  decide: what the site is built on and its domain).
- **Docs on the site,** with a "Try it" button.
- **Screenshots taken from the demo by a Playwright script,** re-run each release to refresh `docs/images`.
- **For the repo:** a description, topics (self-hosted, family-calendar, wall-calendar, kiosk, home-assistant,
  immich, skylight-alternative, dakboard-alternative) and a social preview image. No rename.

### For every feature
- Spanish words (`shared/i18n-es.ts`).
- Test on older wall browsers (older than Chrome 105, as for 1.2.3), the Apolosign and Firefox.
- Playwright tests: the swipe rules, and off-hours switching with a faked clock.
- Works in the Home Assistant add-on.
- User guide, changelog, screenshots.
- Existing boards don't change after updating unless someone turns a feature on. The exception is the arrows
  fading on family screens.

### Photos (with Colby), first planned as 1.5.0
Most of this came in 1.3.0. Still to do: big-day mode with the person's Immich photos, and Live Photos. The
posts and listings below now follow 1.5.0 (see [the 1.5.0 plan](#150-plan--try-it-first-keep-what-the-kids-make)).


- **Several photo sources:** Immich albums, Immich people, favorites and searches, plus iCloud and Google shared
  albums. Only the albums the admin approves ever show.
- **📷 Albums page:** in the page list, shown only when there are two or more albums. Album covers as polaroids;
  tap one to play it and swipe to change photos.
- **Different sources for the polaroids and the slideshow.**
- **An off-hours Slideshow window can pick its album.**
- **Albums for a season or month** (for example, a Christmas album in December).
- **Big-day mode uses the person's Immich photos.**
- **Later:** Immich Memories, and videos or Live Photos.
- **When it's out:** post on r/selfhosted and r/homeassistant and in the Home Assistant forum, and ask to be listed in
  awesome-selfhosted and on Immich's community projects page, with the demo link.
