# 🍂 Seasonal doodles, and the family's own in the packs (1.5.0 step 6)

**Why:** the board should keep feeling new through the year. Each season's pack in ⭐ Pictures gets chalk
doodles drawn for the board, and the family can save their own drawings into a pack too (a snowman they drew
this year is in Winter next year), so a season's pictures, the board's and theirs, are all in one place.

**Goals:** about 12 new chalk doodles for each season (winter, spring, summer, fall), in the existing season
packs alongside their pictures; saving a drawing as a stamp can put it in any pack, where it shows with that
pack's pictures. **Non-goals:** a download service for new packs; new packs; changing the 1.3.0 Doodles pack.
**Anti-goals:** a doodle traced or copied from anyone's art (they're drawn in code, CC0); anything placed on the
board by itself; the family's drawings lost or scattered (each stamp is in exactly one place).

## Approaches (Josh picked A)

- **A. "Save to a pack" (picked):** the ★ Save as stamp card gets *Where it goes*: your stamps (as now) or any
  pack. In a pack, the family's own come first, marked "Yours". One new field on a saved stamp.
- *B. Seasons only:* the same, with only ❄️ 🌷 ☀️ 🍂 to pick; a turkey can't go in Thanksgiving.
- *C. A separate "Our seasons" library:* more to build, and a season's pictures split in two places.

Josh also picked: the doodles go **into the existing season packs** with the pictures already there (not new
packs), "so they are together and have options".

## How (decided)

- **The doodles** are drawn by `clipart/doodles.py` as the 1.3.0 ones are (wobbly line gone over twice, soft
  fill; `dd-` names, Iconify JSON in `clipart/doodles.json`, tags with the season's words), and listed in
  `clipart/packs.json`: each season pack's `pictures` gets its doodles **first**, and its `cover` one doodle.
  The Doodles pack is unchanged. The proposed sets (the builder may swap one that doesn't draw well):
  - **Winter** (pack `winter`): snowman, three snowflakes, mittens, knit hat, scarf, mug of cocoa, sled,
    icicles (to hang along a day's top), snowy pine, New Year's party hat, fireworks, clock at midnight.
  - **Spring** (`spring`): rain cloud, umbrella, rainbow, butterfly, bird, nest with eggs, sprout, Easter egg,
    kite, watering can, ladybug, puddle boots.
  - **Summer** (`summer`): beach ball, sunglasses, ice cream cone, watermelon slice, sandcastle, wave, sailboat,
    popsicle, flip-flops, firefly jar, sun hat, lemonade.
  - **Fall** (`fall`): pumpkin, acorn, pile of leaves, apple, crow, school bus, pencil, jack-o'-lantern,
    turkey, pie, mug of cider, scarecrow hat.
- **The family's own:** the stamps table gets a `pack` column (text, null: your stamps). `POST /api/stamps`
  takes an optional `pack` (an id in `packs.json`; anything else is refused). `GET /api/stamps` returns it. The
  ★ Save as stamp card gets *Where it goes*: **Your designs** (default) and the packs by name, this month's
  first. A pack's view shows its stamps first, marked "Yours", each with the ✕ to delete as stamps have now;
  then the board's pictures. **Your designs** (under Favorites, where stamps show today) shows only those with no
  pack. Placing one works as a stamp does now.
- **Builder's calls:** one of each season pack's 4 cover pictures becomes a doodle; a stamp whose pack is no
  longer in `packs.json` shows in Your designs (never hidden); the packs page's cards (count, cover) stay the
  board's pictures only; no "move to a pack" for stamps saved before (only when saving); any pack can be picked,
  Doodles too (a stamp row, `packs.json` unchanged); fall's turkey, pie and jack-o'-lantern stay though
  Thanksgiving and Halloween have their own.
- **Who:** the same as saving a stamp today (the ranks don't change).
- **Words:** English and Spanish; the user guide's ⭐ Pictures part; CHANGELOG.

## Left to the builder

How each doodle is drawn (in the 1.3.0 style); the "Yours" mark's look; whether the pack list in the save card
is a select or chips; the thumbnails' order within "Yours" (newest first is fine).
