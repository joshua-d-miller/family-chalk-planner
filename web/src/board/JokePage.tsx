/*
===============================================================================
 Family Chalk Planner | Screens | Board | JokePage.tsx
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-23
 Updated:   2026-12-23

 Purpose:
     😄 The Notes column's joke or question of the day (shared/jokes.ts),
     in the board's language: a joke with its answer under it, or a
     question for the family. Loaded only when a screen shows it.

 Used by:
     web/src/board/Notes.tsx
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.7.0     2026-12-23   joshua    New file.
                        claude
===============================================================================
*/

import { language } from '../../../shared/i18n.ts';
import { ofTheDay } from '../../../shared/jokes.ts';
import { SectionHeading, useSectionNames } from '../lib/sectionNames.tsx';
import { useToday } from '../lib/today.ts';
import './joke.css';

export function JokePage() {
  const names = useSectionNames();
  const day = useToday().data?.today;
  if (!day) return null;
  const j = ofTheDay(day, language());
  return (
    <div className="npage joke">
      <SectionHeading k="joke" names={names} />
      {/* (already in the board's language: never through the dictionary) */}
      <p className="chalk jq" translate="no">
        {j.kind === 'question' && '❓ '}
        {j.text}
      </p>
      {j.answer && (
        <p className="chalk ja" translate="no">
          {j.answer}
        </p>
      )}
    </div>
  );
}
