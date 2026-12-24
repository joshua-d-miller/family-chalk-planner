# Roadmap

What's planned next. How each earlier release was planned (the plans, decisions and progress notes, as they
were written) is in [ROADMAP-HISTORY.md](ROADMAP-HISTORY.md); what each release brought is in
[CHANGELOG.md](CHANGELOG.md).

**For every feature:** nothing changes after an update unless someone turns it on; everything a screen sends is
checked on the server; and each one comes with Spanish words, tests (Chromium, Firefox and WebKit), the user
guide and a changelog line. Each feature gets its own short design before it's built
(`docs/superpowers/specs/`).

## 1.5.3 — Before asking for testers
Small fixes, then the posts asking people to try the board.

- *(done)* **No leftover admin from setup.** Going back during the first-admin setup (or a second tab) left an unfinished
  admin in the console's People for 3 days. It couldn't sign in, but it looked like a second admin. When setup
  finishes, the unfinished ones go.
- *(done)* **"Running Home Assistant?" on the setup screen.** A neighbor running Home Assistant was asked to create an
  admin: most likely the Docker install, opened at `:3002`, which rightly asks for one. The real Home Assistant
  app never does: tested on a real Home Assistant OS (see below), and on every release from 1.0.0. The setup
  screen points people with Home Assistant to the app instead.
- *(done)* **Clearer messages in the Home Assistant app:** when the board can't reach Home Assistant, its owner reads
  "Only Home Assistant admins see the admin console"; it should say Home Assistant can't be reached. And the
  sidebar page is blank, with no reason given, when Home Assistant's proxy comes from an address the board
  doesn't expect.
- *(done)* **Smaller updates for Docker and the Home Assistant app:** the image is 729 MB, and the fonts and icon sets
  come down again with every update. In a layer of their own, an update skips them unless they changed. The
  first install stays as it is.
- *(done)* **Every test shows in a release.** Today a release runs only the quick server tests; the browser, Home
  Assistant and Docker tests run on pull requests. The release runs all of them first, each in the run's
  sidebar, and publishes nothing unless they pass.
- *(done)* **A test on a real Home Assistant OS** (`.github/workflows/haos.yml`, about 4 minutes): the newest HAOS boots
  in a VM on GitHub's runner, is onboarded, installs the app through the real Supervisor, and every page is
  looked at, from the sidebar and on port 3002. It runs after a release's image is published and installs that
  version. Only if it passes is the release tagged `ha-vx.y.z` and the Home Assistant app told; the app's own
  repository (family-chalk-planner-ha) also checks every few hours, and should follow only releases with that
  tag (a change to make there).
- **Then ask for testers:** posts on r/selfhosted and r/homeassistant and in the Home Assistant forum (drafts
  are ready), and ask to be listed in awesome-selfhosted and on Immich's community projects page.

## 1.6.0 — Planner touches, Home Assistant alerts and rotating chores
Done: alerts in the Notes column (they wait, never interrupt), chores that rotate, the chore chart, writing in the
month, the 6 month outlook, and an update test from a full 1.5 database. Still open:
- **More Home Assistant alerts:** a doorbell's snapshot (a camera picture through the app). (Docker installs
  with a Home Assistant token: 1.7.0.)
- **More from the Home Assistant OS test:** update the app itself from the previous release on a real HAOS with
  events, chores and drawings on the board; and a Home Assistant user who isn't an admin, there.

## 1.7.0 — Sharing the load
Any grown-up can organize, and each one sees what's theirs; a shopping list that writes itself; more for the kids.
Decided with Josh, 2026-12-20 to 12-23. Built in this order, each part on its own and tested before the next.
Nothing new shows on the month unless someone turns it on; nothing is written into the family's calendar that they
didn't write.

- *(done)* **0. 🏠 Home Assistant from any install.** A board in Docker or installed by hand connects to Home Assistant with
  its address and a long-lived token (admin console → ⚙️ Board), and gets what the app's connection gives: its
  calendars, to-do lists, alerts, motion and turning screens off. Signing in with Home Assistant stays the app's
  (it needs Ingress). The address goes through the board's address check; the token is sealed like its other keys.
  It can be connected after the fact: where Home Assistant has the same calendars (matched by their events),
  an admin can switch to its copies; the board's own connection is kept, switched off, with ↩︎ Switch back.
- *(done)* **1. 🛒 Shopping list.** Shared and live on every screen and phone. A meal can have its ingredients, remembered
  with its name; planning it offers to add them, leaving out what 🥫 Pantry says is in the house; ticking one at
  the store can put it in the pantry. With Home Assistant, a to-do list it has *is* the list (Assist and its app
  add to it), read as `server/ha-todos.ts` does; without it, the board keeps its own. Never two copies.
- *(done)* **2. 🎒 Packed lunches.** Per kid and school day, beside the school menu; their items go on the shopping list.
  Nobody is given one unless someone chooses to: it shows as "to pack" in every rundown, and whoever gets to it
  ticks it packed.
