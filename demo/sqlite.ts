/*
===============================================================================
 Family Chalk Planner | Demo | sqlite.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-07
 Updated:   2026-12-07

 Purpose:
     node:sqlite's DatabaseSync for the demo, on SQLite built for the
     browser (@sqlite.org/sqlite-wasm). Always in memory: nothing is kept
     after the visit. ready() loads SQLite once, before any database.
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0     2026-12-07   joshua    New file.
                        claude
===============================================================================
*/

import init from '@sqlite.org/sqlite-wasm';

type Sqlite = Awaited<ReturnType<typeof init>>;
type Row = Record<string, unknown>;
let sqlite3: Sqlite | null = null;
let loading: Promise<void> | null = null;

// locate: where sqlite3.wasm is (the demo's folder); left out in Node
export function ready(locate?: (file: string) => string): Promise<void> {
  return (loading ||= (init as (o?: object) => ReturnType<typeof init>)(
    locate ? { locateFile: locate } : undefined
  ).then(s => {
    sqlite3 = s;
  }));
}

// node:sqlite binds booleans as numbers and refuses undefined; the board passes both
const bind = (a: unknown[]) =>
  a.length ? a.map(v => (typeof v === 'boolean' ? +v : v === undefined ? null : v)) : undefined;

export class DatabaseSync {
  private db;
  constructor(_file?: string) {
    if (!sqlite3) throw new Error('SQLite is not loaded yet (call ready() first)');
    this.db = new sqlite3.oo1.DB(':memory:', 'c');
  }
  exec(sql: string) {
    this.db.exec(sql);
  }
  prepare(sql: string) {
    const db = this.db;
    const rows = (a: unknown[]): Row[] =>
      (db.exec({ sql, bind: bind(a) as never, rowMode: 'object', returnValue: 'resultRows' }) as Row[]).map(r =>
        Object.assign(Object.create(null), r)
      );
    return {
      run: (...a: unknown[]) => {
        db.exec({ sql, bind: bind(a) as never });
        return {
          changes: db.changes(),
          lastInsertRowid: Number(sqlite3!.capi.sqlite3_last_insert_rowid(db.pointer!))
        };
      },
      get: (...a: unknown[]) => rows(a)[0],
      all: (...a: unknown[]) => rows(a),
      iterate: (...a: unknown[]) => rows(a)[Symbol.iterator]()
    };
  }
  close() {
    this.db.close();
  }
}
export type StatementSync = ReturnType<DatabaseSync['prepare']>;
