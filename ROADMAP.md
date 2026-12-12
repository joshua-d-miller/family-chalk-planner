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

## 1.6.0 — Home Assistant alerts and rotating chores
- **Home Assistant alerts on the board:** a doorbell snapshot, the garage left open, the laundry finished, and
  who's home. Through the Home Assistant app, which already reads Home Assistant (calendars, to-do lists,
  motion sensors). Open: whether an alert interrupts the board or waits in a corner; and whether Docker
  installs can use it too, with a Home Assistant token.
- **Chores that rotate:** the dishes go to a different kid each week, by themselves.
- **More from the Home Assistant OS test:** update from the previous release with events, chores and drawings
  on the board, and check nothing is lost; and a Home Assistant user who isn't an admin.

## Later
Ideas, not yet planned:

- "Dinner tonight" shown big, from the meal plan.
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
