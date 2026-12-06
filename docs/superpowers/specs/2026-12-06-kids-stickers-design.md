# 🖍️ Kids' drawings become stickers (1.5.0 step 7)

**Why:** a kid's paper drawing, up on the family's board in chalk, as they drew it, and kept: a kid can look
back through what they've made. The drawings are the family's own and stay in the house (sharing them with the
project was dropped: "things could get dicey").

**Goals:** photograph a drawing on paper, straighten it, turn it into a chalk sticker that looks like the kid's
drawing, name it, keep it; place it on a month, where it draws itself in. A kid's tablet can make one (a
grown-up approves it) and look back at their own. The stickers live in their own file, `data/kids-drawings.db`,
which other tools can read without the board.
**Non-goals:** kids placing stickers on the board themselves (a kid's tablet still can't draw); sharing or
sending stickers anywhere; editing a sticker's lines after it's made; notifications for stickers waiting.
**Anti-goals:** the camera photo kept or sent anywhere (it may show a hand, a face or a room); a kid's sticker on
the family's pictures without a grown-up's OK; a kid seeing another kid's stickers on their tablet; a sticker
lost by an accidental tap; the board failing without `kids-drawings.db`.

## Approaches (Josh picked B)

- *A. Centrelines as the board's chalk strokes:* draws itself stroke by stroke, but a thick marker line turns
  thin and a coloured-in area becomes scribbles: less like the kid's drawing.
- **B. The kid's marks traced around their edges, as chalk shapes (picked).** Thick lines and coloured-in
  areas stay as drawn; it draws itself in shape by shape. Traced in **two layers by darkness** (Josh asked how
  deliberate pencil or marker lines through a drawing survive): the darkest marks (pencil, pen, marker) are the
  *lines* layer, in full chalk, on top; lighter marks (crayon, coloured pencil, coloured-in areas) are the
  *fill* layer, in softer chalk, beneath. A face on a coloured-in head, an outline around a crayon sun, stay.
- *C. A cleaned-up picture with the 🖍 Look:* simplest, least like chalk, and it can only sweep in.

## How (decided)

**Making one** (all on the device: the photo never leaves it; only the finished sticker is sent):
1. **The camera.** On HTTPS (Josh: "we should always operate over HTTPS if possible"), a live back-camera view
   in the board (`getUserMedia`, `facingMode: environment`); nothing goes to the photo roll. On plain `http://`,
   the same button opens the device's camera app (`<input type="file" accept="image/*" capture="environment">`),
   with a line under it: "Works best over HTTPS" linking the guide (step 10).
2. **Straighten:** the four corners are placed on the paper's corners (found automatically when the paper
   stands out from the table, else at the photo's corners) and dragged; the paper is flattened to a rectangle.
