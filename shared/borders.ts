/*
===============================================================================
 Family Chalk Planner | Shared | borders.ts
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-23
 Updated:   2026-12-23

 Purpose:
     🖼 The ready-made borders (moved here from the border editor, so 🎀
     the board decorating itself puts up the same ones): a name, its
     pictures (repeated around the calendar), and the color its chalk
     drawings take.

 Used by:
     web/src/board/editors/BorderEditor.tsx, web/src/lib/decorate.ts
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.7.0     2026-12-23   joshua    New file.
                        claude
===============================================================================
*/

export const PRESETS: [string, string, string][] = [
  ['🎃 Halloween', 'jack-o-lantern gi-bat gi-mummy-head gi-vampire-dracula gi-witch-face ghost', '#F3A35E'],
  ['🦃 Thanksgiving', 'gi-pumpkin gi-corn turkey maple-leaf gi-acorn gi-wheat', '#F2D479'],
  ['🎄 Christmas', 'christmas-tree wrapped-gift gi-candy-canes snowman star santa-claus', '#A9D8A0'],
  ['✨ Twinkling lights', 'cp-bulb-red cp-bulb-gold cp-bulb-green cp-bulb-blue cp-bulb-pink cp-bulb-purple', '#F2D479'],
  ['🎀 Holly & bows', 'cp-holly cp-ornament-red cp-bow cp-ornament-gold cp-candy-cane cp-present', '#F6B3CB'],
  ['❄️ Winter', 'snowflake gi-snowflake-2 snowman gi-winter-hat', '#EDEAE0'],
  ['💕 Valentine’s', 'red-heart gi-hearts pink-heart love-letter', '#F6B3CB'],
  ['☘️ St. Patrick’s', 'shamrock four-leaf-clover rainbow gi-clover', '#A9D8A0'],
  ['🐣 Easter', 'rabbit-face egg gi-easter-egg tulip hatching-chick', '#F6B3CB'],
  ['🌷 Spring', 'tulip cherry-blossom butterfly gi-daisy', '#EDEAE0'],
  ['🎆 Fireworks', 'fireworks gi-firework-rocket sparkles star', '#F2D479'],
  ['☀️ Summer', 'sun watermelon gi-palm-tree beach-with-umbrella', '#F2D479'],
  ['🎂 Birthday', 'birthday-cake balloon party-popper wrapped-gift', '#F6B3CB'],
  ['🎒 Back to school', 'school-bus books pencil backpack red-apple', '#EDEAE0']
];
