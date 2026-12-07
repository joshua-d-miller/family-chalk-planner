# The month draws itself in (1.5.0, step 8)

Approved by Josh, 2026-12-06 ("Seems to match yes").

## Intent
A new month should feel like someone just chalked it up. The first time a screen is looked at in a new
month, the grid and the month's name write themselves on in chalk, then the month's events and art appear.
It's a small moment of delight on the 1st, the way the good-morning card is each morning.

## What it does
- **When:** a screen's first tap, or its wake from overnight, after the 1st begins, like the good-morning
  card. It never plays at midnight to an empty room: a screen that's on as the month turns waits for that tap
  or wake. Each screen once per month: it remembers the last month it drew in. (Josh, 2026-12-06: "Doesn't
  make sense for it to play at midnight really does it".)
- **The tap that starts it** opens nothing (as with the good-morning card). On a morning with both, the month
  draws in first, then the good-morning card shows.
- **How it looks**, about 3 seconds in all:
  - A see-through layer over the board traces the grid's lines in chalk: the line under the weekdays first,
    then the rows, then the columns, each stroke drawn along its length with a slight chalk wobble.
  - The month's name writes itself left to right, as if by hand.
  - The days' numbers, events and art fade in under the lines.
  - Then the layer goes and the real board is there, exactly as always. The animation never moves the real
    grid, so art placed against it stays where it was.
- **A tap skips it**, and that tap doesn't also open a day or an event.
- **Never:**
  - with the screen's "reduce motion" setting;
  - while someone is editing or drawing;
  - while the screen is dark or showing the slideshow (it waits for the wake);
  - on a week view or a page other than the month.
- **The switch:** each screen has one: ⚙️ Settings → This screen, and the admin console → 📺 Screens for a
  wall. A screen left at the default follows the board's default.
- **The board's default:** on for a new board, off for a board that updates to 1.5.0 (PLAN-1.5.0.md →
  Decisions; Josh may flip it). The board decides once, the first time 1.5.0 starts: it
  is a board that updated if it already has people signed up.

## Non-goals
- No sound, no confetti, no per-month styles.
- It isn't a screensaver: it never replays by itself.
- It doesn't draw the art itself in stroke by stroke: kids' stickers already do that.

## Anti-goals
- A wall that keeps animating, or animates while someone is using the board.
- Anything that shifts the real layout or the art on it.
- Extra work on a slow wall: one short animation a month, and none on a screen the board already treats as
  low-power (`boardFit.low`, my call).

## Approaches
- **A see-through layer that traces the lines (chosen):** an SVG of the grid's lines, drawn from the
  grid's real measurements, animated with stroke-dashoffset; the title revealed with a mask. The real board
  is untouched underneath, and the layer is simply removed at the end.
- **Animating the real grid's borders:** borders can't be drawn along their length, so it would mean
  rebuilding the grid's lines out of other elements, which risks the layout that art is placed against.
- **A canvas replay of chalk strokes:** heavier on a slow wall, and harder to match the board's styles and
  light boards.

## Left to the builder
- The exact timing within the ~3 seconds, the order of the columns, and the wobble.
- How the title's reveal looks for a typed title versus a hand-lettered one (both are revealed left to right).
- On a light board the lines are drawn in the board's own line colour.
