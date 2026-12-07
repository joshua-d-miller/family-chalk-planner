/*
===============================================================================
 Family Chalk Planner | Demo | images.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-07
 Updated:   2026-12-07

 Purpose:
     server/images.ts for the demo: the board redraws every picture with
     sharp, which can't run in a browser. Here the browser redraws it on a
     canvas (in the worker where it can, else in the page), with the same
     sizes and kinds out, so a picture is still made fresh. Animated GIFs
     and WebPs stay as they came once the browser has read them (a canvas
     can't write a moving picture); they never leave the visitor's own
     browser.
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

export type Kind = 'gif' | 'png' | 'jpg' | 'webp';
const latin = (b: Uint8Array, a: number, z: number) => Buffer.from(b.subarray(a, z)).toString('latin1');
const MAGIC: [Kind, (b: Buffer) => boolean][] = [
  ['gif', b => latin(b, 0, 6).startsWith('GIF8')],
  ['png', b => b.readUInt32BE(0) === 0x89504e47],
  ['jpg', b => b[0] === 0xff && b[1] === 0xd8],
  ['webp', b => latin(b, 0, 4) === 'RIFF' && latin(b, 8, 12) === 'WEBP']
];
export const kindOf = (b: Buffer): Kind | undefined =>
  b.byteLength > 16 ? MAGIC.find(([, test]) => test(Buffer.from(b)))?.[0] : undefined;
export const MIME: Record<Kind, string> = { gif: 'image/gif', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp' };

// the biggest picture the board takes (sharp's limitInputPixels)
const MAX_PIXELS = 40e6;

// draw: the picture's bytes and type, the type wanted, and a square size to fit it in (or its own size).
// Answers the new bytes, or null if it isn't a picture the browser can read.
export type Draw = (buf: Uint8Array, type: string, out: string, size?: number) => Promise<Uint8Array | null>;

const inHere: Draw | null =
  typeof OffscreenCanvas === 'function' && typeof createImageBitmap === 'function'
    ? async (buf, type, out, size) => {
        try {
          const bmp = await createImageBitmap(new Blob([buf as BlobPart], { type }), {
            imageOrientation: 'from-image'
          });
          if (bmp.width * bmp.height > MAX_PIXELS) return null;
          const s = size ? Math.min(size / bmp.width, size / bmp.height) : 1;
          const w = size || bmp.width,
            h = size || bmp.height;
          const c = new OffscreenCanvas(w, h);
          const g = c.getContext('2d')!;
          if (out === 'image/jpeg') {
            g.fillStyle = '#ffffff';
            g.fillRect(0, 0, w, h);
          }
          const dw = bmp.width * s,
            dh = bmp.height * s;
          g.drawImage(bmp, (w - dw) / 2, (h - dh) / 2, dw, dh);
          bmp.close();
          const blob = await c.convertToBlob({ type: out, quality: 0.95 });
          if (blob.type !== out) return null; // a browser that can't write that kind
          return new Uint8Array(await blob.arrayBuffer());
        } catch {
          return null;
        }
      }
    : null;
// the page draws when the worker can't (no OffscreenCanvas: Safari 15, Firefox before 105)
let inPage: Draw | null = null;
export const setPageCanvas = (d: Draw) => void (inPage = d);
const draw: Draw = (...a) => (inHere || inPage ? (inHere || inPage)!(...a) : Promise.resolve(null));

// a picture the browser can read: checked by drawing it small
const readable = async (buf: Buffer, kind: Kind) => !!(await draw(buf, MIME[kind], 'image/png', 16));

export async function remade(buf: Buffer, as?: Kind): Promise<{ buf: Buffer; kind: Kind } | null> {
  const from = kindOf(buf);
  if (!from) return null;
  const kind = as || from;
  if ((from === 'gif' || from === 'webp') && (kind === 'gif' || kind === 'webp')) {
    if (kind !== from || !(await readable(buf, from))) return null;
    return { buf, kind };
  }
  const out = await draw(buf, MIME[from], MIME[kind]);
  return out ? { buf: Buffer.from(out), kind } : null;
}

// (a worker can't read an SVG: the page draws those whenever there is one)
export async function svgAsPng(svg: Buffer, size = 2048): Promise<Buffer | null> {
  const d = inPage || inHere;
  const out = d ? await d(svg, 'image/svg+xml', 'image/png', size) : null;
  return out ? Buffer.from(out) : null;
}

export async function pngAtSize(png: Buffer, size: number): Promise<Buffer | null> {
  const out = await draw(png, 'image/png', 'image/png', size);
  return out ? Buffer.from(out) : null;
}
