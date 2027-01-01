# Changelog

What changed in each release. `deploy/update.sh` installs the newest release; the notes for each
one also appear on the GitHub Releases page. Versions follow [semantic versioning](https://semver.org/)
(while below 1.0, a new minor version can change how things work).

## 1.7.1 — Moving pictures again
- **Fixed: pictures, drawings and words can be dragged again.** Since 1.7.0, dragging something to another day, or
  dragging its corner to resize it or its handle to turn it, did nothing.
- **Better: the month on a phone.** A day there is too small for words, so each event is a dot in its color (and a
  small can on trash day); tap the day to read them. The rows are all the same height, and the month's name no longer
  runs into List | Month.

## 1.7.0 — Sharing the load
- **New: Home Assistant from any install.** A board in Docker or installed by hand connects to Home Assistant with
  its address and a long-lived token (admin console → ⚙️ Board → 🏠 Home Assistant): its calendars, to-do lists,
  alerts, motion sensors and turning screens off, as the Home Assistant app has. Signing in stays the board's own.
  Check connections says whether it's reached, and why not.
- **New: switch to Home Assistant's calendars, and back.** A board that already reads iCloud or Google, connected
  to a Home Assistant with the same calendars, offers to use Home Assistant's copies (found by their events, whatever
  they're called there). Your own account is kept, switched off, with **↩︎ Switch back**.
- **New: 🛒 Shopping list.** One list for the family, on every screen and phone. Each meal remembers its
  ingredients by name, and the meal plan adds them to the list, leaving out what's there and what 🥫 Pantry has.
  What's ticked off at the store can go in the pantry. Each thing can say how much, and the list is grouped by
  aisle (the board remembers each thing's aisle). It can be a page in the Notes column, or a button on the strip.
  With Home Assistant, one of its to-do lists is the list (never two copies).
- **New: 🎒 Packed lunches.** On the 🍎 School lunch page, the next school days with a line per kid, beside their
  school menu: what goes in it, and who's packing it only if someone chooses (else it's "to pack" for whoever gets
  to it). Tick it packed, or pack one the same as last time in one tap. Days off school are left out. What's
  still to pack goes on the shopping list in one tap.
- **New: 🙋 Who's taking what.** Any grown-up gives an event to someone, or takes it: **🙋 Who's taking it?** on the
  event, or a swipe to the left in a phone's list. Their face goes on the event (on the board, the phone and the
  printed month); the event keeps its own color. A repeating one is given just this once or every time. Nobody has
  to take anything. With Home Assistant, a message goes to their phone, and each evening what's theirs tomorrow.
- **New: 📋 My rundown.** What's yours today and the next few days (your events, your chores, the lunches still to
  pack) with everyone else's under it, lighter. On a tablet it's a page with a tab per grown-up; on a phone, **Mine**
  in the List. Say who you are once in ⚙️ Settings → 🙋 I'm….
- **New: ⚠️ two at once.** One person's two events at the same time (their name in it, or given to them) are
  marked on the day, the phone's List and the rundown. Never a pop-up.
- **New: 🦷 Due for.** Check-ups that come round (the dentist every 6 months), on the Reminders page: when none is
  on the calendar in that time, it says so there and in the Notes column. Nothing is booked by itself.
- **New: 📅 Just the month.** One tick in ⚙️ Settings → This screen takes the month's Notes column off that screen
  (for the wall: 📺 Screens → 🗒️ Notes on the month → Off (just the month)).
- **New: ⏲️ practice timers.** A timer with a kid's name on it ("Piano, 20 min") puts a piece in their jar when it
  runs out.
- **New: 📚 Reading.** Each book a kid reads is a small book on their shelf (a page of its own, and on 🌟 My day). A
  kid's tablet adds to its own.
- **New: ⭐ stickers they earn.** A routine finished 7 days in a row gives the kid a star sticker of their own.
- **New: 😄 joke of the day.** A Notes column page: a joke one day, a question for the family the next, in English
  or Spanish, shipped with the board.
- The admin console can give a screen the 🛒 shopping list page in its Notes column too.
- **New: 🎀 the board decorates itself** (off unless turned on in 🎨 Style). The week before a holiday with a
  ready-made border, that border and a few of its pictures go up, and come down after; birthdays too, if picked.
  Never in your drawings, never over a border you set, and one tap takes them down for that holiday.
- **The wall downloads less to start** (498 KB down to 435): Settings and the chores and reminders pages come
  only when they're opened. Settings is fetched as the ☰ menu opens, so it still opens without a wait.
- **Screens start faster:** the board's surfaces (chalk dust, wear, the seasonal patterns) are pictures made
  ahead of time, not painted each time a screen starts, which took most of a second on a tablet. They look
  the same, and as sharp as before on every screen (a 4K wall or a phone gets a sharper set).
- **Fewer trips to the board:** a screen asks for each thing once, however many parts of it show it (about 60
  requests to start down to 44), and every part shows the same copy, so a change shows everywhere at once.
