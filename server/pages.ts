/*
===============================================================================
 Family Chalk Planner | Server | pages.ts
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Colby Way, Claude
 Created:   2026-11-06
 Updated:   2026-12-23

 Purpose:
     The pages themselves: the board page (wall, tablet and phone chores),
     the admin console, the app icons and install manifests, the board's
     fonts, and the board version (the wall reloads itself when it
     changes).

 Routes:
     GET    /icons/:name
     GET    /fonts.css
     GET    /fonts/:pkg/files/:file
     GET    /
     GET    /next/:page
     USE    /assets
     GET    /edit
     GET    /chores
     GET    /classic
     GET    /classic/edit
     GET    /classic/chores

 Used by:
     server/main.ts
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 0.13.0    2026-11-07   joshua    Move photos, pages and the console's board
                        claude    settings into TypeScript modules.
                        colby
                                  The new screens (React + TypeScript): meal
                                  plan, reminders, timers, pantry, jars and
                                  chores.

                                  Settings (new screen), and an emoji font
                                  Chrome-based tablets can show.

                                  The board in React (wall view, next/board):
                                  month, events, art, notes column; sharp at
                                  4K.

                                  The new screens take over: /, /edit and
                                  /chores are the React board; the old one
                                  stays at /classic.

 0.13.1    2026-11-07   joshua    Without built screens, the board, the tablet
                        claude    and chores fall back to the board as it was.

 0.14.0    2026-11-07   joshua    Serves every font in shared/fonts.ts.
                        claude

 0.15.0    2026-11-08   joshua    /week, and its app.
                        claude

 1.2.0    2026-11-21   joshua    /i18n.js and /i18n-es.js: the translator and
                        claude    the Spanish dictionary, for the admin
                                  console.

 1.2.8    2026-11-24   joshua    A font file is always inside its package's
                        claude    folder.

 1.3.0    2026-11-28   joshua    /albums: the 📷 Albums page.
                        claude

 1.4.0     2026-11-28   joshua    /myday: a kid's 🌟 My day.
                        claude

                                  /note: a chalk note from a phone.

 1.5.0    2026-12-05   joshua    /i18n-<code>.js for every language in
                        claude    LANGUAGES (only those).
                                  The console's language options are written
                                  into its page as it's sent.
                                  /lunch: the 🍎 School lunch page.
                                  /home-assistant: the 🏠 Home Assistant page.

                                  Tidied what GitHub code scanning flagged.

                                  /stickers: a kid's 🖍️ My stickers.

 1.5.3    2026-12-12   joshua    A page opened through Home Assistant from the wrong address says why, instead of loading blank.
                        claude

 1.6.0    2026-12-13   colby     📆 The 6 month outlook (Colby Way's) at
                        joshua    /outlook.
                        claude

 1.7.0     2026-12-23   joshua    🛒 The shopping list's page; 📋 My
                        claude    rundown's; 📚 Reading (each with its app
                                  manifest).
===============================================================================
*/

import { baseFor, ingressFromElsewhere } from './access/ingress.ts';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire, stripTypeScriptTypes } from 'node:module';
import express from 'express';
import type { Express, RequestHandler } from 'express';
import { ICONS } from './icons.ts';
import { inside } from './files.ts';
import { CSP_BOARD } from './access/access.ts';
import { BOARD_FONTS, CLASSIC_FONT } from '../shared/fonts.ts';
import { LANGUAGES } from '../shared/languages.ts';

