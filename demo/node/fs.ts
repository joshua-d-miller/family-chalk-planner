/*
===============================================================================
 Family Chalk Planner | Demo | node | fs.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-07
 Updated:   2026-12-07

 Purpose:
     node:fs for the demo: files in memory only (gone after the visit),
     holding the files the board ships that its server reads (added at
     build time with addFiles) and whatever the board writes while the
     demo is open (pictures, the calendar's cache, kids' stickers).
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0     2026-12-07   joshua    New file.
                        claude
===============================================================================
*/

import { Buffer } from 'buffer';
import { setFileReader } from '../express.ts';

type Entry = { data: Buffer; mtimeMs: number };
const files = new Map<string, Entry>();
const dirs = new Set<string>(['/']);

const norm = (p: string | URL) => {
  const parts: string[] = [];
  for (const s of String(p).split('/')) {
    if (!s || s === '.') continue;
    if (s === '..') parts.pop();
    else parts.push(s);
  }
  return '/' + parts.join('/');
};
const parent = (p: string) => p.replace(/\/[^/]*$/, '') || '/';
const fail = (code: string, p: string) => Object.assign(new Error(`${code}: ${p}`), { code, path: p });
const text = (b: Buffer, o?: unknown) => {
  const enc = typeof o === 'string' ? o : (o as { encoding?: string } | undefined)?.encoding;
  return enc ? b.toString(enc as BufferEncoding) : b;
};
const toBuf = (d: unknown) => (typeof d === 'string' ? Buffer.from(d) : Buffer.from(d as Uint8Array));
const DATA = 'data:;base64,'; // (a shipped file that's a picture: demo/photos.ts)

// the board's shipped files (clipart/packs.json, the picture library…), by their path in the board's folder
export function addFiles(list: Record<string, string | Uint8Array>) {
  for (const [p, d] of Object.entries(list))
    writeFileSync(p, typeof d === 'string' && d.startsWith(DATA) ? Buffer.from(d.slice(DATA.length), 'base64') : d, {
      mkdir: true
    });
}
export const reset = (keep: (p: string) => boolean = () => false) => {
  for (const p of [...files.keys()]) if (!keep(p)) files.delete(p);
};

export const existsSync = (p: string) => files.has(norm(p)) || dirs.has(norm(p));
export function mkdirSync(p: string, _o?: unknown) {
  for (let d = norm(p); d !== '/'; d = parent(d)) dirs.add(d);
}
export function writeFileSync(p: string, d: unknown, o?: { mkdir?: boolean } | string) {
  const f = norm(p);
  if (typeof o === 'object' && o?.mkdir) mkdirSync(parent(f));
  else if (!dirs.has(parent(f))) throw fail('ENOENT', f);
  files.set(f, { data: toBuf(d), mtimeMs: Date.now() });
}
export function readFileSync(p: string, o?: unknown) {
  const e = files.get(norm(p));
  if (!e) throw fail('ENOENT', norm(p));
  return text(e.data, o) as never;
}
export function statSync(p: string, o?: { throwIfNoEntry?: boolean }) {
  const f = norm(p),
    e = files.get(f);
  if (!e && !dirs.has(f)) {
    if (o?.throwIfNoEntry === false) return undefined as never;
    throw fail('ENOENT', f);
  }
  const mtimeMs = e?.mtimeMs ?? 0;
  return {
    size: e?.data.length ?? 0,
    mtimeMs,
    mtime: new Date(mtimeMs),
    isFile: () => !!e,
    isDirectory: () => !e
  };
}
export function readdirSync(p: string, o?: { withFileTypes?: boolean }) {
  const d = norm(p);
  if (!dirs.has(d)) throw fail('ENOENT', d);
  const pre = d === '/' ? '/' : d + '/';
  const names = new Set<string>();
  for (const k of [...files.keys(), ...dirs])
    if (k.startsWith(pre) && k !== d) names.add(k.slice(pre.length).split('/')[0]);
  const list = [...names].sort();
  return (
    o?.withFileTypes
      ? list.map(name => ({ name, isFile: () => files.has(pre + name), isDirectory: () => dirs.has(pre + name) }))
      : list
  ) as never;
}
export function rmSync(p: string, o?: { recursive?: boolean; force?: boolean }) {
  const f = norm(p);
  if (files.delete(f)) return;
  if (dirs.has(f)) {
    for (const k of [...files.keys()]) if (k.startsWith(f + '/')) files.delete(k);
    for (const k of [...dirs]) if (k === f || k.startsWith(f + '/')) dirs.delete(k);
    return;
  }
  if (!o?.force) throw fail('ENOENT', f);
}
export const unlinkSync = (p: string) => {
  if (!files.delete(norm(p))) throw fail('ENOENT', norm(p));
};
export function renameSync(a: string, b: string) {
  const from = norm(a),
    to = norm(b),
    e = files.get(from);
  if (e) {
    files.delete(from);
    files.set(to, e);
    return;
  }
  if (!dirs.has(from)) throw fail('ENOENT', from);
  // a folder: everything in it moves along
  const moved = (k: string) => to + k.slice(from.length);
  for (const [k, v] of [...files])
    if (k.startsWith(from + '/')) {
      files.delete(k);
      files.set(moved(k), v);
    }
  for (const k of [...dirs])
    if (k === from || k.startsWith(from + '/')) {
      dirs.delete(k);
      dirs.add(moved(k));
    }
  mkdirSync(parent(to));
}
export const copyFileSync = (a: string, b: string) => writeFileSync(b, readFileSync(a));
export const chmodSync = () => {};
export const utimesSync = () => {};

