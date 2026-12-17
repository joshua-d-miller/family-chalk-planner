# Contributing

Thanks for helping! Family Chalk Planner is a small, self-hosted family wall calendar. The goal is a
board that a non-technical family can live with every day: calm to look at, easy to edit, safe on a
home network, and fully working without the internet once set up.

## Run it locally
You need Node.js 22.18 or newer: it uses the built-in `node:sqlite`, and runs the server's TypeScript files
directly (Node strips the types, so the server has no build step).

```bash
git clone https://github.com/joshua-d-miller/family-chalk-planner.git
cd family-chalk-planner
npm ci
npm test                      # starts real servers with mock calendars/albums on localhost
npx playwright install chromium   # once, for the browser tests
npm run test:e2e              # the board in a real browser: tablet, wall, family screen, kid's tablet, phone
npm run typecheck && npm run lint && npm run format:check   # TypeScript, ESLint, Prettier
PORT=3002 DATA_DIR=./data node server/chalkboard.js
```

Open `http://localhost:3002/admin`, create the admin with the setup code from the log
(or `data/setup-code.txt`), then pair a browser tab as a screen or sign in at `/edit`.
For a calendar without real accounts, use the tests' mock CalDAV server: `node test/mock-caldav.ts 5232 &`,
then in the console → ⚙️ Board → Calendar enter `http://127.0.0.1:5232/`, any username and password, and
**Find my calendars**. (Settings live in the database; environment variables with the same names are
read once, on a fresh data folder's first start — handy for tests and scripts.)

## Making a change
1. Branch from `main`, keep the change focused, and add or update a test in `test/` for anything
   the server does (`node --test test/<file>.test.ts` runs one file), and a browser test in `test/e2e/`
   for anything you can see or tap (`npx playwright test chores` runs one file). Browser tests describe what
   the board does, not how it's built, so they keep working when the code underneath changes.
2. CI must pass: `npm ci`, `node --check server/chalkboard.js`, `npm run typecheck`, `npm run lint`,
   `npm run format:check` (`npm run format` fixes it), `npm test`, `npm run test:e2e`,
   `npm audit --omit=dev --audit-level=high`, ShellCheck on `deploy/*.sh`, and `test/deploy-scripts.sh`
   (runs the real install and update scripts as root with systemd stubbed out: `sudo env "PATH=$PATH" bash test/deploy-scripts.sh`).
3. Open a pull request with what changed and how you tested it (screenshots for anything visible).
   `main` only accepts pull requests that pass CI and are approved by the maintainer
   (see `.github/CODEOWNERS`); the maintainer merges.
4. Add a line to the top section of `CHANGELOG.md` in plain words a family member would understand.

**Against real servers, no accounts:** `test/real-servers.test.ts` runs the board against Radicale (a real CalDAV
server, the protocol iCloud uses) and a fresh Immich in Docker; CI's "Real calendar and photo servers" job starts
both. Locally: `pip install radicale==3.5.4 && bash test/real-servers/start-radicale.sh`, then
`REAL_CALDAV_URL=http://127.0.0.1:5232/ REAL_CALDAV_USER=family REAL_CALDAV_PASSWORD=secret node --test test/real-servers.test.ts`
(add `REAL_IMMICH_URL=http://127.0.0.1:2283` for a fresh Immich from its own compose file).

**Two TypeScripts, for now:** `npm run typecheck` uses TypeScript 7 (`typescript-7` in `package.json`). TypeScript
6 stays installed only because ESLint's `typescript-eslint` doesn't support 7 yet; `.github/dependabot.yml` holds
its major updates back until it does.

**Node.js:** the board runs on Node.js 26 (Docker, the Home Assistant app, 64-bit installs, CI) and still on 22 for
32-bit Raspberry Pi OS until 2027-04-30 (`deploy/node-version.sh`, docs/install.md → Node.js). Keep the code working on
22: `@types/node` stays on 22, and CI runs the server's tests on 22 too.

## How the code is laid out
The server is TypeScript that Node runs directly (no build step); `npm run typecheck` checks it.
- `server/main.ts`: puts the server together (`server/chalkboard.js` just starts it, so every install
  keeps the same address). `config.ts` reads the settings, `db.ts` opens the database.
- One module per feature, each registering its own routes: `calendar/` (CalDAV, Google, calendar links),
  `access/` (who may do what — screens, people, sign-in, passkeys, the Security tab), `month.ts`, `art.ts`,
  `chores.ts`, `meals.ts`, `jars.ts`, `theme.ts`, `holidays.ts`, `extras.ts` (weather, trash, notes),
  `clipart.ts`, `media.ts` (uploads, links, GIFs), `photos/`, `backup.ts`, `pages.ts`, `settings.ts` and
  `settings-routes.ts` (the console's ⚙️ Board), `live.ts` (live updates).
- `shared/`: types used by both the server and the screens.
- `web/src/`: the screens (React): the board (wall, tablet, family screens) and the pages beside it.
- `public/admin.html`: the admin console; `public/index.html`: the board as it was, kept at `/classic`.
- `deploy/`: install, update (with rollback), reset-admin, systemd unit.
- `docs/`: install, user guide, Google Calendar, photos.

## Comments
Every code file (`.ts`, `.tsx`, `.js`, `.sh`, `.py`) opens with a header, so it can be understood on its
own later; `test/headers.test.ts` checks it's there.

```
/*
===============================================================================
 Family Chalk Planner | Server | reminders.ts
===============================================================================
 Version:   0.13.0
 Author:    Joshua D. Miller, Colby Way, Claude
 Created:   2026-10-30
 Updated:   2026-11-07

 Purpose:
     What the file is for, in a few plain sentences.
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 0.13.0    2026-11-07   joshua    What changed in this file in that release.
===============================================================================
*/
```

- Shell scripts put it in a `: <<'HEADER' ... HEADER` block under the `#!` line; Python in a docstring.
- Files of 80 lines or more add `Created`, and whichever of `How it fits`, `Usage`, `Routes`,
  `Returns`, `Known limitations` and `Used by` help.
- When you change a file, bump `Updated` and add a line to its changelog under the coming version.
- Each part of a file starts with a boxed title and a sentence or two on what it does, padded to
  column 79, with a `::::` line between top-level parts:

```
// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// -------------------------------- //
// | Checking what a screen sends | //
// -------------------------------- //
// A screen can send anything, so every field is checked, and anything       //
// missing or odd falls back to a safe default.                              //
```

Shell and Python use `#` for the `::::` line and `###` in place of `//` for the box. Ordinary short
comments inside code stay as they are.

## Ground rules
- **Security first.** Every `/api` route is covered by the rank check in `server/access/access.ts`; new
  write routes are editor-only unless there's a reason. Never fetch a URL a user typed without the
  private-network guard used by "Add from link". Secrets never go in the repo or the log.
- **The demo keeps up.** The browser demo (`demo/`) runs the board's own routes; `test/demo-routes.test.ts`
  fails on a new route the demo doesn't answer. Make it work there, or add a line to `demo/skipped.ts` saying why
  not. A route that fetches from outside needs a sample in `demo/samples/` (the demo never reaches the internet).
- **Works offline.** Anything shown on the wall is served by the board itself (fonts, clipart, GIFs).
- **Plain words.** Messages and docs are for families, not engineers.
- **Licensing.** The project is AGPL-3.0-or-later. Third-party assets must have a compatible license
  and an entry in `NOTICE`.

## The screens
The new screens are a React app in `web/` (`npm run dev:web` with a board running on port 3002; `npm run build`
builds `web/dist`). Releases carry them built: the release workflow publishes them as the git tag
`screens-vX.Y.Z`, and `deploy/screens.sh` (run by install.sh and update.sh) fetches that tag, so a server
never builds anything. Following main, they're built on the server instead (with the developer packages).

## Adding a language
The board is written in English, and each other language is one dictionary: English on the left, the
language on the right. A language that's only partly done is welcome: anything not translated yet stays in
English.

1. Copy `shared/i18n-es.ts` (Spanish, the complete one) to `shared/i18n-<code>.ts`, where the code is the
   language's two letters (`fr` for French, `de` for German). Keep `export default` at the end.
2. Translate the text on the **right** of each line. Never change the left: that's the English the board looks
   for. **Delete each line you haven't translated**, so the board shows it in English rather than Spanish.
3. Keep each `{0}`, `{1}` (a name, a word or a number) where it makes sense in your language, and the emoji. On
   the left, `{#0}` marks a number; on the right it's written `{0}`: `"{#0} days": "{0} jours"` is right, leaving
   it out is not, and the check below says so.
4. Add your language to `LANGUAGES` in `shared/languages.ts`, with its name in its own words:
   `['fr', 'Français']`.
5. Run `node --test test/i18n.test.ts`. It says how many lines are still to translate, counting any still in
   Spanish (with an example), and fails only for a missing `{0}` or a dictionary that isn't in the list. To see it on a board,
   `npm run build`, start the board, and pick your language in ⚙️ Settings → This screen.

Then open a pull request. What a family writes (events, meals, names, writing on the board) is never
translated, so there's nothing to do for that.

## Releasing (maintainers)
Bump `version` in `package.json` (and `package-lock.json`), move the notes into a `## x.y.z` section of
`CHANGELOG.md`, and merge the pull request into main. That's all: the Release workflow sees the new
version, runs every CI test, tags the merge `vx.y.z` and publishes the GitHub Release and the Docker image;
boards pick it up with `deploy/update.sh`. Then it installs that image as the Home Assistant app on a real
Home Assistant OS (`.github/workflows/haos.yml`); only if that passes is it tagged `ha-vx.y.z`, which the Home
Assistant app waits for. A merge that keeps the same version releases nothing.
(Tagging a commit `vx.y.z` by hand and pushing the tag still works too.)
Dependabot's library updates do this by themselves: `.github/workflows/dependabot-release.yml` adds the next
patch version and its `CHANGELOG.md` section to each of its pull requests, so merging one releases it.

## Reporting security problems
Please don't open a public issue — see [SECURITY.md](SECURITY.md).