- *(done)* **3. 🙋 Who's taking what, and 📋 My rundown.** No organizer role: any grown-up gives an event to anyone, or
  takes it. A swipe in a phone's list, and a **Who's taking it?** button on the event's card (or in the day's
  sheet, for a calendar link the board can't change); who may follows the board's ranks (not the wall, not a kid's 🌟 My day). Giving out is optional: an
  event nobody took is normal. The event keeps its own color with the taker's face on it; a repeating one asks
  "just this one, or every time?". Kept on the board (calendar, UID and occurrence date), never written into the
  event, so read-only calendar links work too. Each grown-up says "I'm…" once (⚙️ Settings → 🙋 I'm…). The rundown: on a
  phone, Minimal's List with **Mine | Everyone**; on a tablet, a page, a tab per grown-up; theirs first, the rest
  lighter. Being told: a Home Assistant notification to each grown-up's phone (picked in ⚙️ Board), "tomorrow" as
  one evening message (6pm, changeable, never overnight); and "new" in the rundown. Someone
  taken off the family list: what was theirs goes back to nobody. 🖨️ Print the month shows the faces too.
- *(done)* **3b. Closing the gaps from parts 0–2** (added 2026-12-23), built after part 3:
  1. *(done)* Switching to Home Assistant's calendars matches events in the board's time zone, whatever zone Home
     Assistant is set to.
  2. *(done)* 🛒 on the strip and in the Notes column, as 🥫 Pantry has.
  3. *(done)* How much of each thing ("2 lb"), optional; Home Assistant's list keeps it as the item's description.
  4. *(done)* The list grouped by aisle; the board remembers each thing's aisle by its name.
  5. *(done)* 🎒 "To pack" in every grown-up's rundown, and a lunch given to someone in theirs (built with part 3).
  6. *(done)* Same as last time: a kid's last packed lunch in one tap.
  7. *(done)* Days off school (a holiday, a day the school menu has no lunch, or one marked "no school") aren't listed for
     packing.
- *(done)* **4. ⚠️ Clashes, 🦷 due for, "Just the month".** A clash is one person with two timed events at once, marked on
  the day and in the rundowns, never a pop-up. Due for: check-ups that come round (the dentist every 6 months),
  a line in Reminders when none is on the calendar; nothing booked by itself. One button turns off the month's
  Notes column for a screen.
- *(done)* **5. 🧒 For the kids.** A practice timer with a kid's name fills their jar; a reading log shelf; a sticker
  earned for a 7-day routine streak; a joke or question of the day (a Notes page, English and Spanish, offline).
- *(done)* **6. 🎀 The board decorates itself** (off unless turned on): the week before a holiday its border preset and
  doodles go up, and come down after; birthdays if picked. This turns around the 1.5.0 rule that nothing is
  placed by itself, only for families who turn it on: kept apart from the family's art, marked as the board's,
  taken down for one holiday with a tap, never replacing a border they set; a holiday with no decorations of its
  own is skipped.
- **Every part:** the demo keeps up (sample data and its routes in `test/demo-routes.test.ts`); Spanish words,
  tests in Chromium, Firefox and WebKit, the user guide and a changelog line.
- **Left out for now:** two households (sharing between two boards); 🏈 Sports (see Later).

## Later
Ideas, not yet planned:

- "Dinner tonight" shown big, from the meal plan.
- 🏈 Sports: the teams a family follows, with times, TV networks, venues and live scores, on a page of its own.
  Waiting on a source the project may use. ESPN's scoreboard data has everything but no license (its terms are
  for personal use and forbid automated collection); Home Assistant's TeamTracker add-on reads it, but a family
  installs that themselves, so a board reading its sensors never asks ESPN; teams' own calendar links give the
  schedule (the network only when listed, no scores); licensed services cost too much; MLB's data is one league.
  Most likely: teams' calendar links for everyone, TeamTracker for live scores. Team logos never ship with it.
- A day, 3-day or agenda view for phones and small screens.
- A shopping list beside the meal plan, shared with a Home Assistant to-do list.
- Rewards for full jars: a jar cashed in for a movie night or a treat.
- A "don't forget" list for each day (gym shoes on Tuesday), on a kid's 🌟 My day.
- A family message board: short notes left for one person, shown when their tablet wakes.
- "This day last year": a photo from the same date.
- A year in review in December: the year's drawings, stickers, big days and streaks.
- Big days with the person's Immich photos; Live Photos in albums.
- Brightness that follows the time of day; sunrise, sunset and moon phase with the weather.
- Bus times on each day.
- Sharing a month's decorations or a border set between families.
- A "compared with Skylight / DAKboard" page.
- Easier to read: "Bigger writing" for each screen, a contrast check of every color on every background, and a
  mark for each calendar as well as its color.
- Safer: the board page without `'unsafe-inline'` scripts, as the other pages already are.
- Tidier code, where a feature touches it anyway: `Board.tsx` and `Settings.tsx` (about 1,700 lines each), and
  one TypeScript once ESLint's support for TypeScript 7 is out (CONTRIBUTING.md → Two TypeScripts).

**Still to do from 1.3.0** (each needs real hardware): the screen off on a real FreeKiosk tablet, a
processor-use budget, and the design pass at 1440p, 4K and on the Apolosign.