- A tap on the wall in the moment it opens no longer counts as a double tap (which started the photo frame).
- **Updated:** the libraries the board is built with, to their latest fixes.
- Security: the lint tools' copy of minimatch is updated past a slow pattern bug. It isn't part of the board itself.
- **Fixed:** changing or deleting a repeating event from a Google calendar in Home Assistant said "bad event".
  "Just this one" now works: a plain event takes its place and that day's repeat is deleted. Deleting one repeat
  or the whole event works. Changing the whole repeating event isn't possible from the board in Google's calendars
  (Home Assistant can't re-make its repeat rule), and the board now says so.
- **Fixed:** opening an existing event on a tablet no longer puts the cursor in its title, so the keyboard doesn't
  pop up over the event just to look at it. Adding a new event still starts in the title.
- **Fixed:** on older tablets and wall displays (Android 8, Silk on an Echo Show) a card that was taller than the
  screen ran off the bottom and couldn't be scrolled, so Save was out of reach. Cards now fit older browsers too
  (including Chrome < 79), show a scrollbar so it's clear they scroll, and the event card keeps Save and Cancel
  in view.

## 1.6.2 — The Docker image and the Home Assistant app
1.6.1 for Docker and Home Assistant: their image for 1.6.1 failed to build, so they stayed on 1.6.0. Nothing you
do on the board changes, and a board updated with `deploy/update.sh` has had 1.6.1 already.
- **Fixed:** the image's screens are built once, on the build machine's own platform, instead of again under
  emulation for the Raspberry Pi (arm64), where the build crashed.
- **Fixed:** when a release stops partway, running its failed parts again finishes it, instead of failing
  because the tag and the release are already there.
- The README starts with badges: the latest release, the build, Node.js, Docker, the Home Assistant app, the
  license and the demo.

## 1.6.1 — Updates
Nothing you do on the board changes.
- **Updated:** the libraries the board is built with, to their latest fixes: the fonts, the passkey library
  (`@simplewebauthn/server`), the request limit (`express-rate-limit`) and the tools that build and test it.
- Dependabot's library updates now release themselves: each of its pull requests gets the next patch version
  and a line here, so merging it is all there is to do.

## 1.6.0 — The paper planner
- **New: 📆 6 month outlook** (by Colby Way). This month and the next five on one screen, or four months, each a
  small calendar with its events. Tap a month to see it larger; add or change events from there. Its ⚙️ picks how
  many months, the events' size and font, and whether long names wrap, for that screen; the wall's are set in the
  admin console → 📺 Screens. Look at earlier or later months, and it comes back to this month next time. Made to
  work on small screens too: the buttons never cover a month; when a day is too narrow for names, each event shows
  as its emoji or a dot in its color, and tapping a day shows its events in full, to change one or add one there; a
  phone shows one month across, scrolling down through them. Each month shows in its own style, as it is on the
  board: a month given its own colors, fonts or background in 🎨 Board style looks the same here, with its colors
  kept readable on it. A month opened larger grows out of its place in the outlook and shrinks back into it when
  closed, and a tapped day's card pops up from that day (no motion where motion is turned down).
- **New: event size on the month** (by Colby Way). 🎨 Board style → Event size: tiny, small, normal or large. On a
  day with nothing at the top (no trash day or countdown), its events start beside the day's number, so a busy day
  fits more.
- **New: name the sections yourself** (by Jon Schiavi) (⚙️ Settings → 🏷️ Section names). Call the Meal Plan “School lunch”, or Up Next
  “Will's day” — whatever your family actually calls it. The name shows wherever that section does: on the wall, in the
  Notes column, under the week, and in the lists that pick them. Leave a box empty for the name it came with.
- **New: arrange the spaces under the week** (by Jon Schiavi) (⚙️ Settings → Week → ⊞ Arrange the spaces). In 🗓️ Week's Split View you
  could pick one thing for the left and one for the right; now you can drag each one to move it, drag its corner to make
  it bigger or smaller, and put up to six under one week. Buttons beside the picture do the same without dragging, so it
  works with a keyboard too, and **↩︎ Back to two spaces side by side** puts it back. A week nobody has arranged looks
  exactly as it did before.
- **New: a long list can scroll** (by Jon Schiavi) (⚙️ Settings → Week → A long list). A list too long for its space still ends with
  “+3 more”, which is right for a wall nobody touches; choose **Scrolls to the rest** and it keeps every line for you to
  scroll through with your finger, which suits a tablet or a touch screen on the wall.
- **New: ✍️ write in the days, like a paper planner.** Tap ✍️ Write in, tap a day and type “swim 6” or “piano
  4-4:30”; Enter puts it on your calendar, and Tab moves to the next day, so a whole week goes in quickly. A time you
  write is used as it is. With no am or pm, the board looks at your calendar: if swim is usually in the morning (or
  Sam's swim is), it picks the morning. It shows what it read before you save, with AM?/PM? and All day to fix it,
  and it remembers a fix for next time. ⚙️ Settings → ✍️ Writing in the days says where a bare number's morning
  starts.
- **✍️ Write in with a pen.** On an iPad with an Apple Pencil, or an Android tablet with a pen, write right on the line
  and the tablet turns your handwriting into text (Scribble on an iPad; on Android, S Pen or Gboard handwriting, which
  may need turning on in the tablet's settings). There's no Enter key on a pen, so tapping the next day saves what
  you wrote, like moving down a paper planner, and so does ✓ Save or ✍️ Done writing.
- **New: 🎨 Our drawings — scan a chalk drawing in as a picture.** Made for the drawings on the chalkboard on your
  wall: ⭐ Pictures → 🎨 Our drawings → **📷 Scan a drawing**, pick a chalkboard or paper, take a photo or choose one
  you already have, drag the dots around the drawing, and keep it. Each chalk keeps its own colour, with the solid
  strokes bright over the softer colouring-in, like the kids' stickers. It's on the board to place like any picture.
- **New: keep one part for all months** (asked for by Colby Way's family). 🎨 Board style opens on just this month,
  so a font picked in December was gone in January. The switch at the top now reads **December only | All months**,
  and on December only each part you change (a font, a color, the background) has **↻ Keep for all months** beside
  it: tap it and that part carries over to every month, while the rest stays December's. On All months the buttons
  go, since everything there is already for every month.
- **New: each person in their own color.** Write “Sam” in an event and it shows in Sam's color on the month, in
  the outlook and in Up next, with nothing to pick. The colors come from the family list in 🧹 Chores → Change
  the chores, where each person now has a color you can change; until you do, everyone gets their own chalk
  color.
- **New: 📝 This month, a notes box for the month.** Pick it as a page in the Notes column. Add lines like
  “Book Nora's checkup” or “Field trip money due” on a screen that edits; they belong to that month and stay
  with it, so next month starts with a clean box and last month's are still there to look back on.
- **New: 🗓️ Plan next week.** On Sundays a **🗓️ Plan next week** button sits beside ✍️ Write in (any day, it can
  be a quick button). It shows last week's events on the same days next week, ticked; untick what isn't
  happening again and add the rest in one tap. Anything next week already has, like a repeating event, isn't
  offered twice.
- **New: 🖨️ print the month.** ☰ Menu → 🖨️ Print the month (or 🖨️ in the 6 month outlook) gives a clean copy on
  white paper, in your board's fonts, with the month's notes underneath, for the fridge or a backpack.
- **New: chores that take turns.** In Change the chores, a chore with several people can be **🔄 Take turns**:
  one person's turn each day, week or month, in the family list's order. It shows under whoever's turn it is,
  only their tablet can tick it off, and it moves on to the next person by itself.
- **New: 📋 the chore chart.** On the Chores page, **📋 Chart** shows the week like the paper chart on the fridge:
  each person down the side, the days across, a ✓ for each day a daily chore was done. Today's boxes tick off
  right there. A chore people take turns at only has a box on that person's days.
- **New: stickers that become events.** Put a sticker on a day and a **📅 Make it an event** button comes up. It
  opens ✍️ Write in on that day with the sticker's name, ready to change ("Soccer 9", or just "Soccer" to use its
  usual time). ✕ keeps it just a sticker.
- **New: cross out and draw across days.** While ✍️ Writing in, a pen line through an event asks "Cancel Piano on
  Wednesday?" and takes it off the calendar. A line from one day to another makes one all-day event over those
  days (write what it is). A finger still swipes and taps as before.
- **New: Home Assistant alerts (the Home Assistant app).** The admin console → ⚙️ Board → Home Assistant alerts:
  pick something in Home Assistant, a state and the words ("🚗 The garage is open"). While it's in that state,
  the words wait at the top of the Notes column on every screen, and go when it changes.
- Updating from 1.5 is tested with a full board's database: chores, streaks, jars, notes and drawings are kept.
- **New: ▤ Minimal, an idea from Jon Schiavi.** ⚙️ Settings → This screen → Layout: the month and today at a
  glance for a small tablet or a phone, with everything the board does. It keeps the board's chalk look;
  **▭ Plain** (system letters, flat colors, light or dark) is there as an option. Standing up, Today, Tomorrow,
  chores and meals are under the month; sideways, beside it. A phone goes Minimal by itself and opens on a List of
  the days ahead. Drawings, stickers, the border and photos are set aside on that screen, never changed. The wall's
  is picked in the admin console → 📺 Screens.
- The wall downloads less: the sticker maker now comes only to a screen that makes a sticker.

## 1.5.3 — Before asking for testers
- **Fixed:** going back during the first-time setup to change the username (or setting up in a second tab) left
  an unfinished admin in 👪 People for a few days. It couldn't sign in, but looked like a second admin. Now only
  the admin who finishes setup stays.
- **Running Home Assistant?** The admin console's first-time setup now says so: install the board as Home
  Assistant's app instead, where Home Assistant's admins are the board's admins and there's no setup code.
- **Fixed:** in the Home Assistant app, when the board couldn't reach Home Assistant, the admin console said
  "Only Home Assistant admins see the admin console", even to its admins. Now it says Home Assistant can't be
  reached right now, and to reload in a minute.
- **Fixed:** if the board, as the Home Assistant app, was opened from the sidebar but the request didn't come
  from Home Assistant's own proxy, the page loaded blank. Now it says why, and the app's Log tab says from where.
  Nothing is trusted because of it.
- **Smaller updates for Docker and the Home Assistant app:** the fonts, icon sets and the menu reader's language
  data (about 190 MB of the image) are now layers of their own that come out the same on every build. An update
  downloads them again only when one of them actually changed; most updates are about 60 MB instead of about
  250 MB.
- **The plans, in the open:** [ROADMAP.md](ROADMAP.md) is what's planned next (1.5.3, 1.6.0 and later ideas), and
  [ROADMAP-HISTORY.md](ROADMAP-HISTORY.md) keeps how each earlier release was planned, as it was written. The
  separate PLAN files are in it now.
- **Tested on a real Home Assistant OS:** a new check boots Home Assistant OS, installs the board's Home Assistant
  app through its Supervisor, and opens every page, from the sidebar and on port 3002. Nothing on it asks to
  create an admin: Home Assistant's admins are the board's admins.
- **Every release is tested first, in the open:** a release runs every test (browsers, Home Assistant, Docker),
  each shown in its run, before anything is published. Then it installs that release as the Home Assistant app
  on a real Home Assistant OS, and the app is offered the update only if that passes.

## 1.5.2 — Safer pictures
A security check-up, from GitHub's code scanning: nothing you do on the board changes.
- **Fixed:** a color picked with **+** reaches a picture only as a color: anything else in the color box is
  left out of the picture's address, for a Game Icons picture and for a doodle or sticker on a light board.

## 1.5.1 — Updates
Nothing you do on the board changes.
- **Updated:** the libraries the board is built with, to their latest fixes, among them the picture library
  (`sharp`), which fixes some memory leaks when resizing pictures.

## 1.5.0 — Try it in your browser: school lunch, kids' stickers and backups
- **A demo in your browser:** [try the board](https://www.joshua-d-miller.com/projects/family-chalk-planner/demo/) with a sample family, nothing to install: the wall, the family
  screen, Lily's tablet and the admin console, with a bar to switch between them. A change on one screen shows on
  the others. Nothing is kept: a reload starts over. Each release carries the demo as `demo.zip`.
- **School lunch on the board:** each school day's lunch on its day, from a school's monthly PDF menu in Google Drive
  (the board reads the menu's picture itself) or a Nutrislice menu, for up to 8 schools. Tap a day for the whole
  menu; 🍎 School lunch shows the month's menu. Each screen picks which schools it shows, a kid's tablet shows its
  kid's, and screens remind you to add next month's menu. Only what was read is shown, never a guess. Add one in
  ⚙️ Settings → 🍎 School lunch; nothing changes until you do.
- **🖍️ Kids' drawings become stickers:** in ✏️ Draw → ⭐ Pictures → 🖍️ Kids' drawings, **📷 From a drawing**
  takes a photo of a drawing on paper, finds the paper's corners (drag them to fix), and turns the drawing into
  chalk: the colouring-in soft, the lines bright over it, so a pen line through a crayon sun stays a line. Two
  sliders fix shadows and faint lines. A sticker put on the board draws itself in on the screens watching. Only
  the finished sticker is kept, never the photo, in its own file on the board (`kids-drawings.db`, in the
  nightly backups and downloaded and restored on its own in the admin console's 💾 Backup). A kid's tablet has
  **📷 Make a sticker** and **🖍️ My stickers**: what a kid makes waits for a grown-up to put it on the board or
  keep it *Just for them*, and a kid can delete their own after saying yes twice. On by default; the admin
  console's ⚙️ Board turns it off.
- **Backups in the admin console:** ⚙️ Board → 💾 Backup downloads the whole board as one file (settings,
  people, screens, chores, notes and pictures) and restores one, or one of the nightly copies, with no terminal.
  A file that isn't a board backup is refused, and the board as it was is kept as a copy, so a restore can be
  undone. The board restarts with the backup in a few seconds. Two restores in the same second each keep their
  own copy of the board as it was, so either can still be undone.
- **🏠 A Home Assistant page:** your Home Assistant dashboards on the board, the whole page, to pin and swipe
  to. With more than one, tabs switch between them. An admin adds the address and the dashboards in ⚙️ Settings
  → 🏠 Home Assistant, and only that address can be shown in the board. Home Assistant needs one line in its
  settings first (the user guide, 🏠 Home Assistant). Nothing changes until it's added.
- **✍️ The month draws itself in:** the first tap on a screen in a new month traces the grid in chalk and
  writes the month's name, then the days and pictures come in (about 3 seconds; another tap skips it). It never
  plays at midnight to an empty room, only once per screen per month, and never with "reduce motion". On for new
  boards; on a board that updates it starts off: turn it on in ⚙️ Settings → This screen, or for the wall in the
  admin console → 📺 Screens.
- **🚶 When nobody's around, and wake on motion:** each wall or family screen can turn its display off after 5, 15,
  30 or 60 quiet minutes, any time, except overnight or only overnight (admin console → 📺 Screens, or a family
  screen's own ⚙️ Settings). Someone walking in wakes it: Fully Kiosk's motion detection, a Home Assistant motion
  sensor, or the screen's own camera (compared on the screen; no picture leaves it). Motion also shows the calendar
  on a screen in its overnight look, as a tap does. Nothing changes until you pick it.
- **🗂️ Past months, in ✏️ Draw:** bring back what you drew before. It opens on last year's same month, with
  its calendar and art; tap or drag over what you want (or tick it in the list), then place it on this month
  like a stamp. Nothing is copied by itself, and the old month stays as it was.
- **🍂 Seasonal doodles:** about a dozen new chalk doodles for each season (a snowman, mittens and New Year's
  fireworks; an umbrella, a kite and a ladybug; ice cream, a sandcastle and a sailboat; a pumpkin, a school bus and
  a pie), first in ⭐ Pictures' Winter, Spring, Summer and Fall packs, with the pictures already there. On a
  light background (like the whiteboard) their white chalk is drawn dark so they show.
- **A stamp can go in a pack:** ★ Save as stamp asks *Where it goes*: Your designs (as before) or any pack in ⭐
  Pictures, where it shows first, under *Yours*. A snowman you drew this year is in Winter next year. Stamps saved
  before stay in Your designs.
- **Adding a language is easier:** one file and one line (CONTRIBUTING.md → Adding a language), and a check lists
  the words still to translate. A language that's partly done can come in: the rest stays English. Nothing changes
  on your board.
- **A name and HTTPS for the board, step by step** ([docs/a-name-and-https.md](docs/a-name-and-https.md)): a name
  on your home network (Pi-hole, AdGuard Home or the router) and a certificate, from a real domain through Let's
  Encrypt or a home-only name like `chalk.home.lan`. HTTPS keeps screens awake and lets the camera and passkeys
  work. It also shows how to check that the connection is post-quantum (safe from recordings decrypted later).
- **A Proxmox helper script** (`deploy/proxmox/`), in the community-scripts style, to be submitted to their
  repository: one command on a Proxmox host makes a container and installs the board with its own installer.
- **Security fix:** the admin console's settings, people and security could be reached by a signed-in screen
  that wrote the address in other capital letters (like `/api/Users`) or with a `/` on the end. Capital letters
  still work in addresses (`/Admin`, `/Edit`), and now get the same checks.
- **Fixed:** tidied what GitHub's code scanning flagged: the board's log lines can't be split by a name or a
  message from outside, a dark doodle's and a sticker's colour can only be a colour, and the demo's random numbers
  are even.
- **Fixed:** a kid's sticker just placed could stay drawing itself in, instead of becoming its picture, when the
  board changed again in those first seconds (most often in Firefox).
- **Fixed:** a picture couldn't be placed while the board was asking whether to hide the events under some art:
  "Tap the board where it should go" didn't show. It shows now, and the question comes back once it's placed.
- Security: the lint tools' copies of minimatch and cross-spawn are updated past two security bugs (a slow
  pattern in minimatch, and a Windows-only command injection in cross-spawn). Neither is part of the board itself.
- The board's own tests: four test files had a port in common with another, so a run could fail for no reason. Each has its own now. Nothing changes on your board.

## 1.4.3 — Fixes
- **Fixed:** the weather could go missing from the Notes column for good: if the board couldn't get the forecast
  when a screen loaded, the screen never asked again. The board now tries again every minute until it has one
  and shows it on every screen, gets a new forecast every 10 minutes (so the wall's temperature keeps up through
  the day), keeps the last good one while the forecast can't be reached, and says why in its log.
- **Fixed:** while the weather service was busy, the board kept asking it, several times for each screen,
  which could keep a home turned away. Now it asks once however many screens want the weather, and after a
  failed try it waits (a minute, then longer, up to 10 minutes) before asking again.
- **Fixed:** in 🗓️ Week's Split View, a border's pictures (the lights) went over the Meal Plan and the other spaces
  under the week. The border now goes round the week and the spaces together, with the spaces inside it.

## 1.4.2 — The C9 lights, on every screen
- **Fixed:** after 1.4.1, a screen that had shown the lights before kept the old round bulbs: screens keep a
  picture for a year. A picture's address now changes with each update, so a picture redrawn in an update
  shows everywhere.

## 1.4.1 — Today's pickup, and C9 lights
- **Fixed:** the trash pickup in the Notes column now moves to the new day by itself at midnight. It said
  “Tomorrow” until the board was reloaded (the weather there too).
- **The twinkling lights are C9 bulbs**, the classic cone-shaped Christmas lights with a ribbed socket: in the
  lights border round the calendar, and on the twinkling garland and string of lights.

## 1.4.0 — Kids & family
- **New: morning and bedtime routines.** A daily chore can be part of the morning or bedtime routine, at a time.
  A routine shows as its steps in order, the next one marked, with how many days in a row it was finished
  (“⭐ 5 mornings in a row”).
- **New: pictures on chores**, from ⭐ Pictures, for kids who can't read yet: big in a routine on a kid's tablet.
  The picker keeps to one style, Colorful or Chalk, so a routine's steps match.
- **New: jars that fill themselves.** A jar can belong to someone: each chore they finish, and each whole
  routine, drops a piece in. Undoing it takes the piece back out.
- **New: 🌟 My day**, a kid's day, extra large: today's events with their name (and the family's), their
  routines, and the next countdown in sleeps.
- **New: countdowns between activities.** A timer can count to a clock time (“We leave” until 8:15), and every
  timer shows as a ring of chalk that shrinks as the time runs out; a kid's tablet shows the running ones big.
- **New: big days.** ⚙️ Settings → Birthdays → Big days: on a birthday, or a day starred for a countdown, the
  board gets a border, the name big in Notes, and a little confetti.
- **New: chalk notes from a phone.** ✏️ Chalk note: write a few words or draw with a finger, and it shows at the
  top of the Notes column on the wall. Each is wiped by itself a day later.
- **A festive garland** under a kid's countdown instead of the paper chain: lights for Christmas, eggs for Easter,
  pumpkins for Halloween, hearts for Valentine's, balloons for a birthday, flags for anything else.
- **New: quick buttons beside the ☰** (by Colby Way). With the ☰ in a corner, a screen can have up to 6 quick
  buttons beside it (⚙️ Settings → This screen): ✏️ Decorate, 📍 Back to today, ⚙️ Settings, ⛶ Full screen, a page,
  ↻ Reload and more. 📍, ⚙️ and ⛶ can go in the Notes column's row too.
- **Fixed:** a holiday border now goes all the way round a taller board (by Colby Way).
- **New: the screen off for real through FreeKiosk or Home Assistant.** Admin console → 📺 Screens → 📴 Screen off
  through: a FreeKiosk tablet's address (its REST API), or a Home Assistant switch (in the Home Assistant app).
  The board turns it off when the overnight hours start and on again when they end.
- **Firefox and WebKit** (Safari's engine) run the browser tests in CI too, and they all pass. What they found:
  - **Fixed:** a swipe through the slideshow could crash the page in Safari's engine (it tried to drag the photo).
  - **Fixed:** in Firefox, a long press on a menu tile didn't pin it (Firefox dragged the link instead).
- **Fixed:** removing an event that was starred for a countdown left its countdown behind.
- **Fixed:** the admin console's Updates could still say “Update now to v1.2.3” after the board was updated
  another way (Docker, Home Assistant, install.sh): an old status is no longer shown.
- **Fixed:** 📷 Albums had the looser security rules of the board's other files instead of the pages' strict ones.

## 1.3.0 — Screens that look after themselves, and more albums
- **New: what each screen does overnight.** In the overnight hours a screen can show the slideshow (as before), the
  calendar dimmed, a big dim **night clock**, a black screen, **turn the screen off**, or do nothing. A family screen
  picks in ⚙️ Settings → This screen; the wall's is in the admin console → 📺 Screens → 🌙 Overnight. A tap shows
  the calendar for 5 minutes. Under a dark screen nothing else moves (no weather, no GIFs).
- **New: turn the screen off.** In Fully Kiosk the screen really goes off, and comes back on when the overnight
  hours end. Anywhere else the board stops keeping the screen awake, so the device's own screen sleep turns it
  off (see the wall screens guide).
- **New: 🌙 Overnight hours, a section of its own** in ⚙️ Settings, with the days they're for and up to 3 more
  times (weekdays while everyone's out, say). A time past midnight belongs to the day it starts. Boards that
  had overnight hours keep them, every day, as before.
- **New: good morning.** When the overnight hours end, the first tap on a screen shows today's events and the
  weather for 30 seconds.
- **New: the month arrows can fade** when nobody's touching the screen (the usual on a family screen), stay, or
  go: ⚙️ Settings → This screen → The month arrows. **Tap the month's name** to go to any month of any year;
  ↻ Start the board again is there now too (what that tap used to do).
- **New: swipe through your pinned pages.** From the calendar a swipe to the left goes to the first pinned page
  (Chores when nothing's pinned), on through the others, and back to the right. Dots show where you are, and a
  page you swiped to goes back to the calendar after 2 quiet minutes (or 1, 5, 10 or never: ⚙️ Settings → This
  screen). The admin console → 📺 Screens picks any screen's pages to swipe to (the wall's too), its month arrows
  and how soon its pages go back.
- **New: more photo albums.** Admin console → ⚙️ Board → Photos → **More albums**: up to 8 more, each a shared
  album's link or an album on your Immich server (or Favorites, "on this day", or **a person** Immich knows:
  `person:Nora`). Only albums set up there can
  ever be shown.
- **New: Immich videos and memories.** Admin console → ⚙️ Board → Photos → **Videos: Videos too**, and videos
  (up to 2 minutes each) play in the slideshow, a slide of their own, without sound. A more album can be
  `memories`: Immich's memories for today.
- **New: which album shows where.** ⚙️ Settings → Photos picks the album beside the month's name and the one in
  the slideshow; a month can have one of its own (Christmas in December), and each overnight time can pick its
  own.
- **New: 📷 Albums**, a page with every album and its cover: tap one to play it full-screen, swipe for more, tap
  to stop. It shows once there's more than one album.
- **New: 📡 Now in the admin console → 📺 Screens:** what each screen shows right now, and whether it's kept
  awake. A screen that *can't be kept awake here* needs HTTPS (or its kiosk app's own setting).
- **New: the chalk look.** 🎨 Board style → **Chalk**: a **Chalk marker** board (bright and smooth, with a soft
  gloss) or **Stick chalk**, where everything written catches the board's grain like real chalk; a grid drawn
  **by hand**; and a board that looks **lightly** or **well used**, with eraser swipes and dust. Made once at the
  screen's own resolution, so it stays sharp and never slows a wall down.
- **New: lettering for the month's name.** 🔤 Month title → Lettering: a white outline like a sticker, inline, a
  drop shadow or neon, and marker streaks across the letters.
- **New: a look for each picture.** Select a picture and tap 🖍 for the next look: colored in with chalk marker
  (with a highlight, or a white outline like a sticker), only its outline in its own colors, or stick chalk. The
  board style picks the usual one. Each is drawn once, at the size it's shown, and kept.
- **New: flight paths.** ✏️ Draw → **Path** draws dashes, dots, dashes and dots, or little hearts, each laid down
  by hand. Select a picture and tap **✈ Add a path**: draw where it's been, and it lands at the end, facing the way
  it went. The two move together.
- **New: Doodles.** A pack in ⭐ Pictures of chalk doodles drawn for the board: flowers, a bee, hearts, stars,
  sparkles, a sun, swirls and leaves; a hand-drawn circle, a squiggle and an underline for big days; frames to
  go round an event that spans days, ribbon banners, and corners for every season.
- **New: a ribbon banner behind the month's name** (🔤 Month title), in the outline's color.
- **New: writing from neat to loose.** When you write on the board, pick Neat, Loose or Very loose: each letter
  is tipped a little and bobs up or down, the way chalk writing does.
- **Quicker on the wall:** a wall downloads about 30% less when it starts. The editors, the pages and the Spanish
  words load only on the screens that use them, ahead of time where they do, so nothing waits when you tap.
- **Screen care:** a paired screen moves the whole board by a pixel every 15 minutes, round a small square, so
  nothing stays on the same pixels all day.
- **For checking a slow screen:** add `?perf` to its address for a small box with its frames a second, how busy
  it is, its memory and how much it draws. A test now keeps the wall's download under a limit.
- **Steadier:** a screen that's been up all day starts again fresh once a night while it's asleep (only while it
  can reach the board), and one left open from before an update loads the new version instead of failing.

## 1.2.8 — Safer pictures, links and limits
A security check-up, from GitHub's code scanning: nothing you do on the board changes.
- **Fixed:** "Add from link" could be pointed at the board's own computer or your home network with an address
  written the IPv6 way (`http://[::ffff:127.0.0.1]/`), which slipped past its private-network check. It's turned
  away now, like every other private address.
- **Safer:** every picture the board brings in from elsewhere (album photos, web pictures and their thumbnails,
  animated emoji, pictures from a link or an upload) is drawn again as a new picture before it's kept, so
  anything hidden in the original (a script, a second file tucked on the end, where a photo was taken) never
  comes along. GIFs still move with their own colors (unchanged unless a frame shows more than 255, the most a
  GIF frame holds), photos stay the right way up and as sharp as before (kept at quality 95 with full color
  detail, at their own size), and an animated emoji's still picture is now a PNG in the size each screen shows it
  (256 to 2048 pixels across): sharp even filling a 4K wall, and a small one never holds a big picture in a wall's
  memory.
- **Safer:** one check for every address the board fetches from (an Immich or calendar server, an album, and
  what those answer with): plain web addresses only, never one with a password in it or one no real server has,
  checked again where its name leads and on every redirect; the sign-in only goes on to the same server
  (never to another port, never down from https to http; up to https only on the matching port). Your own network is still fine for Immich and calendars, and iCloud's own servers still work.
- **Safer:** a limit on requests a minute, counted for each signed-in person, paired screen and Home Assistant
  person (anyone else by address), so a stuck device can't wear the board down. Far above what a home's screens
  use; sign-in and pairing keep their own, tighter limits.
- **Safer:** files the board keeps are always inside their own folder and written in one step; odd names in a
  board style, a month's look or a cookie are ignored (a style tweak named `__proto__` could make that request
  fail); what a screen or a sign-in sends can't start a fake line in the server log, and a screen's crash
  report still shows its steps one per line.
- Docker's actions in the release workflow are pinned to exact versions.
- **Note for a 32-bit Raspberry Pi OS:** keeping new pictures needs Bookworm or newer (the image library that redraws
  them needs it). On an older one the board still starts and shows everything it has, but new pictures aren't kept
  and the server log says why; the 64-bit Raspberry Pi OS, or Bookworm, fixes it (docs/install.md → Node.js).

## 1.2.7 — No crash when the board's answer is cut short
- **Fixed:** now and then a screen showed "A screen crashed" (seen in Firefox, on the board and while editing it),
  saying `e.photos is undefined`. When the board's answer to a screen didn't come through whole (cut off while the
  board restarted, say, or a page from something in between instead of the board's answer), the screen took it as
  an empty answer, and the photos had nothing to count. Such an answer is now treated as one that didn't arrive:
  the screen keeps what it already had and asks again on the next change, and the photos read safely either way.

## 1.2.6 — Art drawn on a layer of its own
- **Fixed:** now and then, tiny blue or green dots could show up at the edges of clip art and words, mostly where
  they sat on or near the calendar's lines, until the page was reloaded (seen on an Apolosign). The art was painted
  in together with the calendar's lines and boxes, and on some screens a repaint of either left stray pixels there.
  The art is now drawn on a layer of its own and laid over the calendar (or under its writing, for art put behind),
  so neither is painted into the other. It's drawn at the screen's own resolution, as sharp as before; while zoomed
  in to draw it's painted in again, so it's never a stretched copy.
- 1.2.5's ⚙️ Settings → This screen → Drawing tests are gone: there's nothing to try out on the screen.

## 1.2.5 — Drawing tests, to find where stray dots come from
- **New:** ⚙️ Settings → This screen → **Drawing tests**, for a screen that shows stray dots or seams the board
  doesn't draw (tiny blue or green dots by art, on an Apolosign, until the page is reloaded). Each test changes
  one thing about how the board is drawn on that screen, and none of them makes it less sharp: pictures kept
  still (no GIFs moving now and then), the art on a layer of its own apart from the calendar's lines, or the chalk
  colors in art drawn flat. Trying them one
  at a time shows where the dots come from. Below them are the screen's own details: its browser and version, the
  graphics the browser reports, its size and pixel ratio, and the board's scale. The tests are kept on that screen
  only.

## 1.2.4 — The week's Notes column, with Split View too
- **Fixed:** with 🗓️ Week's **Split View** on, the Notes column on the week showed only the weather, trash day and
  countdowns, whatever pages were picked for the week (🗒️ Notes, or ⚙️ Settings → Notes column). It now shows the
  week's own pages, leaving out any that's already under the week so nothing shows twice. A week that was never
  given its own pages still shows just the weather, as before. ⚙️ Settings → Notes column says so when Split View
  is on.

## 1.2.3 — The ☰ button stays out of the slideshow, on every wall screen
- **Fixed:** 1.2.2's fix for the ☰ button over the slideshow's photos needed a newer browser than some wall screens
  have (one older than Chrome 105, such as an older Android tablet's). The button and the tab bar now step aside for
  the slideshow on every browser the board supports.

## 1.2.2 — The ☰ button stays out of the slideshow
- **Fixed:** on a screen that uses the ☰ button instead of the cork, the button (and the ✏️ beside it) floated over
  the photos in the slideshow. It now steps aside while the slideshow is on and comes back with the calendar, as it
  already did for a card or the menu. The tab bar on phones and tablets does the same. A browser test now checks
  this.

## 1.2.1 — Each screen's own Notes column, and sharp on every screen
- **Each screen's own Notes column, on the month and on the week:** tap **🗒️ Notes** on the board (it sets the view
  you're on) or go to ⚙️ Settings → Notes column → This screen. Each view picks its own pages (up to 3), what the
  bottom's little switch can flip to, and whether the column shows at all; with it off the calendar takes the whole
  board (art on the days moves across with them, so it stays on its day). A screen that hasn't set its own shows
  the board's (⚙️ Settings → Notes column → Every screen), and the admin console → 📺 Screens sets any screen's (the wall's
  too) the same way: on or off, its pages and the bottom's switch, for the month and the week.
- **Sharp on every screen, drawn at its own resolution:** the board is now sized with the browser's zoom instead
  of being stretched as one layer, on Chrome, Edge, Android screens (the Apolosign too) and Firefox. Its lines and
  boxes land on the screen's own pixels, which fixes the smears and seams that could show up now and then along the
  edges of boxes on a 1080p screen (a stretch of 1.53x). The chalk and surface textures are painted at the
  screen's resolution too, never stretched up. Art stays on the same days on every screen. iPads and Safari draw
  it as before.

## 1.2.0 — Made for the wall screen, and en español
- **En español:** the board in Spanish, everywhere: the board itself, ⚙️ Settings, the app pages, the menus and
  cards, the messages, the setup guide and the admin console. Pick the board's language in the admin console →
  ⚙️ Board, and any screen can pick its own (⚙️ Settings → This screen, or 📺 Screens in the admin console), so the
  kitchen can be in Spanish and a tablet in English. What the family wrote (events, meals, chores, names, the
  writing on the board) stays in their own words; holidays and the month and day names are translated. The guides
  in `docs/` are still in English.
- **A setup guide for a new board:** right after the admin account is made, the console walks through the board's
  name and time zone, the weather, the calendar, the photos and pairing the first wall screen, one step at a time.
  Any step can be skipped, and **🧭 Setup guide** runs it again later.
- **A new ☰ menu:** only for getting places. The pages are big tiles, easy to hit from across the kitchen;
  **press and hold** a tile to pin it to the bar (a small 📌 marks the pinned ones). The calendar's tools are a row
  of chips at the top of the drawer. At the bottom: **🖥️ This screen…** (the screen's menu, its look, sleeps or
  days and the rest, in ⚙️ Settings; a family screen too) and **↻ Reload**. Everything fits on a wall screen without
  scrolling.
- **The menu in the Notes column** (Colby Way's dock): another choice for a family screen's menu, beside the cork and
  the corner button. The ☰ and up to 3 buttons you pick sit in the last row of the Notes column, so nothing floats
  over the board: + Add event, ▶ Slideshow, 🗓️ Week / 📅 month, Decorate, a page (chores, meals, reminders, timers,
  pantry, jars) or Reload. Pick them in ⚙️ Settings → This screen.
- **Family screens do everything but freehand drawing:** a family screen can now set the month's title (🔤 Month
  title) and open ⚙️ Settings for the board's own parts (holidays, birthdays, photos and the slideshow, the Notes
  column, 🗓️ Week and This screen), without a parent signing in. The calendar and trash day stay the admin's, and
  freehand chalk and paint pens stay on phones and tablets, where they're accurate.
- **⚙️ Settings opens over the board** on a wall or family screen (and a computer), like every other card, with a
  ✕: the parts down the side and the one picked beside them, so closing it puts you back where you were. On a phone
  or tablet it's still a page. Checkboxes are on/off switches, and the slideshow's timing (5 to 120 seconds) and
  brightness are sliders. **🗓️ Week** has its own part (where the week starts), and **🖥️ This screen** now holds the
  screen's menu and its look of cards and menus too.
- **🗓️ Week from today:** a screen's Week can start on today and show the next 6 days, instead of starting on Sunday.
  Set it in **⚙️ Week** (in the Week page's tools, or ⚙️ Settings → Week), and for any screen (the wall too) in the
  admin console → 📺 Screens. The arrows go a week at a time from there, and a week that starts at the end of one
  month shows all its events.
  (Colby Way built this too, on his own board.)
- **🗓️ Split View** (Colby Way's idea): the week as a band across the top, so it no longer leaves a tall empty
  space, and one or two things under it, picked for each screen in ⚙️ Week: **photos** (the whole photo, centered and
  never stretched; swipe for the next or the last), **room to draw**, the **meal plan**, the **pantry**, the **reward
  jars**, **chores**, **reminders** or **up next**. The Notes column then shows the weather, trash day and
  countdowns. The admin console sets the wall's.
- **Fill the screen** (Colby Way's idea, for his 2K screen): the board is drawn about twice as wide as it is tall,
  so 16:9 and 16:10 screens had bands above and below. Turn on **Fill the screen** (⚙️ Settings → This screen, or
  🎨 Board style → Style → On this screen; the admin console sets the wall's) and the days get taller instead.
  Drawings and pictures move down with their days and keep their size, and anything drawn on a taller screen shows
  on the same day on every other screen.
- **The wooden frame is optional**, for each screen (🎨 Board style → Style → On this screen): a screen that sits in a
  frame of its own can leave it off.
- **Screens on the wall don't zoom, and stay awake:** on the wall, a family screen or a kid's tablet, a pinch or a
  double tap no longer zooms the page by accident, and the screen asks the browser to stay on while the board shows
  (and again when it wakes). Tablets signed in to draw still pinch to zoom in.
- **Node.js 26 on 64-bit machines:** a new install on a 64-bit machine needs Node.js 26 (the installer sets it up),
  and updates now move a NodeSource install up to it overnight too, not only on Update now. A board that can't move
  up keeps running and the update says why. 32-bit Raspberry Pi OS stays on Node.js 22 until April 30, 2027.
- **A guide for every wall screen** ([docs/kiosk.md](docs/kiosk.md)): Android with FreeKiosk (and its Home Assistant
  controls) or Fully Kiosk, Linux and Raspberry Pi with Chromium in kiosk mode, Windows with Edge kiosk, and Mac:
  full screen, awake, starting by itself, and what to do when a screen is slow.
- **Low-power screen** (⚙️ Settings → This screen, or the admin console for the wall): for a slow wall screen, nothing
  moves (no weather motion, GIFs or fades) and the chalk is drawn plainer, so taps and moving pictures keep up.
- **The big jar** (from Colby Way's board): on a screen that edits, tap a reward jar in the Notes column and it opens
  big. Drop in a heart, rainbow, star, lightning bolt or critter, take one out, and when it's full, **★ Reward!**
  celebrates and empties it. A jar that fills up bursts into confetti.
- **Hide the − / + / Fit buttons** (from Colby Way's board): ⚙️ Settings → This screen, for a touch screen that never
  zooms. It's kept on the board, so a cleared browser keeps it.
- **A tap on the month's name reloads the board** (from Colby Way's board), on family screens and tablets. Not on
  the wall, and not while drawing.
- **Swipe the slideshow** (from Colby Way's board): right to left for the next photos, left to right to go back
  through the last ones, which helps with a big album. A swipe doesn't close the slideshow, and the next photos wait
  their full time after it.
- **A ✕ on every page**, at the top right like every card: back to the calendar (Colby Way's back button on
  Settings, for every page).
- **"Discard your changes?"** A card with changes not saved yet (an event, a meal, a reminder, a jar, the chores,
  the board style, a month's title or border, writing on the board) asks before the ✕, Escape or a tap outside closes
  it: **Keep editing** or **Discard**. A card with no changes still closes at once, and Cancel still cancels.
- **Your styles** (🎨 Board style → Style): **Add to your styles** keeps the colors, fonts and background by name, to put
  back in one tap later (up to 20, for the whole board). **Copy style code** gives a short code to paste into another
  family's board (**Use it**); a photo background stays on your board.
- **"Hard to read on this background"** in 🎨 Board style: a color that's too faint on the background picked (yellow
  numbers on light paper, say) says so, with the lighter or darker one the board shows instead.
- **Colorblind-safe colors:** a **Colorblind-safe** board style (🎨 Board style → Style), with colors told apart with
  every common kind of color blindness and today marked with a box, not only a color; and the same colors in every
  color picker, for events and writing too.
- **Screen readers:** every screen is checked with axe (the standard accessibility checker) on every change: every
  button and field has a name to read out, and the ☰ menu and Settings are easy to read in each look. The reward
  jars now say whose jar it is and how full it is, and colors are read out by name ("Sky blue"), not as codes.
- **Two quick taps on ‹ or ›** on a family screen no longer turn on the photo frame (they were taken for a double
  tap on the calendar).

## 1.1.2 — A background for each month
- **Backgrounds are back in sight:** 🎨 Board style → Style shows the backgrounds whichever is picked above (they only
  showed after tapping Every month, so they seemed to have gone).
- **A background just for one month:** on **Just November**, pick a background for that month only (a photo of your
  own too); every other month keeps the board's. **Like every month** takes it away.

## 1.1.1 — The wall moves to a new day by itself
- **A new day, without a reload:** at midnight every screen now moves to the new day by itself: today's ring, Up
  next, the countdowns, and a new month on the 1st. Before, a quiet wall could stay on yesterday until someone
  reloaded it. A screen that was asleep (turned off overnight) also catches up as soon as it's on again.
- **No more pull-to-refresh:** a swipe down on a wall or touch screen no longer reloads the board in Chrome-based
  browsers. In Fully Kiosk, also turn off its own pull-to-refresh setting if it's on.
- **A family screen where someone is also signed in** now opens the board ready to edit, with the cork or ☰ and
  working month arrows. Before, it showed the wall's view-only board instead.
- **The wall** no longer shows month arrows that do nothing.
- **↻ Reload the board** in the ☰ menu (instead of pull-to-refresh).
- **The ☰ button's drawer** is sized to the screen: it took about a third of a smaller wall screen.
- **Tested the way Colby runs it:** Chrome in kiosk mode on Linux, on 1080p, 2K and 4K touch screens, on every change.

## 1.1.0 — Countdowns, looks and big photo albums
Nothing to do when updating. Two things are on from the start, and both can be turned off: the next countdown on the
overnight slideshow (⚙️ Settings → Photos), and kids' tablets counting down in sleeps (⚙️ Settings → This screen,
or the admin console → 📺 Screens).

- **Countdowns, made fun:**
  - A **picture** for each starred countdown (🎉 🎂 🎄 🏖️ ✈️ ⚽ and more), and a **badge on its day** ("🎉 5 days",
    "🎉 Today!").
  - **Kids' tablets** show the next countdown big above their chores, in **sleeps** ("5 sleeps to go"), with a
    **paper chain**: one link for each day left.
  - **It's today!** with a short burst of confetti on the day.
  - The **overnight slideshow** shows the next countdown in a corner, from 30 days out (Settings → Photos to turn
    it off).
  - **Sleeps or days**, per screen: Settings → This screen, or any screen in the admin console → 📺 Screens.
- **🎨 Look of cards and menus**, at the bottom of the ☰ menu and in Settings → This screen. Each screen picks a
  look for its cards, ☰ menu and Settings: **Chalk** (as before), **Light**, **Dark** or **High contrast**, plus an
  **accent color** for headings and what's picked, and **larger text** (Large or Larger) for reading from further
  away. It's saved on the board, so clearing the browser doesn't lose it. The calendar keeps its own style (🎨 Board
  style).
- **More backgrounds** (🎨 Board style → Style, Every month): navy and burgundy chalkboards, a felt letter board,
  brick, burlap, white barnwood and graph paper, plus **Your photo**: pick any photo and it becomes the background,
  dimmed so the writing stays readable.
- **🎨 Board style on tabs:** Style, Days, Events, Notes and Lines, instead of one long card to scroll through. Save
  and Cancel stay at the bottom, and a small dot marks a tab with changes of its own.
- **A ✕ to close every card**, at its top right, and on the ☰ menu. It stays at the top while a long card
  scrolls, so there's no scrolling down to Cancel or tapping outside the card. Like Cancel, it doesn't save.
- **Big photo albums** (like an Immich album with thousands of photos), in the admin console → ⚙️ Board → Photos:
  - **Which photos:** every photo, **only the ones you pick** (a new **Pick photos…** grid to tick them), or **a
    few at random**, new ones each day.
  - **Copies on the board:** a copy of every photo as before, or **only the last few shown** (5 unless you pick
    another number), so a giant album isn't copied onto the board. The rest are fetched from the album when they
    come up. If the album can't be reached, the last photo shown stands in, with a small **📷 Photos are offline**
    note.
- **Immich 3:** albums and Immich share links work with Immich 3, which no longer lists an album's photos with
  the album (the board reads them from its timeline, the way Immich's own album page does). Favorites, Everything and
  On this day now read every photo, not just the newest 250.
- **Check connections** (admin console → ⚙️ Board): reads the calendar, any extra calendars and calendar links, and
  the photo album right now and says what's wrong, with an optional real round trip (a test event added, read back
  and deleted).
- **"It's not you, it's them":** when the calendar can't be reached, the board looks at **Apple's System Status** (for
  iCloud) or **Google's Workspace Status Dashboard** and, if they report a calendar problem, says so instead of a bare
  error.
- **Admin console → 📺 Screens:** a paired screen's list now always shows 🧒 Kid's tablet. Before anyone is added
  in 🧹 Chores it's greyed out and says to add the family there first (it used to be missing, leaving only View
  only and Family).
- **Node.js 26:** the Docker image and the Home Assistant app run on Node.js 26, and **Update now** moves a Linux
  board installed from NodeSource up to it. A **32-bit Raspberry Pi OS** stays on Node.js 22 (the newest Node.js
  built for it), supported until April 30, 2027; the [install guide](docs/install.md#nodejs) says how to move to
  the 64-bit Raspberry Pi OS to keep getting updates after that.
- **Tested against real servers** on every change, with no accounts anywhere: a real CalDAV server (Radicale, the
  protocol iCloud uses) and a real, fresh Immich.

## 1.0.0 — Ready for everyone, and part of Home Assistant
The first public release. For Docker and Linux nothing changes for a board that's already running; this marks
the board as ready for other families to install and rely on.

**The Home Assistant app becomes part of Home Assistant:**

- **In the sidebar** (Family Board). Inside Home Assistant the board hides Home Assistant's sidebar while it's
  open (its ☰ button brings it back) and puts it back as it was afterwards. Wall screens still open the board's
  own address (port 3002) and are paired from the admin console.
- **Home Assistant logins:** its administrators are the board's admins; everyone else gets the role picked in
  the admin console (👪 People), or the default. No setup code, and the board's own sign-ins are off in the app.
- **Home Assistant's calendars** as the board's calendar: pick them in ⚙️ Board, one the main one for new
  events, the others in their own colors. Events are added, changed and deleted where Home Assistant allows it
  (a calendar that can only add and delete, like Home Assistant's Google calendars, is changed by deleting and
  adding again).
- **Home Assistant's to-do lists on the Chores page**, ticked off from the board straight into Home Assistant.
- Tested against a pretend Home Assistant on every change.

**Also, from the earlier releases:**

- **Four ways to run it**, each documented step by step: the **Home Assistant app**
  ([family-chalk-planner-ha](https://github.com/joshua-d-miller/family-chalk-planner-ha), installed, updated and
  backed up by Home Assistant), **Docker**, a **Debian/Ubuntu/Raspberry Pi/Proxmox** machine (updates itself), or a
  **rented cloud server** behind Cloudflare Access or Tailscale.
- **[Getting started](docs/getting-started.md)** from nothing to the calendar on the wall, and
  **[Calendars](docs/calendars.md)**: iCloud, Google, any CalDAV calendar, Outlook and calendar links.
- **Tested the way people use it:** a new family's first run in a real browser, calendar links from Outlook,
  Google and iCloud, the image as Docker and as the Home Assistant app, the install and update scripts, and every
  link in the docs, on every change.
- The docs no longer describe a private repository (the deploy-key setup is gone; installs that use one keep
  working). The README and Getting started say which way to run it: at home (Home Assistant, Docker or Linux) is
  simplest to keep safe.

**Updating from 0.x:** 1.0.0 is a new major version, so a board with **Install updates by themselves** waits for
you: admin console → ⚙️ Board → **Updates → Update now** (or `sudo deploy/update.sh`). Docker: `docker compose pull
&& docker compose up -d`. Home Assistant: **Update** on the app.

## 0.17.2 — A browser's saved sign-in no longer becomes the calendar's
- **Fixed:** in the admin console, a browser or password manager could fill the admin's own username and
  password into ⚙️ Board → Calendar without anyone noticing, and **Save and restart** then sent them to the
  calendar server ("The calendar server didn't accept that username and password"). Found testing the Home
  Assistant app. The calendar's username and password, the Google client secret and the Immich key are now
  only saved, and only used by **Find my calendars**, once someone has typed or pasted into them; password
  managers are also asked to leave them alone. The first-run browser test now checks this.
- Node's "SQLite is an experimental feature" note no longer opens every start in the log (Linux service and
  Docker/Home Assistant image).

## 0.17.1 — A Home Assistant app, and a getting-started guide
- **Home Assistant app:** [family-chalk-planner-ha](https://github.com/joshua-d-miller/family-chalk-planner-ha)
  runs the board as a Home Assistant app: install it from the app store, and Home Assistant updates it and
  includes it in its backups. The app is only a few files; it runs this project's own image and follows its
  releases by itself.
  - Images are also tagged with the plain version (`0.17.1`), which the app installs, and carry Home
    Assistant's labels.
  - Saving settings restarts the board inside the container (Home Assistant doesn't restart an app that
    stops); Docker installs get the same quicker restart.
  - The app's **Reset the admin** option, for a family locked out of the console; the console's Updates
    section says Home Assistant takes care of updates.
- **[Getting started](docs/getting-started.md):** one guide from nothing to the calendar on the wall, with a
  screenshot of every step. The README points to it, with each way to install side by side.
- New README screenshots, from a made-up family (made by `test/e2e/readme-shots.spec.ts`, so they can be
  taken again any time); the guide's by `test/docs-shots.ts`.
- The weather town's example in the console is "Your town".
- **[Calendars](docs/calendars.md):** which calendars work and how to connect each, including **Outlook and
  Microsoft 365** (shown read-only from a published calendar link) and where to find calendar links in Google
  and iCloud.
- **Smoke tests for what the guide promises:**
  - a brand-new board, done the way the guide says in a real browser: setup code, admin, calendar, Save and
    restart (through the container's start script), pairing the wall, the family's events on it
  - calendar links as Outlook (Windows time zone names), Google (UTC, a moved week) and iCloud publish them
  - the Docker image both ways it's run: as a plain container, and the way Home Assistant runs the app
    (labels, options, Reset the admin once, a restart after saved settings, a clean stop)
  - every link, picture and section the README and guides point to

## 0.17.0 — Pictures, reworked, and the ☰ button instead of the cork
- **⭐ Pictures, reworked** (Tarin's feedback: hard to get to, odd-looking on the board, not much
  there):
  - **One search for everything:** the box at the top always looks through every picture, about
    22,000 of them, and shows each thing once with its other looks behind **+3**. No style or
    group to pick first. It knows everyday words ("turkey" is the bird, not the flag; "pumpkin"
    finds the jack-o'-lantern).
  - **Packs:** Thanksgiving, Fall leaves, Halloween, Christmas, Garland & lights, Winter,
    Valentine's Day, St. Patrick's Day, Easter & spring, Summer, Fourth of July, Back to school,
    Birthdays & parties, Sports & activities, Animals & pets, Food, Weather and Around the house,
    about 600 hand-picked pictures. This month's packs come first.
  - **Favorites:** ★ on any picture pins it, for every screen; your saved designs are there too.
  - **More pictures:** the chalk drawings go from 119 to about 3,200 (weapons, gore and scary or
    grown-up ones left out), plus weather pictures (Meteocons) and detailed food (Iconito).
  - **Real clipart, no account:** 783 pictures from the public-domain Openclipart collection (animals,
    food, holidays, people, plants, sports, vehicles...), picked to suit a family board and look right
    on it, searchable by their own words and in the packs. In the repository
    (`clipart/openclipart.json.gz`, made by `clipart/openclipart.py` from Debian's
    `openclipart-svg`), so they work offline.
  - **🌐 Look on the web:** under the search results, one tap looks for public-domain illustrations
    on Openverse (no account, nothing to set up). Only when tapped, so the board stays well within
    Openverse's limits. A picture placed is copied onto the board, so it stays if the site changes.
  - **Shows on the board:** OpenMoji's and IconPark's black outlines are drawn in chalk white.
  - **Quicker to reach:** **⭐ Pictures** sits next to Draw / Decorate (two taps from the
    calendar). No size to pick first: a picture is picked after it goes up, to resize it there.
  - Emoji, Find more and the size buttons are gone (the same pictures are in the search and the
    packs).
- **The ☰ button:** a family screen or a computer can swap the cork along the bottom for a round ☰
  button floating in a bottom corner (Colby's idea). It slides a drawer out from that side: **+ Add
  event** and the calendar's tools (Decorate, Month title, Border, Photos, Notes, Style) at the top,
  then the pages. The calendar gets the cork's room and doesn't shrink for the button.
- **Either side:** ☰ Menu → **This screen's menu** at the bottom: *Cork along the bottom*, *Button,
  drawer on the right* or *Button, drawer on the left*. Each screen keeps its own choice, saved on the
  board (clearing the browser doesn't lose it), so the kitchen can keep the cork while another screen
  uses the button. Phones and tablets keep their tab bar.
- On the right, the button sits over the bottom of the Notes column, whose list stops above it; the
  "can't reach the board" note moves to the other corner.
- **✏️ Draw beside the ☰ (if the screen wants it):** ☰ Menu → This screen's menu → *Draw button beside
  ☰* adds a round ✏️ next to the ☰; without it, ✏️ Draw / Decorate is in the drawer.
- **Drawing with the button:** the drawing tools pop over just above the buttons, and ✏️ Done takes the
  ☰'s corner. 🎨 hides the tools to draw underneath them and brings them back. Nothing goes down the
  side, and the calendar never moves.

## 0.16.2 — the garland in Clipart
- Fixed: the **Garland & trims** pictures were hard to find in ★ Stamps → Clipart (only under their
  style, and even there mostly missing). They're now a **🎄 Garland & trims** group right after
  Favorites, searching "garland", "lights" or "wreath" finds them, and the Garland & trims style shows
  all 46.

## 0.16.1 — a month's own style
- **A month's own style:** 🎨 Style now opens on **Just December** (whichever month you're on), so a
  change can't reach every month by accident. A month can have a **style of its own** (Holiday for
  December while the rest stay as they are), and its own fonts and lines as well as colors. **Every
  month** is a tap away for the board style and the background.
- Fixed: the **✨ Twinkling lights** and **🎀 Holly & bows** borders didn't show up in 🖼 Border (their
  pictures weren't in the list the border looks in).

## 0.16.0 — garland, turning and a month's own colors
- **A month's own colors:** 🎨 Style has **Every month** and **Colors just for November** (whichever
  month you're on). Pick the day boxes' lines, the day numbers, today's mark and the other colors just for
  this month; everything else comes from the board style. **Like every month** takes them away again.
- **Garland & trims:** 46 Christmas pictures drawn for the board, in Stamps:
  - garlands: lights, pine with ornaments, holly, gold tinsel, beads, bunting and a candy-cane swag, and
    a string of lights
  - **twinkling** (they animate on every screen): a garland of lights, a string of lights, a star, a
    candle, and single bulbs in six colors (purple too)
  - a tree, a star, three snowflakes, a wreath, holly, a pine sprig, a poinsettia, ornaments (red, gold,
    blue, striped), a bow, a stocking, a candy cane, mistletoe, a present, a gift tag, a Santa hat,
    mittens, hot cocoa, jingle bells, a snowman, a reindeer, a gingerbread man, a sugar cookie and a North
    Pole sign

  Garlands go up long and thin (240 wide), for along the top or bottom of the calendar. Search
  "garland", "lights", "twinkle", "snowflake", "ornament" or "wreath".
- **✨ Twinkling lights border:** a string of red, gold, green, blue, pink and purple bulbs on a wire all the way around the calendar,
  each bulb pointing out and twinkling at its own pace. Also a new 🎀 Holly & bows border.
- **Turning:** in Select, drag the blue handle above what's picked to turn it (it snaps to straight), or
  use ↺ ↻ to turn 15° at a time. Clipart, stamps, words and drawings all turn.
- Fixed: on a family screen the cork jumped a little going from the calendar to a page (Chores, Pantry...)
  and back. On a screen the board doesn't fill exactly, the calendar's cork sits a little above the
  bottom or in from the sides; the pages' cork now goes in exactly the same place, buttons and all.
- **Birthdays:** a 🎂 on birthdays is now a setting, off unless turned on (⚙️ Settings → Birthdays). So is
  counting down to every birthday: with it off, a birthday counts down only when it's starred for a
  countdown, like any other event.

## 0.15.1 — the month stays up, and art that knows about events
- **Art over events:** when a piece of art (a stamp, clipart, words, a drawing) blanks out events, the
  board asks once while decorating: **Hide them** (the art wins and those events disappear from the
  board under it) or **Keep showing them** (the art sits behind the writing). Art that only touches the
  writing, like a pumpkin in a day's corner or a chalk circle around an event, never asks. Picking the
  piece later in Select can change its mind. Hidden events are still in the calendar: tapping the day,
  Up next and the countdowns still show them, and saving an event that lands under art says so.
- Art over the grid's leftover days (the next or last month's, at the start and end of the month)
  hides their events by itself, no question asked.
- Fixed: when the calendar couldn't be reached (iCloud or Google slow or down, a changed password), the
  board showed no month at all, just the Notes column and the art. Now the month always shows, with a
  note at the bottom that the calendar can't be reached right now, and it catches up by itself once the
  calendar answers again.
- **A saved copy of the calendar:** every calendar the board shows (iCloud and other CalDAV calendars,
  Google, more calendars on the account, calendar links) keeps its last good copy of each month in the
  board's database, like the photos keep theirs. When one can't be reached, the board shows that copy:
  after a restart or an update too. (Changing the calendar or the account forgets the old copies.)
- The server log now says when the calendar can't be reached, and when it's back. When iCloud won't open
  the photo album, the message says iCloud may be down (it used to only say the album isn't shared).
- **New guide: [docs/cloud.md](docs/cloud.md).** No server at home? Run the board on a small cloud server (or
  any always-on machine at home) and reach it through a free Cloudflare Tunnel, with Cloudflare Access in front.

## 0.15.0 — a week at a time
- **🗓️ Week:** a new page (in ☰ Menu or More, and you can pin it) that shows just this week, in the
  whole height of the board with bigger writing; the arrows go a week at a time. 📅 Calendar stays the
  month. Each week has its own drawings and stamps (Decorate works there), separate from the month's. A
  wall can show the week too: open the board's address with `/week`.
- **Up next is back:** the bottom of the Notes column has its little switch again (🫙 jars, ☀️ today,
  📅 up next, 📷 photos; tap it or swipe across), as the board had before 0.13. It goes back to the
  chosen one after 3 minutes.
- **Per screen:** 🗒️ Notes on the cork picks what the bottom of the Notes column shows on that screen
  and what its switch can flip to (tick just one for no switch). The wall's is set in the admin
  console, under 📺 Screens.
- **Regular fonts:** a new Regular group with plain serif and sans fonts: Times (Tinos), Baskerville,
  Merriweather, Lora, Garamond, Crimson Text, Playfair, Arial (Arimo), Open Sans, Lato, Nunito and
  Roboto. 63 fonts in all.
- **The cork:** smaller buttons that stay on the cork instead of reaching up into the board, and pinned
  pages wear a big push pin you can actually see.
- Fixed: a family screen could get stuck on a sign-in card (Photos → the overnight slideshow's
  ⚙️ Settings link): Settings needs a parent signed in. The Photos card now says where to find it, and
  a screen that lands on a page it can't open keeps its cork and gets ← Back to the calendar.
- Fixed: picking things further down a card (fonts in 🎨 Style) could jump the card back to the top.
  A card now closes only on a tap outside it, not a drag that ends there.
- The "ResizeObserver loop" browser notice is no longer logged as a screen crash in 🛡 Activity (it was
  harmless), and the two places that caused it now wait a frame.

## 0.14.2 — the iPad's tab bar
- Fixed: on an iPad the tab bar could sit over the cork under the board, making its buttons hard to tap.
  The board now fits into the part of the screen Safari really shows, with a little room above the tab
  bar. While drawing or zoomed in, the tab bar shrinks to one small 📅 button in the corner (tap it for
  the pages), like the bars in iOS and Android apps that tuck away while you work.
- The browser tests take about half as long: they wait for a screen to finish loading instead of a fixed
  second, run two at a time, and CI keeps its copy of the browser between runs.
- Releasing is one step: merging a pull request that raises the version tags and publishes it, with no
  tag to make and push by hand.

## 0.14.1 — clipart that stays put
- Fixed: clipart placed on the board disappeared. The screen sent the picture's full address and the
  board only keeps its own path, so it didn't save it; it now saves either. Anything the board can't
  save now comes off again with "Couldn't add that", instead of staying on that one screen until a reload.
- Fixed: on a family screen the cork changed size when switching between the calendar and the other pages
  (and on some screens while a page scrolled). The pages' cork is now drawn exactly as big as the
  calendar's.

## 0.14.0 — the bar at the bottom, more fonts and clipart
- **Pages switch in place:** going between the calendar and the other pages no longer loads a new page.
  The bar at the bottom stays put and only the middle changes; back, forward and reloading still work.
- **Family screens (and computers):** the cork is on every page: **☰ Menu**, **📅 Calendar** and up to
  3 **📌 pinned** pages, with the page you're on ringed in pink. On the calendar, **✏️ Edit the calendar**
  slides the tools out along the cork (✏️ Draw, 🔤 Month title, 🖼️ Border, 📷 Photos, 🎨 Style) until
  **✕ Done**; **+ Add event** is always there. On the other pages, the cork ends with that page's own
  button (+ Meal, ✎ Change the list...).
- **Phones and tablets:** the pages are in a tab bar like the phone's own apps (Liquid Glass on an iPhone
  or iPad, Material on Android): 📅 Calendar, your 3 pins and **More** (every page, pinning, the admin
  console, signing out). The ☰ button at the top is gone, and the cork under the board is just its tools,
  with their names.
- **43 new fonts** for month titles, words on the board and the board style, picked from groups:
  Handwritten (Patrick Hand, Gochi Hand, Indie Flower…), Chalk & sketch (Cabin Sketch, Love Ya Like A
  Sister…), Script (Sacramento, Great Vibes, Lobster…), Bold & bubbly (Chewy, Luckiest Guy, Fredoka…) and
  Holidays (Creepster, Mountains of Christmas, Emilys Candy…). Served by the board, so they work offline.
- **7 more clipart styles** in Stamps, about 20,000 more pictures: Streamline, Noto, OpenMoji, Twitter,
  Firefox, EmojiOne and IconPark. Pick a style (or **All styles** to see every version side by side); the
  groups and search work in each. The board unpacks them once, the first time it starts (a minute or so).
- **📌 Pin** a page from ☰ Menu or More: pins belong to the person signed in, or to the screen when
  nobody is (up to 3, as ☆ favorites were up to 4).
- The ☰ menu's headings are hand-lettered in pink like the rest of the board, and its one **📅 Calendar**
  entry takes each screen to its own board ("The board" and "Edit the board" are gone).
- **A screen that crashes says so** instead of going blank, with Reload and Back to the board, and the
  error shows in the admin console (🛡 Activity) and the server log.
- Security: the lint tools' copy of minimatch is updated past a denial-of-service bug (GHSA-g3hv-75wg-m249).
  It's only used while developing; boards never run it.
- Fixed: on the tablet, 📷 (the photos beside the month name) could open a blank page for a month whose
  photos were set by an older board.

## 0.13.1 — upgrading from 0.12
- **Upgrading a server install from 0.12:** run `sudo bash deploy/update.sh` **twice**. The first run
  (0.12's updater) brings the new version; the second (the new one) adds the new screens and turns
  on Update now and the nightly check. Until then the board shows the screens as they were, so nothing
  goes blank. Docker installs only need the new image.
- Fixed: the 0.13.0 release didn't publish (its tests ran before the screens were built).

## 0.13.0 — the board rebuilt
- **New screens everywhere:** the wall, the tablet, family screens, chores and every page are rebuilt
  (React + TypeScript). They look and work the same, and they're sharp on a 4K wall. The board as it
  was is kept at **/classic** (and /classic/edit) for a while, in case something's missing.
- **Pages of their own**, from the ☰ menu: meal plan, reminders, timers, pantry, reward jars, chores
  and ⚙️ Settings. ☆ keeps up to 4 of them on the tablet's strip.
- **From Colby Way's board:** reminders (they pop up when their time comes), timers shared by every
  screen, a pantry list, several Google calendars at once, Immich photos and "on this day", a
  slideshow with today's weather, events and reminders (on a card, or in a panel beside the photos),
  choosing what's in the right-hand column, a filled-in square for today, and a frame around the
  board.
- **Tablet:** pinch to zoom (or − / + / Fit); the drawing tools, stamps, GIFs and "Find more" as
  before; jars are added and changed on the jars page.
- **Updates:** ⚙️ Board in the admin console has **Update now**, and updates can run by themselves
  overnight. The database is backed up first, and an update that doesn't come up healthy is undone,
  database included.
- **Home sign-in** (optional): at home, on the board's own Wi-Fi, signing in on a tablet needs only the
  password.
- **Emoji** show on every screen: screens without emoji of their own get the board's.
- **Safer pages:** the new screens run no inline scripts at all, and the browser is told so; the
  board as it was (/classic) keeps the rules it had.
- **For contributors:** every code file opens with a header (what it's for, who wrote it, its
  changelog) and each part is titled and described. See "Comments" in CONTRIBUTING.md.
- Fixed: a phone on /chores could get the night slideshow over the chores.
- Fixed: an event added for a time the clocks skip (2:30 on the night they spring forward) was put at
  1:30; it's now at 3:30, as calendar apps do.

## 0.12.2 — hide holidays you don't want
- **Holidays:** tap a holiday on the calendar (tablet or family screen) for the list of the board's
  holidays. Tap one to hide it from the calendar and the countdowns, every year; tap again to bring it back.
  The same list is in ⚙️ Settings → Holidays, for when no holiday is showing to tap. ⚙️ Settings now
  shows for everyone signed in on a tablet: editors see Holidays; the calendar, trash and Notes settings
  stay with admins.
- Fixed: tapping an event in a day's list (tap a day → its events) did nothing on the tablet since 0.6.0;
  it opens the event again.

## 0.12.1 — borders keep the art on its day; title photos are back
- Fixed: adding a holiday border to a month that already had drawings, stamps or words left them where
  they were while the days moved in, so they ended up on the wrong spot. Art on the calendar now moves
  and shrinks with the days (and back when the border comes off or changes size). The first tablet or
  family screen that shows the month saves the move for everyone.
- Fixed: an extra-large month title in a tall font (Pacifico with an outline) was cut off at the top of
  the board. It's now shrunk just enough to fit and kept off the edge.
- Fixed: the photos beside the month name stopped showing in 0.11.0 (on every month, border or not).
- **✎ Month title** and **🖼 Border** moved from beside the month name to the strip at the bottom, so
  both sides of the title are free for photos or drawing. New **Title photos** switch there turns this
  month's photos off (room to draw) or back on; photos you picked are kept for when they come back.

## 0.12.0 — chores
- **🧹 Chores:** a family checklist kept on the board — every day, every week, every month — that
  resets by itself. Swipe left on the calendar to see it (or 🧹 Chores on the tablet); big and easy to read.
- **On your phone:** open the board’s address with `/chores` at the end, sign in, and add it to the Home
  Screen. Tick chores off and **✎ Change the list** from there or from the tablet.
- Chores can be shared (done once, by any of them) or **each their own**, and can count more than once
  a week (“Fold laundry, 3 times”). **Start with an example** fills in a typical family schedule.
- **🧒 Kid’s tablet** (new kind of screen in the admin console): opens on that kid’s own chores, and they
  can tick off only theirs. The calendar is a swipe away, view only. Family screens can tick anyone’s;
  the wall just shows them.

## 0.11.0 — holiday borders and chalk drawings
- **🖼 Border** around the calendar, per month: ready-made Halloween, Thanksgiving, Christmas and more,
  or any pictures you pick (up to 8, repeated around the edge), in a color and size you choose. Comes
  back every year in that month unless you untick it. Works on the wall, tablets and family screens.
- **Chalk drawings** in Clipart (their groups are marked with one of their own drawings): about 115 hand-picked one-color drawings from game-icons.net
  (CC BY 3.0) — witches, mummies, vampires, pumpkins, cornucopias, scarecrows, snowmen and more — in any
  color.

## 0.10.0 — big days stand out
- **Size on the board** for an event: Normal, Large or Extra large (birthdays, big days). Board-only like
  the color, and follows "Just this one / All of them" for repeating events.
- Month title: new **XL** size.
- Tapping a day with events shows them all with **Add** at the bottom; an empty day goes straight to
  adding one (tablet and family screens). Tapping an event still opens it directly.

## 0.9.1 — Apple Pencil fix
- Drawing with the Apple Pencil works with Scribble turned on: the board claims Pencil touches on the
  drawing surface so iPadOS can't take the stroke away (fingers behave as before).

## 0.9.0 — kids pick what goes in their jar
- **Add a…** in a jar's card: a big button for every kind of piece, so a kid can ask for exactly the one
  they want. **+** still adds the jar's usual pieces in turn (now picked with a compact row of icons),
  and **−** takes out the last one added.
- Each jar remembers every piece in the order it went in. Jars from before look exactly the same, and
  a screen that hasn't reloaded yet can't scramble them.
- Updated libraries: Express 5 (web server), SimpleWebAuthn 14 (passkeys) and ical.js 2 (calendars).
  Nothing changes for you; passkey sign-up and sign-in were checked in a real browser.

## 0.8.5 — install and update scripts are tested
- Fixed: a fresh install with `install.sh` on 0.7.0–0.8.3 stopped silently before finishing (the same
  missing-`server.conf` bug as below).
- Fixed: if a step failed inside the update (for example installing packages), the previous version
  wasn't put back as promised.
- CI now runs the real install and update scripts (fresh install; updates with and without an old
  `.env` / `server.conf`; already up to date; a failed update being undone) on every change.
- docs/install.md → Troubleshooting: how to get a board stuck on 0.7.0–0.8.3 going again.
- Family screens: no Month title button (fonts and hand-lettering are set from a tablet, since family
  screens don't do freehand drawing), and "Art instead" beside the month name points to Decorate.

## 0.8.4 — update fix
- `deploy/update.sh` stopped without a message once the old `.env` had been moved aside (and the update
  channel wasn't set in the console). Fixed, and the script now always says where it stopped if
  anything goes wrong. Same fix for `install.sh`, `reset-admin.sh` and `setting.sh`.

## 0.8.3 — family screens can restyle
- Family screens can now change the board style (background, look, seasonal pattern) and the photos,
  like the tablet. Still tablet-only: freehand drawing, deleting saved stamps and GIFs,
  calendar settings. An unsaved style left open is put back after 5 quiet minutes.

## 0.8.2 — popups fit every screen
- Popups (events, Board style, photos, month title…) are never taller than the screen: they scroll inside
  instead, the Save / Cancel row always stays in view, and on smaller screens everything is a bit more
  compact. Before, on a short touch screen the event popup's title and Save button were off the screen.

## 0.8.1 — safer updates
- `deploy/update.sh` puts the previous version back if a step fails before the restart (for example
  installing packages), instead of leaving new files next to the old running board.
- **The board's fonts (and its other packages) are always installed:** `deploy/update.sh` checks that
  every package is present at the right version and installs any that are missing, even when the board
  is already up to date, so running it again repairs an earlier update that stopped partway.
- If the fonts are still missing, the log and ⚙️ Board say so and how to fix it, and browsers aren't told
  to keep the incomplete font list (it showed as Comic Sans-style fallback fonts).

## 0.8.0 — more backgrounds, a calmer console
- New backgrounds: **dark wood**, **black glass**, **linen paper** and **pegboard** (Board style).
- **Change with the season** (optional, off by default): a faint pattern for the month shown — snowflakes,
  blossoms, suns, leaves, hearts in February and pumpkins in October. Seasons flip south of the equator.
- The admin console uses your device's normal font for everything but the headings, so codes, addresses
  and dates are easier to read. Colors and layout still match the board.

## 0.7.0 — no more settings file
- **Every setting lives in the admin console (⚙️ Board) and the database.** New **On your network**
  section: the board's https address, the reverse proxy's address (with a one-click button using the
  address the board sees), whether unpaired devices may view, release or main updates, the source link;
  plus the Google sign-in return address.
- **Upgrading:** the first start reads an old `.env` once and moves everything into the database;
  `deploy/update.sh` then renames it to `.env.moved-to-admin-console`. The environment no longer decides
  any of these settings afterwards.
- Encrypted at rest with the key kept outside the database: passwords and the Google client secret (never
  shown again), and now also the calendar account name, the photo album link and calendar links (shown
  to admins).
- Where the board listens and keeps data (`PORT`, `BIND`, `DATA_DIR`, `BACKUP_DIR`) is set by
  `install.sh` in the service definition (`--port`, `--bind`, `--data`, `--backup-dir`).
- `deploy/setting.sh get|set KEY [VALUE]` (Docker: `node server/chalkboard.js --setting …`) to fix a
  setting from the server if the console can't be reached. The time zone defaults to the server's.
- 🛡 Security: "Trust only <proxy>" button.
- The encryption key (`data/secret.key`) is copied into the backup folder immediately and whenever it
  changes, ⚙️ Board shows where it is and whether the backup copy is current, and docs/install.md
  explains exactly what it unlocks (and that losing it only means re-entering those values).

## 0.6.0 — more calendars, calendar links, and settings for outside the US
- **More calendars from the same account** (iCloud/CalDAV or Google): admin console → ⚙️ Board →
  *List my calendars*, tick them and pick a color. Shown together on the board; their events can be
  changed like the main calendar's. The account password only ever goes to that account's server.
- **Calendar links** (iCal / .ics / webcal://): school, sports teams, published work calendars —
  read-only, in their own color, checked every 15 minutes (the last good copy is kept if a site is
  down). Problems show in ⚙️ Board.
- **Weeks can start on Monday**, **24-hour times**, and holidays for **Canada** and the
  **United Kingdom** (as well as the US, or none).
- Google setup now pastes the codes in the console instead of editing `.env`.

## 0.5.0 — Docker and settings in the admin console
- **Docker:** `compose.yaml` + image for amd64 and arm64 (published to GitHub Container Registry with
  each release). Runs as an unprivileged user, keeps everything in `./data`, prints the setup code in
  the log. Optional face finder build. Guide: docs/docker.md.
- **⚙️ Board in the admin console:** board name, time zone, holidays, weather town (search by name),
  temperature unit, calendar (iCloud/CalDAV with **Find my calendars**, or Google client ID/secret)
  and the photo album link — no more editing files on the server. Saving restarts the board in a few
  seconds. Console values win over `.env`; empty fields fall back to `.env`.
- Passwords saved in the console are encrypted with a key kept outside the database
  (`data/secret.key` or `SECRET_KEY`), copied into the nightly backup; never shown again, and
  changes are logged in 🛡 Activity by name only. Losing the key only means entering them again.
- `TZ` works as the time zone too (the usual container variable). The service restarts 2 seconds
  after stopping instead of 5.

## 0.4.4 — security and release housekeeping
- Fonts are bundled with the board (SIL Open Font License, via npm `@fontsource/*`): screens no longer
  contact Google Fonts, and the board looks right without internet.
- Strict browser content policy on the board pages: everything must come from the board itself.
- The admin console warns when it's opened without HTTPS, and the 🛡 Security tab flags a missing
  https `PUBLIC_URL` and suggests `TRUST_PROXY` with the proxy address it sees.
- Unused uploaded/linked GIFs older than 30 days are removed daily (nothing on any month, in the GIF
  library or in a stamp still uses them).
- `deploy/update.sh` installs the newest tagged release by default (`UPDATE_CHANNEL=main` follows
  every change on main). GitHub Releases are created from tags with these notes.
- Dependabot, CONTRIBUTING.md, issue and pull request templates.

## 0.4.3 — GIFs from a link
- Paste a GIF link (GIPHY, Tenor, KLIPY, any .gif or a page that shares one) in the GIFs tab; the
  board downloads its own copy so it keeps working offline. Never fetches local-network addresses.

## 0.4.2 — family screens behave like the wall
- No wood frame, double tap for the photo frame, overnight slideshow, back to this month and out of
  Decorate after 5 quiet minutes, updates itself.

## 0.4.1 — real clipart
- 3,000+ full-color clipart pictures (Fluent Emoji by Microsoft, MIT), grouped and searchable,
  served by the board. No zoom on family screens.

## 0.4.0 — backgrounds and decorating
- Backgrounds: black slate, green or blue chalkboard, cork, kraft paper, whiteboard; colors only change
  where they'd be hard to read.
- Family screens can decorate (stamps, clipart, emoji, GIFs, words) without freehand drawing.
- New 👤 account menu; the admin console link shows only for admins.
- Passkey failures on the device are logged in Activity. Buttons no longer let text spill out.

## 0.3.x — admin console, paired screens, passkeys
- `/admin` console: pair screens with a code, invite people, passkeys or password + authenticator,
  per-sign-in and per-passkey control, Security tab with activity log and automatic cleanup.
  Replaced the old PIN. `deploy/reset-admin.sh` for when nobody can sign in.

## 0.2.x — Google Calendar and Google Photos
- Google Calendar with full editing; Google Photos shared albums; resize anything; Today and Photos
  views in Notes.

## 0.1.0
- First release: chalkboard calendar on iCloud/CalDAV, drawing, stamps, meal plan, reward jars,
  countdowns, weather, trash day, photos and overnight slideshow.