3. **To chalk:** two sliders with a live preview on a board-coloured background: *lighter / darker* (what counts
   as a mark at all: faint pencil, shadows) and *lines / fill* (where a mark is dark enough to be a line).
   Then a name ("Nora's dragon"; on a kid's tablet their first name is filled in: "Nora's …").
4. **Keep it.** The photo and the flattened copy are dropped from memory; only the sticker goes to the board.

**The sticker:** two lists of closed outlines (fill, lines), traced from the two masks (marching squares,
simplified, smoothed a touch, holes kept with even-odd), in a 1000-unit box keeping the paper's proportions;
shapes smaller than a crumb are dropped. Kept as SVG path data. Shown with the board's own chalk: grain, the
chalk colours (white by default), and on a light board the same dark chalk as the board's white chalk turns to
there (as the doodles do). Fill in a softer chalk (lower opacity), lines in full chalk on top.

**Draws itself in:** once, when a sticker is first placed on a month, on every screen showing that month right
then (the wall too: the live update says it's just placed); a reload, or a screen showing it later, shows it
drawn: the fill shapes appear first, then the lines, each shape in reading order (top to bottom,
left to right), about 3 seconds in all. None with reduced motion or on a low-power screen.

**Who can do what:**
| | Make one | It's kept | Approve / turn down | Delete, rename | Place on the board | Sees |
|---|---|---|---|---|---|---|
| A kid's tablet | 📷 **Make a sticker** on their own page | waits for a grown-up | no | delete their own (asked twice); no rename | no (can't draw) | **My stickers**: their own kept ones, their waiting ones marked *Waiting for a grown-up*, and ones kept just for them (no mark) |
| The family screen | ⭐ Pictures → 📷 From a drawing | straight away | no | no | yes | Kids' drawings pack |
| A signed-in grown-up (editor or admin) | ⭐ Pictures → 📷 From a drawing | straight away | yes | rename yes; delete only from their own login or the admin console | yes | Kids' drawings pack, *Waiting* first; each kid's *Just for them* |

- **Waiting:** a badge on ⭐ Pictures (for a signed-in grown-up) while any are waiting; **Put it on the board**
  / **Just for them** on each, in Pictures and in the admin console. *Just for them* (Josh: "kept in the kids
  view but not accessible for the calendar"): it stays in that kid's My stickers, never in the Kids' drawings
  pack and can't be placed. A grown-up can change their mind later (Put it on the board, or back).
- **Deleting is rare and deliberate** (Josh: "deleting a kids' drawing could be disastrous"): only a parent,
  from their own signed-in login or the admin console, for something that shouldn't be kept at all; and a kid,
  their own, from their tablet (Josh: asked twice, so they're "absolutely sure": "Delete your dragon?" then
  "Are you really sure? It'll be gone for good", the second with the buttons swapped round so a quick
  double tap doesn't do it). Never from the family screen. A grown-up's asks once, showing the sticker ("Delete Nora's dragon for good?
  It can't be brought back, except from a backup").
- **One already on a month that becomes *Just for them*** shows as an empty spot there, as a deleted one does;
  put back on the board, it shows again.
- **Kids' drawings pack** in ⭐ Pictures: kept stickers, newest first, labelled with the name. Placed like any
  picture (and can be ★ Saved as a stamp like anything on the board).
- **My stickers** on a kid's tablet: beside their chores, big thumbnails, name and date; looking, and deleting
  their own (asked twice).
- **A deleted sticker** is removed from `kids-drawings.db`; where it was placed, the board shows an empty
  spot (the piece stays in `chalkboard.db`, drawing nothing).
- **The kid** a sticker belongs to: a kid's tablet's own person; from the family screen or a grown-up, picked
  from the family's kids (people with `kid` on), or none.

**`data/kids-drawings.db`** (its own SQLite file; only the drawings):
```
meta(key TEXT PRIMARY KEY, value TEXT)            -- 'version' = '1'
drawings(id TEXT PRIMARY KEY,                     -- random, 12 lowercase letters/digits
         name TEXT NOT NULL,
         kid_id TEXT, kid TEXT,                   -- the board's person id (whose tablet sees it), and the
                                                  -- kid's first name as it was then (reads without chalkboard.db)
         made TEXT NOT NULL,                      -- ISO date
         status TEXT NOT NULL,                    -- 'kept' | 'waiting' | 'kid' (just for them)
         width INTEGER NOT NULL, height INTEGER NOT NULL,
         fill TEXT NOT NULL, lines TEXT NOT NULL) -- SVG path data, in the 0..width, 0..height box
```
Documented in `docs/kids-drawings.md` so another project (a photo frame, a printed yearbook) can read it with
any SQLite tool. A placed sticker in `chalkboard.db` is a picture piece whose source names the drawing
(`/api/kids/<id>.svg`); the server renders that SVG from the row.
- **Nightly copy** beside the calendar's (`kids-drawings-YYYY-MM-DD.db`, same 14 days); its own **download** and
  **restore** in ⚙️ Board → 💾 Backup, checked the same way (opens, `quick_check`, its tables, not a newer
  version); restoring one never touches the other. The whole-board backup download includes it too, but a
  whole-board restore leaves the drawings as they are (an older backup never takes away stickers made since);
  the drawings' own restore takes either file, and keeps a "before restore" copy so it can be undone.
- **Missing or unreadable file:** the board runs; the Kids' drawings pack is empty, placed stickers are empty
  spots, and 📷 says stickers can't be kept right now. The file is made on first use.
- **Local only:** no route sends a drawing anywhere; nothing in the update check or anywhere else reads it.

**The server:** `GET /api/kids/drawings` (a kid's tablet: only its kid's, all three kinds; else the kept
ones, and for a signed-in grown-up the waiting and just-for-them ones too), `POST /api/kids/drawings` (name, kid, width, height, fill, lines; checked: path data only
`MLCZ` and numbers, sizes capped, so a sticker can't carry script), `POST /api/kids/drawings/:id/status` (kept or just for them; a signed-in grown-up),
`DELETE /api/kids/drawings/:id` (a signed-in grown-up, or a kid's tablet its own kid's), `POST /api/kids/drawings/:id/name`, `GET /api/kids/<id>.svg`. A kid's tablet may
make one (status forced to waiting, kid forced to its own), read its own and delete its own: the only new
things it's allowed beside checking off its chores. Live updates on change, as other parts do.

**On by default** (Josh: an exception to the release's "nothing changes unless turned on" rule), with a switch
in the admin console (⚙️ Board → 🖍️ Kids' stickers) to turn it off. Off: no 📷 buttons, no My stickers on kids'
tablets, and the Kids' drawings pack hidden; stickers already placed on months still show, and nothing is
deleted.

**Words:** English and Spanish; the user guide's ⭐ Pictures part and a kid's-tablet part; CHANGELOG.

## Builder's calls (Claude's, for Josh to check)
- "Works best over HTTPS" points to the HTTPS guide already in `docs/install.md` (5. HTTPS and a nice name);
  step 10 still adds the network-name guide, so the plan's order stays.
- Only signed-in grown-ups approve; the family screen keeps its own straight away (Josh) but doesn't approve.
- The kid is stored by the board's person id (what a kid's tablet matches on: two kids with one name, or a
  renamed kid, still see only their own) and by first name as text, so the file reads on its own.
- Every screen watching draws a new sticker in, not just the one that placed it: the wall is where it's seen.
- A whole-board restore never removes stickers; the drawings are restored on their own.
- Size limits: at most 200 KB of path data a sticker and 500 stickers waiting.
- Stickers have no colour of their own: placed in white chalk, recoloured with 🎨 Color like any picture's look.

## Left to the builder
The tracing details (thresholds' defaults, smoothing, crumb size); the corner finder; the sliders' look; the
*Waiting* badge's look; exactly where My stickers sits on a kid's page; the draw-in's timing curve.
