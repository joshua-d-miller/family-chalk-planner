/*
===============================================================================
 Family Chalk Planner | Server | kids.ts
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-06
 Updated:   2026-12-23

 Purpose:
     Kids' stickers: a kid's drawing on paper, traced on the tablet into
     chalk shapes (web/src/lib/trace.ts), kept in data/kids-drawings.db, a
     file of its own with only the drawings in it (docs/kids-drawings.md),
     so another program can read it. Nothing here sends a drawing
     anywhere. A kid's tablet's wait for a grown-up; it sees and deletes
     only its own kid's. The board runs without the file.
       GET  /api/kids/drawings
       POST /api/kids/drawings
       POST /api/kids/drawings/:id/status   (a grown-up: kept, or kid)
       POST /api/kids/drawings/:id/name     (a grown-up)
       POST /api/kids/drawings/:id/delete   (a grown-up, or the kid's own)
       GET  /api/kids/:id.svg, /api/kids/:id--rrggbb.svg
     A ⭐ sticker a kid earns (a routine 7 days in a row) is kept here too,
     as theirs (award()).
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0     2026-12-06   joshua    New file.
                        claude

                                  Tidied what GitHub code scanning flagged.

 1.6.0    2026-12-13   joshua    🎨 Our drawings: a grown-up's drawing (pack
                        claude    'family', never from a kid's tablet, there
                                  with the kids' stickers off) keeps its
                                  colours (#rrggbb before a shape, nothing
                                  else). An older file gets the pack column.

 1.7.0     2026-12-23   joshua    ⭐ A sticker a kid earns, kept as theirs.
                        claude
===============================================================================
*/

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { Express, Request, Response } from 'express';
import { DatabaseSync } from 'node:sqlite';

