/*
===============================================================================
 Family Chalk Planner | Demo | build.ts
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-07
 Updated:   2026-12-23

 Purpose:
     Builds the demo: the board's own server code bundled for the browser
     (esbuild), with the demo's swaps for what needs a real machine (demo/
     node/, express.ts, sqlite.ts, address.ts, images.ts), and the files
     the board ships that its server reads (the picture packs, a sample of
     each picture set: the full library is ~70 MB).

     buildDemo() (npm run build:demo, after npm run build): demo-dist/, the
     site's demo folder, and demo.zip of it (the release's). Its pages are
     the board's own, as server/pages.ts serves them (run here in Node),
     each with the demo bar first (demo/bar/) and its own scripts held
     back until the demo can answer them.

     bundleForNode(): the same bundle for the Node tests (test/demo-
     bundle.ts).
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0     2026-12-07   joshua    New file.
                        claude

                                  Tidied what GitHub code scanning flagged.

 1.7.0     2026-12-23   joshua    Every ready-made border's pictures (🎀 the
                        claude    board puts them up by itself).
===============================================================================
*/

import { PRESETS } from '../shared/borders.ts';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import type { AddressInfo } from 'node:net';
import { execFileSync } from 'node:child_process';
import * as esbuild from 'esbuild';
import express from 'express';
import * as pages from '../server/pages.ts';
import { LANGUAGES } from '../shared/languages.ts';
import pkg from '../package.json' with { type: 'json' };
import { readConfig } from '../server/config.ts';
import { STYLES } from '../server/clipstyles.ts';
import { photoFiles } from './photos.ts';
import { DOODLES } from './family.ts';

const ROOT = path.join(import.meta.dirname, '..');
const DEMO = path.join(ROOT, 'demo');
const at = (...p: string[]) => path.join(DEMO, ...p);
// What the demo ships of the picture library (~70 MB; the first visit should be quick): a few of each set, so
// the picker shows every style, and what the demo's month and the sticker packs use (a pack shows the pictures
// it has: server/packs.ts)
const PER_SET = 10;
const PER_PACK = 6;

type IconSet = { icons: Record<string, unknown>; aliases?: Record<string, { parent: string }>; [k: string]: unknown };

// a set with only some of its pictures (and their words, and the aliases that point at them)
function sample(set: IconSet, want: Set<string>): IconSet {
  const names = Object.keys(set.icons);
  const keep = new Set(names.slice(0, PER_SET));
  for (const n of want) if (set.icons[n]) keep.add(n);
  for (const [a, v] of Object.entries(set.aliases || {})) if (want.has(a) && set.icons[v.parent]) keep.add(v.parent);
  const icons = Object.fromEntries([...keep].map(n => [n, set.icons[n]]));
  const aliases = Object.fromEntries(Object.entries(set.aliases || {}).filter(([, v]) => keep.has(v.parent)));
  const out: IconSet = { ...set, icons, aliases };
  if (set.tags && typeof set.tags === 'object')
    out.tags = Object.fromEntries(Object.entries(set.tags).filter(([n]) => keep.has(n)));
  return out;
}

// The files the board's server reads, by where they are in the board's folder (/app)
export async function shippedFiles(): Promise<Record<string, string>> {
  const read = (f: string) => fs.readFileSync(path.join(ROOT, f), 'utf8');
  const files: Record<string, string> = {};
  for (const f of ['packs.json', 'words.json']) files['/app/clipart/' + f] = read('clipart/' + f);
  // the names wanted, by set: "gi-acorn" is game-icons' "acorn"; a name with no prefix is Fluent's
  const want = new Map<string, Set<string>>();
  const add = (prefix: string, n: string) => (want.get(prefix) || want.set(prefix, new Set()).get(prefix)!).add(n);
  const named = (n: string) => {
    const m = /^([a-z]{2})-(.+)$/.exec(n);
    if (m) add(m[1], m[2]);
    else add('', n);
  };
  for (const p of (JSON.parse(files['/app/clipart/packs.json']) as { packs: { cover: string[]; pictures: string[] }[] })
    .packs)
    [...p.cover, ...p.pictures.slice(0, PER_PACK)].forEach(named);
  for (const s of read('server/clipart.ts').matchAll(/^\s+'?[A-Za-z &]+'?:\s*\n?\s*'([a-z0-9 -]+)',?$/gm))
    for (const n of s[1].split(' ').slice(0, PER_PACK)) add('gi', n); // (the chalk drawings' groups: game-icons)
  for (const n of Object.values(DOODLES).flat()) add('dd', n); // (the sample family's month)
  for (const p of PRESETS) p[1].split(' ').forEach(named); // (the ready-made borders, 🎀 the board's own too)
  const of = (prefix: string) => want.get(prefix) || new Set<string>();
  for (const [f, prefix] of [
    ['doodles.json', 'dd'],
    ['garland.json', 'cp']
  ])
    files['/app/clipart/' + f] = JSON.stringify(sample(JSON.parse(read('clipart/' + f)), of(prefix)));
  // the board's own gzipped set: shipped unpacked under the same name (demo/node/zlib.ts)
  const oc = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(ROOT, 'clipart/openclipart.json.gz'))).toString());
  files['/app/clipart/openclipart.json.gz'] = JSON.stringify(sample(oc, of('oc')));
  const sets: [string, string][] = [
    ...STYLES.filter(s => s.pkg).map(s => [s.pkg!, s.prefix] as [string, string]),
    ['fluent-emoji-flat', ''],
    ['game-icons', 'gi']
  ];
  for (const [pkg, prefix] of sets) {
    const dir = path.join(ROOT, 'node_modules/@iconify-json', pkg);
    if (!fs.existsSync(dir)) continue;
    const { version } = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'));
    files[`/app/node_modules/@iconify-json/${pkg}/package.json`] = JSON.stringify({ version });
    files[`/app/node_modules/@iconify-json/${pkg}/icons.json`] = JSON.stringify(
      sample(JSON.parse(fs.readFileSync(path.join(dir, 'icons.json'), 'utf8')), of(prefix))
    );
  }
  return { ...files, ...(await photoFiles()) };
}

