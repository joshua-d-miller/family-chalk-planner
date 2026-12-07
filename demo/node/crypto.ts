/*
===============================================================================
 Family Chalk Planner | Demo | node | crypto.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-07
 Updated:   2026-12-07

 Purpose:
     The parts of node:crypto the board uses, for the demo: random bytes
     from the browser, and hashes, scrypt and AES-GCM from @noble (the same
     answers as Node's, byte for byte: test/demo-swaps.test.ts).
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0     2026-12-07   joshua    New file.
                        claude

                                  Tidied what GitHub code scanning flagged.
===============================================================================
*/

import { Buffer } from 'buffer';
import { sha256 } from '@noble/hashes/sha2.js';
import { sha1, md5 } from '@noble/hashes/legacy.js';
import { hmac } from '@noble/hashes/hmac.js';
import { scrypt } from '@noble/hashes/scrypt.js';
import { gcm } from '@noble/ciphers/aes.js';

type Data = string | Uint8Array;
const HASHES = { sha256, sha1, md5 };
const bytes = (d: Data, enc?: string) =>
  typeof d === 'string' ? Buffer.from(d, (enc || 'utf8') as BufferEncoding) : Buffer.from(d);
const out = (b: Uint8Array, enc?: string) => (enc ? Buffer.from(b).toString(enc as BufferEncoding) : Buffer.from(b));
const hashOf = (alg: string) => {
  const h = HASHES[alg.toLowerCase() as keyof typeof HASHES];
  if (!h) throw new Error('Not in the demo: ' + alg);
  return h;
};

export const randomBytes = (n: number) => Buffer.from(globalThis.crypto.getRandomValues(new Uint8Array(n)));
export const randomUUID = () => globalThis.crypto.randomUUID();
export const randomInt = (a: number, b?: number) => {
  const [lo, hi] = b === undefined ? [0, a] : [a, b];
  const n = hi - lo;
  const limit = 2 ** 32 - (2 ** 32 % n); // (draws past the last whole multiple of n are drawn again, so none is likelier)
  const one = new Uint32Array(1);
  do globalThis.crypto.getRandomValues(one);
  while (one[0] >= limit);
  return lo + (one[0] % n);
};

export function createHash(alg: string) {
  const parts: Uint8Array[] = [];
  const h = {
    update: (d: Data, enc?: string) => (parts.push(bytes(d, enc)), h),
    digest: (enc?: string) => out(hashOf(alg)(Buffer.concat(parts)), enc)
  };
  return h;
}
export function createHmac(alg: string, key: Data) {
  const parts: Uint8Array[] = [];
  const h = {
    update: (d: Data, enc?: string) => (parts.push(bytes(d, enc)), h),
    digest: (enc?: string) => out(hmac(hashOf(alg), bytes(key), Buffer.concat(parts)), enc)
  };
  return h;
}
export const timingSafeEqual = (a: Uint8Array, b: Uint8Array) => {
  if (a.length !== b.length) throw new RangeError('Input buffers must have the same byte length');
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i];
  return d === 0;
};
export const scryptSync = (pw: Data, salt: Data, len: number, o: { N?: number; r?: number; p?: number } = {}) =>
  Buffer.from(scrypt(bytes(pw), bytes(salt), { N: o.N ?? 16384, r: o.r ?? 8, p: o.p ?? 1, dkLen: len }));

// AES-256-GCM, all at final() (the board only ever sends one piece)
function aes(decrypt: boolean, alg: string, key: Uint8Array, iv: Uint8Array) {
  if (alg !== 'aes-256-gcm') throw new Error('Not in the demo: ' + alg);
  const parts: Uint8Array[] = [];
  let tag: Uint8Array | null = null;
  return {
    update: (d: Data, enc?: string) => (parts.push(bytes(d, enc)), Buffer.alloc(0)),
    final: () => {
      const all = Buffer.concat(parts);
      if (decrypt) return Buffer.from(gcm(key, iv).decrypt(Buffer.concat([all, tag || new Uint8Array(0)])));
      const sealed = gcm(key, iv).encrypt(all);
      tag = sealed.subarray(sealed.length - 16);
      return Buffer.from(sealed.subarray(0, sealed.length - 16));
    },
    getAuthTag: () => Buffer.from(tag!),
    setAuthTag: (t: Uint8Array) => void (tag = t)
  };
}
export const createCipheriv = (alg: string, key: Uint8Array, iv: Uint8Array) => aes(false, alg, key, iv);
export const createDecipheriv = (alg: string, key: Uint8Array, iv: Uint8Array) => aes(true, alg, key, iv);

export default {
  randomBytes,
  randomUUID,
  randomInt,
  createHash,
  createHmac,
  timingSafeEqual,
  scryptSync,
  createCipheriv,
  createDecipheriv
};
