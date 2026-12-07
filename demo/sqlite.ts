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
import fs from './node/fs.ts';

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

// a file the board opens again (kids-drawings.db, for each request) is the same database while the demo runs; it
// shows as a file too (the board checks it's there). closeAll() ends them all (the demo starting over).
type Db = InstanceType<Sqlite['oo1']['DB']>;
const files = new Map<string, Db>();
export function closeAll() {
  for (const [f, d] of files) {
    d.close();
    fs.rmSync(f, { force: true });
  }
  files.clear();
}

export class DatabaseSync {
  private db: Db;
  constructor(file?: string, _opts?: unknown) {
    if (!sqlite3) throw new Error('SQLite is not loaded yet (call ready() first)');
    const named = file && file !== ':memory:' ? file : null;
    const open = named && files.get(named);
    this.db = open || new sqlite3.oo1.DB(':memory:', 'c');
    if (named && !open) {
      files.set(named, this.db);
      fs.writeFileSync(named, '', { mkdir: true });
    }
    this.named = !!named;
  }
  private named: boolean;
  exec(sql: string) {
    // VACUUM INTO a file (the backup's copies): into one of SQLite's own in-memory files, kept open as that
    // file's database
    const into = /^\s*VACUUM INTO '((?:[^']|'')+)'\s*;?\s*$/i.exec(sql);
    if (!into) return void this.db.exec(sql);
    const file = into[1].replace(/''/g, "'");
    if (files.has(file) || fs.existsSync(file)) throw new Error(`SQLITE_ERROR: output file already exists: ${file}`);
    const uri = `file:${encodeURI(file)}?vfs=memdb`;
    const copy = new sqlite3!.oo1.DB(uri, 'c');
    try {
      this.db.exec(`VACUUM INTO '${uri.replace(/'/g, "''")}'`);
    } catch (e) {
      copy.close();
      throw e;
    }
    files.set(file, copy);
    fs.writeFileSync(file, '', { mkdir: true });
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
    if (!this.named) this.db.close(); // (a file stays open for the next one: closeAll ends it)
  }
}
export type StatementSync = ReturnType<DatabaseSync['prepare']>;
