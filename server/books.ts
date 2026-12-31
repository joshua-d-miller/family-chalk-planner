/*
===============================================================================
 Family Chalk Planner | Server | books.ts
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-23
 Updated:   2026-12-23

 Purpose:
     📚 The reading log: each book a kid reads is a small book on their
     shelf (the 📚 Reading page and 🌟 My day). A family screen or a
     grown-up adds one for any kid; a kid's own tablet only for that kid,
     and takes off only its own. Saved in the books table; someone taken
     off the family list takes their shelf with them.

 Routes:
     GET    /api/books
     POST   /api/books
     POST   /api/books/delete

 Used by:
     server/main.ts, demo/board.ts
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.7.0     2026-12-23   joshua    New file.
                        claude
===============================================================================
*/

import crypto from 'node:crypto';
import type { Express, Request } from 'express';
import type { DatabaseSync } from 'node:sqlite';

export interface Book {
  id: string;
  kid: string; // a person id (server/chores.ts)
  title: string;
  date: string; // YYYY-MM-DD, when it went on the shelf
}
const MAX = 500; // a kid's shelf; the oldest go first past it

export function setup({
  app,
  db,
  today,
  kidOf,
  broadcast
}: {
  app: Express;
  db: DatabaseSync;
  today: () => string;
  kidOf: (req: Request) => string | null; // a kid's tablet: its person
  broadcast: (event: string, data: unknown) => void;
}) {
  const q = {
    // the kids on the family list now: their shelves, newest first
    all: db.prepare(
      'SELECT b.id, b.kid, b.title, b.date FROM books b JOIN people p ON p.id = b.kid AND p.kid = 1 ORDER BY b.rowid DESC'
    ),
    isKid: db.prepare('SELECT 1 FROM people WHERE id = ? AND kid = 1'),
    add: db.prepare('INSERT INTO books (id, kid, title, date) VALUES (?, ?, ?, ?)'),
    trim: db.prepare(
      'DELETE FROM books WHERE kid = ? AND rowid NOT IN (SELECT rowid FROM books WHERE kid = ? ORDER BY rowid DESC LIMIT ?)'
    ),
    one: db.prepare('SELECT kid FROM books WHERE id = ?'),
    del: db.prepare('DELETE FROM books WHERE id = ?')
  };
  const changed = () => broadcast('books', {});

  app.get('/api/books', (_req, res) =>
    res.set('Cache-Control', 'no-store').json({ books: q.all.all() as unknown as Book[] })
  );

  app.post('/api/books', (req, res) => {
    const b = (req.body || {}) as Record<string, unknown>;
    const kid = String(b.kid ?? '');
    const title = String(b.title ?? '')
      .replace(/[\r\n<>]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 80);
    const tablet = kidOf(req);
    if (tablet && tablet !== kid) return res.status(403).json({ error: 'Only your own shelf' });
    if (!q.isKid.get(kid)) return res.status(400).json({ error: 'Whose book? (a kid on the family list)' });
    if (!title) return res.status(400).json({ error: 'What was the book called?' });
    q.add.run('b' + crypto.randomBytes(5).toString('hex'), kid, title, today());
    q.trim.run(kid, kid, MAX);
    changed();
    res.json({ ok: true });
  });

  app.post('/api/books/delete', (req, res) => {
    const id = String((req.body || {}).id ?? '');
    const was = q.one.get(id) as { kid: string } | undefined;
    const tablet = kidOf(req);
    if (was && tablet && tablet !== was.kid) return res.status(403).json({ error: 'Only your own shelf' });
    q.del.run(id);
    changed();
    res.json({ ok: true });
  });
}
