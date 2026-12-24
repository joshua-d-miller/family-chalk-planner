/*
===============================================================================
 Family Chalk Planner | Screens | Pages | Settings.tsx
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Colby Way, Jon Schiavi, Claude
 Created:   2026-11-07
 Updated:   2026-12-23

 Purpose:
     ⚙️ Settings on the board. Admins also get the calendar (Google
     sign-in and which calendars) and trash day; the rest of the board's
     settings are in the admin console. Everyone signed in: holidays,
     birthdays, the photos and the overnight slideshow, the Notes
     column and 🏷️ Section names. Every screen with a menu (a family
     screen too): 🗓️ Week and 🖥️ This screen.

     A card over the board, its parts down the side, on a wall or family
     screen and a computer (openSettings, shown by the Shell's
     <SettingsHost />); a page on a phone or tablet, and at /settings.

 Used by:
     web/src/App.tsx
     web/src/ui/Shell.tsx
     web/src/ui/Menu.tsx
     web/src/board/Board.tsx
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 0.13.0    2026-11-07   joshua    Settings (new screen), and an emoji font
                        colby     Chrome-based tablets can show.
                        claude
                                  The new screens take over: /, /edit and
                                  /chores are the React board; the old one
                                  stays at /classic.

 0.16.0    2026-11-11   joshua    Birthdays: a cake, and counting down to every
                        claude    one.

 1.1.0    2026-11-17   joshua    This screen: 🎨 Look of cards and menus.
                        claude
                                  This screen: sleeps or days; Photos: the
                                  next countdown on the slideshow.
                                  What Apple or Google say about the calendar.

 1.2.0    2026-11-21   joshua    A card over the board on a wall or family
                        claude    screen (and a computer), the parts down its
                        colby     side; still a page on a phone or tablet.
                                  🗓️ Week: where it starts. This screen: its
                                  menu (from the ☰ menu) and its look, and
                                  hide the − / + / Fit buttons (from Colby
                                  Way's board). Switches for the checkboxes,
                                  sliders for the slideshow's timing and
                                  brightness. This screen: fill the screen,
                                  and the wooden frame; a low-power screen.
                                  Its language. A family screen gets
                                  the board's parts too.

 1.2.1    2026-11-22   joshua    Notes column: this screen's or every
                        claude    screen's, on the month and the week.

 1.2.4    2026-11-22   joshua    Notes column on the week: a note that
                        claude    Split View leaves out what's under it.

 1.2.7    2026-11-23   joshua    The photos read safely when the board's
                        claude    answer didn't come through whole.

 1.3.0    2026-11-26   joshua    This screen: the month arrows, always there
                        claude    or fading; what it does overnight. The
                                  overnight hours on chosen days, and more
                                  than one time, in 🌙 Overnight hours of
                                  their own. How soon a page swiped to goes
                                  back to the calendar.

 1.3.0    2026-11-28   joshua    Which album shows beside the month's name,
                        claude    in the slideshow, a month and a time.

 1.4.0     2026-11-28   joshua    Birthdays: big days.
                        claude

 1.4.0     2026-11-30   joshua    This screen: the quick buttons beside the ☰.
                        colby
                        claude

 1.5.0    2026-12-05   joshua    The board's language by its name from the list.
                        claude    🍎 School lunch: the menus, and which ones
                                  this screen (or every screen) shows.
                                  🏠 Home Assistant (admins): the address and
                                  the dashboards.

                                  🚶 When nobody's around, on a family screen.

                                  This screen: ✍️ the month draws itself in
                                  (on, off, or the board's usual).

 1.6.0    2026-12-13   jon       🗓️ Week: the spaces under the week arranged
                        joshua    on a grid (dragged, or moved and resized
                        claude    with buttons), and what a list too long for
                                  its space does. 🏷️ Section names: what this
                                  family calls each part of the board.
                                  ✍️ Writing in the days: where a bare number's
                                  morning starts.
                                  Section names shows its boxes once the
                                  names have come (typing sooner emptied the
                                  others).

 1.6.0    2026-12-15   joshua    This screen: ▤ Minimal's layout and look.
                        claude

 1.7.0     2026-12-23   joshua    🙋 I'm…: who a signed-in person is.
                        claude

 1.7.0     2026-12-23   joshua    "Just the month" in This screen.
                        claude
===============================================================================
*/

