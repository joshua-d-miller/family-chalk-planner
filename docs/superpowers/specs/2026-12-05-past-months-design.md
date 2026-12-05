# 🗂️ From past months, in ✏️ Draw (1.5.0 step 4)

**Why:** decorating October, the family wants last October's pumpkins back without drawing them again. The
days move every year (October 1 is a Wednesday in 2025, a Thursday in 2026), so nothing is copied onto the
new month by itself: each piece is placed by hand.

**Goals:** a popup in ✏️ Draw, like ⭐ Pictures' stamps, showing an earlier month (its calendar and its art)
and a list of its pieces; pick pieces in either, then place them on this month like a stamp.

**Non-goals:** the week view's art (drawn at another size); copying a whole month in one go; changing the
old month. **Anti-goals:** anything landing on the new month without the person placing it.

**Approaches considered (Josh picked B):**
- *A. A menu of tiles,* loose chalk lines joined into a piece when they touch: quick to browse, but the
  joining is a guess (a pumpkin and a date's doodle come out as one, or a drawing splits).
- *B. The old month itself (picked),* in a popup: tap a piece or drag a box, as Select does today, with the
  list of its pieces beside it. Nothing is guessed.

**How (decided):**
- **🗂️ From past months** button in Draw's tools, beside ⭐ Pictures. It opens a popup (the same sheet as
  the stamps).
- **Months:** only months with art (`GET /api/art/months` → `{ months: { ym, n }[] }`, n = pieces).
  Last year's same month first, then the rest newest first; ‹ › and a list to move between them. Not the
  month being decorated.
- **The preview:** the old month's calendar (`api/month?ym=`, the board's `<Month>`) with its art (`<Art>`),
  scaled to fit, read-only. A tap picks a piece with the rest of its picture (its `g`); a drag picks
  everything in the box; tapping a picked piece un-picks it. Picked pieces are outlined.
- **The list:** one entry per picture (items sharing `g`), one per word, and one "✏️ N lines" for all loose
  lines; each with a thumbnail (`Thumb`). Ticking an entry and picking in the preview are the same.
- **Place them** (with "N picked"): the popup closes and the pieces follow the finger like a stamp
  (`setPlacing`, as ⭐ Pictures does); they're one picture, to move or resize. The old month is unchanged.
- English and Spanish words.

**Left to the builder:** the popup's look, how the preview is scaled, the calendar's events when the
calendar can't be read for that month (the art over a plain slate is fine).