export const KIDS_FILE = 'kids-drawings.db';
export const KIDS_VERSION = 1;
const MAX = { bytes: 200 * 1024, waiting: 500, name: 40 };
type Status = 'kept' | 'waiting' | 'kid';
export type Drawing = {
  id: string;
  name: string;
  kid_id: string | null;
  kid: string | null;
  made: string;
  status: Status;
  width: number;
  height: number;
  pack: Pack;
};
// kids: a kid's sticker (🖍️ Kids' drawings); family: a grown-up's drawing (🎨 Our drawings), in its own colours
type Pack = 'kids' | 'family';
type Row = Drawing & { fill: string; lines: string };
const COLS = "id, name, kid_id, kid, made, status, width, height, COALESCE(pack, 'kids') AS pack";
const CANT = 'Stickers can’t be kept right now';
// ⭐ the sticker a kid earns: a star, with a smaller one inside it in chalk
const STAR = {
  fill: 'M500 60 L612 376 L947 385 L681 589 L776 910 L500 720 L224 910 L319 589 L53 385 L388 376 Z',
  lines: 'M500 200 L579 421 L814 428 L628 572 L694 797 L500 665 L306 797 L372 572 L186 428 L421 421 Z'
};
const OFF = 'Kids’ stickers are turned off (admin console)';

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ----------------- //
// | The file itself | //
// ----------------- //
// One table of drawings and a version, made on first use. A file that's    //
// gone is as if no sticker was ever made; one that can't be read is said   //
// so, never a crash.                                                       //
export function createTables(d: DatabaseSync) {
  d.exec(`CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    INSERT OR IGNORE INTO meta (key, value) VALUES ('version', '${KIDS_VERSION}');
    CREATE TABLE IF NOT EXISTS drawings (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, kid_id TEXT, kid TEXT, made TEXT NOT NULL,
      status TEXT NOT NULL, width INTEGER NOT NULL, height INTEGER NOT NULL,
      fill TEXT NOT NULL, lines TEXT NOT NULL, pack TEXT)`);
}
// a file from before grown-ups' drawings (or restored from one): its drawings are all the kids'
function addPack(d: DatabaseSync) {
  const cols = d.prepare(`PRAGMA table_info(drawings)`).all() as { name: string }[];
  if (cols.length && !cols.some(c => c.name === 'pack')) d.exec(`ALTER TABLE drawings ADD COLUMN pack TEXT`);
}
class Unreadable extends Error {}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// -------------------------------- //
// | Checking what a screen sends | //
// -------------------------------- //
// Path data only: each shape on a line of its own (its holes with it),     //
// M L C Z and numbers. Nothing that could be script.                       //
// A shape in its own colour (a grown-up's drawing) starts with it, as in   //
// "#e88aa8 M…".                                                            //
const PATH = /^(#[0-9a-f]{6} )?[MLCZ0-9 .,-]*$/;
const pathsOk = (s: string) => s.split('\n').every(p => PATH.test(p));
export function cleanSticker(raw: unknown): Omit<Row, 'id' | 'kid' | 'made' | 'status' | 'kid_id' | 'pack'> | string {
  const b = (raw || {}) as Record<string, unknown>;
  const name = String(b.name ?? '')
    .replace(/[\r\n<>]+/g, ' ')
    .trim()
    .slice(0, MAX.name);
  if (!name) return 'Give it a name';
  const width = Math.round(Number(b.width));
  const height = Math.round(Number(b.height));
  if (!(width >= 1 && width <= 1000 && height >= 1 && height <= 1000)) return 'That sticker’s size isn’t right';
  const fill = String(b.fill ?? '').trim();
  const lines = String(b.lines ?? '').trim();
  if (!pathsOk(fill) || !pathsOk(lines)) return 'That sticker couldn’t be read';
  if (fill.length + lines.length > MAX.bytes) return 'That sticker is too big';
  if (!/[MZ]/.test(fill + lines)) return 'No drawing found';
  return { name, width, height, fill, lines };
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// -------------- //
// | The routes | //
// -------------- //
export function setup({
  app,
  dataDir,
  broadcast,
  kidOf,
  grownUp,
  kidName,
  on,
  today
}: {
  app: Express;
  dataDir: string;
  broadcast: (event: string, data: unknown) => void;
  kidOf: (req: Request) => string | null; // a kid's tablet: its person
  grownUp: (req: Request) => boolean; // signed in, editor or admin
  kidName: (id: string) => string | null; // a person who's a kid: their name
  on: () => boolean; // ⚙️ Board → Kids' stickers
  today: () => string;
}) {
  const file = path.join(dataDir, KIDS_FILE);
  // The file, opened for each request and closed after (a few requests a day; a file replaced or removed
  // while the board runs is always read as it is now). None (yet): null, or made when make.
  function withDb<T>(make: boolean, f: (d: DatabaseSync | null) => T): T {
    if (!make && !fs.existsSync(file)) return f(null);
    let d: DatabaseSync;
    try {
      d = new DatabaseSync(file);
    } catch {
      throw new Unreadable();
    }
    try {
      try {
        if (make) createTables(d);
        d.prepare(`SELECT value FROM meta WHERE key = 'version'`).get();
        addPack(d);
        if (make) fs.chmodSync(file, 0o600);
      } catch {
        throw new Unreadable();
      }
      return f(d);
    } finally {
      d.close();
    }
  }
  // the same, answering 503 when the file can't be read
  const tryDb = (res: Response, make: boolean, f: (d: DatabaseSync | null) => unknown) => {
    try {
      withDb(make, f);
    } catch (e) {
      if (!(e instanceof Unreadable)) throw e;
      res.status(503).json({ error: CANT });
    }
  };
  const one = (id: string): Row | null => {
    try {
      return withDb(false, d => (d?.prepare('SELECT * FROM drawings WHERE id = ?').get(id) as Row) || null);
    } catch {
      return null;
    }
  };
  const changed = () => broadcast('kids', {});
  // a kid's tablet: only its own kid's
  const mine = (req: Request, r: Row) => {
    const kid = kidOf(req);
    return !kid || r.kid_id === kid;
  };

  app.get('/api/kids/drawings', (req, res) => {
    const kid = kidOf(req);
    const where = kid ? 'WHERE kid_id = ?' : grownUp(req) ? '' : `WHERE status = 'kept'`;
    let drawings: Drawing[] = [];
    let ok = true;
    try {
      drawings = withDb(false, d => {
        const q = d?.prepare(`SELECT ${COLS} FROM drawings ${where} ORDER BY made DESC, rowid DESC`);
        return (q ? (kid ? q.all(kid) : q.all()) : []) as Drawing[];
      });
    } catch {
      ok = false;
    }
    res.set('Cache-Control', 'no-store').json({ on: on(), ok, drawings });
  });

  app.post('/api/kids/drawings', (req, res) => {
    const tablet = kidOf(req);
    // a grown-up's own drawing: never from a kid's tablet, and there whether the kids' stickers are on or off
    const pack: Pack = (req.body || {}).pack === 'family' ? 'family' : 'kids';
    if (pack === 'family' && tablet) return res.status(403).json({ error: 'That pack is the grown-ups’' });
    if (pack === 'kids' && !on()) return res.status(403).json({ error: OFF });
    const s = cleanSticker(req.body);
    if (typeof s === 'string') return res.status(400).json({ error: s });
    // only a grown-up's drawing keeps its colours: a kid's sticker is all the one chalk
    if (pack === 'kids' && /#/.test(s.fill + s.lines))
      return res.status(400).json({ error: 'That sticker couldn’t be read' });
    const asked = (req.body || {}).kid_id;
    const kid_id = pack === 'family' ? null : tablet || (typeof asked === 'string' && asked ? asked : null);
    const kid = kid_id ? kidName(kid_id) : null;
    if (kid_id && !kid) return res.status(400).json({ error: 'Whose is it?' });
    const status: Status = tablet ? 'waiting' : 'kept';
    tryDb(res, true, d => {
      const n = (d!.prepare(`SELECT COUNT(*) AS n FROM drawings WHERE status = 'waiting'`).get() as { n: number }).n;
      if (status === 'waiting' && n >= MAX.waiting)
        return res.status(400).json({ error: 'Too many waiting for a grown-up: ask one to look at them first' });
      const id = Array.from(crypto.randomBytes(12), b => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join('');
      const row: Drawing = {
        id,
        name: s.name,
        kid_id,
        kid,
        made: today(),
        status,
        width: s.width,
        height: s.height,
        pack
      };
      d!
        .prepare(
          `INSERT INTO drawings (id, name, kid_id, kid, made, status, width, height, fill, lines, pack)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(id, row.name, kid_id, kid, row.made, status, row.width, row.height, s.fill, s.lines, pack);
      changed();
      res.json(row);
    });
  });

  // a grown-up's: kept (on the board) or just for the kid; a new name
  app.post('/api/kids/drawings/:id/status', (req, res) => {
    const status = (req.body || {}).status;
    if (status !== 'kept' && status !== 'kid') return res.status(400).json({ error: 'Kept, or just for them' });
    const r = one(req.params.id);
    if (!r) return res.status(404).json({ error: 'That sticker isn’t here' });
    tryDb(res, false, d => {
      d!.prepare('UPDATE drawings SET status = ? WHERE id = ?').run(status, r.id);
      changed();
      res.json({ ok: true });
    });
  });
  app.post('/api/kids/drawings/:id/name', (req, res) => {
    const name = String((req.body || {}).name ?? '')
      .replace(/[\r\n<>]+/g, ' ')
      .trim()
      .slice(0, MAX.name);
    if (!name) return res.status(400).json({ error: 'Give it a name' });
    const r = one(req.params.id);
    if (!r) return res.status(404).json({ error: 'That sticker isn’t here' });
    tryDb(res, false, d => {
      d!.prepare('UPDATE drawings SET name = ? WHERE id = ?').run(name, r.id);
      changed();
      res.json({ ok: true });
    });
  });
  // a grown-up's, or a kid's own from their tablet (it asks them twice first)
  app.post('/api/kids/drawings/:id/delete', (req, res) => {
    const r = one(req.params.id);
    if (!r) return res.status(404).json({ error: 'That sticker isn’t here' });
    if (!mine(req, r)) return res.status(403).json({ error: 'That one isn’t yours' });
    tryDb(res, false, d => {
      d!.prepare('DELETE FROM drawings WHERE id = ?').run(r.id);
      changed();
      res.json({ ok: true });
    });
  });

  // ------------------------- //
  // | A sticker, as a picture | //
  // ------------------------- //
  // Fill shapes, softer, under the lines; each path numbered in the order   //
  // it draws itself in. White chalk, or the color asked for (a light board: //
  // web/src/board/Art.tsx). The kept ones, on every screen; a kid's tablet  //
  // also its own, whatever they are.                                        //
  app.get(/^\/api\/kids\/([a-z0-9]{12})(?:--([0-9a-f]{6}))?\.svg$/, (req, res) => {
    const m = /^\/api\/kids\/([a-z0-9]{12})(?:--([0-9a-f]{6}))?\.svg$/.exec(req.path)!;
    const r = one(m[1]);
    const kid = kidOf(req);
    // ?any=1: a grown-up looking at what's waiting or kept just for a kid (never on a month: that asks without it)
    const any = req.query.any === '1' && grownUp(req);
    // a kept one is on the board for every screen; otherwise a kid's tablet sees its own, a grown-up asks with ?any=1
    if (!r || (r.status !== 'kept' && !(kid ? r.kid_id === kid : any))) return res.sendStatus(404);
    // the file may have come from elsewhere (a restore): its size must be a size, its shapes only shapes
    const [w, h] = [Number(r.width), Number(r.height)];
    if (!(Number.isInteger(w) && Number.isInteger(h) && w >= 1 && w <= 1000 && h >= 1 && h <= 1000))
      return res.sendStatus(404);
    const ink = m[2] ? '#' + parseInt(m[2], 16).toString(16).padStart(6, '0') : '#EDEAE0'; // (a number and back: only hex comes out)
    let n = 0;
    const paths = (s: string) =>
      s
        .split('\n')
        .map(p => p.trim())
        .filter(p => p && PATH.test(p))
        .map(p => {
          // in its own colour, or the group's chalk (the colour is only ever #rrggbb: PATH)
          const c = /^#[0-9a-f]{6}(?= )/.exec(p)?.[0];
          return `<path data-n="${n++}"${c ? ` fill="${c}"` : ''} d="${c ? p.slice(8) : p}"/>`;
        })
        .join('');
    const svg =
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">` +
      `<g class="fill" fill="${ink}" fill-rule="evenodd" opacity="0.55">${paths(r.fill)}</g>` +
      `<g class="lines" fill="${ink}" fill-rule="evenodd">${paths(r.lines)}</g></svg>`;
    res
      .set({ 'Cache-Control': 'no-store', 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'" })
      .type('image/svg+xml')
      .send(svg);
  });

  // ⭐ a sticker a kid earned (7 days of a routine: server/chores.ts), kept, one a day for each reason (its id
  // comes from them, so earning it again the same day adds nothing); none while the kids' stickers are off
  function award(kidId: string, name: string) {
    const kid = kidName(kidId);
    if (!on() || !kid) return;
    const made = today();
    const h = crypto.createHash('sha256').update(`${kidId}|${name}|${made}`).digest();
    const id = Array.from(h.subarray(0, 12), b => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join('');
    try {
      withDb(true, d => {
        const r = d!
          .prepare(
            `INSERT INTO drawings (id, name, kid_id, kid, made, status, width, height, fill, lines, pack)
             SELECT ?, ?, ?, ?, ?, 'kept', 1000, 1000, ?, ?, 'kids' WHERE NOT EXISTS (SELECT 1 FROM drawings WHERE id = ?)`
          ) // (not INSERT OR IGNORE: a file made by another program may have no key)
          .run(id, name.slice(0, MAX.name), kidId, kid, made, STAR.fill, STAR.lines, id);
        if (r.changes) changed();
      });
    } catch {
      // (the file can't be read: no sticker, the routine still counts)
    }
  }
  return { file, award };
}
