/*
===============================================================================
 Family Chalk Planner | Server | tar.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-05
 Updated:   2026-12-05

 Purpose:
     Tar files (the plain "ustar" kind any computer opens), for backups:
     written as a stream, each file's bytes read from disk as they go, and
     read back from a file a piece at a time, so a big backup is never
     held in memory on a Raspberry Pi. Only plain files; names up to 100
     characters (the board's own files are far shorter).

 Used by:
     server/backup.ts
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0    2026-12-05   joshua    New file.
                        claude
===============================================================================
*/

import fs from 'node:fs';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

const BLOCK = 512;
const pad = (n: number) => (BLOCK - (n % BLOCK)) % BLOCK;

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ---------------- //
// | A file's header | //
// ---------------- //
// name, mode, owner, size and time as octal text; the checksum is the sum  //
// of the header's bytes with its own field counted as spaces.              //
function header(name: string, size: number, mtime: number) {
  const h = Buffer.alloc(BLOCK);
  if (Buffer.byteLength(name) > 100) throw new Error('name too long for a tar: ' + name);
  const put = (at: number, len: number, v: string) => h.write(v, at, len, 'utf8');
  const oct = (at: number, len: number, n: number) => put(at, len, n.toString(8).padStart(len - 1, '0') + '\0');
  put(0, 100, name);
  oct(100, 8, 0o600);
  oct(108, 8, 0);
  oct(116, 8, 0);
  oct(124, 12, size);
  oct(136, 12, Math.floor(mtime / 1000));
  h.fill(' ', 148, 156);
  put(156, 1, '0');
  put(257, 8, 'ustar\u000000');
  oct(
    148,
    8,
    h.reduce((a, b) => a + b, 0)
  );
  return h;
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ----------- //
// | Writing | //
// ----------- //
// pipeline(): waits for the reader, and fails (rather than waiting forever) //
// when the other end goes away, as a browser's cancelled download does.     //
export async function writeTar(out: NodeJS.WritableStream, files: { name: string; file: string }[]) {
  async function* blocks() {
    for (const f of files) {
      const st = fs.statSync(f.file);
      yield header(f.name, st.size, st.mtimeMs);
      let sent = 0;
      for await (const part of fs.createReadStream(f.file)) {
        yield part as Buffer;
        sent += (part as Buffer).length;
      }
      if (sent !== st.size) throw new Error(`${f.file} changed while it was copied`);
      yield Buffer.alloc(pad(st.size));
    }
    yield Buffer.alloc(BLOCK * 2);
  }
  await pipeline(Readable.from(blocks()), out);
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ----------- //
// | Reading | //
// ----------- //
// Each plain file in turn: its name, its size, and a copyTo() that writes  //
// its bytes to a file (not called: the file is skipped). A header that     //
// doesn't add up, or a file cut short, is "not a tar".                     //
export function readTar(file: string, each: (name: string, size: number, copyTo: (dest: string) => void) => void) {
  const fd = fs.openSync(file, 'r');
  try {
    const total = fs.fstatSync(fd).size;
    const h = Buffer.alloc(BLOCK);
    let at = 0;
    for (;;) {
      if (fs.readSync(fd, h, 0, BLOCK, at) !== BLOCK) throw new Error('not a tar');
      if (h.every(b => b === 0)) return; // the end
      const sum = h.reduce((a, b, i) => a + (i >= 148 && i < 156 ? 32 : b), 0);
      const num = (from: number, len: number) =>
        parseInt(
          h
            .toString('latin1', from, from + len)
            .replace(/\0.*$/s, '')
            .trim() || '0',
          8
        );
      if (num(148, 8) !== sum) throw new Error('not a tar');
      const size = num(124, 12);
      const type = String.fromCharCode(h[156]);
      const str = (from: number, len: number) => h.toString('utf8', from, from + len).replace(/\0.*$/s, '');
      const prefix = h.toString('latin1', 257, 262) === 'ustar' ? str(345, 155) : '';
      const name = (prefix ? prefix + '/' : '') + str(0, 100);
      const start = at + BLOCK;
      if (!Number.isFinite(size) || size < 0 || start + size > total) throw new Error('not a tar');
      if (type === '0' || type === '\0')
        each(name, size, dest => {
          const out = fs.openSync(dest, 'w', 0o600);
          try {
            const buf = Buffer.alloc(64 * 1024);
            for (let done = 0; done < size;) {
              const n = fs.readSync(fd, buf, 0, Math.min(buf.length, size - done), start + done);
              if (n <= 0) throw new Error('not a tar');
              fs.writeSync(out, buf, 0, n);
              done += n;
            }
          } finally {
            fs.closeSync(out);
          }
        });
      at = start + size + pad(size);
    }
  } finally {
    fs.closeSync(fd);
  }
}
