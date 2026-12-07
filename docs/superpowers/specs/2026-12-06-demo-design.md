# The demo in the browser: design

Step 11 of PLAN-1.5.0.md (the headline). Decided with Josh, 2026-12-06; two spikes behind it (step 0, and the
second one in PLAN-1.5.0.md → Progress).

## Why
The call for feedback (r/homeassistant, the Home Assistant forum, r/selfhosted's New Project thread) waits for it.
A family should be able to try the whole board, every screen and page, before setting up a server: a link, nothing
to install, nothing to sign up for.

## What Josh decided
- **A full demo, not a half demo**: the wall, a family screen, a kid's tablet and the admin console, every page.
- **Nothing is saved.** Changes work while the demo is open ("works as designed"), and are gone after. This
  replaces the plan's earlier "remembers changes until Start over". Josh's worry: data kept in a browser could
  get mixed up with a real board's.
- **Outside services are shown with sample ones** ("We can use a sample calendar to show the integration"), not
  just a note.
- **The board's own server code runs in the demo** (approach 2 below; "Definitely 2").
- **On Josh's site, beside the docs, the way the docs get there now** (Josh first said GitHub Pages, then "verify
  how it currently works and do it that way").
- **It works in every kind of browser**: Chrome and Android, Firefox, Safari (every iPhone and iPad browser).

## Goals
- The real board: the same built screens and console a family gets, with the same server code answering them.
- A sample family (two kids, a grown-up or two) with a month that looks lived in: events, a school calendar,
  holidays, art and stamps, meals, jars, chores and streaks, reminders, a timer, the pantry, notes, stickers.
- A **screen switcher** on every demo page: 🖼️ the wall · 👪 the family screen · 🧒 Lily's tablet · 🔑 the admin
  console. Each opens as that screen really is (the wall can't edit; the kid's tablet is the kid's; the console
  has every tab). A change made on one shows on the others (the console sets a wall's arrows; the wall shows
  them).
- A small, fixed **demo bar** that says it's a demo, that nothing is kept, and links to the install guide.
- Works on a phone, a tablet and a computer, in Chromium, Firefox and WebKit, back to the board's own targets
  (firefox100, safari15).
- In step with the board on every release: built and published by CI from the same commit, and tested by CI.

## Non-goals
- No server: nothing is sent anywhere, no analytics, no accounts.
- No keeping anything between visits (no localStorage, IndexedDB or cookies for data).
- No real outside service is ever contacted (no Google, iCloud, Immich, Home Assistant, Nutrislice, weather,
  Openverse).
- No demo of installing, updating, backups to a real disk, or Home Assistant's own page.

## Anti-goals (failure even if it works)
- **A demo that drifts from the board**: a screen that works in the demo and not on a real board, or the other
  way round. The server code is the board's own; anything demo-only is the smallest possible swap.
- **Demo code that ships in a real board** or changes how a real board behaves. The demo's swaps live in their
  own folder and are only in the demo's build.
- **A blank page** in some browser, a private window or a kiosk app, with no word why.
- **Pictures or data from a real family** in the sample: everything is made up, the pictures are the board's
  own doodles or CC0.
- **A slow first visit**: the demo should show the board within a few seconds on a phone on 4G.

## Approaches
1. **A hand-written stand-in** for the ~240 routes, in memory. Simple to read, but a second copy of the board's
   behavior to keep matching forever.
2. **The board's own server code, bundled into the demo** (chosen). Its database is SQLite for the browser, in
   memory. Every route and rule is the real one, so it can't drift; the cost is the swaps for what needs a real
   machine, and about 0.55 MB more to download (gzipped).
3. Recorded answers plus a generic store: anything with real logic acts wrong. Rejected (a half demo).
A board on a public server that resets nightly was ruled out earlier (no public server to look after).

## The how, as decided (and as the spikes proved)
- **Where the server code runs:** a service worker answers the page's `api/…` requests and `/api/stream`
  (Server-Sent Events as a stream), so the screens are unchanged. Built as a **classic script** (not a module
  worker: too new for firefox100/safari15). Proved in Chromium 158, Firefox 159 and WebKit 27.
- **Express:** a small stand-in for the part of Express the routes use (`use/get/post/put/delete/patch/all`,
  `:params`, `req.body/query/params/get/ip/on`, `res.status/json/send/sendStatus/set/type/write/end/redirect`,
  `express.json/raw/text/static`), turning a `Request` into a `Response`.
- **SQLite:** `DatabaseSync` (prepare/run/get/all/exec, `changes`, `lastInsertRowid`) over
  `@sqlite.org/sqlite-wasm`, in memory. `kids-drawings.db` is a second in-memory database.
- **Node built-ins:** `node:crypto` (Web Crypto + `@noble/hashes`; scrypt from `@noble/hashes` too), `Buffer`
  (the `buffer` package), `node:path`, and a `node:fs` that holds the board's shipped files the server reads
  (`clipart/packs.json`, …) plus an in-memory folder for uploads and pictures.
- **The outside world:** `server/address.ts`'s `safeFetch` swapped for one that answers sample services inside
  the demo, by host. Sample services reuse the browser tests' mocks where they exist (they're Express apps):
  `test/mock-caldav.ts` (the spike ran it unchanged; it needs `app` exported), `test/mock-immich.ts` for the
  photos, and new small ones for a Nutrislice-style lunch menu and the weather.
