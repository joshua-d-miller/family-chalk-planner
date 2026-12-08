/*
===============================================================================
 Family Chalk Planner | Tests | weather.test.ts
===============================================================================
 Version:   1.5.2
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-01
 Updated:   2026-12-07

 Purpose:
     The weather in the Notes column, against a stand-in Open-Meteo: when
     it can't be reached the log says why (once), many screens asking at
     once ask Open-Meteo once, nobody asks again during the pause after a
     failure, the board tries again by itself and sends the screens the
     forecast when it has one, and the last good forecast is kept while
     Open-Meteo is away.
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.4.3    2026-12-01   joshua    New file.
                        claude

 1.5.2    2026-12-07   joshua    The pause after a failure is 250 ms, so a
                        claude    slow runner's next request still lands in it.
===============================================================================
*/

import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import express from 'express';
import type { AddressInfo } from 'node:net';
import { setup } from '../server/extras.ts';

const listen = async (s: http.Server) => {
  await new Promise<void>(r => s.listen(0, '127.0.0.1', r));
  return 'http://127.0.0.1:' + (s.address() as AddressInfo).port;
};
const FORECAST = {
  current: { temperature_2m: 41.4, weather_code: 3 },
  daily: {
    temperature_2m_max: [45, 50],
    temperature_2m_min: [30, 33],
    precipitation_probability_max: [10, 60],
    weather_code: [3, 61]
  }
};

test('the weather comes back by itself, and the last good forecast is kept', async t => {
  let up = false;
  let asked = 0;
  const meteo = http.createServer((_req, res) => {
    asked++;
    if (!up) return res.writeHead(503, { 'Content-Type': 'application/json' }).end('{"error":true,"reason":"busy"}');
    res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(FORECAST));
  });
  const meteoUrl = await listen(meteo);
  const warned: string[] = [];
  t.mock.method(console, 'warn', (m: string) => void warned.push(m));
  t.mock.method(console, 'log', () => {});
  const sent: string[] = [];
  const app = express();
  const kv = new Map<string, unknown>();
  setup({
    app,
    kvGet: k => kv.get(k),
    kvSet: (k, v) => void kv.set(k, v),
    broadcast: e => void sent.push(e),
    today: () => '2026-12-01',
    weather: { lat: 40, lon: -75, unit: 'fahrenheit', timeZone: 'UTC', base: meteoUrl },
    trashDay: null,
    // the pause after a failure: long enough that the next screen asks inside it, even on a slow runner
    weatherEvery: 250
  });
  const board = http.createServer(app);
  const base = await listen(board);
  t.after(() => {
    board.close();
    meteo.close();
  });
  const wx = async () => ((await (await fetch(base + '/api/extras')).json()) as { weather: unknown }).weather;

  // Open-Meteo away: no weather, and the log says why, once; five screens asking at once ask Open-Meteo once
  assert.deepEqual(await Promise.all([wx(), wx(), wx(), wx(), wx()]), [null, null, null, null, null]);
  assert.equal(asked, 1);
  assert.equal(warned.length, 1);
  assert.match(warned[0], /Open-Meteo answered 503: busy/);
  // and during the pause after it failed, nobody asks it again
  await wx();
  assert.equal(asked, 1);
  assert.equal(sent.length, 0, 'nothing new to show');

  // back: the board gets it by itself (after the pause) and tells the screens
  up = true;
  for (let i = 0; i < 100 && !sent.includes('extras'); i++) await new Promise(r => setTimeout(r, 20));
  assert.ok(sent.includes('extras'));
  assert.deepEqual(await wx(), {
    now: { temp: 41, kind: 'cloud' },
    today: { hi: 45, lo: 30, rain: 10 },
    tomorrow: { hi: 50, lo: 33, rain: 60, kind: 'rain' }
  });

  // away again once that forecast is old: the last good one stays
  up = false;
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() + 11 * 60 * 1000 });
  assert.equal(((await wx()) as { now: { temp: number } }).now.temp, 41);
  assert.equal(warned.length, 2);
});
