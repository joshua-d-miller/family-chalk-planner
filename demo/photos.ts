/*
===============================================================================
 Family Chalk Planner | Demo | photos.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-07
 Updated:   2026-12-07

 Purpose:
     The sample family's photos, drawn in code (so they're nobody's
     pictures: CC0) and made JPEGs by sharp when the demo is built
     (demo/build.ts). The sample Immich album (demo/samples/photos.ts) and
     the sample picture search (demo/samples/openverse.ts) show them.
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0     2026-12-07   joshua    New file.
                        claude
===============================================================================
*/

import sharp from 'sharp';

const W = 800,
  H = 600;
const svg = (body: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${body}</svg>`;
const sky = (top: string, bottom: string) =>
  `<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/>` +
  `<stop offset="1" stop-color="${bottom}"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#s)"/>`;
const hills = (y: number, c: string) => `<path d="M0 ${y} Q200 ${y - 90} 400 ${y} T800 ${y} V600 H0 Z" fill="${c}"/>`;

// [name, title, the picture]
export const PHOTOS: [string, string, string][] = [
  [
    'sunset',
    'Sunset at the lake',
    sky('#F7B267', '#F25C54') +
      '<circle cx="400" cy="330" r="80" fill="#FFE29A"/><rect y="340" width="800" height="260" fill="#355070"/>' +
      '<path d="M250 380 H550 M300 420 H500 M340 460 H460" stroke="#FFE29A" stroke-width="6" opacity=".6"/>'
  ],
  [
    'mountains',
    'Mountain hike',
    sky('#9BD3F0', '#E3F4FB') +
      '<path d="M0 470 L220 180 L360 360 L500 150 L800 470 V600 H0 Z" fill="#6C7A89"/>' +
      '<path d="M190 220 L220 180 L250 220 Z M470 190 L500 150 L530 190 Z" fill="#fff"/>' +
      hills(520, '#4F772D')
  ],
  [
    'beach',
    'Beach day',
    sky('#7EC8E3', '#CDEFFB') +
      '<rect y="330" width="800" height="120" fill="#2F8FBF"/><rect y="440" width="800" height="160" fill="#F2D49B"/>' +
      '<circle cx="640" cy="120" r="55" fill="#FFD95A"/><path d="M180 520 L230 380" stroke="#8D5B3C" stroke-width="8"/>' +
      '<path d="M140 400 Q230 330 320 400 Z" fill="#E4572E"/>'
  ],
  [
    'pumpkins',
    'Pumpkin patch',
    sky('#F6E7CB', '#E9C46A') +
      hills(420, '#8A9A5B') +
      [140, 330, 520, 680]
        .map(
          (x, i) =>
            `<ellipse cx="${x}" cy="${470 + (i % 2) * 40}" rx="${70 - i * 6}" ry="${52 - i * 4}" fill="#E76F51"/>` +
            `<rect x="${x - 6}" y="${410 + (i % 2) * 40}" width="12" height="22" fill="#606C38"/>`
        )
        .join('')
  ],
  [
    'snow',
    'First snow',
    sky('#B8C6DB', '#F5F7FA') +
      hills(450, '#FFFFFF') +
      '<circle cx="400" cy="430" r="70" fill="#fff" stroke="#DDE3EA"/><circle cx="400" cy="330" r="48" fill="#fff" stroke="#DDE3EA"/>' +
      '<path d="M400 335 L440 345 L400 350 Z" fill="#F4A261"/><circle cx="385" cy="320" r="5"/><circle cx="415" cy="320" r="5"/>' +
      Array.from(
        { length: 40 },
        (_, i) => `<circle cx="${(i * 97) % 800}" cy="${(i * 53) % 380}" r="4" fill="#fff"/>`
      ).join('')
  ],
  [
    'garden',
    'Spring garden',
    sky('#BDE0FE', '#E2F0CB') +
      hills(470, '#6A994E') +
      [100, 230, 360, 490, 620, 730]
        .map(
          (x, i) =>
            `<path d="M${x} 560 V${460 - (i % 3) * 20}" stroke="#386641" stroke-width="6"/>` +
            `<circle cx="${x}" cy="${450 - (i % 3) * 20}" r="26" fill="${['#FF70A6', '#FFD670', '#9381FF'][i % 3]}"/>` +
            `<circle cx="${x}" cy="${450 - (i % 3) * 20}" r="9" fill="#FFF3B0"/>`
        )
        .join('')
  ]
];

// name → the JPEG, as a data string the demo's files carry ('data:;base64,…', demo/node/fs.ts)
export async function photoFiles(): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  for (const [name, , body] of PHOTOS) {
    const jpg = await sharp(Buffer.from(svg(body)))
      .jpeg({ quality: 72 })
      .toBuffer();
    out[`/app/demo/photos/${name}.jpg`] = 'data:;base64,' + jpg.toString('base64');
  }
  return out;
}
