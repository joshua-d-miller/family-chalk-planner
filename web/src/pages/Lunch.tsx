/*
===============================================================================
 Family Chalk Planner | Screens | Pages | Lunch.tsx
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-05
 Updated:   2026-12-23

 Purpose:
     🍎 School lunch: this month's menus, the ones this screen shows. A PDF
     menu as its picture (the whole page, as the school sent it); a
     Nutrislice menu as its days.

 Used by:
     web/src/App.tsx
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0    2026-12-05   joshua    New file.
                        claude

 1.7.0     2026-12-23   joshua    🎒 Packed lunches, beside the menus.
                        claude
===============================================================================
*/

import { useLunchDays, useShownMenus } from '../lib/lunch.ts';
import { PackedLunches } from './Packed.tsx';
import { useToday } from '../lib/today.ts';
import { RANK } from '../lib/who.ts';
import type { Who } from '../lib/who.ts';
import { locale } from '../../../shared/i18n.ts';
import { Page } from '../ui/Page.tsx';
import './lists.css';

export function Lunch({ who }: { who: Who | null }) {
  const menus = useShownMenus();
  const td = useToday().data;
  const ym = td?.ym || null;
  const days = useLunchDays(ym);
  // 🎒 a week of packed lunches can run into next month
  const nextYm = ym ? new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7), 1)).toISOString().slice(0, 7) : null;
  const nextDays = useLunchDays(nextYm);
  const can = (who?.rank || 0) >= RANK.family;
  const dayName = (ds: string) =>
    new Date(ds + 'T12:00:00').toLocaleDateString(locale() || 'en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric'
    });
  return (
    <Page id="lunch" title="School lunch" who={who}>
      {td && <PackedLunches today={td.today} can={can} menus={menus} menuDays={[...days, ...nextDays]} />}
      {!menus.length && (
        <div className="empty">
          {can ? 'No lunch menus yet — add one in ⚙️ Settings → 🍎 School lunch.' : 'No lunch menus yet.'}
        </div>
      )}
      {menus.map(m => {
        // this month's, or the newest one read
        const month = m.months.find(x => x.ym === ym) || m.months.find(x => x.picture);
        const own = days.filter(d => d.menu === m.id);
        return (
          <section key={m.id} className="section lunchmenu">
            <h3 style={{ color: m.color }} translate="no">
              {m.name}
            </h3>
            {month?.state === 'reading' && <div className="empty">Reading the menu…</div>}
            {month?.state === 'problem' && <div className="err">{month.problem}</div>}
            {m.kind === 'pdf' && month?.picture && month.ym !== ym && month.ym && (
              // not this month's: say which month it is
              <div className="empty">
                {new Date(month.ym + '-15T12:00:00Z').toLocaleDateString(locale() || 'en-US', {
                  month: 'long',
                  year: 'numeric',
                  timeZone: 'UTC'
                })}
              </div>
            )}
            {m.kind === 'pdf' && month?.picture ? (
              <img src={month.picture.replace(/^\//, '')} alt={`${m.name} lunch menu`} />
            ) : (
              own.map(d => (
                <div className="lrow" key={d.date}>
                  <span className="t">
                    <b>{dayName(d.date)}</b>{' '}
                    <span translate="no">{(d.entrees.length ? d.entrees : d.box).join(' · ')}</span>
                  </span>
                </div>
              ))
            )}
            {m.kind === 'nutrislice' && !own.length && <div className="empty">No lunch this month yet</div>}
          </section>
        );
      })}
    </Page>
  );
}
