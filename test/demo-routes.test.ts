/*
===============================================================================
 Family Chalk Planner | Tests | demo-routes.test.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-07
 Updated:   2026-12-07

 Purpose:
     Every route the board has is in the demo (demo/board.ts), or listed
     in demo/skipped.ts with the reason: a feature added to the board and
     not to the demo fails here, instead of a quiet 404 for a visitor. A
     listed route the board no longer has fails too.
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0     2026-12-07   joshua    New file.
                        claude
===============================================================================
*/

import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { demoBundle } from './demo-bundle.ts';
import { SKIPPED } from '../demo/skipped.ts';

const SERVER = path.join(import.meta.dirname, '..', 'server');
const files = (d: string): string[] =>
  fs
    .readdirSync(d, { withFileTypes: true })
    .flatMap(e =>
      e.isDirectory() ? files(path.join(d, e.name)) : e.name.endsWith('.ts') ? [path.join(d, e.name)] : []
    );

// the board's /api routes, read from its source: app.<verb>('<path>' (not a path put together: those are the
// per-screen settings', read from screenSetting('<name>')
function boardRoutes() {
  const out = new Set<string>();
  for (const f of files(SERVER)) {
    const src = fs.readFileSync(f, 'utf8');
    for (const m of src.matchAll(/app\.(get|post|put|delete|patch)\(\s*(['`])([^'`$]*)\2(?!\s*\+)/g))
      if (m[3].startsWith('/api/')) out.add(`${m[1].toUpperCase()} ${m[3]}`);
    for (const m of src.matchAll(/screenSetting\(\s*'([a-z]+)'/g))
      for (const p of [`/api/${m[1]}`, `/api/devices/${m[1]}`]) for (const v of ['GET', 'POST']) out.add(`${v} ${p}`);
  }
  return out;
}

test('every board route is in the demo', async () => {
  const { startBoard, samples } = await demoBundle();
  const board = await startBoard({
    today: () => '2026-12-07',
    timeZone: 'America/New_York',
    samples: samples(() => '2026-12-07')
  });
  const demo = new Set(board.app.routes());
  const skipped = new Set(SKIPPED.map(s => s.route));
  const missing = [...boardRoutes()].filter(r => !demo.has(r) && !skipped.has(r));
  assert.deepEqual(
    missing,
    [],
    'routes the board has and the demo doesn’t (add them to demo/board.ts, or to demo/skipped.ts with why)'
  );
});

test('every route listed as left out of the demo is still a board route, with a reason', () => {
  const board = boardRoutes();
  for (const s of SKIPPED) {
    assert.ok(board.has(s.route), `${s.route} is listed in demo/skipped.ts but the board has no such route`);
    assert.ok(s.why.length > 10, `${s.route} needs a reason`);
  }
});