// Node's parts → the demo's (anything not listed that the bundle reaches fails the build)
const SWAPS: Record<string, string> = {
  'node:sqlite': at('sqlite.ts'),
  'node:crypto': at('node/crypto.ts'),
  'node:fs': at('node/fs.ts'),
  'node:path': at('node/path.ts'),
  'node:module': at('node/module.ts'),
  'node:zlib': at('node/zlib.ts'),
  'node:net': at('node/net.ts'),
  'node:dns': at('node/stub.ts'),
  'node:http': at('node/stub.ts'),
  'node:https': at('node/stub.ts'),
  'node:child_process': at('node/stub.ts'),
  'node:stream': at('node/stub.ts'),
  'node:stream/promises': at('node/stub.ts'),
  express: at('express.ts'),
  sharp: at('node/stub.ts'),
  '@simplewebauthn/server': at('passkeys.ts'),
  'tesseract.js': at('node/stub.ts')
};

function demoPlugin(files: () => Promise<Record<string, string>>): esbuild.Plugin {
  return {
    name: 'demo',
    setup(b) {
      b.onResolve({ filter: /.*/ }, a => {
        if (SWAPS[a.path]) return { path: SWAPS[a.path] };
        if (a.path === 'demo:files') return { path: 'files', namespace: 'demo' };
        // the board's outside fetches and its pictures: the demo's own (not for the demo's own files)
        if (a.importer.startsWith(path.join(ROOT, 'server')) && /\/address\.ts$/.test(a.path))
          return { path: at('address.ts') };
        if (a.importer.startsWith(path.join(ROOT, 'server')) && /\/images\.ts$/.test(a.path))
          return { path: at('images.ts') };
        if (a.importer.startsWith(path.join(ROOT, 'server')) && /\/ocr\.ts$/.test(a.path))
          return { path: at('ocr.ts') };
        return undefined;
      });
      b.onLoad({ filter: /.*/, namespace: 'demo' }, async () => ({
        contents: 'export default ' + JSON.stringify(await files()),
        loader: 'js'
      }));
    }
  };
}

const COMMON: esbuild.BuildOptions = {
  bundle: true,
  platform: 'browser',
  target: ['chrome100', 'firefox100', 'safari15'],
  inject: [at('node/globals.ts')],
  define: {
    'import.meta.dirname': '"/app/server"',
    'import.meta.filename': '"/app/server/x.ts"',
    'import.meta.url': '"file:///app/server/x.ts"'
  },
  logLevel: 'warning',
  legalComments: 'none'
};