const require = createRequire(import.meta.url);

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// --------- //
// | Fonts | //
// --------- //
// Bundled from npm (SIL Open Font License) and served by the board itself,  //
// so no screen ever calls Google and the board looks right with the         //
// internet down. Each: [name in the address, its package, the style sheets  //
// in it].                                                                   //
const fontsource = (name: string, weights: number[]): [string, string, string[]] => [
  name,
  `@fontsource/${name}`,
  weights.map(w => `${w}.css`)
];
const FONTS: [string, string, string[]][] = [
  fontsource('kalam', [400, 700]), // the pages' own writing too
  fontsource('dancing-script', [700]),
  // every font in the pickers (shared/fonts.ts), one weight each
  ...[...BOARD_FONTS, CLASSIC_FONT]
    .filter(b => b.pkg !== 'kalam' && b.pkg !== 'dancing-script')
    .map(b => fontsource(b.pkg, [b.weight])),
  // Noto Color Emoji (in the COLRv1 format the Chrome-based wall tablets show; the fontsource copy only
  // works in Safari), for screens that have no emoji of their own: split into pieces, so a screen downloads
  // only the emoji it shows. Named 'Board Emoji', so it's only ever a fallback after the device's own
  // ('Apple Color Emoji', 'Segoe UI Emoji').
  ['noto-color-emoji', '@infolektuell/noto-color-emoji', ['index.css']]
];

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ---------------------------- //
// | Are the fonts installed? | //
// ---------------------------- //
const installed = (spec: string) => {
  try {
    require.resolve(spec);
    return true;
  } catch {
    return false;
  }
};
const fontsMissing = () =>
  FONTS.filter(([, pkg, files]) => files.some(f => !installed(`${pkg}/${f}`))).map(([name]) => name);

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// -------------------- //
// | Installable apps | //
// -------------------- //
// Each screen can be installed as an app (a home-screen icon): the wall     //
// opens full-screen at "/", the iPad at "/edit", and each page at its own   //
// address.                                                                  //
type Kind =
  | 'wall'
  | 'edit'
  | 'week'
  | 'outlook'
  | 'chores'
  | 'myday'
  | 'note'
  | 'meals'
  | 'lunch'
  | 'home-assistant'
  | 'reminders'
  | 'timers'
  | 'pantry'
  | 'shopping'
  | 'rundown'
  | 'reading'
  | 'jars'
  | 'albums'
  | 'stickers'
  | 'settings';
