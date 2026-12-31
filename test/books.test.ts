/*
===============================================================================
 Family Chalk Planner | Tests | books.test.ts
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-23
 Updated:   2026-12-23

 Purpose:
     📚 The reading log (server/books.ts): each book a kid reads goes on
     their shelf. A family screen adds one for any kid; a kid's own tablet
     only for that kid, and takes off only its own. A screen that only
     views can't add any.
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.7.0     2026-12-23   joshua    New file.
                        claude
===============================================================================
*/

import test from 'node:test';
import assert from 'node:assert';
import { client, makeAdmin, startServer } from './helpers.ts';

const PORT = 4002;
const base = `http://127.0.0.1:${PORT}`;

test('the reading log: a shelf per kid', async () => {
  const b = await startServer(PORT, { HOLIDAYS: 'none' });
  try {
    const ed = client(base, (await makeAdmin(base, b.data)).cookie);
    const pair = async (role: string) => {
      const r = await fetch(base + '/api/pair/start', { method: 'POST', headers: { 'X-Chalk': '1' } });
      const pairCookie = (r.headers.get('set-cookie') || '').split(';')[0];
      const { code } = await r.json();
      await ed.post('/api/devices/approve', { code, name: role, role });
      const st = await fetch(base + '/api/pair/status', { headers: { cookie: pairCookie } });
      return client(base, st.headers.getSetCookie()[0].split(';')[0]);
    };
    await ed.post('/api/chores/people', {
      people: [
        { id: 'mom', name: 'Mom' },
        { id: 'k1', name: 'Theo', kid: true },
        { id: 'k2', name: 'Nora', kid: true }
      ]
    });
    const fam = await pair('family'),
      theo = await pair('kid:k1'),
      wall = await pair('view');
    assert.equal((await fam.post('/api/books', { kid: 'k2', title: 'Charlotte’s Web' })).status, 200);
    assert.equal((await theo.post('/api/books', { kid: 'k1', title: 'Dog Man' })).status, 200);
    assert.equal((await theo.post('/api/books', { kid: 'k2', title: 'Not mine' })).status, 403, 'only their own shelf');
    assert.equal((await fam.post('/api/books', { kid: 'mom', title: 'X' })).status, 400, 'kids only');
    assert.equal((await fam.post('/api/books', { kid: 'k1', title: '  ' })).status, 400);
    assert.notEqual((await wall.post('/api/books', { kid: 'k1', title: 'X' })).status, 200);
    const books = (await (await wall.api('/api/books')).json()).books;
    assert.deepEqual(
      books.map(x => [x.kid, x.title]),
      [
        ['k1', 'Dog Man'],
        ['k2', 'Charlotte’s Web']
      ]
    );
    assert.match(books[0].date, /^\d{4}-\d{2}-\d{2}$/);
    // taking one off: a kid only their own
    const nora = books.find(x => x.kid === 'k2').id;
    assert.equal((await theo.post('/api/books/delete', { id: nora })).status, 403);
    assert.equal((await fam.post('/api/books/delete', { id: nora })).status, 200);
    assert.equal((await (await ed.api('/api/books')).json()).books.length, 1);
  } finally {
    await b.stop();
  }
});