import { useTaking } from '../board/Taking.tsx';
import { NOTES_PAGES, boardCol, setMyCol, useMyCols } from '../lib/notesCol.ts';
import type { BoardNotes, Col, NotesView } from '../lib/notesCol.ts';
import { useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react';
import { post } from '../lib/api.ts';
import { useLive } from '../lib/live.ts';
import { navigate } from '../lib/nav.ts';
import { setSpeaksHere, speaksHere } from '../lib/timers.ts';
import { DAY_NAMES } from '../lib/today.ts';
import { RANK, useWho } from '../lib/who.ts';
import type { Who } from '../lib/who.ts';
import { Btn, Field, Pick, Segs } from '../ui/bits.tsx';
import { MONTHS } from '../board/Month.tsx';
import { locale } from '../../../shared/i18n.ts';
import { LookFields } from '../ui/LookCard.tsx';
import { CloseX } from '../ui/Sheet.tsx';
import { useShell } from '../ui/Shell.tsx';
import { DOCK_BTNS, DOCK_MAX, MENU_STYLES, QUICK_MAX, setMenuPref, useMenuPref } from '../lib/menuStyle.ts';
import { setSleeps, useSleeps } from '../lib/countdowns.ts';
import {
  CELLS_MAX,
  CELL_MIN_H,
  CELL_MIN_W,
  COLS,
  ROWS,
  SPACE_KEYS,
  setWeekFrom,
  setWeekView,
  useWeekFrom,
  useWeekView,
  weekCells
} from '../lib/weekFrom.ts';
import type { Cell, WeekView } from '../lib/weekFrom.ts';
import { NAME_MAX, sectionLabels, setSectionNames, useSectionNames } from '../lib/sectionNames.tsx';
import type { SectionNames } from '../lib/sectionNames.tsx';
import { SECTIONS as ALL_SECTIONS, cleanCells, sectionName } from '../../../shared/spaces.ts';
import { setHideZoom, useHideZoom } from '../lib/zoomControls.ts';
import { arrowsDefault, setArrows, useMyArrows } from '../lib/arrows.ts';
import { setMonthIn, useMonthIn } from '../lib/monthDrawsIn.ts';
import { IDLE_AFTER, setIdleOff, useIdleOff, type IdleOff } from '../lib/idleOff.ts';
import { BACK_AFTER, setBackAfter, useBackAfter } from '../lib/swipePages.ts';
import { OFF_MODES, setOffHours, useOffHours } from '../lib/offHours.ts';
import { setBoardFit, useBoardFit } from '../lib/boardFit.ts';
import { setMinimal, useMinimalPref } from '../lib/minimal.ts';
import { LANGUAGES, setLanguage, useLanguage } from '../lib/lang.ts';
import { languageName } from '../../../shared/languages.ts';
import type { Lang } from '../lib/lang.ts';
import { Page } from '../ui/Page.tsx';
import { LUNCH_COLORS, setMyLunchShow, useLunch, useMyLunchShow, useShownMenus } from '../lib/lunch.ts';
import type { Lunch, LunchMenu } from '../lib/lunch.ts';
import { useHaPage } from '../lib/albums.ts';
import { MAX_DASHBOARDS } from '../../../shared/hapage.ts';
import type { HaDashboard, HaPage } from '../../../shared/hapage.ts';

import type { ChoresView } from '../../../shared/chores.ts';
import { colorName } from '../ui/Colors.tsx';
import './settings.css';

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ------------------------ //
// | The parts of Settings | //
// ------------------------ //
// Each part, and who sees it: the calendar and trash day only the admin;   //
// the board's parts, 🗓️ Week and 🖥️ This screen every screen with a menu   //
// (a family screen too).                                                    //
export type SectionId =
  | 'calendar'
  | 'holidays'
  | 'birthdays'
  | 'lunch'
  | 'ha'
  | 'photos'
  | 'hours'
  | 'trash'
  | 'notes'
  | 'week'
  | 'names'
  | 'writing'
  | 'screen'
  | 'me';
interface Section {
  id: SectionId;
  icon: string;
  title: string;
  show: (who: Who | null) => boolean;
  El: () => ReactNode;
}
const isAdmin = (who: Who | null) => who?.user?.role === 'admin' && !!who.admin;
// (the board's parts: a family screen too, since everything but drawing is a family screen's)
const editor = (who: Who | null) => (who?.rank || 0) >= RANK.family;
const screen = (who: Who | null) => (who?.rank || 0) >= RANK.family;
export const SECTIONS: Section[] = [
  { id: 'calendar', icon: '📅', title: 'Calendar', show: isAdmin, El: () => <Calendar /> },
  { id: 'holidays', icon: '🎉', title: 'Holidays', show: editor, El: () => <Holidays /> },
  { id: 'birthdays', icon: '🎂', title: 'Birthdays', show: editor, El: () => <Birthdays /> },
  { id: 'lunch', icon: '🍎', title: 'School lunch', show: editor, El: () => <SchoolLunch /> },
  { id: 'ha', icon: '🏠', title: 'Home Assistant', show: isAdmin, El: () => <HomeAssistantCard /> },
  { id: 'photos', icon: '📷', title: 'Photos', show: editor, El: () => <Photos /> },
  { id: 'hours', icon: '🌙', title: 'Overnight hours', show: editor, El: () => <Photos part="hours" /> },
  { id: 'trash', icon: '🗑️', title: 'Trash', show: isAdmin, El: () => <Trash /> },
  { id: 'notes', icon: '🗒️', title: 'Notes column', show: editor, El: () => <RightColumn /> },
  { id: 'week', icon: '🗓️', title: 'Week', show: screen, El: () => <WeekPart /> },
  { id: 'names', icon: '🏷️', title: 'Section names', show: editor, El: () => <SectionNamesPart /> },
  { id: 'writing', icon: '✍️', title: 'Writing in the days', show: editor, El: () => <WritingPart /> },
  { id: 'screen', icon: '🖥️', title: 'This screen', show: screen, El: () => <ThisScreen /> },
  { id: 'me', icon: '🙋', title: 'I’m…', show: who => !!who?.user, El: () => <WhoIAm /> }
];
// an admin signed in on the board, but not in the admin console: the calendar and trash day wait for that
function AdminNote({ who }: { who: Who | null }) {
  if (!(who?.user?.role === 'admin' && !who.admin)) return null;
  return (
    <p className="dim">
      The calendar and trash day need the admin console’s sign-in: <a href="admin">sign in there</a>, then come back.
    </p>
  );
}
// 🙋 who a signed-in person is on the family list, once: their rundown, and "I'll take it" (server/taking.ts)
function WhoIAm() {
  const t = useTaking();
  const [err, setErr] = useState('');
  return (
    <Card title="🙋 I’m…" id="setMe">
      <p className="dim">
        Who you are on the family list: your 📋 rundown is yours, and 🙋 I’ll take it gives an event to you.
      </p>
      <Pick
        label="I’m"
        value={t.me || ''}
        onChange={async e => {
          setErr('');
          try {
            await post('api/account/me', { person: e.target.value });
            t.reload();
          } catch (x) {
            setErr((x as Error).message);
          }
        }}
      >
        <option value="">(not picked)</option>
        {t.people
          .filter(p => !p.kid)
          .map(p => (
            <option key={p.id} value={p.id} translate="no">
              {p.name}
            </option>
          ))}
      </Pick>
      {!t.people.length && <p className="dim">Add the family in 🧹 Chores → ✎ Change the list first.</p>}
      <div className="err">{err}</div>
    </Card>
  );
}
function About() {
  return (
    <p className="dim small about">
      Family Chalk Planner {document.querySelector<HTMLMetaElement>('meta[name=app-version]')?.content} · free software
      under the AGPL-3.0 · <a href="https://github.com/joshua-d-miller/family-chalk-planner">source code</a>
    </p>
  );
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// --------------------- //
// | The settings page | //
// --------------------- //
// On a phone or tablet (and at /settings): every part this screen may      //
// change, one under the other.                                             //
export function Settings({ who }: { who: Who | null }) {
  return (
    <Page id="settings" title="Settings" who={who}>
      <AdminNote who={who} />
      {SECTIONS.filter(x => x.show(who)).map(x => (
        <x.El key={x.id} />
      ))}
      <About />
    </Page>
  );
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ---------------------- //
// | Settings, as a card | //
// ---------------------- //
// On a wall or family screen (and a computer): over the board like every   //
// other card, with a ✕, so closing it puts you back where you were. The    //
// parts down the side; the one picked on the right.                        //
const OPEN = 'chalk:settings';
export const openSettings = (part?: SectionId) => dispatchEvent(new CustomEvent(OPEN, { detail: part || null }));
// Settings, or a part of it: the card where there's one (a wall or family screen, a computer), else the page
let barNow = 'none';
export const showSettings = (part?: SectionId) =>
  barNow === 'cork' ? openSettings(part) : navigate('settings' + (part ? '#' + part : ''));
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
function SettingsCard({ who, part, onClose }: { who: Who | null; part: SectionId | null; onClose: () => void }) {
  const list = SECTIONS.filter(x => x.show(who));
  const [cur, setCur] = useState<SectionId | undefined>(part && list.some(x => x.id === part) ? part : list[0]?.id);
  const down = useRef(false);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === 'Escape' && close.current();
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, []);
  const shown = list.find(x => x.id === cur);
  return (
    <div
      className="scrim"
      onPointerDown={e => (down.current = e.target === e.currentTarget)}
      onClick={e => {
        if (down.current && e.target === e.currentTarget) onClose();
        down.current = false;
      }}
    >
      <div className="sheet setpop" role="dialog" aria-modal="true" aria-label="Settings" id="settingsCard">
        <div className="shead">
          <h3>Settings</h3>
          <CloseX onClose={onClose} />
        </div>
        <div className="setbody">
          <div className="setrail" role="tablist" aria-label="Parts of Settings" aria-orientation="vertical">
            {list.map(x => (
              <button
                key={x.id}
                type="button"
                role="tab"
                id={'setTab-' + x.id}
                aria-selected={x.id === cur}
                className={x.id === cur ? 'on' : undefined}
                onClick={() => setCur(x.id)}
              >
                <span className="ic" aria-hidden="true">
                  {x.icon}
                </span>{' '}
                {x.title}
              </button>
            ))}
          </div>
          <div className="setpane" role="tabpanel" aria-labelledby={cur && 'setTab-' + cur}>
            {cur === list[0]?.id && <AdminNote who={who} />}
            {shown && <shown.El key={shown.id} />}
          </div>
        </div>
        <About />
      </div>
    </div>
  );
}

function Card({ title, children, id }: { title: string; children: React.ReactNode; id?: string }) {
  return (
    <section className="section scard" id={id}>
      <h3>{title}</h3>
      {children}
    </section>
  );
}
const useSaved = () => {
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const run = async <T,>(p: Promise<T>, ok = 'Saved ✓') => {
    setErr('');
    setMsg('');
    try {
      const r = await p;
      setMsg(ok);
      setTimeout(() => setMsg(''), 2500);
      return r;
    } catch (e) {
      setErr((e as Error).message);
      return null;
    }
  };
  const line = (
    <div className="saved">
      <span className="ok">{msg}</span>
      <span className="err">{err}</span>
    </div>
  );
  return { run, line };
};

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ---------------- //
// | The calendar | //
// ---------------- //
// Google sign-in and which calendars (several, from Colby Way's board).     //
interface GCal {
  id: string;
  name: string;
  color: string | null;
  readOnly: boolean;
  primary?: boolean;
}
interface Status {
  provider: 'google' | 'caldav';
  configured: boolean;
  connected?: boolean;
  calendar: string | null;
  calendarId?: string | null;
  calendars?: GCal[];
  problem?: string | null;
  problems?: Record<string, string>;
  outage?: string | null; // Apple's or Google's status page
  paste?: boolean;
}
function Calendar() {
  const st = useLive<Status>('api/calendar/status', ['calendar']);
  const s = st.data;
  const [paste, setPaste] = useState('');
  const [list, setList] = useState<GCal[] | null>(null);
  const [picked, setPicked] = useState<Map<string, GCal>>(new Map());
  const [main, setMain] = useState<string>('');
  const sv = useSaved();
  if (!s) return null;
  if (s.provider !== 'google')
    return (
      <Card title="Calendar">
        <p>
          {s.configured ? `Showing “${s.calendar}”.` : 'No calendar yet.'} Change it in the{' '}
          <a href="admin">admin console</a> (⚙️ Board → Calendar).
        </p>
        {Object.entries(s.problems || {}).map(([k, v]) => (
          <p className="err" key={k}>
            {k}: {v}
          </p>
        ))}
        {s.outage && <p className="err">{s.outage}. It isn’t something you can fix: it comes back by itself.</p>}
      </Card>
    );
  const start = async () => {
    const r = await sv.run(post<{ url: string }>('api/google/start'), '');
    if (r) window.open(r.url, '_blank', 'noopener');
  };
  const listCalendars = async () => {
    const r = await sv.run(post<GCal[]>('api/google/calendars'), '');
    if (!r) return;
    setList(r);
    const shown = new Map((s.calendars || []).map(c => [c.id, c]));
    setPicked(new Map(r.filter(c => shown.has(c.id)).map(c => [c.id, { ...c, color: shown.get(c.id)!.color }])));
    setMain(s.calendarId || '');
  };
  const savePicked = async () => {
    const cals = [...picked.values()];
    if (!cals.length) return;
    await sv.run(post('api/google/calendar', { calendars: cals, calendarId: main || cals.find(c => !c.readOnly)?.id }));
    setList(null);
    st.reload();
  };
  return (
    <Card title="Calendar">
      {!s.configured && (
        <p>Google isn’t set up on the server yet: admin console → ⚙️ Board → Calendar (client ID and secret).</p>
      )}
      {s.configured && !s.connected && (
        <ol className="steps">
          <li>
            <Btn onClick={start}>Sign in with Google</Btn> Choose the account with the family calendar and allow access.
          </li>
          {s.paste && (
            <li>
              Google then opens a page that <b>won’t load</b>. That’s expected: copy the whole address from its address
              bar and paste it here.
              <div className="row">
                <Field
                  label="The address"
                  value={paste}
                  onChange={e => setPaste(e.target.value)}
                  placeholder="http://localhost/?state=…"
                />
                <Btn
                  className="fixed"
                  kind="go"
                  onClick={() =>
                    sv.run(post('api/google/finish', { pasted: paste }), 'Connected ✓').then(() => st.reload())
                  }
                >
                  Connect
                </Btn>
              </div>
            </li>
          )}
          {s.problem && <li className="err">{s.problem}</li>}
          {s.outage && <li className="err">{s.outage}. It isn’t something you can fix: it comes back by itself.</li>}
        </ol>
      )}
      {s.connected && !list && (
        <>
          <ul className="cals">
            {(s.calendars || []).map(c => (
              <li key={c.id}>
                <span
                  className="dot"
                  style={{ background: c.id === s.calendarId ? 'var(--chalk)' : c.color || 'var(--chalk)' }}
                />
                {c.name}
                {c.id === s.calendarId && <small> · new events go here</small>}
                {c.readOnly && <small> · read-only</small>}
                {s.problems?.[c.name] && <small className="err"> · {s.problems[c.name]}</small>}
              </li>
            ))}
            {!s.calendars?.length && <li className="dim">No calendar picked yet.</li>}
          </ul>
          <div className="segs">
            <Btn onClick={listCalendars}>Choose calendars</Btn>
            <Btn
              kind="warn"
              onClick={() =>
                confirm('Disconnect Google? The board stops showing its events until it’s connected again.') &&
                sv.run(post('api/google/disconnect')).then(() => st.reload())
              }
            >
              Disconnect Google
            </Btn>
          </div>
        </>
      )}
      {list && (
        <>
          <p className="dim small">
            Tick the calendars to show (up to 12). Read-only ones (school, holidays) show, but can’t be changed here.
          </p>
          <ul className="cals pick">
            {list.map(c => {
              const on = picked.has(c.id);
              return (
                <li key={c.id}>
                  <label className="check">
                    <input
                      type="checkbox"
                      checked={on}
                      onChange={() => {
                        const m = new Map(picked);
                        if (on) m.delete(c.id);
                        else m.set(c.id, c);
                        setPicked(m);
                      }}
                    />
                    <span className="t">
                      {c.name}
                      {c.readOnly && <span className="meta">read-only</span>}
                    </span>
                  </label>
                  {on && (
                    <input
                      type="color"
                      aria-label={`Color for ${c.name}`}
                      value={picked.get(c.id)!.color || '#9cc9e6'}
                      onChange={e =>
                        setPicked(new Map(picked).set(c.id, { ...picked.get(c.id)!, color: e.target.value }))
                      }
                    />
                  )}
                </li>
              );
            })}
          </ul>
          {[...picked.values()].filter(c => !c.readOnly).length > 1 && (
            <Pick label="New events go in" value={main} onChange={e => setMain(e.target.value)}>
              {[...picked.values()]
                .filter(c => !c.readOnly)
                .map(c => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
            </Pick>
          )}
          <div className="segs">
            <Btn onClick={() => setList(null)}>Cancel</Btn>
            <Btn kind="go" disabled={!picked.size} onClick={savePicked}>
              Show these
            </Btn>
          </div>
        </>
      )}
      {sv.line}
    </Card>
  );
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ------------ //
// | Holidays | //
// ------------ //
// Any can be hidden.                                                        //
function Holidays() {
  const h = useLive<{ country: string; holidays: { title: string; icon: string; date: string; off: boolean }[] }>(
    'api/holidays',
    ['calendar']
  );
  const sv = useSaved();
  if (!h.data || h.data.country === 'none') return null;
  const toggle = (title: string) => {
    const off = h.data!.holidays.filter(x => (x.title === title ? !x.off : x.off)).map(x => x.title);
    h.set({ ...h.data!, holidays: h.data!.holidays.map(x => (x.title === title ? { ...x, off: !x.off } : x)) });
    sv.run(post('api/holidays', { off }));
  };
  return (
    <Card title="Holidays" id="holidays">
      <p className="dim small">Tap one to hide it from the board, or to bring it back.</p>
      <div className="segs hols">
        {h.data.holidays.map(x => (
          <button
            key={x.title}
            type="button"
            className={'seg' + (x.off ? '' : ' on')}
            aria-pressed={!x.off}
            onClick={() => toggle(x.title)}
          >
            <span className="emoji">{x.icon}</span> {x.title}
          </button>
        ))}
      </div>
      {sv.line}
    </Card>
  );
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ------------------ //
// | Home Assistant | //
// ------------------ //
// 🏠 The page's Home Assistant address and dashboards (admins: the address //
// is the one other site the board's pages may show).                      //
function HomeAssistantCard() {
  const live = useHaPage();
  const [draft, setDraft] = useState<HaPage | null>(null);
  const sv = useSaved();
  if (!live.data) return null;
  const page = draft || live.data;
  const list = page.dashboards.length ? page.dashboards : [{ name: '', path: '' }];
  const set = (patch: Partial<HaPage>) => setDraft({ ...page, dashboards: list, ...patch });
  const setDash = (i: number, patch: Partial<HaDashboard>) =>
    set({ dashboards: list.map((d, k) => (k === i ? { ...d, ...patch } : d)) });
  // an https board can't show an http Home Assistant (the browser blocks it)
  const mixed = location.protocol === 'https:' && /^\s*http:/i.test(page.url);
  async function save() {
    const r = await sv.run(post<HaPage>('api/hapage', { ...page, dashboards: list }));
    if (!r) return;
    live.set(r);
    setDraft(null);
  }
  return (
    <Card title="Home Assistant" id="ha">
      <p className="dim small">
        A 🏠 Home Assistant page to pin and swipe to, showing your dashboards. Home Assistant needs a line in its
        settings first: see the{' '}
        <a href="https://github.com/joshua-d-miller/family-chalk-planner/blob/main/docs/user-guide.md#-home-assistant">
          user guide
        </a>
        .
      </p>
      <Field
        label="Home Assistant’s address"
        value={page.url}
        placeholder="http://homeassistant.local:8123"
        onChange={e => set({ url: e.target.value })}
      />
      {mixed && (
        <p className="err small">This board is on https, so it can only show a Home Assistant that’s on https too.</p>
      )}
      {list.map((d, i) => (
        <div className="haedit" key={i}>
          <Field
            label="Dashboard"
            value={d.name}
            maxLength={40}
            placeholder="House"
            onChange={e => setDash(i, { name: e.target.value })}
          />
          <Field
            label="Its path"
            value={d.path}
            placeholder="/home/overview"
            onChange={e => setDash(i, { path: e.target.value })}
          />
          {list.length > 1 && (
            <Btn kind="warn" onClick={() => set({ dashboards: list.filter((_, k) => k !== i) })}>
              Remove
            </Btn>
          )}
        </div>
      ))}
      <div className="actions">
        {list.length < MAX_DASHBOARDS && (
          <Btn onClick={() => set({ dashboards: [...list, { name: '', path: '' }] })}>+ Add a dashboard</Btn>
        )}
        {draft && (
          <>
            <Btn onClick={() => setDraft(null)}>Cancel</Btn>
            <Btn kind="go" onClick={() => void save()}>
              Save
            </Btn>
          </>
        )}
      </div>
      {sv.line}
    </Card>
  );
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ---------------- //
// | School lunch | //
// ---------------- //
// Each school's menu: a Google Drive PDF (pasted each month) or a          //
// Nutrislice menu, whose it is and its color; then which menus this       //
// screen (or every screen) shows. A PDF link is read once it's saved.     //
type LunchDraft = Pick<LunchMenu, 'name' | 'color' | 'people' | 'kind'> & { id?: string; link: string };
const MONTH_OF = (ym: string) =>
  new Date(ym + '-15T12:00:00Z').toLocaleDateString(locale() || 'en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC'
  });
function lunchState(m: LunchMenu | undefined) {
  const x = m?.months[0];
  if (!x) return '';
  if (x.state === 'reading') return 'Reading the menu…';
  if (x.state === 'problem') return '⚠️ ' + x.problem;
  return '✓ ' + MONTH_OF(x.ym);
}
function SchoolLunch() {
  const live = useLunch();
  const people = useLive<ChoresView>('api/chores', ['chores']).data?.people || [];
  const mine = useMyLunchShow();
  const here = useShownMenus();
  // adding and changing menus, and every screen's choice: someone signed in (a family screen picks its own)
  const can = (useWho().data?.rank || 0) >= RANK.editor;
  const [scope, setScope] = useState<'screen' | 'board'>('screen');
  const [drafts, setDrafts] = useState<LunchDraft[] | null>(null);
  const sv = useSaved();
  const data = live.data;
  if (!data) return null;
  const list: LunchDraft[] =
    drafts ||
    data.menus.map(m => ({
      id: m.id,
      name: m.name,
      color: m.color,
      people: m.people,
      kind: m.kind,
      link: m.link || ''
    }));
  const set = (i: number, patch: Partial<LunchDraft>) =>
    setDrafts(list.map((d, k) => (k === i ? { ...d, ...patch } : d)));
  const read = (id: string, link: string) => sv.run(post('api/lunch/pdf', { id, link }), 'Reading the menu…');
  async function save() {
    const r = await sv.run(
      post<Lunch>('api/lunch', { menus: list.map(d => ({ ...d, link: d.kind === 'nutrislice' ? d.link : undefined })) })
    );
    if (!r) return;
    live.set(r);
    setDrafts(null);
    // a PDF link pasted (or changed): read it
    for (const [i, d] of list.entries()) {
      const old = data!.menus.find(x => x.id === d.id);
      if (d.kind === 'pdf' && d.link.trim() && d.link.trim() !== (old?.kind === 'pdf' ? old.link || '' : ''))
        await read(r.menus[i].id, d.link.trim());
    }
  }
  // which menus show: this screen's own pick, or every screen's (all of them until some are picked)
  const all = data.menus.map(m => m.id);
  const picked = scope === 'board' ? data.show || all : here.map(m => m.id);
  const choose = (id: string) => {
    const next = picked.includes(id) ? picked.filter(x => x !== id) : [...picked, id];
    if (scope === 'board') {
      live.set({ ...data, show: next });
      sv.run(post('api/lunch', { show: next }));
    } else sv.run(setMyLunchShow(next));
  };
  return (
    <Card title="School lunch" id="lunch">
      {!can && <p className="dim small">Someone signed in adds the schools’ menus here.</p>}
      {can && (
        <>
          <p className="dim small">
            Each school’s lunch on its days. A PDF menu: share it in Google Drive with “Anyone with the link” and paste
            its link here each month. A Nutrislice menu: its address, read by itself every week.
          </p>
          {list.map((d, i) => {
            const m = data.menus.find(x => x.id === d.id);
            return (
              <div className="lunchedit" key={d.id || 'new' + i}>
                <Field
                  label="School"
                  value={d.name}
                  maxLength={40}
                  placeholder="Lincoln Elementary"
                  onChange={e => set(i, { name: e.target.value })}
                />
                <Segs
                  label="Kind of menu"
                  value={d.kind}
                  options={[
                    ['pdf', '📄 Google Drive PDF'],
                    ['nutrislice', '🥗 Nutrislice']
                  ]}
                  onChange={kind => set(i, { kind })}
                />
                <Field
                  label={d.kind === 'pdf' ? 'This month’s PDF (a Google Drive link)' : 'The menu’s address'}
                  value={d.link}
                  placeholder={
                    d.kind === 'pdf'
                      ? 'https://drive.google.com/file/d/…'
                      : 'https://yourdistrict.nutrislice.com/menu/school/lunch'
                  }
                  onChange={e => set(i, { link: e.target.value })}
                />
                <div className="segs" role="group" aria-label="Whose school">
                  {people.map(p => (
                    <button
                      key={p.id}
                      type="button"
                      className={'seg' + (d.people.includes(p.id) ? ' on' : '')}
                      aria-pressed={d.people.includes(p.id)}
                      onClick={() =>
                        set(i, {
                          people: d.people.includes(p.id) ? d.people.filter(x => x !== p.id) : [...d.people, p.id]
                        })
                      }
                    >
                      {p.name}
                    </button>
                  ))}
                </div>
                <div className="swatches" role="radiogroup" aria-label="Its color">
                  {LUNCH_COLORS.map(c => (
                    <button
                      key={c}
                      type="button"
                      role="radio"
                      aria-checked={d.color === c}
                      aria-label={colorName(c)}
                      className={'sw' + (d.color === c ? ' on' : '')}
                      style={{ background: c }}
                      onClick={() => set(i, { color: c })}
                    />
                  ))}
                </div>
                <div className="lunchstate">
                  <span>{lunchState(m)}</span>
                  {m?.kind === 'pdf' && m.link && !drafts && <Btn onClick={() => read(m.id, m.link!)}>Read again</Btn>}
                  <Btn kind="warn" onClick={() => setDrafts(list.filter((_, k) => k !== i))}>
                    Remove
                  </Btn>
                </div>
              </div>
            );
          })}
          <div className="actions">
            {list.length < 8 && (
              <Btn
                onClick={() =>
                  setDrafts([
                    ...list,
                    {
                      name: '',
                      kind: 'pdf',
                      link: '',
                      people: [],
                      color: LUNCH_COLORS[list.length % LUNCH_COLORS.length]
                    }
                  ])
                }
              >
                + Add a menu
              </Btn>
            )}
            {drafts && (
              <>
                <Btn onClick={() => setDrafts(null)}>Cancel</Btn>
                <Btn kind="go" onClick={() => void save()}>
                  Save
                </Btn>
              </>
            )}
          </div>
        </>
      )}
      {data.menus.length > 0 && (
        <>
          <h4>The menus shown</h4>
          {can && (
            <Segs
              label="Whose choice"
              value={scope}
              options={[
                ['screen', '🖥️ This screen'],
                ['board', '🏠 Every screen']
              ]}
              onChange={setScope}
            />
          )}
          <div className="segs" role="group" aria-label="The menus shown">
            {data.menus.map(m => (
              <button
                key={m.id}
                type="button"
                className={'seg' + (picked.includes(m.id) ? ' on' : '')}
                aria-pressed={picked.includes(m.id)}
                onClick={() => choose(m.id)}
              >
                {m.name}
              </button>
            ))}
          </div>
          {scope === 'screen' && mine && (
            <Btn onClick={() => void sv.run(setMyLunchShow(null))}>Same as every screen</Btn>
          )}
        </>
      )}
      {sv.line}
    </Card>
  );
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ------------- //
// | Birthdays | //
// ------------- //
// A cake on birthdays, counting down to every one without starring it, and  //
// big-day mode                                                              //
type Bdays = { cake: boolean; countdown: boolean; bigday: boolean };
function Birthdays() {
  const b = useLive<Bdays>('api/birthdays', ['calendar']);
  const sv = useSaved();
  if (!b.data) return null;
  const set = (patch: Partial<Bdays>) => {
    b.set({ ...b.data!, ...patch });
    sv.run(post('api/birthdays', patch));
  };
  return (
    <Card title="Birthdays" id="birthdays">
      <label className="check">
        <input type="checkbox" checked={b.data.cake} onChange={e => set({ cake: e.target.checked })} />
        <span className="t">Put a 🎂 on birthdays (events with “birthday” or “bday” in their name)</span>
      </label>
      <label className="check">
        <input type="checkbox" checked={b.data.countdown} onChange={e => set({ countdown: e.target.checked })} />
        <span className="t">
          Count down to every birthday in Notes (otherwise only the ones starred ⭐ for a countdown)
        </span>
      </label>
      <label className="check">
        <input
          type="checkbox"
          id="bigdayOn"
          checked={b.data.bigday}
          onChange={e => set({ bigday: e.target.checked })}
        />
        <span className="t">
          Big days: on a birthday, or a day starred ⭐ for a countdown, the board gets a border, the name big in Notes
          and a little confetti
        </span>
      </label>
      {sv.line}
    </Card>
  );
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ---------- //
// | Photos | //
// ---------- //
// Beside the month name, and the overnight slideshow.                       //
interface PhotoCfg {
  frame: boolean;
  night: boolean;
  from: string;
  to: string;
  days?: number[]; // the overnight hours' days (none: every day)
  more?: { from: string; to: string; days: number[]; album?: string }[]; // up to 3 more windows
  // which album shows where (a more album's id; none: the board's own)
  album?: string; // the first overnight time's slideshow
  polaroids?: string;
  slides?: string;
  months?: Record<string, string>; // '1'…'12'
  every: number;
  dim: number;
  showEvents: boolean;
  showTemp: boolean;
  showReminders: boolean;
  sidePanel: boolean;
  showCountdown: boolean;
}
// the days a time applies to: every day unless some are picked; at least one stays on
function DayChips({ label, days, onChange }: { label: string; days?: number[]; onChange: (d: number[]) => void }) {
  const on = days || [0, 1, 2, 3, 4, 5, 6];
  return (
    <div className="segs days" role="group" aria-label={label}>
      {DAY_NAMES.map((n, i) => (
        <button
          key={n}
          type="button"
          aria-pressed={on.includes(i)}
          aria-label={n}
          className={'seg' + (on.includes(i) ? ' on' : '')}
          onClick={() => {
            const next = on.includes(i) ? on.filter(d => d !== i) : [...on, i].sort();
            if (next.length) onChange(next);
          }}
        >
          {n.slice(0, 3)}
        </button>
      ))}
    </div>
  );
}
function Photos({ part = 'photos' }: { part?: 'photos' | 'hours' }) {
  const p = useLive<{
    enabled: boolean;
    kind: string;
    cfg: PhotoCfg;
    photos: unknown[];
    error: string | null;
    albums?: { id: string; name: string }[];
  }>('api/photos', ['photos']);
  const sv = useSaved();
  const later = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  if (!p.data) return null;
  const c = p.data.cfg;
  const set = (patch: Partial<PhotoCfg>) => {
    p.set({ ...p.data!, cfg: { ...c, ...patch } });
    sv.run(post('api/photos/settings', patch));
  };
  // a slider: it moves at once, and is saved once it stops moving (not at every step of a drag)
  const slide = (patch: Partial<PhotoCfg>) => {
    p.set({ ...p.data!, cfg: { ...c, ...patch } });
    clearTimeout(later.current);
    later.current = setTimeout(() => sv.run(post('api/photos/settings', patch)), 400);
  };
  // which album: only once there's more than one (admin console → ⚙️ Board → Photos → More albums)
  const albums = p.data.albums || [];
  const albumPick = (label: string, value: string | undefined, onChange: (v: string) => void) =>
    albums.length > 1 && (
      <Pick label={label} value={value || ''} onChange={e => onChange(e.target.value)}>
        {albums.map(a => (
          <option key={a.id} value={a.id}>
            {a.id ? a.name : 'Photos (the board’s album)'}
          </option>
        ))}
      </Pick>
    );
  const months = Object.entries(c.months || {}).sort((a, b) => +a[0] - +b[0]);
  const setMonths = (m: Record<string, string>) => set({ months: m });
  const box = (k: keyof PhotoCfg, label: string) => (
    <label className="check">
      <input
        type="checkbox"
        checked={k === 'showCountdown' ? c[k] !== false : !!c[k]}
        onChange={e => set({ [k]: e.target.checked })}
      />
      <span className="t">{label}</span>
    </label>
  );
  if (part === 'hours')
    return (
      <Card title="Overnight hours">
        {box('night', 'Overnight hours on the wall and family screens')}
        {c.night && (
          <>
            <div className="row">
              <Field label="From" type="time" value={c.from} onChange={e => set({ from: e.target.value })} />
              <Field label="Until" type="time" value={c.to} onChange={e => set({ to: e.target.value })} />
            </div>
            <DayChips label="On" days={c.days} onChange={days => set({ days })} />
            {albumPick('Slideshow from', c.album, v => set({ album: v }))}
            {(c.more || []).map((w, i) => {
              const change = (patch: Partial<typeof w>) =>
                set({ more: (c.more || []).map((x, j) => (j === i ? { ...x, ...patch } : x)) });
              return (
                <div className="moreHours" key={i}>
                  <div className="row">
                    <Field label="From" type="time" value={w.from} onChange={e => change({ from: e.target.value })} />
                    <Field label="Until" type="time" value={w.to} onChange={e => change({ to: e.target.value })} />
                    <button
                      type="button"
                      className="btn"
                      aria-label={`Remove the time from ${w.from} until ${w.to}`}
                      onClick={() => set({ more: (c.more || []).filter((_, j) => j !== i) })}
                    >
                      ✕
                    </button>
                  </div>
                  <DayChips label="On" days={w.days} onChange={days => change({ days })} />
                  {albumPick('Slideshow from', w.album, v => change({ album: v || undefined }))}
                </div>
              );
            })}
            {(c.more || []).length < 3 && (
              <button
                type="button"
                className="btn"
                id="addHours"
                onClick={() =>
                  set({ more: [...(c.more || []), { from: '09:00', to: '15:00', days: [1, 2, 3, 4, 5] }] })
                }
              >
                + Add another time (weekdays while everyone's out, say)
              </button>
            )}
          </>
        )}
        <p className="dim small">
          What each screen does then (the slideshow, a night clock, dimmed, black, turned off or nothing): ⚙️ Settings →
          This screen on a family screen, or the admin console → 📺 Screens for any screen.
        </p>
      </Card>
    );
  return (
    <Card title="Photos and the slideshow">
      <p className="dim small">
        {p.data.enabled
          ? `${p.data.photos?.length ?? 0} photos from ${p.data.kind === 'immich' || p.data.kind === 'immich-share' ? 'Immich' : p.data.kind === 'google' ? 'Google Photos' : 'iCloud'}.`
          : 'No photo album yet: the admin console sets it up (⚙️ Board → Photos).'}
        {p.data.error && <span className="err"> {p.data.error}</span>}
      </p>
      {albumPick('Beside the month’s name', c.polaroids, v => set({ polaroids: v }))}
      {albumPick('In the slideshow', c.slides, v => set({ slides: v }))}
      {albums.length > 1 && (
        <>
          {months.map(([m, a]) => (
            <div className="row" key={m}>
              <Pick
                label="A month of its own"
                value={m}
                onChange={e => {
                  const next = { ...c.months };
                  delete next[m];
                  setMonths({ ...next, [e.target.value]: a });
                }}
              >
                {MONTHS.map((n, i) => (
                  <option key={n} value={String(i + 1)} disabled={i + 1 !== +m && !!c.months?.[String(i + 1)]}>
                    {n}
                  </option>
                ))}
              </Pick>
              {albumPick('Shows', a, v => setMonths({ ...c.months, [m]: v }))}
              <button
                type="button"
                className="btn"
                aria-label={`No album of its own for ${MONTHS[+m - 1]}`}
                onClick={() => {
                  const next = { ...c.months };
                  delete next[m];
                  setMonths(next);
                }}
              >
                ✕
              </button>
            </div>
          ))}
          {months.length < 12 && (
            <button
              type="button"
              className="btn"
              id="addMonthAlbum"
              onClick={() => {
                const free = [12, 10, 11, 1, 2, 3, 4, 5, 6, 7, 8, 9].find(n => !c.months?.[String(n)]);
                setMonths({ ...c.months, [String(free)]: albums[1].id });
              }}
            >
              + An album for a month (Christmas in December, say)
            </button>
          )}
        </>
      )}
      {c.night && (
        <div className="slides2">
          <label className="slide">
            <span>Next photo every</span>
            <b>{c.every} seconds</b>
            <input
              type="range"
              aria-label="Next photo every"
              min={5}
              max={120}
              step={5}
              value={c.every}
              onChange={e => slide({ every: +e.target.value })}
            />
          </label>
          <label className="slide">
            <span>Brightness</span>
            <b>{c.dim}%</b>
            <input
              type="range"
              aria-label="Brightness"
              min={10}
              max={100}
              step={10}
              value={c.dim}
              onChange={e => slide({ dim: +e.target.value })}
            />
          </label>
        </div>
      )}
      {c.night && (
        <>
          {box('showEvents', 'With today’s events')}
          {box('showTemp', 'With the temperature')}
          {box('showReminders', 'With reminders')}
          {box('showCountdown', 'With the next countdown, from 30 days out')}
          {box('sidePanel', 'Photos beside the board instead of over it')}
        </>
      )}
      {sv.line}
    </Card>
  );
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ----------------------- //
// | Trash and recycling | //
// ----------------------- //
// For admins.                                                               //
function Trash() {
  const x = useLive<{ bins: { day: number | null; recycle: { mode: string; day?: number; anchor?: string } } }>(
    'api/extras',
    ['extras']
  );
  const sv = useSaved();
  if (!x.data) return null;
  const b = x.data.bins;
  const save = (next: typeof b) => {
    x.set({ ...x.data!, bins: next });
    sv.run(post('api/trash', next));
  };
  return (
    <Card title="Trash and recycling">
      <div className="row">
        <Pick
          label="Trash pickup"
          value={b.day ?? ''}
          onChange={e => save({ ...b, day: e.target.value === '' ? null : +e.target.value })}
        >
          <option value="">None</option>
          {DAY_NAMES.map((n, i) => (
            <option key={i} value={i}>
              {n}
            </option>
          ))}
        </Pick>
        <Pick
          label="Recycling"
          value={b.recycle.mode}
          onChange={e => save({ ...b, recycle: { ...b.recycle, mode: e.target.value } })}
        >
          <option value="same">Same day as trash</option>
          <option value="biweekly">Every other week</option>
          <option value="day">A different day each week</option>
          <option value="off">Don’t show</option>
        </Pick>
        {(b.recycle.mode === 'day' || b.recycle.mode === 'biweekly') && (
          <Pick
            label="Recycling day"
            value={b.recycle.day ?? 0}
            onChange={e => save({ ...b, recycle: { ...b.recycle, day: +e.target.value } })}
          >
            {DAY_NAMES.map((n, i) => (
              <option key={i} value={i}>
                {n}
              </option>
            ))}
          </Pick>
        )}
        {b.recycle.mode === 'biweekly' && (
          <Field
            label="Next recycling pickup"
            type="date"
            value={b.recycle.anchor || ''}
            onChange={e => save({ ...b, recycle: { ...b.recycle, anchor: e.target.value } })}
          />
        )}
      </div>
      {sv.line}
    </Card>
  );
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ------------------------- //
// | The right-hand column | //
// ------------------------- //
// Up to 3 pages (from Colby Way's board), on the month and on the week,   //
// and either can be left off: for this screen (or the person signed in), //
// or for every screen that hasn't set its own.                            //
const SWITCH_PAGES = ['jars', 'today', 'upnext', 'photos'];
// a column with new pages or on/off: the bottom's switch kept if its page is still at the bottom
function changeCol(c: Col, change: Partial<Col>): Col {
  const next: Col = { on: change.on ?? c.on, pages: change.pages ?? c.pages };
  const last = next.pages[next.pages.length - 1];
  if (SWITCH_PAGES.includes(last))
    next.bottom = c.bottom?.def === last ? c.bottom : { def: last, can: c.bottom?.can || SWITCH_PAGES };
  return next;
}
function ColumnPicker({
  view,
  col,
  onChange,
  onReset
}: {
  view: NotesView;
  col: Col;
  onChange: (c: Col) => void;
  onReset?: () => void; // this screen's own: back to the board's
}) {
  const title = view === 'week' ? 'On the week' : 'On the month';
  const { on, pages } = col;
  const split = useWeekView().split && view === 'week';
  return (
    <div id={'notes-' + view}>
      <h4>{title}</h4>
      <label className="check">
        <input
          id={'notesOn-' + view}
          type="checkbox"
          checked={on}
          onChange={e => onChange(changeCol(col, { on: e.target.checked }))}
        />
        <span className="t">
          {view === 'week'
            ? 'Show the Notes column on the week (off: the week takes the whole board)'
            : 'Show the Notes column on the month (off: the calendar takes the whole board)'}
        </span>
      </label>
      {on && (
        <>
          <p className="dim small">Up to 3, from the top. Tap to add or take away.</p>
          {split && (
            <p className="dim small">With Split View, a page that's already under the week isn't shown here too.</p>
          )}
          <div className="segs" role="group" aria-label={title}>
            {NOTES_PAGES.map(([id, label]) => {
              const at = pages.indexOf(id);
              return (
                <button
                  key={id}
                  type="button"
                  className={'seg' + (at >= 0 ? ' on' : '')}
                  aria-pressed={at >= 0}
                  disabled={at < 0 && pages.length >= 3}
                  onClick={() =>
                    onChange(changeCol(col, { pages: at >= 0 ? pages.filter(p => p !== id) : [...pages, id] }))
                  }
                >
                  {at >= 0 && <b>{at + 1}. </b>}
                  {label}
                </button>
              );
            })}
          </div>
        </>
      )}
      {onReset && (
        <div className="segs">
          <button type="button" className="seg" id={'notesReset-' + view} onClick={onReset}>
            ↩️ Like the rest of the board
          </button>
        </div>
      )}
    </div>
  );
}
function RightColumn() {
  const x = useLive<{ notes: BoardNotes }>('api/extras', ['extras']);
  const mine = useMyCols();
  const [scope, setScope] = useState<'screen' | 'board'>('screen');
  const sv = useSaved();
  if (!x.data || !mine.data) return null;
  const n = x.data.notes;
  const views: NotesView[] = ['month', 'week'];
  // every screen's (the board's)
  const sendBoard = (view: NotesView, c: Col) => {
    const next: BoardNotes = { ...n, on: { month: n.on?.month ?? true, week: n.on?.week ?? true } };
    next[view === 'week' ? 'week' : 'pages'] = c.pages;
    next.on![view] = c.on;
    x.set({ ...x.data!, notes: next });
    sv.run(post('api/right-pages', { view, pages: c.pages, on: c.on }));
  };
  // this screen's
  const sendMine = (view: NotesView, c: Col | null) => {
    mine.set({ ...mine.data!, [view]: c });
    sv.run(setMyCol(view, c));
  };
  return (
    <Card title="The right-hand column">
      <div className="segs" role="radiogroup" aria-label="Whose Notes column">
        {(
          [
            ['screen', '🖥️ This screen'],
            ['board', '🏠 Every screen']
          ] as const
        ).map(([v, label]) => (
          <button
            key={v}
            type="button"
            role="radio"
            id={'notesScope-' + v}
            aria-checked={scope === v}
            className={'seg' + (scope === v ? ' on' : '')}
            onClick={() => setScope(v)}
          >
            {label}
          </button>
        ))}
      </div>
      <p className="dim small">
        {scope === 'screen'
          ? 'Just this screen (or you, signed in). Until it’s changed here, it shows the same as every screen.'
          : 'Every screen that hasn’t set its own.'}
      </p>
      {views.map(view =>
        scope === 'board' ? (
          <ColumnPicker key={view} view={view} col={boardCol(n, view)} onChange={c => sendBoard(view, c)} />
        ) : (
          <ColumnPicker
            key={view}
            view={view}
            col={mine.data![view] || boardCol(n, view)}
            onChange={c => sendMine(view, c)}
            onReset={mine.data![view] ? () => sendMine(view, null) : undefined}
          />
        )
      )}
      {sv.line}
    </Card>
  );
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// -------------------- //
// | This screen only | //
// -------------------- //
// How this screen gets around (a family screen or computer: the cork, or   //
// the ☰ button in a corner), its look, and the rest that's just for it.    //
function ThisScreen() {
  const shell = useShell();
  const pref = useMenuPref();
  const [speak, setSpeak] = useState(speaksHere());
  const sleeps = useSleeps();
  const hideZoom = useHideZoom();
  const myArrows = useMyArrows();
  const monthIn = useMonthIn().data;
  const idleOff = useIdleOff().data;
  const motionFrom = useLive<{ mine: { from: string } | null }>('api/motion', ['motion-source']).data?.mine?.from;
  const nightSet = !!useLive<{ cfg?: { night?: boolean } }>('api/photos', ['photos']).data?.cfg?.night;
  const offHours = useOffHours();
  const backAfter = useBackAfter();
  const signedIn = !!shell.who?.user;
  const fit = useBoardFit();
  const lang = useLanguage();
  const mini = useMinimalPref();
  const myCols = useMyCols();
  const extras = useLive<{ notes?: BoardNotes }>('api/extras', ['extras']).data;
  const monthCol = myCols.data?.month || boardCol(extras?.notes, 'month'); // this screen's, else the board's
  return (
    <Card title="This screen" id="thisScreen">
      {shell.kind === 'cork' && (
        <>
          <h4>The menu</h4>
          <div className="segs" role="radiogroup" aria-label="This screen’s menu">
            {MENU_STYLES.map(([v, label]) => (
              <button
                key={v}
                type="button"
                role="radio"
                id={'menuStyle-' + v}
                aria-checked={pref.style === v}
                className={'seg' + (pref.style === v ? ' on' : '')}
                onClick={() => void setMenuPref({ style: v })}
              >
                {label}
              </button>
            ))}
          </div>
          {pref.style === 'notes' && (
            <>
              <p className="dim small">
                The ☰ and up to {DOCK_MAX} buttons, in the last row of the Notes column (on the calendar). Tap to add
                or take one away; a fourth takes the place of the first.
              </p>
              <div className="segs" role="group" aria-label="The buttons beside the ☰">
                {DOCK_BTNS.map(([b, icon, label]) => {
                  const at = pref.dock.indexOf(b);
                  return (
                    <button
                      key={b}
                      type="button"
                      id={'dockPick-' + b}
                      className={'seg' + (at >= 0 ? ' on' : '')}
                      aria-pressed={at >= 0}
                      onClick={() =>
                        void setMenuPref({
                          dock: at >= 0 ? pref.dock.filter(x => x !== b) : [...pref.dock, b].slice(-DOCK_MAX)
                        })
                      }
                    >
                      {at >= 0 && <b>{at + 1}. </b>}
                      <span className="emoji">{icon}</span> {label}
                    </button>
                  );
                })}
              </div>
            </>
          )}
          {(pref.style === 'right' || pref.style === 'left') && (
            <>
              <p className="dim small">
                {`Up to ${QUICK_MAX} quick buttons beside the ☰ (on the calendar): up to 4 in a row (smaller as there are more), then two rows of 3. Tap to add or take one away; a seventh takes the place of the first.`}
              </p>
              <div className="segs" role="group" aria-label="The quick buttons beside the ☰">
                {DOCK_BTNS.map(([b, icon, label]) => {
                  const at = pref.quick.indexOf(b);
                  return (
                    <button
                      key={b}
                      type="button"
                      id={'quickPick-' + b}
                      className={'seg' + (at >= 0 ? ' on' : '')}
                      aria-pressed={at >= 0}
                      onClick={() =>
                        void setMenuPref({
                          quick: at >= 0 ? pref.quick.filter(x => x !== b) : [...pref.quick, b].slice(-QUICK_MAX)
                        })
                      }
                    >
                      {at >= 0 && <b>{at + 1}. </b>}
                      <span className="emoji">{icon}</span> {label}
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </>
      )}
      <h4>Language</h4>
      {lang && (
        <Segs
          label="Language"
          value={lang.mine || 'board'}
          options={[['board', `The board’s (${languageName(lang.board)})`], ...LANGUAGES]}
          onChange={v => void setLanguage(v === 'board' ? null : (v as Lang))}
        />
      )}
      {/* ▤ Minimal, an idea from Jon Schiavi (lib/minimal.ts) */}
      <h4>Layout</h4>
      <Segs
        label="Layout"
        value={mini.layout === 'minimal' ? 'minimal' : 'full'}
        options={[
          ['full', '🖼️ Full board'],
          ['minimal', '▤ Minimal']
        ]}
        onChange={v => void setMinimal({ layout: v === 'minimal' ? 'minimal' : 'auto' }, mini)}
      />
      <p className="dim small">
        Minimal: the month and today at a glance for a small screen, with everything the board does. Drawings, stickers,
        the border and photos are set aside on this screen, never changed.
      </p>
      {mini.layout === 'minimal' ? (
        <>
          <Segs
            label="Look"
            value={mini.look}
            options={[
              ['board', '🖍️ Same as the board'],
              ['plain', '▭ Plain']
            ]}
            onChange={v => void setMinimal({ look: v }, mini)}
          />
          {mini.look === 'plain' && (
            <Segs
              label="Plain’s colors"
              value={mini.colors}
              options={[
                ['system', 'Like the device'],
                ['light', 'Light'],
                ['dark', 'Dark']
              ]}
              onChange={v => void setMinimal({ colors: v }, mini)}
            />
          )}
        </>
      ) : (
        <Segs
          label="On a phone"
          value={mini.layout === 'auto' ? 'auto' : 'never'}
          options={[
            ['auto', '▤ Minimal by itself'],
            ['never', 'Never']
          ]}
          onChange={v => void setMinimal({ layout: v === 'auto' ? 'auto' : 'full' }, mini)}
        />
      )}
      <Segs
        label="A phone opens on"
        value={mini.start}
        options={[
          ['list', 'The List'],
          ['month', 'The month']
        ]}
        onChange={v => void setMinimal({ start: v }, mini)}
      />
      <h4>The board on this screen</h4>
      <label className="check">
        <input
          id="justMonth"
          type="checkbox"
          checked={!!extras && !monthCol.on}
          // the month's Notes column off on this screen; unticked, it's the board's again
          onChange={e => {
            const col = e.target.checked ? { on: false, pages: monthCol.pages } : null;
            myCols.set({ week: null, ...myCols.data, month: col });
            void setMyCol('month', col).then(myCols.set);
          }}
        />
        <span className="t">Just the month: no Notes column beside it on this screen</span>
      </label>
      <label className="check">
        <input
          id="fillBox2"
          type="checkbox"
          checked={fit.fill}
          onChange={e => void setBoardFit({ fill: e.target.checked })}
        />
        <span className="t">
          Fill the screen: taller days, instead of bands above and below (16:9 and 16:10 screens)
        </span>
      </label>
      <label className="check">
        <input
          id="frameBox2"
          type="checkbox"
          checked={!fit.noFrame}
          onChange={e => void setBoardFit({ noFrame: !e.target.checked })}
        />
        <span className="t">The wooden frame around the board (a screen in a frame of its own can leave it off)</span>
      </label>
      <label className="check">
        <input
          id="lowBox"
          type="checkbox"
          checked={fit.low}
          onChange={e => void setBoardFit({ low: e.target.checked })}
        />
        <span className="t">
          Low-power screen: no moving weather, GIFs or fades, and plainer chalk (for a slow wall screen)
        </span>
      </label>
      <h4>Look of cards and menus</h4>
      <LookFields />
      <h4>Also on this screen</h4>
      <label className="check">
        <input id="sleepsBox" type="checkbox" checked={sleeps} onChange={e => void setSleeps(e.target.checked)} />
        <span className="t">Count down in sleeps (“3 sleeps!”) instead of days</span>
      </label>
      <label className="check">
        <input
          type="checkbox"
          checked={speak}
          onChange={e => {
            setSpeaksHere(e.target.checked);
            setSpeak(e.target.checked);
          }}
        />
        <span className="t">Say a timer’s name out loud when it’s done</span>
      </label>
      {/* (only a screen someone is signed in on has the zoom buttons) */}
      {signedIn && (
        <label className="check">
          <input
            id="hideZoomBox"
            type="checkbox"
            checked={hideZoom}
            onChange={e => void setHideZoom(e.target.checked)}
          />
          <span className="t">Hide the − / + / Fit buttons on the calendar</span>
        </label>
      )}
      {/* (a family screen has the overnight hours, like the wall; the wall's is set in the admin console) */}
      {shell.who?.device?.role === 'family' && (
        <Segs
          label="Overnight, this screen shows"
          value={offHours}
          options={OFF_MODES}
          onChange={v => void setOffHours(v)}
        />
      )}
      {/* (only a screen that edits has the arrows: a wall doesn't) */}
      {(shell.who?.rank || 0) >= RANK.family && (
        <Segs
          label="The month arrows"
          value={myArrows || 'default'}
          options={[
            ['default', `This screen’s usual (${arrowsDefault(shell.who) === 'fade' ? 'fade' : 'always there'})`],
            ['always', 'Always there'],
            ['fade', 'Fade when nobody’s touching the screen'],
            ['never', 'None (tap the month’s name to pick a month)']
          ]}
          onChange={v => void setArrows(v === 'default' ? null : v)}
        />
      )}
      {/* (the wall's is set in the admin console) */}
      {(shell.who?.rank || 0) >= RANK.family && monthIn && (
        <Segs
          label="✍️ The month draws itself in"
          value={monthIn.mine === null ? 'default' : monthIn.mine ? 'on' : 'off'}
          options={[
            ['default', monthIn.board ? 'This board’s usual (on)' : 'This board’s usual (off)'],
            ['on', 'On'],
            ['off', 'Off']
          ]}
          onChange={v => void setMonthIn(v === 'default' ? null : v === 'on')}
        />
      )}
      {/* when nobody's around (lib/idleOff.ts): a wall's is set in the admin console */}
      {(shell.who?.rank || 0) >= RANK.family && !!shell.who?.device && idleOff && (
        <>
          <Segs
            label="🚶 When nobody’s around, turn off after"
            value={String(idleOff.mine?.after ?? 0)}
            options={[['0', 'Never'], ...IDLE_AFTER.map(m => [String(m), `${m} min`] as [string, string])]}
            onChange={v =>
              void setIdleOff(+v ? { after: +v as IdleOff['after'], when: idleOff.mine?.when || 'any' } : null)
            }
          />
          {idleOff.mine && (
            <Segs
              label="When"
              value={idleOff.mine.when}
              options={[
                ['any', 'Any time'],
                ['day', 'Except overnight'],
                ['night', 'Only overnight']
              ]}
              onChange={v => void setIdleOff({ after: idleOff.mine!.after, when: v as IdleOff['when'] })}
            />
          )}
          {idleOff.mine?.when === 'night' && !nightSet && <p className="dim small">Set the overnight hours first</p>}
          <p className="dim small">
            {motionFrom === 'fully'
              ? 'Wakes on motion: Fully Kiosk’s motion detection'
              : motionFrom === 'ha'
                ? 'Wakes on motion: a Home Assistant motion sensor'
                : motionFrom === 'camera'
                  ? 'Wakes on motion: this screen’s camera'
                  : 'Wakes on motion: set in the admin console'}
          </p>
        </>
      )}
      <Segs
        label="A page swiped to goes back to the calendar after (quiet minutes)"
        value={String(backAfter)}
        options={BACK_AFTER.map(m => [String(m), m ? `${m} min` : 'Never'])}
        onChange={v => void setBackAfter(+v === 2 ? null : +v)}
      />
    </Card>
  );
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ------------ //
// | The week | //
// ------------ //
// 🗓️ Week on this screen: from the board's first day, or from today; the  //
// whole height, or Split View, what goes under the week, how the spaces    //
// are arranged, and what a list too long for its space does.               //
function WeekPart() {
  const weekFrom = useWeekFrom();
  const view = useWeekView();
  const names = useSectionNames();
  const spaces = sectionLabels(SPACE_KEYS, names);
  const first = DAY_NAMES[useLive<{ weekStart?: number }>('api/today', ['calendar']).data?.weekStart || 0];
  const [err, setErr] = useState('');
  const change = (c: Partial<WeekView> | { cells: null }) => {
    setErr('');
    setWeekView(c).catch(e => setErr((e as Error).message));
  };
  return (
    <Card title="Week" id="weekPart">
      <h4>Starts on</h4>
      <Segs
        label="The week starts on"
        value={weekFrom}
        options={[
          ['today', 'Today (and the next 6 days)'],
          ['board', first]
        ]}
        onChange={v => void setWeekFrom(v)}
      />
      <h4>Shows</h4>
      <Segs
        label="The week shows"
        value={view.split ? 'split' : 'week'}
        options={[
          ['week', 'The week, full height'],
          ['split', 'Split View']
        ]}
        onChange={v => change({ split: v === 'split' })}
      />
      {view.split && (
        <>
          <p className="dim small">
            The week across the top, and the spaces you pick under it. The Notes column shows the weather, trash day and
            countdowns.
          </p>
          {view.cells ? (
            <>
              <h4>The spaces</h4>
              <WeekLayout cells={view.cells} names={names} onChange={cells => change({ cells })} onErr={setErr} />
              <Btn onClick={() => change({ cells: null })}>↩︎ Back to two spaces side by side</Btn>
            </>
          ) : (
            <>
              <h4>Under the week, on the left</h4>
              <Segs label="Under the week, on the left" value={view.a} options={spaces} onChange={a => change({ a })} />
              <h4>And on the right</h4>
              <Segs
                label="Under the week, on the right"
                value={view.b}
                options={[['none', 'Nothing (the left one is wider)'], ...spaces.filter(([v]) => v !== view.a)]}
                onChange={b => change({ b })}
              />
              <h4>Arrange them yourself</h4>
              <p className="dim small">
                {`Move each space and make it bigger or smaller, and put up to ${CELLS_MAX} of them under the week. You can always come back to two side by side.`}
              </p>
              <Btn onClick={() => change({ cells: weekCells(view) })}>⊞ Arrange the spaces</Btn>
            </>
          )}
          <h4>A long list</h4>
          <Segs
            label="A list too long for its space"
            value={view.scroll ? 'scroll' : 'trim'}
            options={[
              ['trim', 'Ends with “+3 more”'],
              ['scroll', 'Scrolls to the rest']
            ]}
            onChange={v => change({ scroll: v === 'scroll' })}
          />
          <p className="dim small">
            Scrolling suits a screen someone touches. A wall nobody touches is better off trimming, so it never sits
            half way down a list.
          </p>
        </>
      )}
      <div className="err">{err}</div>
    </Card>
  );
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// --------------------------------------- //
// | Arranging the spaces under the week | //
// --------------------------------------- //
// A small picture of what's under the week, COLS across and ROWS down.     //
// Drag a space to move it, drag its corner to resize it; the buttons under //
// do the same for anyone who can't drag or is using a keyboard. Anything   //
// that would land outside the week, sit on top of another space or get too //
// small to read is refused, so there is no arrangement the board can't     //
// draw.                                                                    //
function WeekLayout({
  cells,
  names,
  onChange,
  onErr
}: {
  cells: Cell[];
  names: SectionNames;
  onChange: (cells: Cell[]) => void;
  onErr: (e: string) => void;
}) {
  const [sel, setSel] = useState<string>(cells[0]?.s || '');
  const [live, setLive] = useState<Cell[] | null>(null); // while a finger is down
  const box = useRef<HTMLDivElement>(null);
  const shown = live || cells;
  const at = shown.findIndex(c => c.s === sel);
  const cur = shown[at];
  // a name the family typed is their words, so it is never translated
  const Name = ({ k, which = 'label' }: { k: string; which?: 'label' | 'heading' }) => {
    const { text, own } = sectionName(names, k, which);
    return own ? <span translate="no">{text}</span> : <>{text}</>;
  };

  // one changed space, if the board can draw the result
  const tryCells = (i: number, next: Partial<Cell>) =>
    cleanCells(shown.map((c, j) => (j === i ? { ...c, ...next } : c)));
  const apply = (i: number, next: Partial<Cell>) => {
    const ok = tryCells(i, next);
    if (!ok) return;
    onErr('');
    onChange(ok);
  };
  // A week nobody has arranged fills the grid, so nothing can grow until something
  // shrinks. Offer that as unavailable rather than letting a press do nothing.
  const Nudge = ({ label, next, children }: { label: string; next: Partial<Cell>; children: ReactNode }) => (
    <Btn aria-label={label} disabled={!tryCells(at, next)} onClick={() => apply(at, next)}>
      {children}
    </Btn>
  );

  // dragging: whole columns and rows, worked out from the picture's own size
  const drag = useRef<{ i: number; x: number; y: number; from: Cell; size: boolean } | null>(null);
  const down = (i: number, size: boolean) => (e: ReactPointerEvent) => {
    if (!e.isPrimary) return;
    e.stopPropagation(); // the corner's drag resizes; it doesn't also move
    setSel(shown[i].s);
    drag.current = { i, x: e.clientX, y: e.clientY, from: shown[i], size };
    box.current?.setPointerCapture(e.pointerId);
  };
  const move = (e: ReactPointerEvent) => {
    const d = drag.current;
    const el = box.current;
    if (!d || !el) return;
    const dx = Math.round((e.clientX - d.x) / (el.clientWidth / COLS));
    const dy = Math.round((e.clientY - d.y) / (el.clientHeight / ROWS));
    const next = d.size ? { w: d.from.w + dx, h: d.from.h + dy } : { x: d.from.x + dx, y: d.from.y + dy };
    const ok = tryCells(d.i, next);
    if (ok) setLive(ok);
  };
  const up = () => {
    const was = drag.current;
    drag.current = null;
    if (was && live) {
      onErr('');
      onChange(live);
    }
    setLive(null);
  };

  const spare = SPACE_KEYS.filter(v => !shown.some(c => c.s === v));
  const add = (s: string) => {
    // the first square big enough for it, left to right then top to bottom
    for (let y = 0; y + CELL_MIN_H <= ROWS; y++)
      for (let x = 0; x + CELL_MIN_W <= COLS; x++) {
        const ok = cleanCells([...shown, { s, x, y, w: CELL_MIN_W, h: CELL_MIN_H }]);
        if (ok) {
          onErr('');
          setSel(s);
          return onChange(ok);
        }
      }
    onErr('There’s no room left under the week — make a space smaller first');
  };
  const drop = (s: string) => {
    const left = shown.filter(c => c.s !== s);
    if (!left.length) return onErr('The week needs at least one space under it');
    onErr('');
    setSel(left[0].s);
    onChange(left);
  };

  return (
    <div className="wklayout">
      <div
        className="wkgrid"
        ref={box}
        style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)`, gridTemplateRows: `repeat(${ROWS}, 1fr)` }}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
      >
        {shown.map((c, i) => (
          <button
            key={c.s}
            type="button"
            className={'wkcell' + (c.s === sel ? ' on' : '')}
            style={{ gridColumn: `${c.x + 1} / span ${c.w}`, gridRow: `${c.y + 1} / span ${c.h}` }}
            aria-pressed={c.s === sel}
            onPointerDown={down(i, false)}
            onClick={() => setSel(c.s)}
          >
            <Name k={c.s} />
            <span className="wkgrip" aria-hidden="true" onPointerDown={down(i, true)} />
          </button>
        ))}
      </div>
      {cur && (
        <div className="wkctl">
          <h5>
            <Name k={cur.s} />
          </h5>
          <div className="wkrow" role="group" aria-label="Move this space">
            <span className="dim small">Move</span>
            <Nudge label="Move left" next={{ x: cur.x - 1 }}>
              ←
            </Nudge>
            <Nudge label="Move right" next={{ x: cur.x + 1 }}>
              →
            </Nudge>
            <Nudge label="Move up" next={{ y: cur.y - 1 }}>
              ↑
            </Nudge>
            <Nudge label="Move down" next={{ y: cur.y + 1 }}>
              ↓
            </Nudge>
          </div>
          <div className="wkrow" role="group" aria-label="Make this space bigger or smaller">
            <span className="dim small">Size</span>
            <Nudge label="Narrower" next={{ w: cur.w - 1 }}>
              ⇤
            </Nudge>
            <Nudge label="Wider" next={{ w: cur.w + 1 }}>
              ⇥
            </Nudge>
            <Nudge label="Shorter" next={{ h: cur.h - 1 }}>
              ⇧
            </Nudge>
            <Nudge label="Taller" next={{ h: cur.h + 1 }}>
              ⇩
            </Nudge>
            {shown.length > 1 && (
              <Btn kind="warn" onClick={() => drop(cur.s)}>
                Take out
              </Btn>
            )}
          </div>
        </div>
      )}
      {!!spare.length && shown.length < CELLS_MAX && (
        <div className="wkrow wkadd" role="group" aria-label="Put another space under the week">
          <span className="dim small">Add</span>
          {spare.map(v => (
            <Btn key={v} onClick={() => add(v)}>
              <Name k={v} />
            </Btn>
          ))}
        </div>
      )}
    </div>
  );
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ------------------------------------- //
// | What this family calls a section | //
// ------------------------------------- //
// "School lunch" in place of "Meal Plan". One name per section for the      //
// whole board, so it reads the same on the wall, in the Notes column and    //
// under the week. An empty box puts the built-in name back — and that name  //
// still follows the board's language, which a name a family typed never     //
// does.                                                                     //
// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ----------------------- //
// | Writing in the days | //
// ----------------------- //
// When a bare number written in a day (“swim 6”) is the morning.            //
function WritingPart() {
  const when = useLive<{ morningFrom: number }>('api/when', ['when']);
  const { run, line } = useSaved();
  const from = when.data?.morningFrom ?? 8;
  return (
    <Card title="Writing in the days" id="writingPart">
      <p className="dim small">
        Tap ✍️ Write in, then a day, and write “swim 6” or “piano 4-4:30”. A time with no am or pm is read from your
        calendar first; when the calendar can’t tell, this picks.
      </p>
      <Pick
        label="A bare number is the morning from"
        value={from}
        onChange={e => void run(post('api/when/morning', { from: Number(e.target.value) })).then(() => when.reload())}
      >
        {[5, 6, 7, 8, 9].map(h => (
          <option key={h} value={h}>
            {`${h} to 11`}
          </option>
        ))}
      </Pick>
      {line}
    </Card>
  );
}

function SectionNamesPart() {
  // (the boxes wait for the names: typing in one before they came would save the others as empty)
  const loaded = useLive<{ names?: SectionNames }>('api/extras', ['extras']).data;
  const saved = loaded?.names || {};
  const [draft, setDraft] = useState<SectionNames | null>(null);
  const { run, line } = useSaved();
  const names = draft || saved;
  const set = (k: string, v: string) => setDraft({ ...names, [k]: v });
  const save = () => {
    const body: SectionNames = {};
    for (const k of Object.keys(ALL_SECTIONS)) body[k] = (names[k] || '').trim();
    void run(setSectionNames(body)).then(() => setDraft(null));
  };
  return (
    <Card title="Section names" id="namesPart">
      <p className="dim small">
        What this family calls each part of the board. Leave one empty for the name it comes with.
      </p>
      {loaded &&
        Object.entries(ALL_SECTIONS).map(([k, s]) => (
          <Field
            key={k}
            label={s.label}
            value={names[k] || ''}
            placeholder={s.label}
            maxLength={NAME_MAX}
            onChange={e => set(k, e.target.value)}
          />
        ))}
      <Btn kind="go" disabled={!loaded} onClick={save}>
        Save
      </Btn>
      {line}
    </Card>
  );
}
// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
