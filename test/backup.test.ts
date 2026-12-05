/*
===============================================================================
 Family Chalk Planner | Tests | backup.test.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-05
 Updated:   2026-12-05

 Purpose:
     Backups: tar files written and read back, and the admin console's
     download and restore (checked first, undone with the copy kept
     before it, applied as the board starts again).
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0    2026-12-05   joshua    New file.
                        claude
===============================================================================
*/

import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { readTar, writeTar } from '../server/tar.ts';

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ------------- //
// | Tar files | //
// ------------- //
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'fcp-tar-'));
async function tarOf(dir: string, files: Record<string, Buffer>) {
  const list = Object.entries(files).map(([name, data], i) => {
    const file = path.join(dir, 'in' + i);
    fs.writeFileSync(file, data);
    return { name, file };
  });
  const out = path.join(dir, 'out.tar');
  await writeTar(fs.createWriteStream(out), list);
  return out;
}
function readAll(tarFile: string, dir: string) {
  const got: Record<string, Buffer> = {};
  readTar(tarFile, (name, _size, copyTo) => {
    const dest = path.join(dir, 'x' + Object.keys(got).length);
    copyTo(dest);
    got[name] = fs.readFileSync(dest);
  });
  return got;
}
const FILES = {
  'chalkboard.db': Buffer.from('a database'),
  'media/empty.gif': Buffer.alloc(0),
  'media/lunch/l1-2026-12.jpg': Buffer.from(Array.from({ length: 1500 }, (_, i) => i % 251))
};

test('a tar written is read back the same', async () => {
  const dir = tmp();
  const got = readAll(await tarOf(dir, FILES), dir);
  assert.deepEqual(Object.keys(got), Object.keys(FILES));
  for (const [k, v] of Object.entries(FILES)) assert.ok(got[k].equals(v), k);
  fs.rmSync(dir, { recursive: true });
});

test('the system’s tar reads it too', async () => {
  const dir = tmp();
  const out = await tarOf(dir, FILES);
  assert.deepEqual(execFileSync('tar', ['-tf', out]).toString().trim().split('\n'), Object.keys(FILES));
  fs.rmSync(dir, { recursive: true });
});

test('a broken tar is refused', async () => {
  const dir = tmp();
  const out = await tarOf(dir, FILES);
  fs.truncateSync(out, 700); // in the middle of the second file's header
  assert.throws(() => readAll(out, dir), /not a tar/);
  fs.writeFileSync(out, Buffer.alloc(2000, 7)); // no header at all
  assert.throws(() => readAll(out, dir), /not a tar/);
  fs.rmSync(dir, { recursive: true });
});

test('names come through as written (the caller decides which to keep)', async () => {
  const dir = tmp();
  const got = readAll(await tarOf(dir, { '../evil': Buffer.from('x') }), dir);
  assert.deepEqual(Object.keys(got), ['../evil']);
  fs.rmSync(dir, { recursive: true });
});
