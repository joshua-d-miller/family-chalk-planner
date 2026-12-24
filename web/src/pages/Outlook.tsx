/*
===============================================================================
 Family Chalk Planner | Screens | Pages | Outlook.tsx
===============================================================================
 Version:   1.7.0
 Author:    Colby Way, Joshua D. Miller, Claude
 Created:   2026-12-13
 Updated:   2026-12-23

 Purpose:
     📆 6 month outlook (Colby Way's): this month and the next five (or
     three) in a compact grid, with small, configurable writing to fit
     more in, a month opened larger with a tap, and adding and changing
     events. Earlier or later months can be looked at; it comes back to
     this month the next time it opens.

 How it fits:
     Its months come from /api/month, one for each; its choices (how many
     months, the events' size, font and wrapping) are this screen's own,
     kept on the board (/api/outlook), so the admin console can set the
     wall's.

 Used by:
     web/src/App.tsx
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.6.0    2026-12-13   colby     New file.
                        joshua    Its choices kept on the board for each
                        claude    screen; the family's own words never
                                  translated. The buttons in their own strip;
                                  a narrow day shows marks, a tapped day its
                                  events in full; a phone one month across.
                                  Each month in its own style (🎨 Board style).
                                  A month or a day zooms out of its place and
                                  back into it.

 1.6.0    2026-12-15   joshua    🖨️ Print a month: on white paper in the
                        claude    board's fonts, with its notes.

 1.7.0     2026-12-23   joshua    🙋 Who's taking each event, on the printed
                        claude    month.
===============================================================================
*/

import { FaceDot, useTaking } from '../board/Taking.tsx';
import type { Face } from '../board/Taking.tsx';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { locale } from '../../../shared/i18n.ts';
import { get, post } from '../lib/api.ts';
import { subscribe, tellThisScreen, useLive } from '../lib/live.ts';
import { navigate } from '../lib/nav.ts';
import { surfaceOf } from '../lib/surface.ts';
import { RANK } from '../lib/who.ts';
import type { Who } from '../lib/who.ts';
import { homeHref } from '../routes.ts';
import { MONTHS, addDays, evText } from '../board/Month.tsx';
import type { BoardEvent, MonthData, WritableCal } from '../board/Month.tsx';
import { EventEditor } from '../board/EventEditor.tsx';
import { readable } from '../board/color.ts';
import { TFONTS, monthVals } from '../board/theme.ts';
import type { Theme, ThemeVals } from '../board/theme.ts';
import type { MonthMeta } from '../board/Board.tsx';
import { Btn, Segs } from '../ui/bits.tsx';
import { FontPicker } from '../ui/FontPicker.tsx';
import { Menu } from '../ui/Menu.tsx';
import { CloseX, Sheet } from '../ui/Sheet.tsx';
import { useShell } from '../ui/Shell.tsx';
import './outlook.css';

const SHORT_DAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
// an event's own emoji at the start of its name, shown alone when a day is too narrow for names
const EMOJI = /^\p{Extended_Pictographic}(\uFE0F|\u200D\p{Extended_Pictographic})*/u;
type OutlookSize = 'xs' | 'sm' | 'normal' | 'lg' | 'xl';
type OutlookCount = '4' | '6';
const OUTLOOK_SCALE: Record<OutlookSize, number> = {
  xs: 0.8,
  sm: 0.95,
  normal: 1.1,
  lg: 1.3,
  xl: 1.55
};

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ------------------------ //
// | This screen's choices | //
// ------------------------ //
// Kept on the board for each screen (server/favorites.ts, 'outlook'), so  //
// the admin console can set the wall's; anything not picked is the usual. //
interface Prefs {
  count?: 4 | 6;
  size?: OutlookSize;
  font?: string;
  wrap?: boolean;
}
function usePrefs(): [Prefs, (change: Prefs) => void] {
  const mine = useLive<{ mine: Prefs | null }>('api/outlook', ['outlook']).data?.mine || {};
  const set = (change: Prefs) => {
    const next: Record<string, unknown> = { ...mine, ...change };
    for (const k of Object.keys(next)) if (next[k] === undefined || next[k] === '') delete next[k];
    post('api/outlook', { value: Object.keys(next).length ? next : null })
      .then(() => tellThisScreen('outlook'))
      .catch(() => {});
  };
  return [mine, set];
}

