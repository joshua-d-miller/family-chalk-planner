# Backup Download and Restore Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** An admin downloads the board as one `.tar` and restores one (uploaded, or a copy in the backup
folder) from the admin console; a restore is checked, can be undone, and takes effect through a restart.

**Architecture:** `server/tar.ts` writes and reads plain ustar archives, streaming to and from files.
`server/backup.ts` gains the routes, the check of a backup, and `applyRestore(dataDir)`, which `main.ts`
calls before the database opens. The console gets a 💾 Backup card in ⚙️ Board.

**Tech Stack:** Node (TypeScript, type stripping), `node:sqlite`, Express 5, `node:test`, Playwright.

**Spec:** [docs/superpowers/specs/2026-12-05-backup-restore-design.md](../specs/2026-12-05-backup-restore-design.md)

## Global Constraints

- Admin only: every `/api/backup/*` route is in the rank check's `ADMIN` list (`server/access/access.ts`).
- A tar entry is kept only when its name is `chalkboard.db`, `secret.key`, `media/<name>` or
  `media/lunch/<name>`, where `<name>` matches `/^[\w.-]{1,100}$/` and isn't `.` or `..`; everything else is
  skipped. Files are written with `inside()` (`server/files.ts`).
- An upload is at most 2 GB, streamed to `data/restore-upload.tar` (never held in memory) and removed after.
- A backup is refused unless its database opens read-only, `quick_check` is `ok`, it has tables `kv` and
  `people`, and `user_version` ≤ `SCHEMA_VERSION`. Messages: `That isn’t a board backup`,
  `That backup is from a newer version of the board: update this one first`.
- Before a restore: `VACUUM INTO backup/chalkboard-before-restore-<YYYY-MM-DD>-<HHMMSS>.db`.
- Restart: `process.exit(3)` 400 ms after answering (as `restartSoon` in `server/settings-routes.ts`).
- With `SECRET_KEY` set, no key goes in a download and none is restored.
- Headers: `Updated` 2026-12-05 and a `1.5.0` row (`joshua`, `claude`); new files get a full header. A
  `CHANGELOG.md` line in plain words; Spanish entries in `shared/i18n-es.ts` for new console words.
- Commits by Joshua Miller with the `Co-Authored-By:` and `Claude-Session:` trailers.

## Review Focus

1. **A tar with `../` or absolute names** → those entries skipped, nothing written outside. Test in Task 1.
2. **A file that isn't a backup** (a photo, a truncated tar, an empty file) → 400 with the message, the board
   unchanged and not restarted. Test in Task 2.
3. **A backup from a newer board** → refused. Test in Task 2.
4. **The board stopping between setting aside and swapping** → the swap happens on the next start; a
   half-written set-aside file never replaces the database (it's renamed into `restore/` only when whole).
   Test in Task 2 (`applyRestore` on a folder).
5. **Undo** → the before-restore copy is listed and restoring it brings the board back. Test in Task 2.

---

### Task 1: Tar files

**Files:** Create `server/tar.ts`; Test `test/backup.test.ts`

**Interfaces — Produces:**
- `writeTar(out: NodeJS.WritableStream, files: { name: string; file: string }[]): Promise<void>` — ustar,
  each entry's bytes streamed from `file`, two zero blocks at the end.
- `readTar(file: string, each: (name: string, size: number, copyTo: (dest: string) => void) => void): void`
  — walks the archive synchronously; `copyTo` writes that entry's bytes to `dest` in chunks. Throws
  `Error('not a tar')` on a bad header checksum or a truncated entry.

- [ ] **Step 1: Tests** — `a tar written is read back the same` (3 files incl. one of 0 bytes and one of
  1500 bytes; names and bytes equal); `a tar read by the system's tar` (`tar -tf` lists the names);
  `a broken tar is refused` (cut in the middle → throws); `odd names are left to the caller` (names with
  `../` come through as written, so the caller can refuse them).
- [ ] **Step 2: Run** `node --test test/backup.test.ts` → fails (no module).
- [ ] **Step 3: Implement** `server/tar.ts`.
- [ ] **Step 4: Run** → passes.
- [ ] **Step 5: Commit** — `"1.5.0: backups: writing and reading tar files"`

### Task 2: The backup routes and the restore on start

**Files:** Modify `server/backup.ts`, `server/main.ts` (call `applyRestore(DATA_DIR)` before
`openDatabase`, pass `audit` and `mediaDir`), `server/access/access.ts` (`/^\/backup\//` in `ADMIN`);
Test `test/backup.test.ts` (a board started with `startServer`, `pairAdmin`)

**Interfaces — Produces:**
- `GET /api/backup/copies` → `{ copies: { name, date, size }[] }` (newest first; nightly and before-restore).
- `GET /api/backup/download?copy=now|<name>` → `application/x-tar`, `Content-Disposition: attachment;
  filename="chalk-planner-<date>.tar"`.
- `POST /api/backup/restore` with the tar as the body (`Content-Type: application/x-tar`) or JSON
  `{ copy: <name> }` → `{ restarting: true }`, then exit 3.
- `applyRestore(dataDir: string): boolean` — moves `restore/chalkboard.db` over `chalkboard.db` (after
  removing `-wal`/`-shm`) and `restore/secret.key` over `secret.key`; logs; true when it did.

- [ ] **Step 1: Tests** — download "now" holds `chalkboard.db` (opens, has `kv`) and an uploaded
  picture under `media/`; restore of an upload: 400 for a JPEG, a cut tar and a newer backup (board still
  answers, no `restore/` folder); a good tar → 200, the board restarts (wait for `/api/health` after a new
  start — the test spawns the board under a loop that restarts on code 3, like the entrypoint) and a meal
  added after the download is gone, the before-restore copy is listed; restoring that copy brings the meal
  back; `applyRestore` unit test on a temp folder (db and key swapped, wal removed, `restore/` gone); a wall
  and an editor get 403 on all three routes; a tar with `../x` writes nothing outside.
- [ ] **Step 2: Run** → fail.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run, then `npm test`** → pass.
- [ ] **Step 5: Commit** — `"1.5.0: backups: download and restore on the board's server"`

### Task 3: The console, docs and changelog

**Files:** Modify `public/admin.html` (💾 Backup card in ⚙️ Board), `shared/i18n-es.ts`,
`docs/install.md` (Backups: the console way first), `docs/docker.md`, `CHANGELOG.md`, `PLAN-1.5.0.md`
(Progress); Test `test/e2e/backup.spec.ts`

- [ ] **Step 1: Test** — the admin opens ⚙️ Board, sees the copies list, **Download** gives a `.tar`
  download (Playwright `waitForEvent('download')`, name ends `.tar`); **Upload a backup** with a JPEG
  shows `That isn’t a board backup`. (A full restore is covered by Task 2; not repeated in the browser.)
- [ ] **Step 2: Run** → fails.
- [ ] **Step 3: Implement** the card: a line saying the file holds the key for saved passwords; Download
  (newest copy / made now); the copies with **Restore**; **Upload a backup…** (file input, `.tar`). Restore
  asks with `confirm()`: "This replaces everything on the board with the backup from <date> and restarts it.
  Sign-ins, screens and settings go back to how they were then; the board as it is now is kept as a copy you
  can restore. Restore?" After: "Restoring… the board restarts" and the console reloads when it answers.
- [ ] **Step 4: Run** the spec, the languages spec and `npm test`.
- [ ] **Step 5: Commit** — `"1.5.0: backups in the admin console"`
