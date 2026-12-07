/*
===============================================================================
 Family Chalk Planner | Demo | build.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-07
 Updated:   2026-12-07

 Purpose:
     Builds the demo: the board's own server code bundled for the browser
     (esbuild), with the demo's swaps for what needs a real machine (demo/
     node/, express.ts, sqlite.ts, address.ts, images.ts), and the files
     the board ships that its server reads (the picture packs, a sample of
     each picture set: the full library is ~70 MB).

     bundleForNode(): the same bundle for the Node tests (test/demo-
     bundle.ts).
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0     2026-12-07   joshua    New file.
                        claude
===============================================================================
*/

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import * as esbuild from 'esbuild';
import { STYLES } from '../server/clipstyles.ts';
import { photoFiles } from './photos.ts';

const ROOT = path.join(import.meta.dirname, '..');
const DEMO = path.join(ROOT, 'demo');
const at = (...p: string[]) => path.join(DEMO, ...p);
// how many pictures of each set the demo ships, besides the ones the packs use
const PER_SET = 80;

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
  for (const f of ['packs.json', 'doodles.json', 'garland.json', 'words.json'])
    files['/app/clipart/' + f] = read('clipart/' + f);
  // every name the packs use, with and without its set's prefix ("gi-acorn" is game-icons' "acorn")
  const want = new Set<string>();
  for (const p of (JSON.parse(files['/app/clipart/packs.json']) as { packs: { cover: string[]; pictures: string[] }[] })
    .packs)
    for (const n of [...p.cover, ...p.pictures]) want.add(n).add(n.replace(/^[a-z]{2}-/, ''));
  for (const s of read('server/clipart.ts').matchAll(/^\s+'?[A-Za-z &]+'?:\s*\n?\s*'([a-z0-9 -]+)',?$/gm))
    for (const n of s[1].split(' ')) want.add(n); // (the chalk drawings' groups)
  // the board's own gzipped set: shipped unpacked under the same name (demo/node/zlib.ts)
  const oc = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(ROOT, 'clipart/openclipart.json.gz'))).toString());
  files['/app/clipart/openclipart.json.gz'] = JSON.stringify(sample(oc, want));
  for (const pkg of [...STYLES.filter(s => s.pkg).map(s => s.pkg), 'fluent-emoji-flat', 'game-icons']) {
    const dir = path.join(ROOT, 'node_modules/@iconify-json', pkg);
    if (!fs.existsSync(dir)) continue;
    const { version } = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'));
    files[`/app/node_modules/@iconify-json/${pkg}/package.json`] = JSON.stringify({ version });
    files[`/app/node_modules/@iconify-json/${pkg}/icons.json`] = JSON.stringify(
      sample(JSON.parse(fs.readFileSync(path.join(dir, 'icons.json'), 'utf8')), want)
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
  define: { 'import.meta.dirname': '"/app/server"', 'import.meta.filename': '"/app/server/x.ts"' },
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