function shiftYm(ym: string, delta: number): string {
  const [y0, m0] = ym.split('-').map(Number);
  const total = y0 * 12 + (m0 - 1) + delta;
  const y = Math.floor(total / 12);
  const m = (total % 12) + 1;
  return `${y}-${String(m).padStart(2, '0')}`;
}

function formatYm(ym: string): string {
  const [y, m] = ym.split('-').map(Number);
  return `${MONTHS[m - 1]} ${y}`;
}

function nextMonths(ym: string, count = 6): string[] {
  const [y0, m0] = ym.split('-').map(Number);
  return Array.from({ length: count }, (_, i) => {
    const total = y0 * 12 + (m0 - 1) + i;
    const y = Math.floor(total / 12);
    const m = (total % 12) + 1;
    return `${y}-${String(m).padStart(2, '0')}`;
  });
}

function MiniMonth({
  data,
  bg,
  tv,
  baseYear,
  fontId,
  wrapNames,
  showHeader = true,
  paint,
  canEdit,
  onOpenMonth,
  onDay,
  onEvent,
  faceOf
}: {
  data: MonthData;
  bg: number;
  tv: Record<string, string>;
  baseYear: number;
  fontId: string;
  wrapNames: boolean;
  showHeader?: boolean;
  paint?: CSSProperties;
  canEdit: boolean;
  onOpenMonth?: () => void;
  onDay?: (ds: string, el: Element) => void;
  onEvent?: (ev: BoardEvent) => void;
  faceOf?: (ev: BoardEvent) => Face | null; // 🙋 whoever is taking it (the printed month)
}) {
  const g = data.grid;
  const ws = g.weekStart || 0;
  const numColor = readable(tv.numC, bg, 3);
  const wkColor = readable(tv.wkC, bg, 3);
  const evColor = readable(tv.evC, bg, 4.5);
  const alldayColor = readable(tv.alldayC, bg, 4.5);
  const holColor = readable(tv.holC, bg, 4.5);
  const todayColor = readable(tv.todayC, bg, 2.2);
  const headFont = (TFONTS[tv.headF] || TFONTS.script).ff;
  const evFontObj = TFONTS[fontId || tv.evF] || TFONTS.kalam;
  const evFont = evFontObj.ff;
  const numFont = (TFONTS[tv.numF] || TFONTS.kalam).ff;

  const cells: { ds: string; inMonth: boolean; isToday: boolean; evs: BoardEvent[] }[] = [];
  const totalDays = g.weeks * 7;
  for (let i = 0; i < totalDays; i++) {
    const ds = addDays(g.start, i);
    const inMonth = ds.slice(0, 7) === data.ym;
    const isToday = ds === data.today;
    const evs = data.events.filter(e => e.start <= ds && e.end >= ds);
    cells.push({ ds, inMonth, isToday, evs });
  }

  return (
    <section className="mini-cal" style={paint} aria-label={`${MONTHS[g.m - 1]} ${g.y}`}>
      {showHeader && (
        <button
          type="button"
          className="mini-head"
          style={{ fontFamily: headFont, color: numColor }}
          onClick={onOpenMonth}
          title={`Open ${MONTHS[g.m - 1]} ${g.y} larger`}
        >
          <span>{MONTHS[g.m - 1]}</span>
          {g.y !== baseYear && <small>{g.y}</small>}
        </button>
      )}
      <div className="mini-wks" style={{ color: wkColor }}>
        {Array.from({ length: 7 }, (_, i) => (
          <div key={i}>{SHORT_DAYS[(i + ws) % 7]}</div>
        ))}
      </div>
      <div className="mini-grid" style={{ gridTemplateRows: `repeat(${g.weeks}, minmax(0, 1fr))` }}>
        {cells.map(({ ds, inMonth, isToday, evs }) => (
          <div
            key={ds}
            className={'mini-day' + (inMonth ? '' : ' other') + (isToday ? ' today' : '')}
            onClick={e => {
              if (onDay) onDay(ds, e.currentTarget);
              else if (onOpenMonth) onOpenMonth();
            }}
          >
            <span
              className="mini-num"
              style={{
                fontFamily: numFont,
                color: isToday ? '#141414' : numColor,
                background: isToday ? todayColor : undefined
              }}
            >
              {Number(ds.slice(8))}
            </span>
            <div className="mini-evs" style={{ fontFamily: evFont }}>
              {evs.map((ev, idx) => {
                const multi = ev.start !== ev.end;
                const c =
                  ev.color || ev.calColor
                    ? readable((ev.color || ev.calColor)!, bg)
                    : ev.holiday
                      ? holColor
                      : ev.allDay
                        ? alldayColor
                        : evColor;
                const label = multi ? ev.title : evText(ev, data.cake);
                const mark = ev.holiday ? ev.icon : EMOJI.exec(ev.title)?.[0] || '●';
                return (
                  <div
                    key={idx}
                    className={
                      'mini-ev' +
                      (idx === 0 ? ' beside' : '') +
                      (multi ? ' multi' : '') +
                      (wrapNames ? ' wrap' : '') +
                      (canEdit ? ' editable' : '')
                    }
                    style={{ color: c }}
                    title={label}
                    translate={ev.holiday ? undefined : 'no'}
                    onClick={
                      canEdit && onEvent
                        ? e => {
                            e.stopPropagation();
                            onEvent(ev);
                          }
                        : undefined
                    }
                  >
                    <span className="mini-mark" aria-hidden="true">
                      {mark}
                    </span>
                    {faceOf && <FaceDot face={faceOf(ev)} />}
                    <span className="mini-txt">{label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ------------ //
// | The zoom | //
// ------------ //
// A card grows out of what was tapped (a month, a day) and shrinks back   //
// into it when closed, as one move; not where motion is turned down.     //
const still = () =>
  matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('lowpower');
function zoomCard(id: string, from: Element | null | undefined, out: boolean): Promise<void> {
  const card = document.getElementById(id);
  if (!card || !from?.isConnected || still() || !card.animate) return Promise.resolve();
  const a = from.getBoundingClientRect();
  const b = card.getBoundingClientRect();
  if (!a.width || !b.width) return Promise.resolve();
  const at = `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.width / b.width}, ${a.height / b.height})`;
  const opts: KeyframeAnimationOptions = {
    duration: 240,
    easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
    fill: 'forwards',
    direction: out ? 'reverse' : 'normal'
  };
  card.parentElement?.animate([{ opacity: 0 }, { opacity: 1 }], opts); // the dimmed page behind it
  return card
    .animate(
      [
        { transform: at, transformOrigin: '0 0', opacity: 0.3 },
        { transform: 'none', transformOrigin: '0 0', opacity: 1 }
      ],
      opts
    )
    .finished.then(
      () => {},
      () => {}
    );
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// -------------- //
// | A day tapped | //
// -------------- //
// Its events in full (a narrow day shows only marks), each opened to      //
// change it, and adding one on that day.                                  //
function DaySheet({
  ds,
  month,
  canEdit,
  onClose,
  onOpenMonth,
  onEdit
}: {
  ds: string;
  month: MonthData;
  canEdit: boolean;
  onClose: () => void;
  onOpenMonth?: () => void;
  onEdit: (ev: BoardEvent | null, date: string) => void;
}) {
  const evs = month.events.filter(e => e.start <= ds && e.end >= ds);
  const date = new Date(ds + 'T12:00:00');
  const title = date.toLocaleDateString(locale() || 'en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  return (
    <Sheet title={title} id="outlookDaySheet" onClose={onClose}>
      {evs.length ? (
        <ul className="outlook-day-list">
          {evs.map((ev, i) => (
            <li key={i}>
              <button
                type="button"
                disabled={!canEdit}
                onClick={() => onEdit(ev, ev.start)}
                translate={ev.holiday ? undefined : 'no'}
              >
                <i style={{ background: ev.color || ev.calColor || 'currentColor' }} aria-hidden="true" />
                {ev.start !== ev.end ? ev.title : evText(ev, month.cake)}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="dim">Nothing on this day.</p>
      )}
      <div className="actions">
        {onOpenMonth && <Btn onClick={onOpenMonth}>{`Open ${MONTHS[date.getMonth()]} larger`}</Btn>}
        {canEdit && (
          <Btn kind="go" onClick={() => onEdit(null, ds)}>
            + Add on this day
          </Btn>
        )}
      </div>
    </Sheet>
  );
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ------------------- //
// | 🖨️ The month, printed | //
// ------------------- //
// /outlook?print=YYYY-MM (or ?print=1: this month): one month on paper,    //
// in the board's own fonts with its colors made dark enough for white      //
// paper, and the month's 📝 notes under it. The print dialog opens once    //
// it's ready; the bar above it (‹ › 🖨️ ✕) isn't printed.                  //
function PrintMonth({ ym: asked, who }: { ym: string; who: Who | null }) {
  const today = useLive<{ ym: string; today: string }>('api/today', ['calendar']).data;
  const [picked, setPicked] = useState(/^\d{4}-(0[1-9]|1[0-2])$/.test(asked) ? asked : '');
  const ym = picked || today?.ym || '';
  const theme = useLive<Theme>('api/theme', ['theme']).data;
  const notes = useLive<{ ym: string; lines: string[] }>('api/monthnotes?ym=' + ym, ['monthnotes']).data;
  const [data, setData] = useState<MonthData | null>(null);
  const [look, setLook] = useState<Record<string, string> | undefined>();
  const printed = useRef('');
  useEffect(() => {
    if (!ym) return;
    setData(null);
    get<MonthData>('api/month?ym=' + ym).then(setData, () => {});
    get<MonthMeta>('api/meta?ym=' + ym).then(
      m => setLook(m?.look),
      () => setLook(undefined)
    );
  }, [ym]);
  // the print dialog, once for each month opened here, when its letters have loaded
  useEffect(() => {
    if (!data || !theme || printed.current === ym) return;
    printed.current = ym;
    void document.fonts.ready.then(() => setTimeout(() => print(), 150));
  }, [data, theme, ym]);
  const tv = monthVals(theme, look);
  // (in place: the address keeps up, for a reload, but the page is the same one)
  const go = (d: number) => {
    const next = shiftYm(ym, d);
    setPicked(next);
    history.replaceState(null, '', '?print=' + next);
  };
  const lines = notes && notes.ym === ym ? notes.lines : [];
  const taking = useTaking(); // 🙋 each event's face, on paper too
  return (
    <div className="page print-page" id="printMonth">
      <div className="print-bar">
        <Btn onClick={() => go(-1)} aria-label="The month before">
          ‹
        </Btn>
        <Btn kind="go" onClick={() => print()}>
          🖨️ Print
        </Btn>
        <Btn onClick={() => go(1)} aria-label="The month after">
          ›
        </Btn>
        <CloseX onClose={() => navigate(homeHref(who))} label="Back to the calendar" />
      </div>
      {data && (
        <>
          <h1 style={{ fontFamily: (TFONTS[tv.headF] || TFONTS.script).ff }}>
            <span>{MONTHS[data.grid.m - 1]}</span> <span>{data.grid.y}</span>
          </h1>
          <MiniMonth
            data={data}
            bg={1}
            tv={tv}
            baseYear={data.grid.y}
            fontId=""
            wrapNames
            showHeader={false}
            canEdit={false}
            faceOf={taking.faceOf}
            paint={{ '--mini-line': readable(tv.lineC, 1, 1.8), '--ol-scale': 1.35 } as CSSProperties}
          />
          {lines.length > 0 && (
            <section className="print-notes">
              <h2 style={{ fontFamily: (TFONTS[tv.headF] || TFONTS.script).ff }}>This Month</h2>
              <ul>
                {lines.map((l, i) => (
                  <li key={i} translate="no">
                    {l}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}

export function Outlook({ who }: { who: Who | null }) {
  const asked = new URLSearchParams(location.search).get('print');
  return asked ? <PrintMonth ym={asked} who={who} /> : <Outlook6 who={who} />;
}

function Outlook6({ who }: { who: Who | null }) {
  const shell = useShell();
  const canEdit = (who?.rank || 0) >= RANK.family;
  const [menu, setMenu] = useState(false);
  const [showPrefs, setShowPrefs] = useState(false);
  const [prefs, setPrefs] = usePrefs();
  const fontSize: OutlookSize = prefs.size || 'normal';
  const fontId = prefs.font || '';
  const wrapNames = !!prefs.wrap;
  const monthCount: OutlookCount = prefs.count === 4 ? '4' : '6';
  const [startYm, setStartYm] = useState(''); // (looking earlier or later: not kept, so it comes back to this month)
  const [zoomIdx, setZoomIdx] = useState<number | null>(null);
  const [day, setDay] = useState<{ ds: string; idx: number } | null>(null);
  const zoomFrom = useRef<Element | null>(null);
  const dayFrom = useRef<Element | null>(null);
  const closing = useRef(false);
  const tileOf = (i: number) => document.querySelectorAll('.outlook-grid .mini-cal')[i];
  const openMonth = (i: number) => {
    zoomFrom.current = tileOf(i);
    setZoomIdx(i);
  };
  const openDay = (ds: string, idx: number, el: Element) => {
    dayFrom.current = el;
    setDay({ ds, idx });
  };
  const zoomOpen = zoomIdx !== null;
  useLayoutEffect(() => {
    if (zoomOpen) void zoomCard('outlookZoomSheet', zoomFrom.current, false);
  }, [zoomOpen]);
  useLayoutEffect(() => {
    if (day) void zoomCard('outlookDaySheet', dayFrom.current, false);
  }, [day]);
  // closed: back into the month shown now (‹ › may have moved it), or the day
  const closeMonth = () => {
    if (closing.current || zoomIdx === null) return;
    closing.current = true;
    void zoomCard('outlookZoomSheet', tileOf(zoomIdx), true).then(() => {
      closing.current = false;
      setZoomIdx(null);
    });
  };
  const closeDay = () => {
    if (closing.current) return;
    closing.current = true;
    void zoomCard('outlookDaySheet', dayFrom.current, true).then(() => {
      closing.current = false;
      setDay(null);
    });
  };
  const [editing, setEditing] = useState<{ ev: BoardEvent | null; date: string; calendars: WritableCal[] } | null>(
    null
  );

  const today = useLive<{ ym: string; today: string }>('api/today', ['calendar']);
  const theme = useLive<Theme>('api/theme', ['theme']);
  const [months, setMonths] = useState<(MonthData | null)[]>([]);
  const [looks, setLooks] = useState<(Record<string, string> | undefined)[]>([]); // each month's own style

  const effectiveStart = startYm || today.data?.ym || '';
  const countNum = monthCount === '4' ? 4 : 6;
  const yms = useMemo(() => (effectiveStart ? nextMonths(effectiveStart, countNum) : []), [effectiveStart, countNum]);
  const ymsKey = yms.join(',');

  const loadMonths = useCallback(() => {
    if (!yms.length) return;
    Promise.all(yms.map(ym => get<MonthData>('api/month?ym=' + ym).catch(() => null))).then(res => {
      setMonths(res);
    });
    Promise.all(yms.map(ym => get<MonthMeta>('api/meta?ym=' + ym).catch(() => null))).then(res =>
      setLooks(res.map(m => m?.look))
    );
  }, [ymsKey]);

  useEffect(() => {
    loadMonths();
    const offCal = subscribe('calendar', loadMonths);
    const offHello = subscribe('hello', loadMonths);
    const offMeta = subscribe('meta', loadMonths);
    return () => {
      offMeta();
      offCal();
      offHello();
    };
  }, [loadMonths]);

  const updateFontSize = (next: OutlookSize) => setPrefs({ size: next === 'normal' ? undefined : next });
  const updateFontId = (next: string) => setPrefs({ font: next || undefined });
  const updateWrap = (next: boolean) => setPrefs({ wrap: next || undefined });
  const updateCount = (next: OutlookCount) => {
    if (next === '4' && zoomIdx !== null && zoomIdx >= 4) setZoomIdx(null);
    setPrefs({ count: next === '4' ? 4 : undefined });
  };
  const updateStartYm = (next: string) => {
    setStartYm(next);
    setZoomIdx(null);
  };

  const tv = useMemo(() => monthVals(theme.data), [theme.data]);
  const sf = surfaceOf(theme.data?.s || 'slate');
  const lineColor = readable(tv.lineC, sf.lum, 1.8);
  // a month as it is on the board: its own style and background, if it has them (its colors made readable on it)
  const lookOf = (i: number): { tv: ThemeVals; bg: number; paint?: CSSProperties } => {
    const look = looks[i];
    const mtv = look ? monthVals(theme.data, look) : tv;
    const own = !!look?.s && look.s !== sf.id;
    const msf = own ? surfaceOf(look!.s) : sf;
    const line = readable(mtv.lineC, msf.lum, 1.8);
    return {
      tv: mtv,
      bg: msf.lum,
      paint: {
        '--mini-line': line,
        ...(own && { background: `radial-gradient(circle at 50% 40%, ${msf.base[0]}, ${msf.base[1]})` })
      } as CSSProperties
    };
  };
  const baseYear = today.data?.today ? Number(today.data.today.slice(0, 4)) : new Date().getFullYear();
  const scale = OUTLOOK_SCALE[fontSize];
  const zoomedMonth = zoomIdx !== null ? months[zoomIdx] : null;
  const defaultCalendars = useMemo(() => months.find(m => m?.calendars?.length)?.calendars || [], [months]);

  return (
    <div
      className="page outlook-page"
      id="outlook"
      style={
        {
          background: `radial-gradient(circle at 50% 40%, ${sf.base[0]}, ${sf.base[1]})`,
          '--mini-line': lineColor,
          '--ol-scale': scale,
          '--ol-head': Math.max(0.9, Math.min(1.15, scale))
        } as CSSProperties
      }
    >
      <div className="outlook-top">
        {shell.kind === 'none' && (
          <button
            type="button"
            className="btn round outlook-menu"
            aria-label="Menu"
            aria-expanded={menu}
            onClick={() => setMenu(true)}
          >
            ☰
          </button>
        )}
        {yms.length > 0 && (
          <span className="outlook-range-top" style={{ color: readable(tv.numC, sf.lum, 3) }}>
            {/* (each month name its own text, so it's translated) */}
            <span>{MONTHS[Number(yms[0].slice(5)) - 1]}</span> –{' '}
            <span>{MONTHS[Number(yms[yms.length - 1].slice(5)) - 1]}</span>{' '}
            <span>{yms[yms.length - 1].slice(0, 4)}</span>
          </span>
        )}
        <div className="outlook-actions">
          {canEdit && (
            <Btn
              className="outlook-icon-btn"
              onClick={() =>
                setEditing({
                  ev: null,
                  date: today.data?.today || new Date().toISOString().slice(0, 10),
                  calendars: defaultCalendars
                })
              }
            >
              + Add
            </Btn>
          )}
          <button
            type="button"
            className="btn round outlook-icon-btn"
            aria-label="Print a month"
            title="Print a month"
            onClick={() => navigate('outlook?print=' + (yms[0] || '1'))}
          >
            🖨️
          </button>
          <button
            type="button"
            className="btn round outlook-icon-btn"
            aria-label="Outlook settings"
            title="Outlook settings"
            onClick={() => setShowPrefs(true)}
          >
            ⚙️
          </button>
          <div className="outlook-icon-btn">
            <CloseX onClose={() => navigate(homeHref(who))} label="Back to the calendar" />
          </div>
        </div>
      </div>

      {months.length === 0 ? (
        <div className="outlook-empty">{`Loading ${countNum} month outlook…`}</div>
      ) : (
        <div className={'outlook-grid' + (countNum === 4 ? ' four' : '')}>
          {months.map((m, i) =>
            m ? (
              <MiniMonth
                key={m.ym}
                data={m}
                {...lookOf(i)}
                baseYear={baseYear}
                fontId={fontId}
                wrapNames={wrapNames}
                canEdit={canEdit}
                onOpenMonth={() => openMonth(i)}
                onDay={(ds, el) => openDay(ds, i, el)}
                onEvent={ev => setEditing({ ev, date: ev.start, calendars: m.calendars || defaultCalendars })}
              />
            ) : (
              <div key={yms[i] || i} className="mini-cal" />
            )
          )}
        </div>
      )}

      {showPrefs && (
        <Sheet title="Outlook settings" onClose={() => setShowPrefs(false)}>
          <div className="threl">
            <b>Visible months</b>
            <div className="outlook-start-row">
              <Btn disabled={!effectiveStart} onClick={() => updateStartYm(shiftYm(effectiveStart, -1))}>
                ‹ Earlier
              </Btn>
              <Btn disabled={!startYm} onClick={() => updateStartYm('')}>
                This month
              </Btn>
              <Btn disabled={!effectiveStart} onClick={() => updateStartYm(shiftYm(effectiveStart, 1))}>
                Later ›
              </Btn>
            </div>
            {yms.length > 0 && (
              <div className="outlook-range">{`Showing ${formatYm(yms[0])} – ${formatYm(yms[yms.length - 1])}`}</div>
            )}
          </div>
          {canEdit ? (
            <>
              <div className="threl">
                <b>View</b>
                <Segs
                  value={monthCount}
                  onChange={updateCount}
                  label="Number of months"
                  options={[
                    ['4', '4 months'],
                    ['6', '6 months']
                  ]}
                />
              </div>
              <div className="threl">
                <b>Event font</b>
                <FontPicker
                  value={fontId || tv.evF}
                  onChange={updateFontId}
                  keyOf={b => b.id}
                  classic
                  size={18}
                  label="Event font"
                />
              </div>
              <div className="threl">
                <b>Event font size</b>
                <Segs
                  value={fontSize}
                  onChange={updateFontSize}
                  label="Event font size"
                  options={[
                    ['xs', 'Tiny'],
                    ['sm', 'Small'],
                    ['normal', 'Normal'],
                    ['lg', 'Large'],
                    ['xl', 'Extra large']
                  ]}
                />
              </div>
              <div className="threl">
                <label className="tick">
                  <input type="checkbox" checked={wrapNames} onChange={e => updateWrap(e.target.checked)} /> Wrap event
                  names
                </label>
              </div>
            </>
          ) : (
            <p className="dim">The rest of this screen’s outlook is set in the admin console → 📺 Screens.</p>
          )}
          <div className="actions">
            <Btn kind="go" onClick={() => setShowPrefs(false)}>
              Done
            </Btn>
          </div>
        </Sheet>
      )}

      {zoomedMonth && zoomIdx !== null && (
        <Sheet
          title={`${MONTHS[zoomedMonth.grid.m - 1]} ${zoomedMonth.grid.y}`}
          id="outlookZoomSheet"
          tall
          onClose={closeMonth}
        >
          <div
            className="outlook-zoom-wrap"
            style={
              {
                '--ol-scale': scale,
                // its background behind it, so its colors read as they do on the board
                background: `radial-gradient(circle at 50% 40%, ${surfaceOf((looks[zoomIdx]?.s || sf.id)!).base.join(', ')})`,
                padding: 8,
                borderRadius: 10
              } as CSSProperties
            }
          >
            <div className="outlook-zoom-nav">
              <Btn disabled={zoomIdx <= 0} onClick={() => setZoomIdx(i => (i !== null && i > 0 ? i - 1 : i))}>
                ‹ Prev month
              </Btn>
              {canEdit && (
                <Btn
                  kind="go"
                  onClick={() =>
                    setEditing({
                      ev: null,
                      date: `${zoomedMonth.ym}-01`,
                      calendars: zoomedMonth.calendars || defaultCalendars
                    })
                  }
                >
                  + Add event
                </Btn>
              )}
              <Btn onClick={() => navigate('outlook?print=' + zoomedMonth.ym)}>🖨️ Print</Btn>
              <Btn
                disabled={zoomIdx >= months.length - 1}
                onClick={() => setZoomIdx(i => (i !== null && i < months.length - 1 ? i + 1 : i))}
              >
                Next month ›
              </Btn>
            </div>
            <MiniMonth
              data={zoomedMonth}
              {...lookOf(zoomIdx)}
              baseYear={baseYear}
              fontId={fontId}
              wrapNames={wrapNames}
              showHeader={false}
              canEdit={canEdit}
              onDay={(ds, el) => openDay(ds, zoomIdx, el)}
              onEvent={
                canEdit
                  ? ev => setEditing({ ev, date: ev.start, calendars: zoomedMonth.calendars || defaultCalendars })
                  : undefined
              }
            />
          </div>
        </Sheet>
      )}

      {day && months[day.idx] && (
        <DaySheet
          ds={day.ds}
          month={months[day.idx]!}
          canEdit={canEdit}
          onClose={closeDay}
          onOpenMonth={
            zoomIdx === null
              ? () => {
                  setDay(null);
                  openMonth(day.idx);
                }
              : undefined
          }
          onEdit={(ev, date) => {
            setDay(null);
            setEditing({ ev, date, calendars: months[day.idx]!.calendars || defaultCalendars });
          }}
        />
      )}

      {editing && (
        <EventEditor
          ev={editing.ev}
          date={editing.date}
          calendars={editing.calendars}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            loadMonths();
          }}
        />
      )}

      {menu && <Menu who={who} here="outlook" onClose={() => setMenu(false)} />}
    </div>
  );
}
