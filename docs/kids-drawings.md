# Kids' drawings: `data/kids-drawings.db`

The stickers kids make from their drawings on paper (⭐ Pictures → 📷 From a drawing, or 📷 Make a sticker on a
kid's tablet) are kept in a file of their own, beside the board's `chalkboard.db`, with **only the drawings** in
it: nothing about the calendar, the people or the screens. It never leaves the house: the board sends it nowhere.

Any SQLite tool can read it (another project, a photo frame, a printed yearbook), without the board:

```bash
sqlite3 data/kids-drawings.db "SELECT name, kid, made FROM drawings WHERE status = 'kept'"
```

## The tables (version 1)

`meta (key TEXT PRIMARY KEY, value TEXT)`: `version` is `1`. A later board that changes the tables raises it.

`drawings`, one row a sticker:

| Column | What it holds |
|---|---|
| `id` | 12 lowercase letters and digits |
| `name` | its name ("Nora's dragon"), up to 40 characters |
| `kid_id` | whose it is: the board's id for the person (or empty) |
| `kid` | their first name when it was made (or empty), so the file reads on its own |
| `made` | the day it was made, `YYYY-MM-DD` |
| `status` | `kept` (on the board), `waiting` (made on a kid's tablet, for a grown-up to look at) or `kid` (kept just for the kid: in their stickers, never on the board) |
| `width`, `height` | its box, at most 1000 on its long side, keeping the paper's shape |
| `fill` | the lighter marks (crayon, coloring in), as SVG path data |
| `lines` | the darker marks (pencil, pen, marker), as SVG path data |

`fill` and `lines` hold one shape a line (its holes with it), in the order they're drawn in, using only `M`, `L`,
`C`, `Z` and numbers, in the `0..width`, `0..height` box. To draw one: each line a `<path fill-rule="evenodd">`,
the fill shapes softer (the board uses 55 %) under the lines, in one color (the board's white chalk is
`#EDEAE0`).

## Backups

The board copies it every night beside the calendar's (`kids-drawings-YYYY-MM-DD.db`, 14 days), and the admin
console downloads and restores it on its own (⚙️ Board → 💾 Backup). Restoring the drawings never touches the
calendar, and restoring the whole board never takes away stickers made since.
