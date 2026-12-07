/*
===============================================================================
 Family Chalk Planner | Server | backup.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-11-06
 Updated:   2026-12-07

 Purpose:
     Nightly snapshot of the database (a consistent copy, taken while the
     board runs) into the backup folder, for restic or any other backup
     tool. The last 14 days are kept.

     The encryption key for passwords saved in the console
     (data/secret.key) is copied there too, right away and whenever it
     changes, so a backup always has the key that matches it. A different
     key that's already there is never thrown away: an older database may
     need it.

     From the admin console (⚙️ Board → 💾 Backup): a download, one .tar
     with the database, the key and the pictures (media/); and a restore,
     of an uploaded backup or a copy in the backup folder. A restore is
     checked first, the board as it was is kept as a copy (so it can be
     undone), and the database and key are swapped in as the board starts
     again (applyRestore, before the database opens).

 Used by:
     server/main.ts
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 0.13.0    2026-11-06   joshua    Live updates, nightly backup and the Notes
                        claude    extras in their own TypeScript modules.

 1.2.8    2026-11-24   joshua    The encryption key's backup copy is read
                        claude    and written in one step each
                                  (server/files.ts).

 1.5.0    2026-12-05   joshua    Download and restore in the admin console:
                        claude    one .tar with the database, the key and the
                                  pictures; a restore is checked, kept undoable
                                  and swapped in as the board starts again.

                                  Tidied what GitHub code scanning flagged.

                                  The kids' drawings: a nightly copy, in a
                                  whole-board backup, and their own download
                                  and restore (a whole-board restore leaves
                                  them).

 1.5.0    2026-12-06   joshua    A second restore in the same second keeps
                        claude    its own copy (-2, -3), never stopping on
                                  or overwriting the first.
===============================================================================
*/

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { DatabaseSync } from 'node:sqlite';
import type { Express, Request } from 'express';
import { inside, readIfThere, writeWhole } from './files.ts';
import { readTar, writeTar } from './tar.ts';
import { SCHEMA_VERSION } from './migrations.ts';
import { KIDS_FILE, KIDS_VERSION } from './kids.ts';
import { oneLine } from './access/http.ts';

