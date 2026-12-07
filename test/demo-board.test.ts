/*
===============================================================================
 Family Chalk Planner | Tests | demo-board.test.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-07
 Updated:   2026-12-07

 Purpose:
     The board's own server code, put together for the demo (demo/
     board.ts) and bundled as the browser gets it, starts and answers:
     today's date, who's asking, and the month from the sample calendar.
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
import { demoBundle } from './demo-bundle.ts';
import { totpNow, cookiesOf } from './helpers.ts';

type App = { handle(r: Request, base?: string, cookie?: string): Promise<Response> };
const send = (app: App, p: string, body?: unknown, cookie?: string) =>
  app.handle(
    new Request('https://demo.test/demo' + p, {
      method: body ? 'POST' : 'GET',
      headers: { 'Content-Type': 'application/json', 'X-Chalk': '1' },
      body: body ? JSON.stringify(body) : undefined
    }),
    '/demo/',
    cookie
  );
const ask = (app: App, p: string, cookie?: string) => send(app, p, undefined, cookie).then(r => r.json());

// the first admin, made the way a person does on a new board (test/helpers.ts makeAdmin)
async function signIn(app: App, code: string) {
  const s1 = await send(app, '/api/account/setup', {
    code,
    username: 'admin',
    name: 'Admin',
    password: 'correct horse battery'
  });
  assert.ok(s1.ok, await s1.clone().text());
  const { enroll, secret } = await s1.json();
  const s2 = await send(app, '/api/account/enroll', { enroll, code: totpNow(secret) });
  assert.ok(s2.ok, await s2.clone().text());
  return cookiesOf(s2);
}

test('the board starts and answers', async () => {
  const { startBoard, samples } = await demoBundle();
  const board = await startBoard({
    today: () => '2026-12-07',
    timeZone: 'America/New_York',
    samples: samples(() => '2026-12-07')
  });
  assert.equal((await ask(board.app, '/api/today')).today, '2026-12-07');
  const who = await ask(board.app, '/api/whoami');
  assert.equal(who.rank, 0);
  assert.equal(who.setup, true);
  assert.match(board.setupCode(), /\S{6,}/);
  // the month, from the sample calendar through the board's real CalDAV code (it needs a signed-in screen, as on
  // a real board; the sample family's events are in demo-family.test.ts)
  const m = await ask(board.app, '/api/month?ym=2026-12', await signIn(board.app, board.setupCode()));
  assert.ok(Array.isArray(m.events), JSON.stringify(m));
});

test('a reset starts the board over', async () => {
  const { startBoard, samples } = await demoBundle();
  const board = await startBoard({
    today: () => '2026-12-07',
    timeZone: 'America/New_York',
    samples: samples(() => '2026-12-07')
  });
  const code = board.setupCode();
  await board.reset();
  assert.notEqual(board.setupCode(), code);
  assert.equal((await ask(board.app, '/api/today')).today, '2026-12-07');
});
