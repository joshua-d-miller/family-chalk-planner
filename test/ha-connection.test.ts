/*
===============================================================================
 Family Chalk Planner | Tests | ha-connection.test.ts
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-23
 Updated:   2026-12-23

 Purpose:
     Which Home Assistant the board talks to: the app's own (Supervisor)
     token first, else the address and long-lived token typed in the
     admin console, tidied and checked like every address the board
     fetches from; and what it says when Home Assistant refuses the token.

 Used by:
     npm test
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.7.0     2026-12-23   joshua    New file.
                        claude
===============================================================================
*/

import test from 'node:test';
import assert from 'node:assert';
import { haConnection, haProblem } from '../server/homeassistant.ts';
import * as mockHa from './mock-homeassistant.ts';

const HA = 5977;

test('the app’s own token wins', () => {
  const c = haConnection({ SUPERVISOR_TOKEN: 't', HA_URL: 'http://10.0.0.5:8123', HA_TOKEN: 'x' });
  assert.equal(c?.app, true);
  assert.equal(c?.api, 'http://supervisor/core/api');
});

test('a typed address and token', async () => {
  const ha = await mockHa.start(HA);
  try {
    const c = haConnection({ HA_URL: `http://127.0.0.1:${HA}`, HA_TOKEN: 'test' });
    assert.equal(c?.app, false);
    assert.equal(c?.api, `http://127.0.0.1:${HA}/api`);
    assert.ok((await c!.ha.todoLists()).some(l => l.id === 'todo.chores'));
  } finally {
    ha.server.close();
  }
});

test('tidies the address', () => {
  for (const u of ['http://h:8123/', 'http://h:8123/api', 'http://h:8123/api/', 'http://h:8123']) {
    const c = haConnection({ HA_URL: u, HA_TOKEN: 'x' });
    assert.equal(c?.api, 'http://h:8123/api', u);
    assert.equal(c?.ws, 'ws://h:8123/api/websocket', u);
  }
});

test('https gives wss', () => {
  assert.equal(haConnection({ HA_URL: 'https://h', HA_TOKEN: 'x' })?.ws, 'wss://h/api/websocket');
});

test('refuses addresses the board never fetches', () => {
  for (const u of ['http://user:pw@h:8123', 'http://169.254.169.254', 'ftp://h', ''])
    assert.equal(haConnection({ HA_URL: u, HA_TOKEN: 'x' }), null, u);
});

test('nothing set, or an address without a token', () => {
  assert.equal(haConnection({}), null);
  assert.equal(haConnection({ HA_URL: 'http://h:8123' }), null);
});

test('a refused token says so', async () => {
  const ha = await mockHa.start(HA);
  try {
    const c = haConnection({ HA_URL: `http://127.0.0.1:${HA}`, HA_TOKEN: 'wrong' });
    await assert.rejects(c!.ha.todoLists(), { message: 'Home Assistant didn’t accept the token' });
  } finally {
    ha.server.close();
  }
});

test('a certificate Home Assistant made itself: use its http:// address at home', () => {
  for (const code of ['SELF_SIGNED_CERT_IN_CHAIN', 'DEPTH_ZERO_SELF_SIGNED_CERT', 'UNABLE_TO_VERIFY_LEAF_SIGNATURE']) {
    const e = new TypeError('fetch failed', { cause: Object.assign(new Error('x'), { code }) });
    assert.equal(
      haProblem(e),
      'Home Assistant’s certificate isn’t trusted: use its http:// address on your home network'
    );
  }
  assert.equal(
    haProblem(new Error('Home Assistant didn’t accept the token')),
    'Home Assistant didn’t accept the token'
  );
  assert.equal(
    haProblem(new TypeError('fetch failed', { cause: Object.assign(new Error('x'), { code: 'ECONNREFUSED' }) })),
    'Couldn’t reach Home Assistant at that address'
  );
});

test('a typed address goes through the board’s safe fetch: a redirect to a metadata address is refused', async () => {
  const http = await import('node:http');
  const srv = http.createServer((_q, r) => r.writeHead(302, { Location: 'http://169.254.169.254/latest' }).end());
  await new Promise<void>(ok => srv.listen(5991, '127.0.0.1', ok));
  try {
    const c = haConnection({ HA_URL: `http://127.0.0.1:5991`, HA_TOKEN: 'x' });
    await assert.rejects(c!.ha.todoLists(), { message: 'That isn’t an address the board fetches from' });
  } finally {
    srv.close();
  }
});