const KEEP_SNAPSHOTS = 14;

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// -------------------------------- //
// | Nightly snapshot and the key | //
// -------------------------------- //
export function setup({
  app,
  db,
  dataDir,
  backupDir,
  mediaDir,
  secretFromEnv,
  today,
  audit
}: {
  app: Express;
  db: DatabaseSync;
  dataDir: string;
  backupDir: string;
  mediaDir: string;
  secretFromEnv: boolean; // SECRET_KEY is set: there's no key file to copy
  today: () => string;
  audit: (req: Request, event: string, o?: { target?: string; detail?: string }) => void;
}) {
  const keyFile = path.join(dataDir, 'secret.key');
  const keyBackup = path.join(backupDir, 'secret.key');

  // ------------------------------------------- //
  // | The encryption key, next to the backups | //
  // ------------------------------------------- //
  // Copied right away and whenever it changes, so a backup always has the   //
  // key that matches it. A different key already there is kept: an older    //
  // database may need it.                                                   //
  function backupKey() {
    try {
      const k = readIfThere(keyFile);
      if (!k) return;
      const old = readIfThere(keyBackup);
      if (old && old.equals(k)) return;
      fs.mkdirSync(backupDir, { recursive: true });
      // a different key there already: it's kept beside the new one, never lost (each written in one step)
      if (old) writeWhole(path.join(backupDir, `secret.key.replaced-${today()}-${Date.now() % 1e6}`), old, 0o600);
      writeWhole(keyBackup, k, 0o600);
      fs.chmodSync(keyBackup, 0o600);
      console.log(`Chalkboard: encryption key copied to ${keyBackup}`);
    } catch (e) {
      console.error('Chalkboard: couldn’t copy the encryption key to the backup folder:', (e as Error).message);
    }
  }

  // ------------------------- //
  // | For the admin console | //
  // ------------------------- //
  // For Board settings: where the key is and whether the backup has it      //
  function keyInfo() {
    if (secretFromEnv)
      return { source: 'env', note: 'SECRET_KEY (set outside the board) — keep it with your server notes' };
    const exists = fs.existsSync(keyFile);
    let backedUp = false;
    try {
      backedUp = exists && fs.readFileSync(keyBackup).equals(fs.readFileSync(keyFile));
    } catch {
      /* no backup yet */
    }
    return { source: 'file', path: keyFile, exists, backup: keyBackup, backedUp };
  }

  // ------------------ //
  // | Tonight's copy | //
  // ------------------ //
  // VACUUM INTO makes a consistent copy while the board runs. The last 14   //
  // days are kept.                                                          //
  function snapshot() {
    drawingsSnapshot();
    try {
      fs.mkdirSync(backupDir, { recursive: true });
      const file = path.join(backupDir, `chalkboard-${today()}.db`);
      if (fs.existsSync(file)) return;
      db.exec(`VACUUM INTO '${file.replace(/'/g, "''")}'`);
      fs.chmodSync(file, 0o600);
      backupKey();
      const old = fs
        .readdirSync(backupDir)
        .filter(f => /^chalkboard-\d{4}-\d{2}-\d{2}\.db$/.test(f))
        .sort()
        .reverse()
        .slice(KEEP_SNAPSHOTS);
      for (const f of old) fs.unlinkSync(path.join(backupDir, f));
      console.log(`Chalkboard: snapshot ${path.basename(file)}`);
    } catch (e) {
      console.error('Chalkboard: snapshot failed:', (e as Error).message);
    }
  }
  // the kids' drawings beside it (their own file: server/kids.ts), when there are any
  function drawingsSnapshot() {
    try {
      const file = path.join(backupDir, `kids-drawings-${today()}.db`);
      if (fs.existsSync(file) || !fs.existsSync(path.join(dataDir, KIDS_FILE))) return;
      copyDrawings(path.join(dataDir, KIDS_FILE), file);
      const old = fs
        .readdirSync(backupDir)
        .filter(f => /^kids-drawings-\d{4}-\d{2}-\d{2}\.db$/.test(f))
        .sort()
        .reverse()
        .slice(KEEP_SNAPSHOTS);
      for (const f of old) fs.unlinkSync(path.join(backupDir, f));
    } catch (e) {
      console.error('Chalkboard: the drawings’ snapshot failed:', (e as Error).message);
    }
  }

  backupKey();
  snapshot();
  setInterval(snapshot, 10 * 60 * 1000); // makes one per day, shortly after midnight
  routes({ app, db, dataDir, backupDir, mediaDir, keyFile: secretFromEnv ? null : keyFile, today, audit });
  return { keyInfo };
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ----------------------------------------------- //
// | Download and restore, in the admin console | //
// ----------------------------------------------- //
// A backup is one tar: chalkboard.db, secret.key (not with SECRET_KEY) and  //
// media/ (uploads, lunch menu pictures). A restore is checked, the board as //
// it is now is kept as a copy (so it can be undone), the pictures are added //
// to media/, and the database and key are set aside in data/restore/ for    //
// applyRestore() to swap in when the board starts again.                    //
const COPY = /^chalkboard-(?:before-restore-)?(\d{4}-\d{2}-\d{2})(?:-\d{6}(?:-\d{1,3})?)?\.db$/;
const NAME = /^(?!\.\.?$)[\w.-]{1,100}$/;
const MAX_UPLOAD = 2 * 1024 ** 3;
const NOT_BACKUP = 'That isn’t a board backup';
const NEWER = 'That backup is from a newer version of the board: update this one first';
const fail = (msg: string) => Object.assign(new Error(msg), { status: 400 });

// where a tar entry goes in media/, or null when it isn't one of the board's
function mediaPath(mediaDir: string, name: string) {
  const parts = name.split('/');
  if (parts[0] !== 'media') return null;
  if (parts.length === 2 && NAME.test(parts[1])) return inside(mediaDir, parts[1]);
  if (parts.length === 3 && parts[1] === 'lunch' && NAME.test(parts[2])) return inside(mediaDir, 'lunch/' + parts[2]);
  return null;
}

// ---- the kids' drawings: their own file (server/kids.ts) ----
const NOT_DRAWINGS = 'That isn’t a drawings backup';
const DRAWINGS_COPY = /^kids-drawings-(?:before-restore-)?(\d{4}-\d{2}-\d{2})(?:-\d{6}(?:-\d{1,3})?)?\.db$/;
// a consistent copy of the drawings file, even while the board uses it
function copyDrawings(from: string, to: string) {
  const d = new DatabaseSync(from, { readOnly: true });
  try {
    d.exec(`VACUUM INTO '${to.replace(/'/g, "''")}'`);
  } catch (e) {
    fs.rmSync(to, { force: true });
    throw e;
  } finally {
    d.close();
  }
  fs.chmodSync(to, 0o600);
}
// a drawings file this board can use, or a 400 saying why not
function checkDrawings(file: string) {
  let v: number;
  try {
    const d = new DatabaseSync(file, { readOnly: true });
    try {
      const ok = (d.prepare('PRAGMA quick_check').get() as { quick_check: string }).quick_check;
      const tables = (d.prepare(`SELECT name FROM sqlite_master WHERE type = 'table'`).all() as { name: string }[]).map(
        t => t.name
      );
      if (ok !== 'ok' || !tables.includes('drawings') || !tables.includes('meta')) throw fail(NOT_DRAWINGS);
      v = Number((d.prepare(`SELECT value FROM meta WHERE key = 'version'`).get() as { value: string }).value);
    } finally {
      d.close();
    }
  } catch {
    throw fail(NOT_DRAWINGS);
  }
  if (!(v >= 1)) throw fail(NOT_DRAWINGS);
  if (v > KIDS_VERSION) throw fail(NEWER);
}

// a board's database that this board can use, or a 400 saying why not
function checkDb(file: string) {
  let v: number;
  try {
    const d = new DatabaseSync(file, { readOnly: true });
    try {
      const ok = (d.prepare('PRAGMA quick_check').get() as { quick_check: string }).quick_check;
      const tables = (d.prepare(`SELECT name FROM sqlite_master WHERE type = 'table'`).all() as { name: string }[]).map(
        t => t.name
      );
      if (ok !== 'ok' || !tables.includes('kv') || !tables.includes('people')) throw fail(NOT_BACKUP);
      v = (d.prepare('PRAGMA user_version').get() as { user_version: number }).user_version;
    } finally {
      d.close();
    }
  } catch {
    throw fail(NOT_BACKUP);
  }
  if (v > SCHEMA_VERSION) throw fail(NEWER);
}

function routes({
  app,
  db,
  dataDir,
  backupDir,
  mediaDir,
  keyFile,
  today,
  audit
}: {
  app: Express;
  db: DatabaseSync;
  dataDir: string;
  backupDir: string;
  mediaDir: string;
  keyFile: string | null;
  today: () => string;
  audit: (req: Request, event: string, o?: { target?: string; detail?: string }) => void;
}) {
  const kidsFile = path.join(dataDir, KIDS_FILE);
  const copyFile = (name: unknown) => (typeof name === 'string' && COPY.test(name) ? inside(backupDir, name) : null);
  // a copy that fails halfway (a full disk) is removed, never left looking like a whole one
  const vacuumInto = (file: string) => {
    if (fs.existsSync(file)) throw new Error(`${path.basename(file)} is there already`);
    try {
      db.exec(`VACUUM INTO '${file.replace(/'/g, "''")}'`);
    } catch (e) {
      fs.rmSync(file, { force: true });
      throw e;
    }
  };
  // the key that goes with a copy: its own (kept beside one made before a restore), else the board's
  const keyOf = (copy: string | null) =>
    !keyFile ? null : copy && fs.existsSync(copy + '.key') ? copy + '.key' : fs.existsSync(keyFile) ? keyFile : null;
  // what a restore or download stopped by a crash or power cut left behind
  for (const n of fs.readdirSync(dataDir).filter(n => n.startsWith('.backup-')))
    fs.rmSync(path.join(dataDir, n), { recursive: true, force: true });
  const sweepParts = (dir: string) => {
    try {
      for (const n of fs.readdirSync(dir).filter(n => n.endsWith('.part')))
        fs.rmSync(path.join(dir, n), { force: true });
    } catch {
      /* no folder yet */
    }
  };
  sweepParts(mediaDir);
  sweepParts(path.join(mediaDir, 'lunch'));
  const temp = (ext: string) => path.join(dataDir, `.backup-${crypto.randomBytes(6).toString('hex')}${ext}`);
  const mediaFiles = (sub: string) => {
    const dir = path.join(mediaDir, sub);
    let names: string[] = [];
    try {
      // (a name too long for a tar, only ever put there by hand, is left out rather than stop the download)
      names = fs
        .readdirSync(dir)
        .filter(
          n =>
            NAME.test(n) &&
            Buffer.byteLength(`media/${sub ? sub + '/' : ''}${n}`) <= 100 &&
            fs.statSync(path.join(dir, n)).isFile()
        );
    } catch {
      /* no pictures yet */
    }
    return names.map(n => ({ name: `media/${sub ? sub + '/' : ''}${n}`, file: path.join(dir, n) }));
  };

  // ---- the copies in the backup folder, newest first ----
  app.get('/api/backup/copies', (_req, res) => {
    let names: string[] = [];
    try {
      names = fs.readdirSync(backupDir).filter(n => COPY.test(n));
    } catch {
      /* no backup folder yet */
    }
    const copies = names
      .map(name => {
        const st = fs.statSync(path.join(backupDir, name));
        return { name, date: new Date(st.mtimeMs).toISOString(), size: st.size };
      })
      .sort((a, b) => b.date.localeCompare(a.date));
    res.set('Cache-Control', 'no-store').json({ copies });
  });

  // ---- the download: a copy made now, or one from the backup folder ----
  app.get('/api/backup/download', async (req, res) => {
    const want = String(req.query.copy || 'now');
    let dbFile: string | null;
    let made: string | null = null;
    if (want === 'now') {
      made = dbFile = temp('.db');
      vacuumInto(made);
    } else dbFile = copyFile(want);
    if (!dbFile || !fs.existsSync(dbFile)) return res.status(404).json({ error: 'No such copy' });
    const files = [{ name: 'chalkboard.db', file: dbFile }];
    const key = keyOf(made ? null : dbFile);
    if (key) files.push({ name: 'secret.key', file: key });
    files.push(...mediaFiles(''), ...mediaFiles('lunch'));
    const date = want === 'now' ? today() : COPY.exec(want)![1];
    // the kids' drawings: as they are now, or that night's copy (a whole-board restore leaves them be)
    let drawings: string | null = null;
    try {
      if (want === 'now' && fs.existsSync(kidsFile)) copyDrawings(kidsFile, (drawings = temp('.db')));
    } catch (e) {
      console.error('Chalk Planner: the drawings were left out of the backup:', (e as Error).message);
      drawings = null;
    }
    const nightly = path.join(backupDir, `kids-drawings-${date}.db`);
    if (drawings) files.push({ name: KIDS_FILE, file: drawings });
    else if (want !== 'now' && fs.existsSync(nightly)) files.push({ name: KIDS_FILE, file: nightly });
    audit(req, 'backup.download', { target: want });
    res.set({
      'Content-Type': 'application/x-tar',
      'Content-Disposition': `attachment; filename="chalk-planner-${date}.tar"`,
      'Cache-Control': 'no-store'
    });
    try {
      await writeTar(res, files);
    } catch (e) {
      console.error('Chalk Planner: backup download stopped:', (e as Error).message);
      res.destroy();
    } finally {
      if (made) fs.rmSync(made, { force: true });
      if (drawings) fs.rmSync(drawings, { force: true });
    }
  });

  // ---- restore: an uploaded backup, or a copy from the backup folder ----
  let busy = false;
  app.post('/api/backup/restore', async (req, res) => {
    if (busy) return res.status(409).json({ error: 'A restore is already under way' });
    busy = true;
    const upload = temp('.tar');
    const staged = temp('');
    let restarting = false;
    try {
      fs.mkdirSync(staged, { recursive: true, mode: 0o700 });
      let from: string;
      let hasKey = false;
      if (req.is('application/json')) {
        const f = copyFile(req.body?.copy);
        if (!f || !fs.existsSync(f)) throw fail('No such copy');
        checkDb(f);
        fs.copyFileSync(f, path.join(staged, 'chalkboard.db'));
        // a copy made before a restore has its key beside it: so undoing a restore brings back the passwords too
        if (keyFile && fs.existsSync(f + '.key')) {
          fs.copyFileSync(f + '.key', path.join(staged, 'secret.key'));
          hasKey = true;
        }
        from = fs.readdirSync(backupDir).find(n => n === req.body.copy) || 'a copy'; // (the folder's own name for it)
      } else {
        // streamed to a file, never held in memory; at most 2 GB
        let got = 0;
        const limit = new Transform({
          transform(chunk: Buffer, _e, cb) {
            got += chunk.length;
            cb(got > MAX_UPLOAD ? Object.assign(new Error('That file is over 2 GB'), { status: 413 }) : null, chunk);
          }
        });
        await pipeline(req, limit, fs.createWriteStream(upload, { mode: 0o600 }));
        // 1. the database and key, then the check
        try {
          readTar(upload, (name, _size, copyTo) => {
            if (name === 'chalkboard.db') copyTo(path.join(staged, 'chalkboard.db'));
            if (name === 'secret.key' && keyFile) {
              copyTo(path.join(staged, 'secret.key'));
              hasKey = true;
            }
          });
        } catch {
          throw fail(NOT_BACKUP);
        }
        if (!fs.existsSync(path.join(staged, 'chalkboard.db'))) throw fail(NOT_BACKUP);
        checkDb(path.join(staged, 'chalkboard.db'));
        from = 'an uploaded backup';
      }
      // 2. the board as it is now, kept so this can be undone
      const stamp = new Date().toISOString().slice(11, 19).replace(/:/g, '');
      fs.mkdirSync(backupDir, { recursive: true });
      // a second restore in the same second gets -2, -3: a kept copy is never overwritten
      const named = (n: number) =>
        path.join(backupDir, `chalkboard-before-restore-${today()}-${stamp}${n > 1 ? '-' + n : ''}.db`);
      let n = 1;
      while (fs.existsSync(named(n))) n++;
      const before = named(n);
      vacuumInto(before);
      fs.chmodSync(before, 0o600);
      if (keyFile && fs.existsSync(keyFile)) fs.copyFileSync(keyFile, before + '.key');
      // 3. the backup's pictures added to media/ (one already there is kept)
      if (!req.is('application/json'))
        readTar(upload, (name, _size, copyTo) => {
          const dest = mediaPath(mediaDir, name);
          if (!dest || fs.existsSync(dest)) return;
          fs.mkdirSync(path.dirname(dest), { recursive: true });
          copyTo(dest + '.part');
          fs.renameSync(dest + '.part', dest);
        });
      // 4. set aside, whole, for the next start; then the restart
      const restore = path.join(dataDir, 'restore');
      fs.rmSync(restore, { recursive: true, force: true });
      fs.writeFileSync(path.join(staged, 'about.json'), JSON.stringify({ from, before: path.basename(before) }));
      fs.renameSync(staged, restore);
      audit(req, 'backup.restore', { target: from, detail: hasKey ? 'with its key' : undefined });
      console.log(oneLine(`Chalk Planner: restoring ${from}; the board as it was is in ${path.basename(before)}`));
      res.json({ restarting: true });
      restarting = true;
      setTimeout(() => process.exit(3), 400); // the service manager starts it again (deploy/docker-entrypoint.sh, systemd)
    } catch (e) {
      const status = (e as { status?: number }).status;
      if (!status) console.error('Chalk Planner: restore failed:', (e as Error).message);
      if (!res.headersSent)
        res.status(status || 500).json({ error: status ? (e as Error).message : 'The restore failed' });
    } finally {
      fs.rmSync(upload, { force: true });
      fs.rmSync(staged, { recursive: true, force: true });
      if (!restarting) busy = false;
    }
  });

  // ------------------------------------------------ //
  // | The kids' drawings, downloaded and restored | //
  // ------------------------------------------------ //
  // On their own: restoring the drawings never touches the calendar, nor a  //
  // whole-board restore the drawings. In place at once, no restart (the     //
  // board opens the file afresh for each request: server/kids.ts); the      //
  // drawings as they were kept, to undo it.                                 //
  const drawingsCopy = (name: unknown) =>
    typeof name === 'string' && DRAWINGS_COPY.test(name) ? inside(backupDir, name) : null;
  app.get('/api/backup/drawings/copies', (_req, res) => {
    let names: string[] = [];
    try {
      names = fs.readdirSync(backupDir).filter(n => DRAWINGS_COPY.test(n));
    } catch {
      /* no backup folder yet */
    }
    const copies = names
      .map(name => {
        const st = fs.statSync(path.join(backupDir, name));
        return { name, date: new Date(st.mtimeMs).toISOString(), size: st.size };
      })
      .sort((a, b) => b.date.localeCompare(a.date));
    res.set('Cache-Control', 'no-store').json({ copies });
  });
  app.get('/api/backup/drawings/download', (req, res) => {
    const want = req.query.copy;
    const made = temp('.db');
    try {
      const from = want ? drawingsCopy(want) : kidsFile;
      if (!from || !fs.existsSync(from)) return res.status(404).json({ error: 'No drawings yet' });
      copyDrawings(from, made);
      audit(req, 'backup.download', { target: want ? String(want) : 'the kids’ drawings' });
      res.set({
        'Content-Type': 'application/vnd.sqlite3',
        'Content-Disposition': `attachment; filename="kids-drawings-${today()}.db"`,
        'Cache-Control': 'no-store'
      });
      res.send(fs.readFileSync(made));
    } finally {
      fs.rmSync(made, { force: true });
    }
  });
  app.post('/api/backup/drawings/restore', async (req, res) => {
    const upload = temp('.up');
    const staged = temp('.db');
    try {
      let from: string;
      if (req.is('application/json')) {
        const f = drawingsCopy(req.body?.copy);
        if (!f || !fs.existsSync(f)) throw fail('No such copy');
        fs.copyFileSync(f, staged);
        from = req.body.copy;
      } else {
        let got = 0;
        const limit = new Transform({
          transform(chunk: Buffer, _e, cb) {
            got += chunk.length;
            cb(got > MAX_UPLOAD ? Object.assign(new Error('That file is over 2 GB'), { status: 413 }) : null, chunk);
          }
        });
        await pipeline(req, limit, fs.createWriteStream(upload, { mode: 0o600 }));
        // a drawings file, or a whole-board backup with the drawings in it
        const head = Buffer.alloc(16);
        const fd = fs.openSync(upload, 'r');
        fs.readSync(fd, head, 0, 16, 0);
        fs.closeSync(fd);
        if (head.toString('latin1') === 'SQLite format 3\0') fs.copyFileSync(upload, staged);
        else
          try {
            readTar(upload, (name, _size, copyTo) => {
              if (name === KIDS_FILE) copyTo(staged);
            });
          } catch {
            throw fail(NOT_DRAWINGS);
          }
        if (!fs.existsSync(staged)) throw fail(NOT_DRAWINGS);
        from = 'an uploaded backup';
      }
      checkDrawings(staged);
      // the drawings as they are now, kept so this can be undone
      let before: string | null = null;
      if (fs.existsSync(kidsFile)) {
        const stamp = new Date().toISOString().slice(11, 19).replace(/:/g, '');
        fs.mkdirSync(backupDir, { recursive: true });
        const named = (n: number) =>
          path.join(backupDir, `kids-drawings-before-restore-${today()}-${stamp}${n > 1 ? '-' + n : ''}.db`);
        let n = 1;
        while (fs.existsSync(named(n))) n++;
        copyDrawings(kidsFile, (before = named(n)));
      }
      fs.chmodSync(staged, 0o600);
      fs.renameSync(staged, kidsFile); // in one step: a request sees the old file or the new one
      audit(req, 'backup.restore', { target: from, detail: 'the kids’ drawings' });
      console.log(oneLine(`Chalk Planner: the kids’ drawings restored from ${from}`));
      res.json({ ok: true, before: before && path.basename(before) });
    } catch (e) {
      const status = (e as { status?: number }).status;
      if (!status) console.error('Chalk Planner: the drawings’ restore failed:', (e as Error).message);
      if (!res.headersSent)
        res.status(status || 500).json({ error: status ? (e as Error).message : 'The restore failed' });
    } finally {
      fs.rmSync(upload, { force: true });
      fs.rmSync(staged, { force: true });
    }
  });
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// -------------------------------- //
// | A restore, when the board starts | //
// -------------------------------- //
// Before the database opens: the set-aside key and database replace the     //
// board's (the old database's -wal/-shm removed). The key goes first, so a  //
// stop halfway leaves the database still waiting in restore/ for next time. //
// Returns what was restored (for the activity log, which is in the        //
// database), or null.                                                     //
export function applyRestore(dataDir: string): { from: string; before: string } | null {
  const dir = path.join(dataDir, 'restore');
  const dbFile = path.join(dir, 'chalkboard.db');
  if (!fs.existsSync(dbFile)) {
    fs.rmSync(dir, { recursive: true, force: true });
    return null;
  }
  let about = { from: 'a backup', before: '' };
  try {
    about = JSON.parse(fs.readFileSync(path.join(dir, 'about.json'), 'utf8'));
  } catch {
    /* restored all the same */
  }
  const key = path.join(dir, 'secret.key');
  if (fs.existsSync(key)) fs.renameSync(key, path.join(dataDir, 'secret.key'));
  for (const s of ['-wal', '-shm']) fs.rmSync(path.join(dataDir, 'chalkboard.db' + s), { force: true });
  fs.renameSync(dbFile, path.join(dataDir, 'chalkboard.db'));
  fs.rmSync(dir, { recursive: true, force: true });
  console.log(`Chalk Planner: restored ${about.from}`);
  return about;
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
