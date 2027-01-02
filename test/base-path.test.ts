/*
===============================================================================
 Family Chalk Planner | Tests | base-path.test.ts
===============================================================================
 Version:   1.6.3
 Author:    chalkbit
 Created:   2027-01-01
 Updated:   2027-01-01

 Purpose:
     Checks BASE_PATH support in baseFor() for path-based reverse proxies.
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.6.3     2027-01-01   chalkbit  New file.
===============================================================================
*/

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { baseFor, basePath } from '../server/access/ingress.ts';

const fakeReq = { get: () => '', socket: { remoteAddress: '192.168.1.100' } };

test('basePath defaults to empty string and baseFor defaults to /', () => {
  delete process.env.BASE_PATH;
  assert.equal(basePath(), '');
  assert.equal(baseFor(fakeReq), '/');
});

test('basePath normalizes leading/trailing slashes and sets baseFor', () => {
  process.env.BASE_PATH = 'planner/';
  assert.equal(basePath(), '/planner');
  assert.equal(baseFor(fakeReq), '/planner/');
  process.env.BASE_PATH = '/dev/board///';
  assert.equal(basePath(), '/dev/board');
  assert.equal(baseFor(fakeReq), '/dev/board/');
  delete process.env.BASE_PATH;
});

test('basePath rejects unsafe values', () => {
  process.env.BASE_PATH = '/"><script>';
  assert.equal(basePath(), '');
  assert.equal(baseFor(fakeReq), '/');
  delete process.env.BASE_PATH;
});