// a few bytes from the start of a file (how the board tells a picture's kind)
const fds = new Map<number, string>();
let nextFd = 3;
export function openSync(p: string, _flags?: string) {
  if (!files.has(norm(p))) throw fail('ENOENT', norm(p));
  fds.set(nextFd, norm(p));
  return nextFd++;
}
export function readSync(fd: number, buf: Uint8Array, off: number, len: number, pos: number) {
  const d = files.get(fds.get(fd) || '')?.data;
  if (!d) throw fail('EBADF', String(fd));
  const n = Math.max(0, Math.min(len, d.length - pos));
  buf.set(d.subarray(pos, pos + n), off);
  return n;
}
export const fstatSync = (fd: number) => statSync(fds.get(fd) || '');
export const closeSync = (fd: number) => void fds.delete(fd);
export const writeSync = () => {
  throw fail('ENOTSUP', 'writeSync');
};
// streams to and from disk (backups, a photo album's videos) aren't in the demo
export const createReadStream = (p: string) => {
  throw fail('ENOTSUP', norm(p));
};
export const createWriteStream = (p: string) => {
  throw fail('ENOTSUP', norm(p));
};
export class WriteStream {}

type Cb = (err: Error | null, data?: unknown) => void;
export function readFile(p: string, o: unknown, cb?: Cb) {
  const done = (typeof o === 'function' ? o : cb) as Cb;
  try {
    const d = readFileSync(p, typeof o === 'function' ? undefined : o);
    queueMicrotask(() => done(null, d));
  } catch (e) {
    queueMicrotask(() => done(e as Error));
  }
}
const later =
  <A extends unknown[], R>(f: (...a: A) => R) =>
  async (...a: A) =>
    f(...a);
export const promises = {
  readFile: later(readFileSync),
  writeFile: later(writeFileSync),
  rm: later(rmSync),
  rename: later(renameSync),
  mkdir: later(mkdirSync),
  stat: later(statSync),
  readdir: later(readdirSync),
  unlink: later(unlinkSync)
};

setFileReader(p => files.get(norm(p))?.data || null);

export default {
  existsSync,
  mkdirSync,
  writeFileSync,
  readFileSync,
  statSync,
  readdirSync,
  rmSync,
  unlinkSync,
  renameSync,
  copyFileSync,
  chmodSync,
  utimesSync,
  openSync,
  readSync,
  fstatSync,
  closeSync,
  writeSync,
  createReadStream,
  createWriteStream,
  WriteStream,
  readFile,
  promises
};