- **The demo's own start:** `server/main.ts` puts the board together for Node; the demo needs the same setup
  calls with the swaps. Builder's choice how (a shared function both call, or a demo entry that mirrors main),
  as long as a route added to `main.ts` and missing from the demo fails CI.
- **Who's who:** the real access rules run. A service worker can't see the page's cookies, so the demo worker
  knows which screen the visitor picked (the switcher) and adds that screen's session or pairing to each request
  it answers. The four screens are made at start (a paired wall, a paired family screen, a kid's tablet, a
  signed-in admin) through the board's own routes.
- **Starting over:** a service worker outlives a reload (the spike found it). The page tells the worker on every
  fresh load (a reload, a new visit, a new tab) to start the sample family over; moving between demo screens
  with the switcher keeps the visit's changes. One worker serves every tab, so two tabs share one demo: a new
  tab starts it over (the older tab shows the fresh sample via the live stream).
- **No service worker** (some private windows, some kiosk apps, a browser with them off): the same bundle runs
  in the page itself instead, answering through a wrapped `fetch` and `EventSource`. The demo bar says
  "running without the background helper" only if it matters to what they see. If neither can run, a plain
  message says which browsers work.
- **Sample data** is made at start through the board's own routes (as `test/e2e/readme-shots.spec.ts` does), with
  dates **relative to today** so the month always looks lived in. Today is the visitor's real date, in their
  time zone.
- **Pages served by the server** (`server/pages.ts`: `/fonts.css`, `/fonts/…`, `/icons/…`, the console's
  `admin.html` with its language options, `/i18n-<code>.js`) are written out as files at build time by the same
  code, so they match.
- **The build:** a `npm run build:demo` that builds the screens as usual, bundles the worker, and writes
  `demo-dist/` (index, console, assets, fonts, icons, `sqlite3.wasm`). The demo works under any folder (the site's path can change): the screens already use a relative `<base>`, and the worker's scope is the folder it's served from.
- **Publishing, as the docs are now** (Josh: "verify how it currently works and do it that way"; PLAN-1.3.0.md →
  The demo). The docs are on Josh's site, `www.joshua-d-miller.com/projects/family-chalk-planner/` (repo
  `joshua-d-miller/joshua-d-miller.github.io`, Eleventy, its own Pages workflow deploys from `master` and
  rebuilds every night; this repo has no Pages site of its own). The demo goes at
  `…/projects/family-chalk-planner/demo/`: **this repo's release workflow attaches `demo.zip`** (the built
  `demo-dist/`) to each release, and **the site's workflow downloads the newest release's `demo.zip` when it
  builds** and puts it under that path. Nothing built is committed to either repo. The site's side is a change
  in the other repo, which this session can't reach: the build plan writes the exact steps for Josh (or a
  session on that repo) to add. The README's first link is the demo.
- **Tests in CI:** a Playwright run against the built demo, in Chromium, Firefox and WebKit (the existing
  other-browsers matrix): every screen in the switcher opens with no script errors and no route the demo
  doesn't answer; an event added on the family screen shows on the wall; a chore ticked on the kid's tablet
  moves the jar; a reload starts over; the in-page fallback works with service workers off. A route the board
  has and the demo doesn't fails the run.

## Settled after the builder check (my calls; Josh may change them)
- **Pictures** (uploads, photos, web clips, emoji stills): the board redraws every picture with `sharp`
  (`server/images.ts`: `remade`, `svgAsPng`, `pngAtSize`). sharp's browser build is 9.4 MB and Node-only, so the
  demo swaps **only those three functions** for the browser's own: decode and redraw on a canvas (in the page
  when the worker has no `OffscreenCanvas`, as on safari15), same sizes and kinds out, and the redraw still drops
  anything hidden in a file. CI uploads a GIF, PNG, JPEG and WebP in the demo and checks each shows.
- **Which outside services get a sample:** every one a visitor meets on the screens:
  - the calendar (`test/mock-caldav.ts`, with a school feed);
  - photos (`test/mock-immich.ts`, CC0 pictures);
  - lunch (a Nutrislice-style sample);
  - the weather;
  - ⭐ Pictures' search (`test/mock-openverse.ts`, CC0 results);
  - the emoji, shipped in the demo instead of fetched from `fonts.gstatic.com` (a subset is fine).

  In the console, the calendar and photos show as already connected to those samples. Connecting a different
  one (Google, iCloud, Google Photos) shows its form and says it works on a real board. The Home Assistant
  features (to-dos, motion, screen off, the page) are only in the Home Assistant app, which the demo isn't: they
  don't show, as on any Docker or Proxmox board.
- **The fallback with no service worker** starts over when the visitor switches screens (the console is its
  own page). The demo bar says so there. sessionStorage would also be keeping data, so it's not used.
- **Slow password hashing at start** (scrypt, for the sample admin): if it's slow in a browser, the sample
  sign-in is prepared at build time.

## Left to the builder
- The exact sample family and month (names, events, art), within: made up, CC0 pictures, believable for a
  family with two school-age kids.
- How `main.ts`'s setup is shared with the demo's (one function, or a mirror with a CI check).
- The demo bar's look and wording (small, out of the board's way, English and Spanish), and the switcher's.
- Which of the console's tabs need a demo note (backups, updates, pairing a real tablet, passkeys, Home
  Assistant): they show and act as they would, and say where something only works on a real board.
- The weather and lunch sample answers, and which picture library is shipped in the demo (the full library is
  large: a subset is fine if the picker still shows every style).
- Screenshots for `docs/images` from the demo (ROADMAP: re-run each release) if it's cheap once the demo runs.
