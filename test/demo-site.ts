/*
===============================================================================
 Family Chalk Planner | Tests | demo-site.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-07
 Updated:   2026-12-07

 Purpose:
     The demo as the site serves it, for its browser tests (playwright.
     demo.config.ts): demo-dist/ at /projects/family-chalk-planner/demo/,
     plain files only (as GitHub Pages: a folder's index.html, a folder
     asked without its / sent on with one). PORT, default 4180.
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0     2026-12-07   joshua    New file.
                        claude
===============================================================================
*/

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const DIST = path.join(import.meta.dirname, '..', 'demo-dist');
const AT = '/projects/family-chalk-planner/demo/';
const TYPES: Record<string, string> = {
  html: 'text/html; charset=utf-8',
  js: 'text/javascript',
  css: 'text/css',
  json: 'application/json',
  webmanifest: 'application/manifest+json',
  wasm: 'application/wasm',
  png: 'image/png',
  woff2: 'font/woff2',
  woff: 'font/woff',
  ttf: 'font/ttf'
};

http
  .createServer((req, res) => {
    const u = new URL(req.url || '/', 'http://x');
    if (u.pathname === '/projects/family-chalk-planner/')
      return void res.writeHead(200, { 'content-type': 'text/html' }).end('<h1>Family Chalk Planner</h1>');
    if (!u.pathname.startsWith(AT)) return void res.writeHead(404).end('Not found');
    const rel = decodeURIComponent(u.pathname.slice(AT.length));
    let file = path.join(DIST, rel);
    if (!file.startsWith(DIST)) return void res.writeHead(404).end('Not found');
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
      if (!u.pathname.endsWith('/')) return void res.writeHead(301, { location: u.pathname + '/' + u.search }).end();
      file = path.join(file, 'index.html');
    }
    if (!fs.existsSync(file)) return void res.writeHead(404).end('Not found');
    res.writeHead(200, { 'content-type': TYPES[path.extname(file).slice(1)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  })
  .listen(Number(process.env.PORT) || 4180, '127.0.0.1');