const app = (name: string, path: string) => ({
  name,
  short_name: name,
  start_url: '/' + path,
  scope: '/',
  display: 'standalone',
  orientation: 'any'
});
// the screens (React). The board as it was before them stays at classic/ for a while, just in case.
// (each a Kind, so the typecheck says when a page has no manifest below)
export const APP_PAGES: Kind[] = [
  'week',
  'outlook',
  'myday',
  'note',
  'meals',
  'lunch',
  'home-assistant',
  'reminders',
  'timers',
  'pantry',
  'shopping',
  'rundown',
  'reading',
  'jars',
  'albums',
  'stickers',
  'settings'
];
const manifests = (title: string): Record<Kind, Record<string, string>> => ({
  week: app('Week', 'week'),
  outlook: app('6 month outlook', 'outlook'),
  meals: app('Meal plan', 'meals'),
  lunch: app('School lunch', 'lunch'),
  'home-assistant': app('Home Assistant', 'home-assistant'),
  reminders: app('Reminders', 'reminders'),
  timers: app('Timers', 'timers'),
  pantry: app('Pantry', 'pantry'),
  shopping: app('Shopping list', 'shopping'),
  rundown: app('My rundown', 'rundown'),
  reading: app('Reading', 'reading'),
  jars: app('Reward jars', 'jars'),
  albums: app('Albums', 'albums'),
  stickers: app('My stickers', 'stickers'),
  myday: app('My day', 'myday'),
  note: app('Chalk note', 'note'),
  settings: app('Settings', 'settings'),
  wall: {
    name: title,
    short_name: 'Chalk Planner',
    start_url: '/',
    scope: '/',
    display: 'fullscreen',
    orientation: 'landscape'
  },
  edit: {
    name: title + ' (edit)',
    short_name: 'Planner edit',
    start_url: '/edit',
    scope: '/',
    display: 'standalone',
    orientation: 'any'
  },
  chores: {
    name: 'Chores',
    short_name: 'Chores',
    start_url: '/chores',
    scope: '/',
    display: 'standalone',
    orientation: 'any'
  }
});

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// -------------- //
// | The routes | //
// -------------- //
export function setup({
  app,
  publicDir,
  appDir: appDir_,
  serverFile,
  title,
  sourceUrl,
  version,
  broadcast
}: {
  app: Express;
  publicDir: string;
  appDir: string;
  serverFile: string; // the server's own file: a new one means a new version
  title: string;
  sourceUrl: string;
  version: string; // 'v1.2.3'
  broadcast: (event: string, data: unknown) => void;
}) {
  // ----------------------- //
  // | Icons and manifests | //
  // ----------------------- //
  app.get('/icons/:name', (req, res) => {
    const b64 = ICONS[req.params.name];
    if (!b64) return res.sendStatus(404);
    res.set('Cache-Control', 'public, max-age=604800').type('png').send(Buffer.from(b64, 'base64'));
  });

  for (const [kind, m] of Object.entries(manifests(title))) {
    app.get(`/manifest-${kind}.webmanifest`, (req, res) => {
      const base = baseFor(req);
      const withBase = (p: string) => base + p.replace(/^\/+/, '');
      const startUrl = withBase(m.start_url);
      res.type('application/manifest+json').json({
        ...m,
        start_url: startUrl,
        scope: withBase(m.scope),
        id: startUrl,
        background_color: '#1c130b',
        theme_color: '#1c130b',
        icons: [
          { src: withBase('/icons/icon-192.png'), sizes: '192x192', type: 'image/png' },
          { src: withBase('/icons/icon-512.png'), sizes: '512x512', type: 'image/png' },
          { src: withBase('/icons/icon-maskable-512.png'), sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      });
    });
  }

  // Board version = when the page and server were last changed
  const pageFile = path.join(publicDir, 'index.html');
  const serverMtime = Math.round(fs.statSync(serverFile).mtimeMs);
  let pageMtime = 0;
  // --------------------- //
  // | The board version | //
  // --------------------- //
  // When the page and server were last changed. A new one is sent to every  //
  // open screen, which reloads itself.                                      //
  function boardVersion() {
    try {
      pageMtime = Math.round(fs.statSync(pageFile).mtimeMs);
    } catch {
      /* keep the last one */
    }
    return `${serverMtime}-${pageMtime}`;
  }
  let lastVersion = boardVersion();
  // a new index.html dropped in (no restart needed): tell every open page
  setInterval(() => {
    const v = boardVersion();
    if (v !== lastVersion) {
      lastVersion = v;
      broadcast('hello', { v });
    }
  }, 15000).unref();

  // The fonts are installed with the board's packages (npm ci). If they're missing, say so at start-up and in
  // the console (⚙️ Board), and never let browsers keep an incomplete list. deploy/update.sh installs them.
  const fontsGone = fontsMissing();
  if (fontsGone.length)
    console.error(
      `Chalk Planner: the board's fonts aren't installed (${fontsGone.join(', ')}) - screens fall back to plain fonts. Fix: sudo bash ${appDir_}/deploy/update.sh`
    );
  let fontsCss: string | null = null;
  // ------------------------- //
  // | The fonts style sheet | //
  // ------------------------- //
  // The font files' addresses are made relative, so they work wherever the  //
  // board is served from. The emoji are renamed 'Board Emoji', so they're   //
  // only ever a fallback after the screen's own.                            //
  app.get('/fonts.css', (_req, res) => {
    if (fontsCss === null) {
      // the font files' addresses are relative, so they work wherever the board is served from
      const css = FONTS.map(([name, pkg, files]) =>
        files
          .map(f => {
            try {
              return fs
                .readFileSync(require.resolve(`${pkg}/${f}`), 'utf8')
                .replace(/url\(\.\/files\//g, `url(fonts/${name}/files/`)
                .replace(/font-family: ?'Noto Color Emoji'/g, "font-family: 'Board Emoji'")
                .replace(/ tech\([^)]*\)/g, ''); // (Chrome before 108 skips a src it can't read)
            } catch {
              return '';
            }
          })
          .join('\n')
      ).join('\n');
      if (fontsMissing().length) return res.set('Cache-Control', 'no-store').type('text/css').send(css); // incomplete: never cached
      fontsCss = css;
    }
    res.set('Cache-Control', 'public, max-age=86400').type('text/css').send(fontsCss);
  });
  app.get('/fonts/:pkg/files/:file', (req, res) => {
    const { pkg, file } = req.params;
    const font = FONTS.find(([name]) => name === pkg);
    if (!font || !/^[a-z0-9-]+\.woff2?$/.test(file)) return res.sendStatus(404);
    let dir: string;
    try {
      dir = path.dirname(require.resolve(`${font[1]}/package.json`));
    } catch {
      return res.sendStatus(404);
    }
    res.set('Cache-Control', 'public, max-age=31536000, immutable');
    const full = inside(path.join(dir, 'files'), file);
    if (!full) return res.sendStatus(404);
    res.sendFile(full, err => {
      if (err && !res.headersSent) res.sendStatus(404);
    });
  });

  const safeTitle = title.replace(/[<>&"]/g, '');
  // --------------------------------- //
  // | The board as it was (classic) | //
  // --------------------------------- //
  function sendBoard(kind: Kind): RequestHandler {
    return (_req, res) => {
      fs.readFile(pageFile, 'utf8', (err, html) => {
        if (err) return res.status(500).send('Board page missing');
        res
          .set('Cache-Control', 'no-cache')
          .type('html')
          .send(
            html
              .replace(/<title>[^<]*<\/title>/, `<title>${safeTitle}</title>`)
              .replace(/__SOURCE_URL__/g, sourceUrl)
              .replace(/__APP_VERSION__/g, version)
              .replace(
                '<!--MANIFEST-->',
                `<link rel="manifest" href="/manifest-${kind}.webmanifest">\n<meta name="board-version" content="${boardVersion()}">`
              )
          );
      });
    };
  }

  // The new screens (web/dist, built by `npm run build`; releases ship it built). Every address in them is
  // relative to <base>, set here to where the board is served from.
  const appDir = path.join(appDir_, 'web', 'dist');
  // --------------- //
  // | The screens | //
  // --------------- //
  // Web/dist, built by `npm run build` (releases ship it built). Every      //
  // address in them is relative to <base>, set here to where the board is   //
  // served from.                                                            //
  // Not built yet (an upgrade from 0.12 by its own update.sh, which doesn't know about them): the
  // board, the tablet and chores fall back to the board as it was, so nothing goes blank. Running
  // deploy/update.sh again fetches them.
  let warned = false;
  function sendApp(kind: Kind): RequestHandler {
    return (req, res, next) => {
      fs.readFile(path.join(appDir, 'index.html'), 'utf8', (err, html) => {
        if (err && (kind === 'wall' || kind === 'edit' || kind === 'chores')) {
          if (!warned) {
            warned = true;
            console.warn(
              'Chalk Planner: the screens (web/dist) are missing, so the board as it was is shown. Run: sudo bash deploy/update.sh'
            );
          }
          res.set('Content-Security-Policy', CSP_BOARD);
          return sendBoard(kind)(req, res, next);
        }
        if (err)
          return res
            .status(503)
            .type('text')
            .send('These screens aren’t built yet. On the server, in the board’s folder, run: npm ci && npm run build');
        res
          .set('Cache-Control', 'no-cache')
          .type('html')
          .send(
            html
              .replace(/<base href="[^"]*"\s*\/?>/, `<base href="${baseFor(req)}">`)
              .replace(/<title>[^<]*<\/title>/, `<title>${safeTitle}</title>`)
              .replace(
                '<!--MANIFEST-->',
                `<link rel="manifest" href="manifest-${kind}.webmanifest">\n<meta name="board-version" content="${boardVersion()}">\n<meta name="app-version" content="${version}">`
              )
          );
      });
    };
  }

  // ------------------------- //
  // | Registering the pages | //
  // ------------------------- //
  // Call last: the pages, then any file in public/                          //
  function serve() {
    // Home Assistant's sidebar, but not from its proxy: the pages would load blank, so say why instead
    let told = false;
    app.get(['/', '/edit', '/chores', '/admin', '/join', ...APP_PAGES.map(p => '/' + p)], (req, res, next) => {
      const from = ingressFromElsewhere(req);
      if (!from) return next();
      if (!told) {
        told = true;
        console.warn(
          `Chalk Planner: a page was opened through Home Assistant, but from ${from}, not Home Assistant's proxy (172.30.32.2), so it isn't trusted. Restarting the app usually fixes it; if not, please report it with this line.`
        );
      }
      // shown in Home Assistant's frame (same address as Home Assistant), so not DENY; it's text only
      res.removeHeader('X-Frame-Options');
      res
        .set('Content-Security-Policy', "default-src 'none'; frame-ancestors 'self'")
        .status(502)
        .type('html')
        .send(
          '<!doctype html><meta charset="utf-8"><title>Family Chalk Planner</title>' +
            '<h1>Family Chalk Planner</h1><p>The board can’t tell that this came through Home Assistant: it arrived from a different address than Home Assistant’s own, so the board doesn’t trust it.</p>' +
            '<p>Restart the board’s app in Home Assistant. If this page comes back, the app’s Log tab in Home Assistant says more; please report it with that line.</p>'
        );
    });
    for (const p of APP_PAGES) app.get('/' + p, sendApp(p as Kind));
    // the addresses the new screens had while they were being built
    app.get('/next/:page', (req, res, next) => {
      const page = req.params.page;
      if (!/^[a-z-]{1,20}$/.test(page)) return next();
      const q = req.originalUrl.includes('?') ? req.originalUrl.slice(req.originalUrl.indexOf('?')) : '';
      res.redirect(301, (page === 'board' ? '/' : '/' + page) + q);
    });
    // the screens' scripts and styles: names change with every build, so they're kept for good
    app.use(
      '/assets',
      express.static(path.join(appDir, 'assets'), { immutable: true, maxAge: '365d', fallthrough: false })
    );
    app.get('/', sendApp('wall'));
    app.get('/edit', sendApp('edit'));
    app.get('/chores', sendApp('chores'));
    // the board as it was (one page, not React), kept for a while in case something's missing
    app.get('/classic', sendBoard('wall'));
    app.get('/classic/edit', sendBoard('edit'));
    app.get('/classic/chores', sendBoard('chores'));
    // the admin console (sign-in, screens, people, my account) and invite links
    // (its addresses are relative to <base>: inside Home Assistant that's the ingress path)
    // the board in another language, for the admin console (the screens build it in): the translator and each
    // language's dictionary, the same files the screens use (shared/), as plain JavaScript. Only a listed
    // language's dictionary: the code picks the file, so nothing else is ever read
    const SHARED = path.join(import.meta.dirname, '..', 'shared');
    const asJs = new Map<string, string>();
    const sendJs = (file: string, res: express.Response, next: express.NextFunction) => {
      try {
        if (!asJs.has(file))
          asJs.set(file, stripTypeScriptTypes(fs.readFileSync(path.join(SHARED, file), 'utf8'), { mode: 'strip' }));
        res.set('Cache-Control', 'no-cache').type('text/javascript').send(asJs.get(file));
      } catch (e) {
        next(e);
      }
    };
    app.get('/i18n.js', (_req, res, next) => sendJs('i18n.ts', res, next));
    app.get('/i18n-:code.js', (req, res, next) => {
      const code = LANGUAGES.find(([c]) => c === req.params.code)?.[0]; // (the list's own string, for the path)
      if (!code || code === 'en') return next();
      sendJs(`i18n-${code}.ts`, res, next);
    });
    // the languages to pick from in ⚙️ Board (and, copied from there, for each screen in 📺 Screens): written
    // into the page as it's sent, so they're there before its settings are read into them
    const esc = (t: string) => t.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
    const LANGUAGE_OPTIONS = LANGUAGES.map(([c, n]) => `<option value="${esc(c)}">${esc(n)}</option>`).join('');
    for (const p of ['/admin', '/join'])
      app.get(p, (req, res, next) =>
        fs.readFile(path.join(publicDir, 'admin.html'), 'utf8', (err, html) => {
          if (err) return next(err);
          res
            .set('Cache-Control', 'no-cache')
            .type('html')
            .send(
              html
                .replace(/<base href="[^"]*"\s*\/?>/, `<base href="${baseFor(req)}">`)
                .replace('<!--LANGUAGES-->', LANGUAGE_OPTIONS)
            );
        })
      );
    app.use(express.static(publicDir));
  }

  return { boardVersion, fontsGone, serve };
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
