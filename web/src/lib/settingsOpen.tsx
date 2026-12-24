/*
===============================================================================
 Family Chalk Planner | Screens | Lib | settingsOpen.tsx
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-24
 Updated:   2026-12-24

 Purpose:
     Opening Settings from anywhere: the card over the board on a wall or
     family screen (and a computer), else the Settings page. Kept apart
     from Settings itself (web/src/pages/Settings.tsx), so a wall
     downloads Settings only when someone opens it, not to start.

 Used by:
     web/src/ui/Shell.tsx, web/src/ui/Menu.tsx, web/src/board/Board.tsx,
     web/src/board/Notes.tsx, web/src/board/Strip.tsx,
     web/src/board/Alerts.tsx, web/src/board/editors/PhotosEditor.tsx
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.7.0     2026-12-24   joshua    New file.
                        claude
===============================================================================
*/

import { useEffect, useState } from 'react';
import { later } from './later.tsx';
import { navigate } from './nav.ts';
import type { Who } from './who.ts';
import type { SectionId } from '../pages/Settings.tsx';
import { useShell } from '../ui/Shell.tsx';

const OPEN = 'chalk:settings';
export const openSettings = (part?: SectionId) => dispatchEvent(new CustomEvent(OPEN, { detail: part || null }));
// Settings, or a part of it: the card where there's one (a wall or family screen, a computer), else the page
let barNow = 'none';
export const showSettings = (part?: SectionId) =>
  barNow === 'cork' ? openSettings(part) : navigate('settings' + (part ? '#' + part : ''));

const SettingsCard = later(() => import('../pages/Settings.tsx').then(m => m.SettingsCard));
// fetched ahead when the ☰ menu opens (the way in to Settings), so it opens without a wait
export const fetchSettings = () => SettingsCard.fetch();
export function SettingsHost({ who }: { who: Who | null }) {
  barNow = useShell().kind;
  const [open, setOpen] = useState<{ part: SectionId | null } | null>(null);
  useEffect(() => {
    const show = (e: Event) => setOpen({ part: (e as CustomEvent<SectionId | null>).detail });
    addEventListener(OPEN, show);
    return () => removeEventListener(OPEN, show);
  }, []);
  return open ? <SettingsCard who={who} part={open.part} onClose={() => setOpen(null)} /> : null;
}
