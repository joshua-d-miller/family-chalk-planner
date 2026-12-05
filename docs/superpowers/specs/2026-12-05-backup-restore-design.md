# Backup download and restore in the admin console (1.5.0 step 3)

**Why:** a family can keep a copy of the board, move it to another machine, or undo a bad day, without a
terminal (today a restore is seven commands in `docs/install.md`).

**Goals:** ⚙️ Board → 💾 Backup in the admin console:
- **Download backup:** one `.tar` with the database (the newest nightly copy, or one made now), `secret.key`
  and the `media` folder (uploads, GIFs, lunch menu pictures).
- **Restore:** upload a backup file, or pick a copy in the backup folder. It replaces the board's content and
  settings and restarts it; it says so plainly and asks once more. Never a merge.

**Non-goals:** scheduled downloads, cloud copies, picking parts of a backup. **Anti-goals:** a restore that
leaves a half-replaced board, or one that can't be undone; a file that isn't a board backup getting in.

**Approaches considered:**
1. *A .tar written and read by the board itself (picked).* No new dependency, any computer opens it, streams
   to and from disk so a Raspberry Pi never holds it in memory.
2. *The database file alone.* Simplest, but a restore on a new machine loses every uploaded picture.
3. *A zip library.* Familiar to double-click, but a new dependency for what tar does in ~80 lines.

**How (decided):**
- **Download:** admin only. `GET /api/backup/download?copy=now|<name>`: "now" is a `VACUUM INTO` copy
  made then; a name is one of the copies in the backup folder. Streams a ustar tar: `chalkboard.db`,
  `secret.key` (when the board uses a key file, not `SECRET_KEY`), `media/...`.
- **Restore:** admin only, `POST /api/backup/restore` (the tar, streamed to a file in the data folder, at most
  2 GB) or `{ copy: <name> }`. Checked first: a tar holding `chalkboard.db` that opens, passes `quick_check`,
  has the board's tables (`kv`, `people`), and isn't from a newer board (`user_version` ≤ this board's).
  Entry names are only `chalkboard.db`, `secret.key` and `media/<name>` / `media/lunch/<name>` (plain
  names, no `..`); anything else is skipped. Then:
  1. the board as it is now is copied to `backup/chalkboard-before-restore-<date>-<time>.db` (so a restore
     can be undone the same way: it's in the list);
  2. the backup's pictures are added to `media` (names are unique; nothing is deleted, the nightly tidy-up
     clears what's no longer used);
  3. the database and key are set aside in `data/restore/`, and the board restarts (exit 3: systemd
     `Restart=on-failure`; Docker and the Home Assistant app start it again in `docker-entrypoint.sh`);
  4. on start, before the database opens, the set-aside files replace `chalkboard.db` (its `-wal`/`-shm`
     removed) and `secret.key`. A backup without a key keeps the board's key.
- **Console:** a 💾 Backup card in ⚙️ Board: Download (newest copy / made now), the copies in the backup
  folder (date, size) each with Restore, and Upload a backup. Restore asks: "This replaces everything on
  the board (events stay in your calendar) with the backup from <date>, and restarts it. Sign-ins and
  screens come back as they were then. Restore?"
- **Logged** in Activity: `backup.download`, `backup.restore`.
- The download holds the key for saved passwords and private links: the console says so next to Download.

**Left to the builder:** the tar code's shape, exact wording, the copies list's look.
