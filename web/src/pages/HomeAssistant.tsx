/*
===============================================================================
 Family Chalk Planner | Screens | Pages | HomeAssistant.tsx
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-05
 Updated:   2026-12-05

 Purpose:
     🏠 Home Assistant: one of the family's Home Assistant dashboards, the
     whole page, with Kiosk Mode's ?kiosk (Home Assistant's own menu
     hidden, with the add-on). With more than one dashboard, tabs switch
     between them, and this screen remembers the last one. The admin sets
     the address and the dashboards in ⚙️ Settings (shared/hapage.ts).

 Used by:
     web/src/App.tsx
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0    2026-12-05   joshua    New file.
                        claude
===============================================================================
*/

import { useState } from 'react';
import { haFrame } from '../../../shared/hapage.ts';
import { useHaPage } from '../lib/albums.ts';
import type { Who } from '../lib/who.ts';
import { Tabs } from '../ui/bits.tsx';
import { Page } from '../ui/Page.tsx';
import './homeassistant.css';

const KEY = 'chalkHaTab'; // this screen's last dashboard (its path)
const lastTab = () => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};

export function HomeAssistant({ who }: { who: Who | null }) {
  const page = useHaPage().data;
  const [tab, setTab] = useState(lastTab);
  const list = page?.dashboards || [];
  const shown = list.find(d => d.path === tab) || list[0];
  const pick = (path: string) => {
    setTab(path);
    try {
      localStorage.setItem(KEY, path);
    } catch {
      /* (private browsing: it just isn't remembered) */
    }
  };
  return (
    <Page
      id="home-assistant"
      title="Home Assistant"
      who={who}
      tools={
        list.length > 1 && shown ? (
          <Tabs label="Dashboards" value={shown.path} onChange={pick} options={list.map(d => [d.path, d.name])} />
        ) : undefined
      }
    >
      {page && !page.url && <div className="empty">An admin adds Home Assistant in ⚙️ Settings.</div>}
      {page?.url && shown && <iframe className="haframe" title={shown.name} src={haFrame(page, shown.path)} />}
    </Page>
  );
}