// The bundle for the Node tests: SQLite loaded by Node itself (its Node build), into a folder inside the
// board's (so it finds node_modules). Answers the file's path. (Test files run at once each build it: each into
// its own file, then put in place whole, so none reads another's half-written one.)
export async function bundleForNode(): Promise<string> {
  const out = path.join(ROOT, 'node_modules/.cache/fcp-demo/board.mjs');
  const mine = out.replace(/\.mjs$/, `-${process.pid}.mjs`);
  await esbuild.build({
    ...COMMON,
    entryPoints: [at('entry-node.ts')],
    format: 'esm',
    outfile: mine,
    external: ['@sqlite.org/sqlite-wasm'],
    plugins: [demoPlugin(shippedFiles)]
  });
  fs.renameSync(mine, out);
  return out;
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ---------------- //
// | The full demo | //
// ---------------- //
const OUT = path.join(ROOT, 'demo-dist');
const VERSION = 'v' + pkg.version; // (the demo board's own, demo/board.ts: a screen reloads when it changes)
// the board's pages, by address; the classic board (/classic) is left out: its addresses start at the site's root
const PAGES = ['', 'edit', 'chores', ...pages.APP_PAGES, 'admin', 'join'];

// a page as the demo has it: <base> back to the demo's folder, the bar first, the page's scripts held back
export function demoPage(html: string, depth: number): string {
  const base = depth ? '../'.repeat(depth) : './';
  return html
    .replace(
      /<base href="[^"]*"\s*\/?>/,
      `<base href="${base}">\n<link rel="stylesheet" href="bar.css">\n<script src="bar.js"></script>`
    )
    .replace(/(<meta name="board-version" content=")[^"]*"/, `$1${VERSION}"`)
    .replace(/<script\b([^>]*)>/gi, (tag, attrs: string) => {
      if (/\bsrc="bar\.js"/.test(attrs)) return tag;
      if (/\btype="module"/.test(attrs)) return `<script${attrs.replace(/\btype="module"/, 'type="demo/module"')}>`;
      if (/\btype=/.test(attrs)) return tag; // (data, not a script)
      return `<script type="demo/classic"${attrs}>`;
    });
}

export async function buildDemo(out = OUT): Promise<void> {
  if (!fs.existsSync(path.join(ROOT, 'web/dist/index.html'))) throw new Error('Build the screens first: npm run build');
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  const put = (f: string, data: string | Uint8Array) => {
    fs.mkdirSync(path.dirname(path.join(out, f)), { recursive: true });
    fs.writeFileSync(path.join(out, f), data);
  };

  // the board's own pages and files, from the board's own code
  const app = express();
  const site = pages.setup({
    app,
    publicDir: path.join(ROOT, 'public'),
    appDir: ROOT,
    serverFile: path.join(ROOT, 'server/main.ts'),
    title: 'The Millers',
    sourceUrl: readConfig({}, ROOT, path.join(ROOT, 'data')).sourceUrl,
    version: VERSION,
    broadcast: () => {}
  });
  site.serve();
  const server = app.listen(0, '127.0.0.1');
  await new Promise(r => server.once('listening', r));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/`;
  const get = async (p: string) => {
    const r = await fetch(base + p);
    if (!r.ok) throw new Error(`The demo's build couldn't get ${p}: ${r.status}`);
    return Buffer.from(await r.arrayBuffer());
  };
  try {
    let refs = '';
    for (const p of PAGES) {
      const html = (await get(p)).toString();
      refs += html;
      put(p ? `${p}/index.html` : 'index.html', demoPage(html, p ? p.split('/').length : 0));
    }
    const css = (await get('fonts.css')).toString();
    put('fonts.css', css);
    for (const f of new Set([...css.matchAll(/url\((fonts\/[^)'"]+)\)/g)].map(m => m[1]))) put(f, await get(f));
    for (const m of new Set([...refs.matchAll(/manifest-[a-z-]+\.webmanifest/g)].map(m => m[0]))) {
      const man = (await get(m))
        .toString()
        .replace(/"\/icons\//g, '"icons/')
        .replace(/"(start_url|id)":"\//g, '"$1":"./');
      put(m, man);
      refs += man;
    }
    for (const i of new Set([...refs.matchAll(/icons\/[a-z0-9-]+\.png/g)].map(m => m[0]))) put(i, await get(i));
    put('i18n.js', await get('i18n.js'));
    for (const [code] of LANGUAGES) if (code !== 'en') put(`i18n-${code}.js`, await get(`i18n-${code}.js`));
    put('passkey.js', await get('passkey.js'));
  } finally {
    server.close();
  }
  fs.cpSync(path.join(ROOT, 'web/dist/assets'), path.join(out, 'assets'), { recursive: true });
  fs.copyFileSync(
    path.join(ROOT, 'node_modules/@sqlite.org/sqlite-wasm/dist/sqlite3.wasm'),
    path.join(out, 'sqlite3.wasm')
  );
  fs.copyFileSync(at('bar/bar.css'), path.join(out, 'bar.css'));

  // the demo's own scripts: the worker (a classic script), the board in the page (a module), the bar
  const plugins = [demoPlugin(shippedFiles)];
  await esbuild.build({
    ...COMMON,
    entryPoints: [at('worker.ts')],
    format: 'iife',
    outfile: path.join(out, 'worker.js'),
    minify: true,
    plugins
  });
  await esbuild.build({
    ...COMMON,
    entryPoints: [at('inpage.ts')],
    format: 'esm',
    outfile: path.join(out, 'inpage.js'),
    minify: true,
    plugins
  });
  await esbuild.build({
    bundle: true,
    target: COMMON.target,
    entryPoints: [at('bar/bar.ts')],
    format: 'iife',
    outfile: path.join(out, 'bar.js'),
    minify: true,
    logLevel: 'warning'
  });
  fs.rmSync(path.join(ROOT, 'demo.zip'), { force: true });
  execFileSync('zip', ['-qr', path.join(ROOT, 'demo.zip'), '.'], { cwd: out });
}

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename)
  buildDemo().then(
    () => process.exit(0), // (the pages' version check keeps a timer)
    e => {
      console.error(e);
      process.exit(1);
    }
  );
