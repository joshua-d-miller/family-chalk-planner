/*
===============================================================================
 Family Chalk Planner | Screens | Board | Board.tsx
===============================================================================
 Version:   1.7.1
 Author:    Joshua D. Miller, Colby Way, Claude
 Created:   2026-11-07
 Updated:   2027-01-01

 Purpose:
     The board: the month, the art on it, and the right-hand column, on
     the board's surface. It's laid out at 1252 x 642 board pixels and
     scaled to fill the screen. Text and art are vector, so they're sharp
     at any size; the surface texture is painted at the screen's real
     resolution (4K included).

 How it fits:
     The same board is the wall (/), a tablet (/edit) and a family screen.
     The wall only shows; a tablet changes everything; a family screen (a
     shared touch screen in the kitchen) adds events and decorates. The
     month grid, the right-hand column, the art and the editing cards are
     drawn by the files beside this one; this one holds them together.

 Used by:
     web/src/App.tsx
     web/src/board/editors/BorderEditor.tsx
     web/src/board/editors/PhotosEditor.tsx
     web/src/board/editors/TitleEditor.tsx
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 0.13.0    2026-11-07   joshua    The board in React (wall view, next/board):
                        claude    month, events, art, notes column; sharp at
                        colby     4K.

                                  The new board: the family's style, each
                                  month's title and holiday border, polaroids,
                                  drawn jars.

                                  The new wall board: the overnight slideshow,
                                  the photo frame, the day view, reminders and
                                  timers.

                                  The new board on a tablet (next/edit):
                                  events, the month's title and border, the
                                  board style.

                                  ... and 2 more (the board rebuilt in React
                                  and TypeScript)

 0.14.0    2026-11-07   joshua    Every button on the bar has an icon and a
                        claude    word.

                                  Fits above the tab bar; + Add event on its
                                  own; a swipe to chores in place.

 0.14.1    2026-11-08   joshua    Tells the pages how big its cork is.
                        claude

 0.14.2    2026-11-08   joshua    Fits into what's visible; tells the tab bar
                        claude    while drawing or zoomed in.

 0.15.0    2026-11-08   joshua    Week view (a button on the cork; on the wall,
                        claude    a tap on the month name).

                                  A week keeps its own drawings; 🗒️ Notes on
                                  the cork.

 0.15.1    2026-11-10   joshua    Says when the calendar can't be reached.
                        claude

                                  Art over events: she's asked once whether it
                                  hides them or sits behind the writing; art
                                  over the grid's leftover days hides their
                                  events by itself.

 0.16.0    2026-11-11   joshua    A month's own colors; the cake setting in the
                        claude    day view.

                                  Tells the pages where its cork is.

 0.16.1    2026-11-11   joshua    Draws a month in its own style when it has
                        claude    one.

 0.17.0    2026-11-12   joshua    A screen with the ☰ button instead of the
                        colby     cork: the board gets the cork's room, and
                        claude    never moves for the button or the drawing
                                  tools (they pop over beside it).

                                  ⭐ Pictures beside Draw / Decorate: straight
                                  to the pictures.

 1.1.0    2026-11-17   joshua    A photo of your own as the background
                        claude    (dimmed).
                                  What Apple or Google say, when the calendar
                                  can't be reached.

 1.1.2    2026-11-20   joshua    This month's own background, if it has one.
                        claude

 1.2.0    2026-11-21   joshua    🗓️ Week from today (today and the next 6
                        colby     days) on a screen that picks it, with the
                        claude    events of both months a week can span
                                  (Colby Way built it too, on his board).
                                  🗓️ Week's Split View (Colby Way's idea), and
                                  ⚙️ Week in its tools.
                                  From Colby Way's board: a tap on a reward
                                  jar opens it big; the − / + / Fit buttons
                                  can be hidden; a tap on the month's name
                                  reloads a screen that edits; the menu in the
                                  Notes column (his dock), and ▶ Slideshow
                                  from it on a tablet too.
                                  Two quick taps on a family screen's ‹ or ›
                                  no longer start the photo frame.
                                  A family screen sets the month's title too.
                                  A low-power screen: no moving weather, GIFs
                                  or fades, and the chalk drawn at 1x.

 1.2.1    2026-11-22   joshua    Drawn at the screen's own resolution
                        claude    (zoom, not a stretched layer); the Notes
                                  column can be off, and the calendar and
                                  its art take its room.

 1.2.4    2026-11-22   joshua    Split View hands the Notes column what's
                        claude    under the week, not just the weather.

 1.2.6    2026-11-22   joshua    The art on a layer of its own, except
                        claude    zoomed in to draw.

 1.2.7    2026-11-23   joshua    The photos read safely when the board's
                        claude    answer didn't come through whole.

 1.3.0    2026-11-26   joshua    The editors, the picture library and the
                        claude    drawing tools are downloaded on their own,
                                  ahead on a screen that edits, never by a
                                  wall. The month arrows can fade or go;
                                  a tap on the month's name picks a month;
                                  a swipe goes to the first pinned page;
                                  overnight it can dim, go black or turn the
                                  screen off, and nothing moves under it;
                                  it tells the console what it shows now;
                                  the first tap after it says good morning;
                                  a wall starts again fresh once a night;
                                  the dots, swiped back to; the chalk look.

 1.3.0    2026-11-28   joshua    The polaroids and the slideshow from the
                        claude    album picked for them. Screen care: a paired
                                  screen's board moves a pixel every 15
                                  minutes.

 1.4.0     2026-11-28   joshua    Big days: a border and confetti.
                        claude

                                  Says when the night ends, with a screen off.

 1.4.0     2026-11-30   joshua    📍 Back to today.
                        colby
                        claude

 1.5.0    2026-12-05   joshua    School lunch on its days (lib/lunch.ts);
                        claude    🗂️ Past months in Draw (the month's
                                  pieces placed like a stamp). A placed
                                  stamp or piece is asked about the events
                                  under it afresh.

                                  When nobody's around: black (or off) after
                                  the quiet minutes; a touch or motion wakes
                                  it.

                                  ✍️ A new month draws itself in on a screen's
                                  first tap (then good morning, on the 1st).

                                  ⭐ Pictures counts the kids' stickers waiting
                                  for a signed-in grown-up.

                                  Pictures know which month is on the screen,
                                  so a kid's sticker put on the board while
                                  it's open draws itself in.

                                  Pictures knows a signed-in grown-up (who
                                  decides the kids' stickers).

                                  "Tap the board where it should go" shows
                                  while the board asks whether to hide events
                                  under art (neither showed, so a picture
                                  couldn't be placed).

                                  Pictures knows a family screen (no ✕ on the
                                  library's stamps and GIFs).

 1.6.0    2026-12-13   colby     The month's event size from 🎨 Board style
                        joshua    (Colby Way's).
                        claude
                                  ✍️ Write in: tap a day and write in it, like
                                  a paper planner (WriteIn.tsx).

 1.6.0    2026-12-15   joshua    🗓️ Plan next week (on Sundays, and as a quick
                        claude    button); the month's notes follow the month
                                  shown.

 1.6.0    2026-12-15   joshua    A sticker put on a day can become that day's
                        claude    event.

 1.6.0    2026-12-15   joshua    A pen line while writing in: through an
                        claude    event, cancel it; across days, an event over
                                  them.

 1.6.0    2026-12-15   joshua    ▤ Minimal (an idea from Jon Schiavi): the
                        claude    board at the screen's own size, the month and
                                  today; Plain's colors.

 1.7.0     2026-12-23   joshua    🙋 Who's taking each event, on it; ⚠️
                        claude    clashes; 🎀 the board decorating itself.
 1.7.0     2026-12-24   joshua    Opening Settings comes from
                        claude    lib/settingsOpen.tsx, so the wall doesn't
                                  download Settings to start.
 1.7.0     2026-12-24   joshua    The board's surface is pictures painted ahead
                        claude    of time (lib/surfaceBg.ts), not painted as
                                  the screen starts.
 1.7.0     2026-12-26   joshua    A tap in the page's first moment isn't a
                        claude    double tap.

 1.7.1     2027-01-01   joshua    A phone's month shows its events as dots.
                        claude
===============================================================================
*/

import { useTaking } from './Taking.tsx';
import { MonthDrawsIn } from './MonthDrawsIn.tsx';
import { useMonthDrawsIn } from '../lib/monthDrawsIn.ts';
import { Waiting } from './draw/KidsPack.tsx';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import { useLive, useOnline } from '../lib/live.ts';
import { useWeekFrom, useWeekView } from '../lib/weekFrom.ts';
import { showSettings } from '../lib/settingsOpen.tsx';
import { Split } from './Split.tsx';
import { useHideZoom } from '../lib/zoomControls.ts';
import { useBoardFit } from '../lib/boardFit.ts';
import { useMinimal } from '../lib/minimal.ts';
import { photoBackground, seasonOf, surfaceOf } from '../lib/surface.ts';
import { surfaceBg } from '../lib/surfaceBg.ts';
import type { Who } from '../lib/who.ts';
import { Art } from './Art.tsx';
import type { ArtItem } from './Art.tsx';
import { MONTHS, Month, addDays, weekOf } from './Month.tsx';
import type { Bins, Border, MonthData } from './Month.tsx';
import type { Photos } from './photos.ts';
import { DEFAULT_TITLE, Title } from './Title.tsx';
import type { TitleStyle } from './Title.tsx';
import { TitlePhotos, titlePool } from './TitlePhotos.tsx';
import type { Side } from './TitlePhotos.tsx';
import { DayView, ReminderAlert, TimerDone } from './Alerts.tsx';
import { Notes } from './Notes.tsx';
import { useNotesCol } from '../lib/notesCol.ts';
import { boardScaleStyle } from '../lib/zoomFit.ts';
import { WeatherMotion } from './Weather.tsx';
import { Slideshow, useSlides, NightClock } from './Slideshow.tsx';
import { later } from '../lib/later.tsx';
import { MonthPicker } from './MonthPicker.tsx';
import { nightAlbum } from './night.ts';
import { ARROWS_FADE_MS, arrowsDefault, useMyArrows } from '../lib/arrows.ts';
import { useOffHours } from '../lib/offHours.ts';
import { idleNow, useIdleOff, wakeMinutes } from '../lib/idleOff.ts';
import { useMotion } from '../lib/motion.ts';
import { grainTile } from '../lib/chalk.ts';
import { awakeNow, letScreenSleep } from '../lib/wallScreen.ts';
import type { TitleDraft } from './editors/TitleEditor.tsx';
import type { BoardEvent } from './Month.tsx';
import { FAB_BAND, Strip } from './Strip.tsx';
import { PenMarks } from './PenMarks.tsx';
import type { PenMark } from './pen.ts';
import { locale } from '../../../shared/i18n.ts';
import { navigate } from '../lib/nav.ts';
import { homeHref } from '../routes.ts';
import { useBarZoom, usePins, useShell, visibleHeight } from '../ui/Shell.tsx';
import { isSwipe, swipeOffBoard } from '../lib/swipePages.ts';
import { BackDots } from '../ui/SwipeDots.tsx';
import { DrawLayer, firstPen, isPosca, recolor, touches } from './draw/Draw.tsx';
import type { Pen } from './draw/Draw.tsx';
import type { Stamp } from './draw/Library.tsx';
import { useArt } from './draw/useArt.ts';
import { coveredBy, writingOn } from './cover.ts';
import type { Writing } from './cover.ts';
import { upNow } from '../lib/decorate.ts';
import type { DecorSetting } from '../lib/decorate.ts';
import { BORDER_PAD, CAL, CAL_WIDE, SLATE_H, relayout, stretchX, stretchY, unionBox, xform } from './geom.ts';
import { post, url as apiUrl } from '../lib/api.ts';
import { CLIENT } from './draw/useArt.ts';
import { RANK } from '../lib/who.ts';
import type { ArtItem as Item } from './Art.tsx';
import { EV_SCALE, monthVals, themeCss } from './theme.ts';
import type { Theme } from './theme.ts';
import { Confetti, useBigDay } from './BigDay.tsx';
import { lunchEvents, useLunchDays, useShownMenus } from '../lib/lunch.ts';
import './board.css';
import './edit.css';

const FRESH_AFTER = 20 * 3600e3; // up this long: starts again fresh, once a night
// where the board sits, in turn (screen care): a pixel each way round a little square
const NUDGES = ['0 0', '1px 0', '1px 1px', '0 1px', '-1px 1px', '-1px 0', '-1px -1px', '0 -1px', '1px -1px'];

// what only editing uses, downloaded on its own (a wall never needs it); fetched ahead on a screen that edits
const tools = () => import('./draw/Tools.tsx');
const EDITING = {
  EventEditor: later(() => import('./EventEditor.tsx').then(m => m.EventEditor)),
  WriteIn: later(() => import('./WriteIn.tsx').then(m => m.WriteIn)),
  PlanWeek: later(() => import('./PlanWeek.tsx').then(m => m.PlanWeek)),
  MinimalPanel: later(() => import('./MinimalPanel.tsx').then(m => m.MinimalPanel)),
  Agenda: later(() => import('./MinimalPanel.tsx').then(m => m.Agenda)),
  BorderEditor: later(() => import('./editors/BorderEditor.tsx').then(m => m.BorderEditor)),
  StyleEditor: later(() => import('./editors/StyleEditor.tsx').then(m => m.StyleEditor)),
  TitleEditor: later(() => import('./editors/TitleEditor.tsx').then(m => m.TitleEditor)),
  PhotosEditor: later(() => import('./editors/PhotosEditor.tsx').then(m => m.PhotosEditor)),
  NotesEditor: later(() => import('./editors/NotesEditor.tsx').then(m => m.NotesEditor)),
  Library: later(() => import('./draw/Library.tsx').then(m => m.Library)),
  PastMonths: later(() => import('./draw/PastMonths.tsx').then(m => m.PastMonths)),
  Tools: later(() => tools().then(m => m.Tools)),
  TextSheet: later(() => tools().then(m => m.TextSheet)),
  RecolorSheet: later(() => tools().then(m => m.RecolorSheet)),
  SaveStampSheet: later(() => tools().then(m => m.SaveStampSheet))
};
const { EventEditor, BorderEditor, StyleEditor, TitleEditor, PhotosEditor, NotesEditor, Library, PastMonths } = EDITING;
const { PlanWeek } = EDITING;
const { Tools, TextSheet, RecolorSheet, SaveStampSheet } = EDITING;

const W = 1252;
const NO_ART: never[] = []; // (▤ Minimal: the art is set aside, never changed)
const CORK = 50; // the strip under the board on a tablet
const EDIT_FRAME = 14; // a tablet's board has a wooden frame unless the family set one

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ---------------------- //
// | A month's settings | //
// ---------------------- //
export type MonthMeta = {
  hideTitle?: boolean;
  title?: TitleStyle;
  defaultTitle?: TitleStyle;
  side?: Side;
  border?: Border;
  borderYearly?: boolean;
  borderOff?: boolean; // none this year, picked by the family (so none of the board's either)
  artPad: number;
  boardPad?: number;
  look?: Record<string, string>; // this month's own colors, over the board style's
};

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ----------------------------------- //
// | Fitting the board to the screen | //
// ----------------------------------- //
// The board is always 1252 by 642, scaled to fit; a tablet adds the cork    //
// strip and the wooden frame around it.                                     //
function useFit(pad: number, h: number, below = 0, w = W) {
  // below: the tab bar's height on a phone or tablet (the board fits above it)
  const calc = () => {
    const scale = Math.min(innerWidth / (w + 2 * pad), (visibleHeight() - below) / (h + 2 * pad));
    // (the chalk and surface textures: painted at the screen's own resolution, never stretched up)
    return { scale, res: Math.max(1, Math.min(4, Math.ceil(scale * (devicePixelRatio || 1) * 4 - 0.01) / 4)) };
  };
  const [fit, setFit] = useState(calc);
  useEffect(() => {
    const on = () => setFit(calc());
    on();
    addEventListener('resize', on);
    window.visualViewport?.addEventListener('resize', on);
    return () => {
      removeEventListener('resize', on);
      window.visualViewport?.removeEventListener('resize', on);
    };
  }, [pad, h, below, w]);
  return fit;
}

// how tall the slate is drawn on this screen: 642, or (filling the screen) as tall as its shape allows
function useSlateH(fill: boolean, pad: number, below: number, bar: number) {
  const calc = () => {
    if (!fill) return SLATE_H;
    const tall = ((visibleHeight() - bar) / innerWidth) * (W + 2 * pad) - 2 * pad - below;
    return Math.round(Math.max(SLATE_H, Math.min(SLATE_H * 1.5, tall)));
  };
  const [h, setH] = useState(calc);
  useEffect(() => {
    const on = () => setH(calc());
    on();
    addEventListener('resize', on);
    window.visualViewport?.addEventListener('resize', on);
    return () => {
      removeEventListener('resize', on);
      window.visualViewport?.removeEventListener('resize', on);
    };
  }, [fill, pad, below, bar]);
  return h;
}

const MON3 = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
// '2026-12-03' as "Dec 3" (a bar across several days has no one day)
const dayName = (d: string) => (d ? `${MON3[+d.slice(5, 7) - 1]} ${+d.slice(8)}` : 'several days');

const addMonths = (ym: string, n: number) => {
  const d = new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7) - 1 + n, 1));
  return d.toISOString().slice(0, 7);
};

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ------------------------ //
// | What is being edited | //
// ------------------------ //
type Editing =
  | { k: 'event'; ev: BoardEvent | null; date: string }
  | { k: 'title' }
  | { k: 'border' }
  | { k: 'style' }
  | { k: 'text'; item: Item | null; at: [number, number] }
  | { k: 'recolor' }
  | { k: 'library' }
  | { k: 'past' }
  | { k: 'stamp' }
  | { k: 'photos' }
  | { k: 'notes' }
  | { k: 'months' }
  | { k: 'plan' }
  | null;

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ------------- //
// | The board | //
// ------------- //
export function Board({
  who,
  edit = false,
  weekly = false
}: {
  who: Who | null;
  edit?: boolean;
  weekly?: boolean; // the Week page: one week at a time
}) {
  // --------------------------------- //
  // | Wall, tablet or family screen | //
  // --------------------------------- //
  // A family screen (a shared touch screen in the kitchen): decorates and   //
  // adds events, frameless, with the wall's photo frame and slideshow; the  //
  // month's title and the board's look are set from a tablet                //
  const family = edit && !who?.user && who?.device?.role === 'family';
  useEffect(() => {
    if (edit) for (const part of Object.values(EDITING)) part.fetch(); // ready before the first tap
  }, [edit]);
  const hideZoom = useHideZoom(); // ⚙️ Settings → This screen: no − / + / Fit buttons
  // the month arrows: always there, or fading when nobody's touching the screen (back with any tap)
  const arrows = useMyArrows() ?? arrowsDefault(who);
  const [quiet, setQuiet] = useState(false);
  const quietT = useRef(0);
  const wake = useCallback(() => {
    setQuiet(false);
    clearTimeout(quietT.current);
    if (arrows === 'fade') quietT.current = window.setTimeout(() => setQuiet(true), ARROWS_FADE_MS);
  }, [arrows]);
  useEffect(() => {
    wake();
    return () => clearTimeout(quietT.current);
  }, [wake]);
  const today = useLive<{ today: string; ym: string; weekStart?: number; time24: boolean }>('api/today', [
    'calendar'
  ]).data;
  const [ym, setYm] = useState<string | null>(null);
  // ------------------- //
  // | Month or a week | //
  // ------------------- //
  // 📅 Calendar shows the month; 🗓️ Week (its own page) one week: its      //
  // first day in wk (null is this week). A week belongs to the month of its //
  // middle day.                                                             //
  // A screen can start its week on today instead (today and the next 6     //
  // days); its arrows then go 7 days at a time from there.                  //
  const [wk, setWk] = useState<string | null>(null);
  const weekFrom = useWeekFrom();
  useEffect(() => setWk(null), [weekFrom]); // (a week picked before would start on the other day)
  const thisWeek = today?.today
    ? weekFrom === 'today'
      ? today.today
      : weekOf(today.today, today.weekStart || 0)
    : null;
  const week = weekly ? wk || thisWeek : null;
  // Split View (⚙️ Settings → Week): the week as a band, and one or two spaces under it
  const weekView = useWeekView();
  const split = !!week && weekView.split;
  const shown = week ? addDays(week, 3).slice(0, 7) : ym || today?.ym || null;
  const month = useLive<MonthData>(shown ? `api/month?ym=${shown}` : 'api/today', ['calendar']);
  // a week from today can reach past the days its month's grid has (Sun 28 Feb, when March starts on a
  // Sunday): the other month's events too
  const otherYm = week ? [week.slice(0, 7), addDays(week, 6).slice(0, 7)].find(x => x !== shown) || null : null;
  const other = useLive<MonthData>(otherYm ? `api/month?ym=${otherYm}` : 'api/today', ['calendar']);
  // the art: the month's, or in the week view the week's own (kept under its first day)
  const artKey = week || shown;
  const art = useLive<ArtItem[]>(artKey ? `api/art?ym=${artKey}` : 'api/today', [
    'stroke',
    'remove',
    'update',
    'undo',
    'clear',
    'restore',
    'meta'
  ]);
  const metaLive = useLive<MonthMeta>(shown ? `api/meta?ym=${shown}` : 'api/today', ['meta']);
  const meta = metaLive.data;
  const photos = useLive<Photos>('api/photos', ['photos']).data; // the board's own album, and the photo settings
  // which album shows where (⚙️ Settings → Photos): the time overnight's, else the month's, else the usual;
  // only an album that's still there (else the board's own). Fetched only when it isn't the board's own
  const pc = photos?.cfg;
  const real = (a?: string) => (a && photos?.albums?.some(x => x.id === a) ? a : '');
  const monthOf = (ym?: string | null) => (ym ? String(Number(ym.slice(5, 7))) : '');
  const slidesAlbum = real(nightAlbum(pc)) || real(pc?.months?.[monthOf(today?.ym)]) || real(pc?.slides);
  const polAlbum = real(pc?.months?.[monthOf(shown)]) || real(pc?.polaroids);
  const albumAt = (a: string) => (a ? `api/photos?album=${encodeURIComponent(a)}` : '');
  const slidesOwn = useLive<Photos>(albumAt(slidesAlbum), ['photos']).data;
  const polOwn = useLive<Photos>(albumAt(polAlbum), ['photos']).data;
  const slidePhotos = slidesAlbum ? slidesOwn : photos;
  const polPhotos = polAlbum ? polOwn : photos;
  // the wooden frame: a tablet's, unless this screen leaves it off (🎨 Board style → Style: a screen in a
  // frame of its own); and whether the board fills the screen (⚙️ Settings → This screen)
  const boardFit = useBoardFit();
  const pad = boardFit.noFrame
    ? 0
    : meta && 'artPad' in meta
      ? (meta.boardPad ?? (edit && !family ? EDIT_FRAME : 0))
      : edit && !family
        ? EDIT_FRAME
        : 0;
  const shell = useShell();
  // ------------------------------- //
  // | The cork, or the ☰ button | //
  // ------------------------------- //
  // A screen that picked the ☰ button has no cork under the board, so the   //
  // board grows into its room, and never moves for the button or tools.    //
  const [drawing, setDrawing] = useState(false);
  const side = edit && shell.kind === 'cork' ? shell.side : null;
  const corkH = edit && !side ? CORK : 0;
  // ---------------------- //
  // | Filling the screen | //
  // ---------------------- //
  // The board is 1252 wide and 642 tall: on a screen that isn't as wide as  //
  // that (16:9, 16:10) it leaves bands above and below. Filling the screen  //
  // draws it taller instead (never shorter, at most half as tall again):    //
  // the days get taller, and art on them moves down with them.              //
  const fullH = useSlateH(boardFit.fill, pad, corkH, shell.navH);
  // ▤ Minimal (lib/minimal.ts): the board drawn at the screen's own size (nothing scaled down), the month
  // on top and today under it when it's standing up, the month and today side by side when it's sideways
  const mini = useMinimal(!edit);
  const bw = mini.on ? Math.max(320, Math.round(innerWidth - 2 * pad)) : W;
  const slateH = mini.on ? Math.max(360, Math.round(visibleHeight() - shell.navH - corkH - 2 * pad)) : fullH;
  const portrait = mini.on && innerHeight > innerWidth;
  const [phoneView, setPhoneView] = useState<'list' | 'month' | null>(null);
  const listView = mini.phone && (phoneView ?? (mini.list ? 'list' : 'month')) === 'list';
  const monthH = !mini.on ? slateH : portrait ? Math.round(slateH * (mini.phone ? 0.62 : 0.56)) : slateH;
  const bh = slateH + corkH;
  const barZ = useBarZoom();
  // the ☰ button floats over the board's bottom corner (the board keeps its size); on the right it's
  // over the bottom of the Notes column, whose list stops above it
  const fit = useFit(pad, bh, shell.navH, bw);
  // the menu in the Notes column: the row its buttons go in (then nothing floats over the board)
  const [dockEl, setDockEl] = useState<HTMLElement | null>(null);
  const fabClear = (() => {
    if (side !== 'right' || drawing || shell.dock) return 0;
    const areaH = visibleHeight() - shell.navH;
    const boardBottom = (areaH + (bh + 2 * pad) * fit.scale) / 2; // the board is centred on the screen
    const overlap = boardBottom - (innerHeight - FAB_BAND * barZ);
    return overlap > 0 ? Math.ceil(overlap / fit.scale) : 0; // in board pixels
  })();
  // the pages' cork is drawn the same size as this one
  const { kind: shellKind, setCorkZ, setBusyBoard } = shell;
  // (and where it is: a board that doesn't fill the screen leaves its cork above the bottom or in from the sides,
  // and the pages' cork goes in exactly the same place, so moving between them only the middle changes)
  useLayoutEffect(() => {
    if (!edit || shellKind !== 'cork' || side) return;
    const tell = () => {
      const r = document.querySelector('#board > .cork, #board .cork:not(.corkbar)')?.getBoundingClientRect();
      setCorkZ(
        fit.scale,
        r && r.width
          ? {
              left: Math.round(r.left),
              width: Math.round(r.width),
              bottom: Math.max(0, Math.round(innerHeight - r.bottom))
            }
          : undefined
      );
    };
    tell();
    const t = setTimeout(tell, 300); // once the board has settled (fonts, the first layout)
    return () => clearTimeout(t);
  }, [edit, shellKind, side, setCorkZ, fit.scale]);
  // ---------------------- //
  // | Zooming in to draw | //
  // ---------------------- //
  // A tablet zooms in to draw: pinch, or the − / + / Fit buttons            //
  const [zoom, setZoom] = useState({ z: 1, x: 0, y: 0 });
  // the art on a layer of its own over the calendar (board.css), but not zoomed in to draw: a layer keeps the
  // scale it was drawn at, and would be a stretched, soft copy at 2x or 4x
  const artLayer = zoom.z === 1;
  // the surface and chalk grain are painted for the zoom once it settles (not on every step of a pinch)
  const [settled, setSettled] = useState(1);
  useEffect(() => {
    const t = setTimeout(() => setSettled(zoom.z), 300);
    return () => clearTimeout(t);
  }, [zoom.z]);
  // (a low-power screen: the chalk drawn at 1x, however sharp the screen)
  const res = boardFit.low
    ? 1
    : Math.max(1, Math.min(4, Math.ceil(fit.scale * settled * (devicePixelRatio || 1) * 4 - 0.01) / 4));
  const zoomTo = (z: number, at?: [number, number]) =>
    setZoom(cur => {
      const z1 = Math.max(1, Math.min(4, z));
      if (z1 === 1) return { z: 1, x: 0, y: 0 };
      const [mx, my] = at || [0, 0]; // about this point, from the middle of the screen
      const k = z1 / cur.z;
      const lim = (v: number, size: number) => Math.max(-size, Math.min(size, v));
      return {
        z: z1,
        x: lim(mx - (mx - cur.x) * k, (fit.scale * z1 * (bw + 2 * pad)) / 2),
        y: lim(my - (my - cur.y) * k, (fit.scale * z1 * (bh + 2 * pad)) / 2)
      };
    });
  const pinch = useRef<{ d: number; z: number; mx: number; my: number; x: number; y: number } | null>(null);
  const pts = useRef(new Map<number, [number, number]>());
  const pinchMove = () => {
    const p = [...pts.current.values()];
    if (p.length < 2 || !pinch.current) return;
    const d = Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]);
    const mx = (p[0][0] + p[1][0]) / 2 - innerWidth / 2;
    const my = (p[0][1] + p[1][1]) / 2 - innerHeight / 2;
    const s0 = pinch.current;
    const z1 = Math.max(1, Math.min(4, (s0.z * d) / s0.d));
    if (z1 === 1) return setZoom({ z: 1, x: 0, y: 0 });
    const k = z1 / s0.z;
    setZoom({ z: z1, x: mx - (s0.mx - s0.x) * k, y: my - (s0.my - s0.y) * k });
  };
  const touchHandlers = edit
    ? {
        onPointerDownCapture: (e: PointerEvent) => {
          if (e.pointerType !== 'touch') return;
          touches.add(e.pointerId);
          pts.current.set(e.pointerId, [e.clientX, e.clientY]);
          if (pts.current.size === 2) {
            const p = [...pts.current.values()];
            pinch.current = {
              d: Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]) || 1,
              z: zoom.z,
              mx: (p[0][0] + p[1][0]) / 2 - innerWidth / 2,
              my: (p[0][1] + p[1][1]) / 2 - innerHeight / 2,
              x: zoom.x,
              y: zoom.y
            };
          }
        },
        onPointerMoveCapture: (e: PointerEvent) => {
          if (e.pointerType !== 'touch' || !pts.current.has(e.pointerId)) return;
          pts.current.set(e.pointerId, [e.clientX, e.clientY]);
          if (pinch.current) pinchMove();
        },
        onPointerUpCapture: (e: PointerEvent) => {
          touches.delete(e.pointerId);
          pts.current.delete(e.pointerId);
          if (pts.current.size < 2) pinch.current = null;
        },
        onPointerCancelCapture: (e: PointerEvent) => {
          touches.delete(e.pointerId);
          pts.current.delete(e.pointerId);
          if (pts.current.size < 2) pinch.current = null;
        }
      }
    : {};
  const extras = useLive<{
    bins: Bins;
    weather: { now: { temp: number }; today: { hi: number; lo: number } } | null;
  }>('api/extras', ['extras']).data;
  // the Notes column: this screen (or the board) can leave it off on the month or the week, and the
  // calendar takes its room
  const notesOn = useNotesCol(week ? 'week' : 'month').on;
  const calW = notesOn ? CAL.w : CAL_WIDE;
  const savedTheme = useLive<Theme>('api/theme', ['theme']).data;
  const [themeDraft, setThemeDraft] = useState<Theme | null>(null);
  const [lookDraft, setLookDraft] = useState<Record<string, string> | null>(null); // this month's colors, being picked
  const theme = themeDraft || savedTheme;
  // ------------- //
  // | The cards | //
  // ------------- //
  // One card is open at a time; the drafts show on the board while it is    //
  // open, and are saved (or thrown away) when it closes.                    //
  const [editing, setEditing] = useState<Editing>(null);
  const [titleDraft, setTitleDraft] = useState<TitleDraft | null>(null);
  const [borderDraft, setBorderDraft] = useState<Border | null | undefined>(undefined);
  // the background: this month's own, if it has one, else the board's
  const monthBg = (lookDraft || (meta && 'artPad' in meta ? meta.look : undefined)) as
    Record<string, string> | undefined;
  const bgOf = monthBg?.s ? { s: monthBg.s, img: monthBg.img } : { s: theme?.s, img: theme?.img };
  const sf = surfaceOf(bgOf.s || 'slate');
  // the events' colors, readable on what's behind them (▤ Minimal's Plain: white, or near black)
  const evBg = mini.plain === 'light' ? 1 : mini.plain === 'dark' ? 0.04 : sf.lum;
  const season = theme?.z && shown ? seasonOf(+shown.slice(5, 7), false) : '';
  const photoBg = sf.id === 'photo' && bgOf.img ? bgOf.img : null; // a photo of your own
  useEffect(() => {
    document.body.classList.add('boardpage');
    return () => document.body.classList.remove('boardpage');
  }, []);
  // the wall follows the current month; a tablet goes back to it after 3 minutes untouched
  useEffect(() => {
    if (!edit && today && ym && ym !== today.ym) setYm(null);
    if (!edit && wk) setWk(null);
  }, [today, ym, wk, edit]);
  const [touched, setTouched] = useState(0);
  useEffect(() => {
    if (!edit || !(ym || wk) || editing) return;
    const t = setTimeout(
      () => {
        setYm(null);
        setWk(null);
      },
      3 * 60 * 1000
    );
    return () => clearTimeout(t);
  }, [edit, ym, wk, touched, editing]);

  // the board style, or this month's own style, with its tweaks
  const monthLook = lookDraft || (meta && 'artPad' in meta ? meta.look : undefined);
  const tv = useMemo(() => monthVals(theme, monthLook), [theme, monthLook]);
  // (▤ Minimal's Plain: the style's colors made readable on white or near black, with thin plain lines)
  const css = useMemo(
    () =>
      mini.plain
        ? themeCss(
            {
              ...tv,
              grid: 'straight',
              chalk: 'none',
              lineW: 'thin',
              lineC: mini.plain === 'light' ? '#C9C9C4' : '#48484A'
            },
            evBg
          )
        : themeCss(tv, sf.lum),
    [tv, sf.lum, mini.plain, evBg]
  );
  // the chalk look (lib/chalk.ts): a used board's wear in the background, stick chalk's grain; not on a
  // low-power screen (plainer chalk there)
  const wear = boardFit.low ? 0 : ({ light: 1, well: 2 } as Record<string, number>)[tv.wear] || 0;
  const gloss = tv.chalk === 'marker';
  // pictures, unless each says otherwise: colored in with chalk marker, or in stick chalk, with the board
  const picLook = tv.chalk === 'marker' ? 'marker' : tv.chalk === 'stick' ? 'chalk' : '';
  const bg = useMemo(
    () => (photoBg ? photoBackground(apiUrl(photoBg)) : surfaceBg(sf, season, wear, gloss, res)),
    [sf, season, photoBg, wear, gloss, res]
  );
  const grain = tv.chalk === 'stick' && !boardFit.low ? grainTile(res, tv.grain) : null;
  // school lunch: the menus this screen shows, on their days (lib/lunch.ts)
  const lunchMenus = useShownMenus();
  const lunchHere = useLunchDays(lunchMenus.length ? shown : null);
  const lunchOther = useLunchDays(lunchMenus.length ? otherYm : null);
  const m = useMemo(() => {
    const d = month.data && 'grid' in month.data ? month.data : null;
    const o = otherYm && other.data && 'grid' in other.data ? other.data : null;
    const lunch = lunchEvents(lunchMenus, [...lunchHere, ...lunchOther]);
    if (!d) return d;
    if (!o) return lunch.length ? { ...d, events: [...d.events, ...lunch] } : d;
    // both months' grids have the days between them: each event once
    const key = (e: BoardEvent) =>
      [e.ref?.href || '', e.ref?.rid || '', e.title, e.start, e.end, e.time || ''].join('|');
    const seen = new Set(d.events.map(key));
    return { ...d, events: [...d.events, ...o.events.filter(e => !seen.has(key(e))), ...lunch] };
  }, [month.data, other.data, otherYm, lunchMenus, lunchHere, lunchOther]);
  // when nobody's around (lib/idleOff.ts): only a paired screen that keeps the board up, like its overnight mode
  const idleSet = useIdleOff().data?.mine ?? null;
  const idleHere = !!who?.device && (!edit || family) ? idleSet : null;
  const slides = useSlides(slidePhotos, !edit || family, useOffHours(), wakeMinutes(idleHere));
  const asleep = !!slides.cover && slides.cover !== 'dim'; // black, off or the night clock: nothing else moves
  // the first tap after the overnight hours: good morning, today's events and the weather, for 30 seconds
  // (until then a clear layer over the board takes that tap, so it doesn't also open a day or an event)
  const [morning, setMorning] = useState<'next' | 'open' | null>(null);
  // (only on a screen that was asleep as the hours ended: not one someone is using)
  const wasNight = useRef(false);
  const wasAsleep = useRef(false);
  useEffect(() => {
    if (wasNight.current && !slides.night && wasAsleep.current) setMorning('next');
    wasNight.current = slides.night;
    wasAsleep.current = slides.on || !!slides.cover;
  });
  // the month drawing itself in: a new month, on this screen's first tap (lib/monthDrawsIn.ts)
  const monthIn = useMonthDrawsIn({
    ym: shown || '',
    today: today?.ym || '',
    awake: !slides.on && !slides.cover,
    busy: !!editing || drawing,
    week: !!week,
    still: boardFit.low || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches)
  });
  const monthInDone = useCallback(() => {
    monthIn.done();
    setMorning(x => (x === 'next' ? 'open' : x)); // on the 1st after the night: then good morning
  }, [monthIn.done]); // (setMorning never changes)
  // a wall that's been up all day starts again fresh once a night, while asleep and while the board can be
  // reached (a screen that stays up for weeks gathers whatever builds up in a browser; never into an error page)
  const online = useOnline();
  const reachable = useRef(online);
  reachable.current = online;
  const resting = slides.on || (!!slides.cover && slides.cover !== 'dim'); // (dimmed: the calendar still shows)
  const wallNow = !!who?.device && !who?.user;
  const paired = !!who?.device;
  useEffect(() => {
    if (!wallNow || !resting) return;
    const t = setInterval(
      () => {
        if (performance.now() > FRESH_AFTER && reachable.current) location.reload();
      },
      10 * 60 * 1000
    );
    return () => clearInterval(t);
  }, [wallNow, resting]);
  // screen care on a paired screen: the whole board moves a pixel every 15 minutes, round a small square and
  // back, so nothing stays on the same pixels all day (burn-in on an always-on screen)
  const [nudge, setNudge] = useState(0);
  useEffect(() => {
    if (!paired) return;
    const t = setInterval(() => setNudge(n => (n + 1) % NUDGES.length), 15 * 60 * 1000);
    return () => clearInterval(t);
  }, [paired]);
  const [day, setDay] = useState<string | null>(null);
  // ------------------------------ //
  // | When nobody's around       | //
  // ------------------------------ //
  // The last touch or motion; after the chosen quiet minutes the screen     //
  // goes black (off for real where something can turn it on again), and a  //
  // touch or motion wakes it. At night a wake shows the calendar a while.  //
  const lastSeen = useRef(Date.now());
  const [idleTick, setIdleTick] = useState(Date.now());
  useEffect(() => {
    const seen = () => (lastSeen.current = Date.now());
    window.addEventListener('pointerdown', seen, true);
    window.addEventListener('keydown', seen, true);
    const t = setInterval(() => setIdleTick(Date.now()), 30 * 1000);
    return () => {
      window.removeEventListener('pointerdown', seen, true);
      window.removeEventListener('keydown', seen, true);
      clearInterval(t);
    };
  }, []);
  const idle = idleNow({
    set: idleHere,
    night: slides.inHours,
    hours: slides.hasHours,
    last: lastSeen.current,
    now: idleTick,
    busy: !!editing || drawing || !!day || morning === 'open'
  });
  const idleNowRef = useRef(idle);
  idleNowRef.current = idle;
  const lastMotion = useRef(0);
  const wakeUp = useCallback(() => {
    lastSeen.current = Date.now();
    if (idleNowRef.current) setIdleTick(Date.now());
  }, []);
  const motion = useMotion(() => {
    if (Date.now() - lastMotion.current < 5000) return void (lastSeen.current = Date.now()); // (camera: often)
    lastMotion.current = Date.now();
    wakeUp();
    slides.wake();
    // someone walked in: the wake the good-morning card and the new month wait for
    setMorning(x => (x === 'next' ? 'open' : x));
    if (monthIn.asking) monthIn.nudge();
  });
  // off for real only where something can turn it on again: Fully Kiosk, or the board on a Home Assistant sensor
  const camera = motion.camera;
  const realOff = (motion.from === 'fully' && 'fully' in window) || (motion.from === 'ha' && motion.power);
  const sleepNow = slides.cover === 'off' || (idle && realOff);
  const sleepUntil = slides.cover === 'off' ? slides.until : null;
  const untilNow = useRef(sleepUntil);
  untilNow.current = sleepUntil;
  useEffect(() => {
    if (!sleepNow) return;
    letScreenSleep(true, untilNow.current);
    // told again each hour: the board turns a screen on by itself 12 hours after "off" with no end time
    const t = setInterval(() => letScreenSleep(true, untilNow.current), 60 * 60 * 1000);
    return () => {
      clearInterval(t);
      letScreenSleep(false);
    };
  }, [sleepNow]);
  // the night beginning or ending while it's off: the new time to turn it on, never turned on in between
  const untilWas = useRef(sleepUntil);
  useEffect(() => {
    if (untilWas.current === sleepUntil) return;
    untilWas.current = sleepUntil;
    if (sleepNow) letScreenSleep(true, sleepUntil);
  }, [sleepUntil, sleepNow]);
  // a paired screen tells the admin console what it shows now, and whether it's kept awake
  const shows = idle ? 'idle' : slides.on ? 'slides' : slides.cover || 'calendar';
  useEffect(() => {
    if (!paired) return;
    const tell = () =>
      void post('api/screen-status', { shows, awake: awakeNow(), ...(camera ? { camera } : {}) }).catch(() => {});
    const first = setTimeout(tell, 3000); // (once asking to stay awake has had its answer)
    const t = setInterval(tell, 10 * 60 * 1000);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, [shows, paired, camera]);
  const closeDay = useCallback(() => setDay(null), []);
  // ----------------------- //
  // | Tapping and swiping | //
  // ----------------------- //
  // On the wall: tap a day = everything on it; double tap = the photo frame //
  // (during a night-time peek, back to the slideshow)                       //
  const lastTap = useRef(-Infinity); // (not 0: a tap is timed from when the page opened, and the first tap is never a double)
  const single = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastDouble = useRef(0);
  // a swipe to the left across the board (not while drawing) goes to the first pinned page (Chores if none)
  const swipe = useRef<[number, number] | null>(null);
  const pins = usePins().map(p => p.id);
  const tap = (e: PointerEvent) => {
    setTouched(Date.now());
    const s0 = swipe.current;
    swipe.current = null;
    if (s0 && !drawing && !editing && !day && !slides.on) {
      const dx = e.clientX - s0[0];
      const dy = e.clientY - s0[1];
      if (isSwipe(dx, dy) && dx < 0) {
        swipeOffBoard(weekly ? 'week' : edit ? 'edit' : './', pins);
        return;
      }
    }
    if (family) {
      // double tap = the photo frame, like the wall; a single tap still edits (after a short wait).
      // Only taps on the board itself: not the strip, the zoom or a card.
      // (nor the month or week arrows: › › skips ahead, it doesn't start the photo frame)
      if (!(e.target as Element).closest?.('.slate') || (e.target as Element).closest?.('button.nav'))
        return void (lastTap.current = -Infinity);
      if (drawing || slides.on || slides.justChanged()) return void (lastTap.current = -Infinity);
      if (e.timeStamp - lastTap.current < 450) {
        lastTap.current = -Infinity;
        if (single.current) clearTimeout(single.current);
        lastDouble.current = Date.now();
        slides.doubleTap();
      } else lastTap.current = e.timeStamp;
      return;
    }
    if (edit) return;
    if (day) return (setDay(null), void (lastTap.current = -Infinity));
    if (slides.on || slides.justChanged()) return void (lastTap.current = -Infinity);
    if (single.current) clearTimeout(single.current);
    if (e.timeStamp - lastTap.current < 450) {
      lastTap.current = -Infinity;
      slides.doubleTap();
      return;
    }
    lastTap.current = e.timeStamp;
    const wk = (e.target as Element).closest?.('.week');
    if (!wk) return;
    const r = wk.getBoundingClientRect();
    const cells = wk.querySelectorAll<HTMLElement>('.day');
    const ds = cells[Math.floor(((e.clientX - r.left) / r.width) * 7)]?.dataset.date;
    if (ds) single.current = setTimeout(() => setDay(ds), 460); // wait: it might be a double tap
  };
  const mm = meta && 'artPad' in meta ? meta : null;
  const ed = useArt(artKey, art);
  // ----------- //
  // | Drawing | //
  // ----------- //
  // The pen, what is picked, and a stamp being placed.                      //
  // drawing or zoomed in on a phone or tablet: the tab bar shrinks to a button in the corner
  useEffect(() => {
    setBusyBoard(drawing || zoom.z > 1.01);
    return () => setBusyBoard(false);
  }, [drawing, zoom.z, setBusyBoard]);
  const [pen, setPen] = useState<Pen>(firstPen);
  // ✏️ Draw / Decorate and Done (a family screen starts on Select: it moves and decorates, no pens)
  const toggleDraw = () => {
    if (family && !drawing) setPen(p => ({ ...p, tool: 'select' }));
    setDrawing(d => !d);
    setWriting(false);
  };
  // ✍️ Write in: a tap on a day opens a line in it, like writing on a paper planner (WriteIn.tsx)
  const [writing, setWriting] = useState(false);
  const [wday, setWday] = useState<string | null>(null);
  const [want, setWant] = useState<string | null>(null); // where to go once the open line is saved
  const [start, setStart] = useState(''); // what the line starts with (a sticker's name)
  const [through, setThrough] = useState(''); // a line drawn across days: the event runs to this one
  const [crossing, setCrossing] = useState<{ ev: BoardEvent; date: string } | null>(null); // crossed out: cancel it?
  const toggleWrite = () => {
    if (writing && wday) return setWant('done');
    setDrawing(false);
    setWriting(w => !w);
    setWday(null);
  };
  const [selection, setSelection] = useState<number[]>([]);
  const [hidden, setHidden] = useState<number[]>([]);
  const [placing, setPlacing] = useState<{ st: Stamp; k: number } | null>(null);
  const [note, setNote] = useState('');
  useEffect(() => {
    setSelection([]);
    setPlacing(null);
  }, [artKey, drawing]);
  useEffect(() => {
    document.body.classList.toggle('drawing', drawing);
  }, [drawing]);
  // a low-power screen: no animations or fades anywhere on it
  useEffect(() => {
    document.documentElement.classList.toggle('lowpower', boardFit.low);
  }, [boardFit.low]);
  useEffect(() => {
    const b = document.body.classList;
    b.toggle('display', !edit);
    b.toggle('edit', edit);
    b.toggle('family', family);
  }, [edit, family]);
  useEffect(() => {
    if (!note) return;
    const t = setTimeout(() => setNote(''), 3500);
    return () => clearTimeout(t);
  }, [note]);
  // ----------------------- //
  // | Art on a new layout | //
  // ----------------------- //
  // The art was placed on the layout the month had then (artPad); shown on  //
  // the layout it has now                                                   //
  const realPad = mm?.border ? BORDER_PAD[mm.border.size] || BORDER_PAD.m : 0;
  // 🎀 the board's own decorations (lib/decorate.ts), on this month only while today is in it; a border the
  // family set wins, and none while someone decorates, so their art is always changed on their own layout
  // (shortcut: a holiday in the first days of next month shows only once its grid has that day)
  const decorSet = useLive<DecorSetting>('api/decorate', ['decorate']).data;
  const decor = m && decorSet && !week && m.ym === m.today.slice(0, 7) ? upNow(m.today, m.events, decorSet) : null;
  const boardBorder =
    decor && !drawing && !mm?.border && !mm?.borderOff && borderDraft === undefined ? decor.border : null;
  const shownPad =
    borderDraft !== undefined
      ? borderDraft
        ? BORDER_PAD[borderDraft.size] || BORDER_PAD.m
        : 0
      : boardBorder
        ? BORDER_PAD[boardBorder.size]
        : realPad; // (the board's border moves the art over on screen only: it's never saved that way)
  const placed = mm?.artPad || 0;
  const laidOut = useMemo(() => relayout(ed.items, placed, shownPad), [ed.items, placed, shownPad]);
  // a tablet saves the move once, for everyone (not while a border is still being picked)
  const moving = useRef('');
  useEffect(() => {
    if (
      week ||
      !edit ||
      !shown ||
      !mm ||
      borderDraft !== undefined ||
      placed === realPad ||
      (who?.rank || 0) < RANK.family
    )
      return; // (a week's art isn't moved by the month's border)
    if (!art.data || moving.current === `${shown}:${placed}:${realPad}`) return;
    moving.current = `${shown}:${placed}:${realPad}`;
    const moved = relayout(
      ed.items.filter(x => x.id >= 0),
      placed,
      realPad
    );
    post('api/art/relayout', { ym: shown, padFrom: placed, padTo: realPad, items: moved, from: CLIENT })
      .then(() => {
        // both at once, so the art isn't moved twice on screen
        art.set(relayout(ed.items, placed, realPad));
        metaLive.set({ ...mm, artPad: realPad });
      })
      .catch(() => {
        metaLive.reload();
        art.reload();
      });
  }, [week, edit, shown, mm, borderDraft, placed, realPad, who, art, ed.items, metaLive]);
  // a taller board (filling the screen): the art shown on its taller days, and anything drawn, moved or
  // changed here put back on the board's own layout before it's kept (every screen sees it on the same days)
  // (and the same across, on a calendar that's wider with the Notes column off)
  const toBoard = useCallback(
    (list: ArtItem[]) => stretchX(stretchY(list, SLATE_H, slateH), CAL.w, calW),
    [slateH, calW]
  );
  const tallItems = useMemo(() => toBoard(ed.items), [toBoard, ed.items]);
  const back = (list: ArtItem[]) => stretchY(stretchX(list, calW, CAL.w), slateH, SLATE_H);
  const view: typeof ed =
    slateH === SLATE_H && calW === CAL.w
      ? ed
      : {
          ...ed,
          items: tallItems,
          add: (it: ArtItem) => ed.add(back([it])[0]),
          addMany: (list: ArtItem[]) => ed.addMany(back(list)),
          remove: (list: ArtItem[]) => ed.remove(back(list)),
          update: (before: ArtItem[], after: ArtItem[]) => ed.update(back(before), back(after)),
          preview: (list: ArtItem[]) => ed.preview(back(list))
        };
  const base = useMemo(
    () => (week || placed === shownPad ? tallItems : toBoard(laidOut)),
    [week, placed, shownPad, tallItems, laidOut, toBoard]
  );
  const items = hidden.length ? base.filter(x => !hidden.includes(x.id)) : base;
  const selItems = view.items.filter(x => selection.includes(x.id));
  // a sticker put on a day: it can become that day's event (📅, then Write in with its name)
  const [stuck, setStuck] = useState<{ date: string; name: string } | null>(null);
  useEffect(() => setStuck(null), [artKey]);
  const place = async (at: [number, number], screen?: [number, number]) => {
    if (!placing) return;
    const day = screen
      ? document
          .elementsFromPoint(screen[0], screen[1])
          .map(el => el.closest('#grid [data-date]'))
          .find(Boolean)
          ?.getAttribute('data-date')
      : null;
    setStuck(day && !placing.st.name.startsWith('GIF') ? { date: day, name: placing.st.name } : null);
    const b = unionBox(placing.st.items) || { x1: 0, y1: 0, x2: 0, y2: 0 };
    const cx = (b.x1 + b.x2) / 2;
    const cy = (b.y1 + b.y2) / 2;
    const list = placing.st.items.map(it => {
      const o = xform(it, at[0] - cx, at[1] - cy, placing.k, cx, cy);
      delete (o as Partial<Item>).g;
      // where it lands now has other events: "hide them?" is asked again, never carried over
      delete (o as Partial<Item>).cv;
      return o;
    });
    setPlacing(null);
    const ids = await view.addMany(list);
    setPen(p => ({ ...p, tool: 'select' }));
    setSelection(ids);
  };
  const titleStyle = titleDraft?.style || mm?.title || mm?.defaultTitle || DEFAULT_TITLE;
  const hand = titleDraft ? titleDraft.hand : !!mm?.hideTitle;
  const border = borderDraft !== undefined ? borderDraft : mm?.border || boardBorder;
  const go = (n: number) => (week ? setWk(addDays(week, 7 * n)) : shown && setYm(addMonths(shown, n)));
  // ----------------------- //
  // | Tapping on a tablet | //
  // ----------------------- //
  // A tablet: a day = everything on it (to change or add); an event =       //
  // change it. A family screen waits a moment first: it might be a double   //
  // tap.                                                                    //
  const soon = (f: () => void) => {
    if (!family) return f();
    if (single.current) clearTimeout(single.current);
    if (Date.now() - lastDouble.current < 500) return; // the second tap of a double tap
    single.current = setTimeout(f, 460);
  };
  const onDay = !edit
    ? undefined
    : writing
      ? (ds: string) => (wday ? setWant(ds) : setWday(ds))
      : (ds: string) =>
          soon(() =>
            m?.events.some(x => x.start <= ds && x.end >= ds)
              ? setDay(ds)
              : setEditing({ k: 'event', ev: null, date: ds })
          );
  // ✍️ a pen line while writing in (PenMarks.tsx): through an event, cancel it? across days, an event over them
  const penMarked = (pm: NonNullable<PenMark>) => {
    if (pm.k === 'span') {
      setStart('');
      setThrough(pm.to);
      setWday(pm.from);
      setWant(null);
      return;
    }
    const ev = m?.events.find(e => e.title === pm.title && e.start <= pm.date && pm.date <= e.end);
    if (ev?.ref && !ev.readOnly) setCrossing({ ev, date: pm.date });
    else setNote('That one can’t be changed from the board');
  };
  async function cancelCrossed() {
    if (!crossing) return;
    const { ev, date } = crossing;
    setCrossing(null);
    try {
      await post('api/events/delete', { ref: ev.ref, scope: 'one', origDate: date });
      month.reload();
      if (otherYm) other.reload();
    } catch (e) {
      setNote((e as Error).message);
    }
  }
  const taking = useTaking(); // 🙋 whoever is taking each event: their face on it
  const onEvent = !edit
    ? undefined
    : writing
      ? (ev: BoardEvent) => (wday ? setWant(ev.start) : setWday(ev.start))
      : (ev: BoardEvent) =>
          soon(() => (ev.ref && !ev.readOnly ? setEditing({ k: 'event', ev, date: ev.start }) : setDay(ev.start)));
  const closeEditor = useCallback(() => setEditing(null), []);
  const saved = useCallback(
    (dates: string[]) => {
      setEditing(null);
      justSaved.current = dates;
      const elsewhere = dates.find(d => d && d.slice(0, 7) !== shown);
      if (elsewhere && !dates.some(d => d?.slice(0, 7) === shown) && !week) setYm(elsewhere.slice(0, 7));
      month.reload();
      if (otherYm) other.reload();
    },
    [shown, month, other, otherYm]
  );
  // ------------------------ //
  // | Art over the writing | //
  // ------------------------ //
  // A piece of art over events either hides them ('hide') or sits behind    //
  // the writing ('under'); she's asked which when she puts one there. Art   //
  // over the grid's leftover days (the next or last month's) hides their    //
  // events without asking. Art that covers no writing never asks.           //
  const slateRef = useRef<HTMLDivElement>(null);
  const bigDay = useBigDay(); // a birthday or a starred day: a border and confetti (BigDay.tsx)
  const hiddenOn = useRef(new Set<string>()); // days with writing hidden under art
  const justSaved = useRef<string[] | null>(null); // an event just saved: say if it's under art
  const behind = items.filter(x => x.cv === 'under');
  const front = items.filter(x => x.cv !== 'under');
  useLayoutEffect(() => {
    const slate = slateRef.current;
    if (!slate || !m) return;
    const run = () => {
      const all = writingOn(slate);
      for (const w of all) w.el.classList.remove('underart');
      const hide = new Set<Writing>([
        ...coveredBy(
          items.filter(x => x.cv === 'hide'),
          all.filter(w => !w.other),
          slateH
        ),
        ...coveredBy(
          items.filter(x => !x.e),
          all.filter(w => w.other),
          slateH
        )
      ]);
      for (const w of hide) w.el.classList.add('underart');
      hiddenOn.current = new Set([...hide].map(w => w.date).filter(Boolean));
      const js = justSaved.current;
      if (js && js.some(d => hiddenOn.current.has(d))) {
        const d = js.find(x => hiddenOn.current.has(x))!;
        setNote(`Saved. On the board it’s under art on ${dayName(d)}: tap the day to see it`);
      }
      justSaved.current = null;
    };
    run();
    const t = setTimeout(run, 500); // again once the writing's fonts have settled
    return () => clearTimeout(t);
  }, [items, m, week]);
  // the question, while decorating: what should this piece do to the events under it?
  const [ask, setAsk] = useState<{ ids: number[]; what: string } | null>(null);
  const answered = useRef<'hide' | 'under' | null>(null); // this time's answer, for the next pieces
  useEffect(() => {
    if (!drawing) {
      answered.current = null;
      setAsk(null);
    }
  }, [drawing]);
  const setCover = (ids: number[], cv: 'hide' | 'under') => {
    const before = view.items.filter(x => ids.includes(x.id));
    if (before.length)
      view.update(
        before,
        before.map(x => ({ ...x, cv }))
      );
  };
  useEffect(() => {
    const slate = slateRef.current;
    if (!edit || !drawing || !m || ask || placing || hidden.length) return;
    // a moment after she stops moving things
    const t = setTimeout(() => {
      const writing = writingOn(slate!).filter(w => !w.other);
      const groups = new Map<string, ArtItem[]>();
      for (const x of view.items)
        if (x.id >= 0 && !x.cv && !x.e) groups.set(x.g || 'i' + x.id, [...(groups.get(x.g || 'i' + x.id) || []), x]);
      const ids: number[] = [];
      const hit = new Set<Writing>();
      for (const list of groups.values()) {
        const c = coveredBy(list, writing, slateH);
        if (!c.length) continue;
        ids.push(...list.map(x => x.id));
        for (const w of c) hit.add(w);
      }
      if (!ids.length) return;
      if (answered.current) {
        setCover(ids, answered.current);
        setNote(
          answered.current === 'hide'
            ? 'The events under it are hidden, like before'
            : 'It’s behind the writing, like before'
        );
        return;
      }
      const ws = [...hit];
      const names = ws.slice(0, 4).map(w => `${w.text} (${dayName(w.date)})`);
      const what =
        `This covers ${ws.length === 1 ? 'an event' : ws.length + ' events'}: ` +
        names.join(', ') +
        (ws.length > 4 ? ` and ${ws.length - 4} more` : '') +
        '. Hide them on the board?';
      setAsk({ ids, what });
    }, 700);
    return () => clearTimeout(t);
  }, [edit, drawing, m, view.items, ask, placing, hidden]);
  const answer = (cv: 'hide' | 'under') => {
    if (ask) setCover(ask.ids, cv);
    answered.current = cv;
    setAsk(null);
  };
  // Select: the pieces picked over events can change their mind
  const selCover = selItems.length && selItems.every(x => x.cv) ? (selItems[0].cv as 'hide' | 'under') : null;
  const photosOn = mm?.side ? mm.side.mode === 'photos' : !!photos?.cfg?.frame;
  const pool = polPhotos?.photos && photosOn ? titlePool(polPhotos.photos, mm?.side) : [];
  const monthName = m ? MONTHS[m.grid.m - 1] : '';
  // -------------------- //
  // | The board, drawn | //
  // -------------------- //
  return (
    // one continuous surface across the whole screen, so the bands beside the board match it
    <div
      id="stage"
      className={(sf.lum > 0.18 ? 'light' : '') + (pad ? ' framed' : '')}
      style={{
        ...(pad ? {} : { backgroundImage: bg }),
        ...(shell.navH ? { bottom: 'auto', height: visibleHeight() - shell.navH } : {})
      }}
      onPointerDown={e => {
        swipe.current = e.isPrimary ? [e.clientX, e.clientY] : null;
        wake();
      }}
      onPointerUp={tap}
      {...touchHandlers}
    >
      <div
        id="board"
        className={edit ? 'edit' : ''}
        style={{
          ...boardScaleStyle(fit.scale, zoom.z, zoom.x, zoom.y),
          ...(nudge ? { translate: NUDGES[nudge] } : {}),
          padding: pad,
          width: bw + 2 * pad,
          height: bh + 2 * pad,
          background: pad ? sf.frame || 'var(--wood)' : undefined,
          ...(fabClear ? { ['--fabclear' as string]: fabClear + 'px' } : {})
        }}
      >
        <div
          className={
            'slate' +
            (bigDay ? ' bigday' : '') +
            (monthIn.playing ? ' monthin' : '') +
            (mini.on ? (portrait ? ' mini mport' : ' mini mland') : '')
          }
          id="slate"
          ref={slateRef}
          data-surface={sf.id}
          style={{
            ...(pad ? { backgroundImage: bg } : {}),
            ...(grain ? { ['--grain' as string]: `url(${grain})` } : {}),
            ...(slateH !== SLATE_H ? { height: slateH, ['--slateH' as string]: slateH + 'px' } : {}),
            ...(mini.on ? { width: bw, ['--monthH' as string]: monthH + 'px' } : {})
          }}
        >
          <style>{css}</style>
          {bigDay && <Confetti day={bigDay} />}
          {monthIn.playing && m && (
            <MonthDrawsIn
              color={tv.grid === 'hand' ? tv.lineC : undefined}
              seed={m.grid.y * 100 + m.grid.m}
              onDone={monthInDone}
            />
          )}
          {mini.phone && (
            <div className="segs mswitch" role="radiogroup" aria-label="List or month">
              {(['list', 'month'] as const).map(v => (
                <button
                  key={v}
                  type="button"
                  role="radio"
                  id={'mswitch-' + v}
                  aria-checked={(v === 'list') === listView}
                  className={'seg' + ((v === 'list') === listView ? ' on' : '')}
                  onClick={() => setPhoneView(v)}
                >
                  {v === 'list' ? 'List' : 'Month'}
                </button>
              ))}
            </div>
          )}
          {m && listView && (
            <EDITING.Agenda events={m.events} today={m.today} bg={evBg} onEvent={onEvent} onDay={onDay} />
          )}
          {m && !listView && (
            <Month
              data={m}
              height={monthH}
              wide={!notesOn || mini.on}
              dots={mini.phone && !week}
              evScale={EV_SCALE[tv.evS] ?? 1}
              handGrid={tv.grid === 'hand' ? { color: tv.lineC, res } : undefined}
              bins={extras?.bins || null}
              faceOf={taking.faceOf}
              clashOf={taking.clashIn(m.events)}
              bg={evBg}
              today={{ shape: tv.todayS, color: tv.todayC }}
              border={mini.on ? null : border}
              decor={decor && !drawing && !mini.on ? { date: decor.date, pictures: decor.pictures } : null}
              onDay={onDay}
              onEvent={onEvent}
              nav={
                edit && (arrows !== 'never' || week)
                  ? { prev: () => go(-1), next: () => go(1), faded: arrows === 'fade' && quiet }
                  : undefined
              }
              // a tap on the month's name, on a screen that edits (not the wall; not while drawing): go to any month
              onTitle={edit && !drawing ? () => (week ? location.reload() : setEditing({ k: 'months' })) : undefined}
              week={week}
              under={split ? <Split view={weekView} edit={edit} drawing={drawing} time24={!!today?.time24} /> : null}
              title={
                <Title
                  text={monthName}
                  year={m.grid.y !== Number(m.today.slice(0, 4)) ? m.grid.y : undefined}
                  style={titleStyle}
                  hand={hand && !week}
                  dashed={edit}
                  bg={evBg}
                />
              }
            />
          )}
          {m && mini.on && !listView && (
            <EDITING.MinimalPanel events={m.events} today={m.today} bg={evBg} onEvent={onEvent} onDay={onDay} />
          )}
          {m && !mini.on && (
            <TitlePhotos
              pool={pool}
              art={items}
              layoutKey={`${monthName}|${JSON.stringify(titleStyle)}|${border?.size || ''}`}
            />
          )}
          {notesOn && !mini.on && (
            <Notes
              time24={!!today?.time24}
              edit={edit}
              drawing={drawing}
              under={split ? [weekView.a, weekView.b] : undefined}
              view={week ? 'week' : 'month'}
              ym={shown || undefined}
              dockRef={edit && shell.dock ? setDockEl : undefined}
            />
          )}
          {!boardFit.low && !asleep && !mini.on && <WeatherMotion wall={!edit} />}
          {behind.length > 0 && !mini.on && (
            <Art
              items={behind}
              bg={sf.lum}
              res={res}
              gifsPlay={!boardFit.low && !asleep}
              look={picLook}
              looks={!boardFit.low}
              under
              layer={artLayer}
              h={slateH}
              at={week || shown || ''}
            />
          )}
          <Art
            items={mini.on ? NO_ART : front}
            bg={sf.lum}
            res={res}
            gifsPlay={!boardFit.low && !asleep}
            look={picLook}
            looks={!boardFit.low}
            layer={artLayer}
            h={slateH}
            at={week || shown || ''}
          />
          {edit && drawing && (
            <DrawLayer
              art={view}
              h={slateH}
              pen={pen}
              bg={sf.lum}
              res={res}
              selection={selection}
              setSelection={setSelection}
              onText={(item, at) => setEditing({ k: 'text', item, at })}
              onRecolor={() => setEditing({ k: 'recolor' })}
              onSaveStamp={family ? undefined : () => setEditing({ k: 'stamp' })}
              placing={!!placing}
              onPlace={place}
              onHide={setHidden}
            />
          )}
          {m?.problem && !(note || ed.err || placing) && (
            <div className="status calproblem" role="status" title={m.problem}>
              {m.outage
                ? `${m.outage}: showing what the board had`
                : 'The calendar can’t be reached right now: showing what the board had'}
            </div>
          )}
          {ask && !placing && (
            <div
              className="status ask"
              role="alertdialog"
              aria-label="Art over events"
              onPointerDown={e => e.stopPropagation()}
              onPointerUp={e => e.stopPropagation()}
            >
              <span className="why">{ask.what}</span>
              <button type="button" className="go" id="coverHide" onClick={() => answer('hide')}>
                Hide them
              </button>
              <button type="button" id="coverKeep" onClick={() => answer('under')}>
                Keep showing them
              </button>
            </div>
          )}
          {!ask && drawing && selCover && !placing && !note && !stuck && (
            <div className="status ask" onPointerDown={e => e.stopPropagation()} onPointerUp={e => e.stopPropagation()}>
              <span className="why">
                {selCover === 'hide' ? 'The events under this are hidden on the board' : 'This is behind the writing'}
              </span>
              <button
                type="button"
                id="coverSwap"
                onClick={() => setCover(selection, selCover === 'hide' ? 'under' : 'hide')}
              >
                {selCover === 'hide' ? 'Show them over it' : 'Hide the events under it'}
              </button>
            </div>
          )}
          {crossing && (
            <div
              className="status ask"
              id="crossBar"
              role="alertdialog"
              aria-label="Cancel this event?"
              onPointerDown={e => e.stopPropagation()}
              onPointerUp={e => e.stopPropagation()}
            >
              <span className="why">
                Cancel “<span translate="no">{crossing.ev.title}</span>” on{' '}
                {new Date(crossing.date + 'T12:00:00').toLocaleDateString(locale() || 'en-US', {
                  weekday: 'long',
                  month: 'short',
                  day: 'numeric'
                })}
                ?
              </span>
              <button type="button" className="go" id="crossYes" onClick={() => void cancelCrossed()}>
                Cancel it
              </button>
              <button type="button" id="crossNo" onClick={() => setCrossing(null)}>
                Keep it
              </button>
            </div>
          )}
          {stuck && !placing && !ask && !note && !ed.err && (
            <div
              className="status ask"
              id="stuckBar"
              onPointerDown={e => e.stopPropagation()}
              onPointerUp={e => e.stopPropagation()}
            >
              <button
                type="button"
                className="go"
                id="stuckEvent"
                onClick={() => {
                  setDrawing(false);
                  setWriting(true);
                  setStart(stuck.name);
                  setWday(stuck.date);
                  setStuck(null);
                }}
              >
                📅 Make “<span translate="no">{stuck.name}</span>” an event that day
              </button>
              <button type="button" onClick={() => setStuck(null)} aria-label="Just the sticker">
                ✕
              </button>
            </div>
          )}
          {(placing || (!ask && (note || ed.err))) && (
            <div className="status" role="status">
              {placing ? `Tap the board where “${placing.st.name}” should go` : note || ed.err}
            </div>
          )}
        </div>
        {edit && (
          <Strip
            drawing={drawing}
            onDraw={toggleDraw}
            drawLabel={family ? 'Decorate' : 'Draw'}
            dock={edit && shell.dock ? dockEl : null}
            actions={{
              add: m
                ? () =>
                    setEditing({ k: 'event', ev: null, date: m.ym === m.today.slice(0, 7) ? m.today : m.ym + '-01' })
                : undefined,
              slides: slidePhotos?.photos?.length ? slides.doubleTap : undefined,
              week: () => navigate(weekly ? homeHref(who) : 'week'),
              weekly,
              today: () => {
                setYm(null);
                setWk(null);
              },
              write: m ? toggleWrite : undefined,
              plan: m ? () => setEditing({ k: 'plan' }) : undefined,
              writing
            }}
            add={
              m && !drawing ? (
                <>
                  <button
                    type="button"
                    className="pill addev"
                    id="addBtn"
                    onClick={() =>
                      setEditing({ k: 'event', ev: null, date: m.ym === m.today.slice(0, 7) ? m.today : m.ym + '-01' })
                    }
                  >
                    + Add event
                  </button>
                  <button
                    type="button"
                    className={'pill' + (writing ? ' on' : '')}
                    id="writeBtn"
                    aria-pressed={writing}
                    onClick={toggleWrite}
                  >
                    {writing ? '✍️ Done writing' : '✍️ Write in'}
                  </button>
                  {/* on Sunday, when a paper planner gets filled in (any day: the 🗓️ quick button) */}
                  {new Date(m.today + 'T12:00:00').getDay() === 0 && !writing && (
                    <button type="button" className="pill" id="planBtn" onClick={() => setEditing({ k: 'plan' })}>
                      🗓️ Plan next week
                    </button>
                  )}
                </>
              ) : undefined
            }
            tools={
              drawing ? (
                <Tools
                  family={family}
                  grownUp={(who?.rank || 0) >= RANK.editor}
                  pen={pen}
                  setPen={setPen}
                  onUndo={ed.undo}
                  onRedo={ed.redo}
                  canUndo={ed.canUndo}
                  canRedo={ed.canRedo}
                  onStamps={() => setEditing({ k: 'library' })}
                  onPast={week ? undefined : () => setEditing({ k: 'past' })}
                  onClear={() => {
                    const all = view.items.filter(x => x.id >= 0 && !x.e);
                    if (
                      all.length &&
                      confirm(`Wipe all the art for ${week ? 'this week' : monthName}? (Undo can bring it back.)`)
                    )
                      view.remove(all);
                  }}
                />
              ) : undefined
            }
          >
            <button type="button" className={'pill' + (drawing ? ' on' : '')} id="drawBtn" onClick={toggleDraw}>
              <span className="ic" aria-hidden="true">
                ✏️
              </span>{' '}
              {drawing ? (family ? 'Done' : 'Done drawing') : family ? 'Decorate' : 'Draw'}
            </button>
            {m && !drawing && (
              // straight to the pictures (and into decorating, to place one)
              <button
                type="button"
                className="pill"
                id="picturesBtn"
                onClick={() => {
                  toggleDraw();
                  setEditing({ k: 'library' });
                }}
              >
                <span className="ic" aria-hidden="true">
                  ⭐
                </span>{' '}
                Pictures
                {(who?.rank || 0) >= RANK.editor && <Waiting />}
              </button>
            )}
            {m && !drawing && (
              <>
                {/* (a family screen too: everything but drawing is a family screen's) */}
                <button type="button" className="pill" id="titleBtn" onClick={() => setEditing({ k: 'title' })}>
                  <span className="ic" aria-hidden="true">
                    🔤
                  </span>{' '}
                  Month title
                </button>
                <button type="button" className="pill" id="borderBtn" onClick={() => setEditing({ k: 'border' })}>
                  <span className="ic" aria-hidden="true">
                    🖼️
                  </span>{' '}
                  Border
                </button>
                {decor && (
                  <button
                    type="button"
                    className="pill"
                    id="decorDown"
                    onClick={() => void post('api/decorate/down', { key: decor.key }).catch(() => {})}
                  >
                    <span className="ic" aria-hidden="true">
                      🎀
                    </span>{' '}
                    Take down the board’s decorations
                  </button>
                )}
                {!!polPhotos?.photos?.length && (
                  <button type="button" className="pill" id="photosBtn" onClick={() => setEditing({ k: 'photos' })}>
                    <span className="ic" aria-hidden="true">
                      📷
                    </span>{' '}
                    Photos
                  </button>
                )}
                <button type="button" className="pill" id="notesBtn" onClick={() => setEditing({ k: 'notes' })}>
                  <span className="ic" aria-hidden="true">
                    🗒️
                  </span>{' '}
                  Notes
                </button>
                <button type="button" className="pill" id="styleBtn" onClick={() => setEditing({ k: 'style' })}>
                  <span className="ic" aria-hidden="true">
                    🎨
                  </span>{' '}
                  Style
                </button>
                {week && (
                  // 🗓️ Week's own settings: where it starts, and Split View (⚙️ Settings → Week)
                  <button type="button" className="pill" id="weekSetBtn" onClick={() => showSettings('week')}>
                    <span className="ic" aria-hidden="true">
                      ⚙️
                    </span>{' '}
                    Week
                  </button>
                )}
              </>
            )}
          </Strip>
        )}
      </div>
      {(!edit || family || slides.on) && slidePhotos && (
        <Slideshow photos={slidePhotos} on={slides.on} time24={!!today?.time24} onTap={slides.tapSlides} />
      )}
      {/* overnight on a screen that dims or goes black: a tap shows the calendar for 5 minutes */}
      {slides.cover && (
        <button
          type="button"
          className={'offCover ' + slides.cover}
          aria-label="Show the calendar"
          onClick={slides.tapSlides}
        >
          {slides.cover === 'clock' && <NightClock time24={!!today?.time24} />}
        </button>
      )}
      <BackDots />
      <ReminderAlert time24={!!today?.time24} />
      <TimerDone />
      <Offline />
      {edit && !family && !hideZoom && (
        <div className="zoom" aria-label="Zoom">
          <button type="button" aria-label="Zoom out" onClick={() => zoomTo(zoom.z / 1.25)} disabled={zoom.z <= 1}>
            −
          </button>
          <button type="button" aria-label="Zoom in" onClick={() => zoomTo(zoom.z * 1.25)} disabled={zoom.z >= 4}>
            +
          </button>
          <button type="button" className="fit" onClick={() => setZoom({ z: 1, x: 0, y: 0 })} disabled={zoom.z === 1}>
            Fit
          </button>
        </div>
      )}
      {monthIn.asking && (
        // a new month: the first tap draws it in (and opens nothing)
        <button type="button" className="offCover wake monthask" aria-label="Show the month" onClick={monthIn.nudge} />
      )}
      {idle && (
        // nobody's around: black (or off); a tap only wakes it
        <button
          type="button"
          className="offCover idle"
          aria-label="Wake the screen"
          onClick={e => {
            e.stopPropagation();
            wakeUp();
            slides.wake();
          }}
        />
      )}
      {morning === 'next' && !slides.on && !slides.cover && !monthIn.asking && !monthIn.playing && (
        <button type="button" className="offCover wake" aria-label="Show today" onClick={() => setMorning('open')} />
      )}
      {morning === 'open' && m && today && (
        <DayView
          date={today.today}
          events={m.events}
          cake={m.cake}
          hello={
            extras?.weather
              ? `${extras.weather.now.temp}° now · ${extras.weather.today.hi}° / ${extras.weather.today.lo}° today`
              : ''
          }
          onClose={() => setMorning(null)}
        />
      )}
      {day && m && (
        <DayView
          date={day}
          events={m.events}
          cake={m.cake}
          onClose={closeDay}
          onEvent={
            edit
              ? ev => {
                  setDay(null);
                  if (ev.ref && !ev.readOnly) setEditing({ k: 'event', ev, date: ev.start });
                }
              : undefined
          }
          onAdd={
            edit
              ? () => {
                  setDay(null);
                  setEditing({ k: 'event', ev: null, date: day });
                }
              : undefined
          }
        />
      )}
      <PenMarks on={!!edit && writing} onMark={penMarked} />
      {writing && wday && (
        <EDITING.WriteIn
          date={wday}
          start={start}
          through={through}
          want={want}
          onDate={ds => {
            // the next day is on another month: go to it (its box is drawn first, then the line opens over it)
            if (!week && !document.querySelector(`#grid [data-date="${ds}"]`)) setYm(ds.slice(0, 7));
            setWday(ds);
            setWant(null);
          }}
          onClose={() => {
            if (want === 'done' || start) setWriting(false);
            setWday(null);
            setWant(null);
            setStart('');
            setThrough('');
          }}
          onSaved={() => {
            month.reload();
            if (otherYm) other.reload();
            setThrough('');
            // a sticker's event: written, so the line closes
            if (start) {
              setWriting(false);
              setWday(null);
              setStart('');
            }
          }}
        />
      )}
      {editing?.k === 'plan' && m && (
        <PlanWeek
          today={m.today}
          onClose={() => {
            setEditing(null);
            month.reload();
          }}
        />
      )}
      {editing?.k === 'event' && m && (
        <EventEditor
          ev={editing.ev}
          date={editing.date}
          calendars={m.calendars || []}
          onClose={closeEditor}
          onSaved={saved}
        />
      )}
      {editing?.k === 'title' && m && shown && (
        <TitleEditor ym={shown} monthName={monthName} meta={mm} onPreview={setTitleDraft} onClose={closeEditor} />
      )}
      {editing?.k === 'border' && m && shown && (
        <BorderEditor ym={shown} monthName={monthName} meta={mm} onPreview={setBorderDraft} onClose={closeEditor} />
      )}
      {editing?.k === 'text' && (
        <TextSheet
          item={editing.item}
          color={pen.color[pen.medium]}
          onClose={closeEditor}
          onDelete={() => {
            if (editing.item) view.remove([editing.item]);
            closeEditor();
          }}
          onSave={t => {
            const posca = isPosca(t.c);
            if (editing.item) {
              const after: Item = { ...editing.item, ...t };
              if (posca) after.m = true;
              else delete after.m;
              view.update([editing.item], [after]);
            } else view.add({ id: 0, k: 't', x: editing.at[0], y: editing.at[1], ...t, ...(posca ? { m: true } : {}) });
            closeEditor();
          }}
        />
      )}
      {editing?.k === 'recolor' && (
        <RecolorSheet
          onClose={closeEditor}
          onSave={(line, fill) => {
            view.update(selItems, recolor(selItems, line, fill));
            closeEditor();
          }}
        />
      )}
      {editing?.k === 'library' && (
        <Library
          bg={sf.lum}
          family={family}
          grownUp={(who?.rank || 0) >= RANK.editor}
          onClose={closeEditor}
          onPick={(st, k) => {
            closeEditor();
            setPen(p => (p.tool === 'erase' || p.tool === 'text' ? { ...p, tool: 'select' } : p));
            setPlacing({ st, k });
          }}
        />
      )}
      {editing?.k === 'past' && shown && (
        <PastMonths
          now={shown}
          bg={sf.lum}
          onClose={closeEditor}
          onPick={st => {
            closeEditor();
            setPen(p => (p.tool === 'erase' || p.tool === 'text' ? { ...p, tool: 'select' } : p));
            setPlacing({ st, k: 1 });
          }}
        />
      )}
      {editing?.k === 'stamp' && (
        <SaveStampSheet
          items={selItems}
          bg={sf.lum}
          onClose={name => {
            closeEditor();
            if (name) setNote(`Saved “${name}” to Stamps`);
          }}
        />
      )}
      {editing?.k === 'notes' && <NotesEditor view={week ? 'week' : 'month'} onClose={closeEditor} />}
      {editing?.k === 'months' && shown && today && (
        <MonthPicker
          shown={shown}
          today={today.ym}
          onPick={to => {
            setYm(to === today.ym ? null : to);
            closeEditor();
          }}
          onClose={closeEditor}
        />
      )}
      {editing?.k === 'photos' && shown && (
        <PhotosEditor ym={shown} monthName={monthName} meta={mm} photos={polPhotos} onClose={closeEditor} />
      )}
      {editing?.k === 'style' && shown && (
        <StyleEditor
          theme={savedTheme}
          onPreview={setThemeDraft}
          ym={shown}
          monthName={monthName}
          look={mm?.look || null}
          onPreviewLook={setLookDraft}
          onClose={closeEditor}
        />
      )}
    </div>
  );
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ----------- //
// | Offline | //
// ----------- //
// Shown when the connection has been down for a while.                      //
function Offline() {
  const on = useOnline();
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (on) return setShow(false);
    const t = setTimeout(() => setShow(true), 8000);
    return () => clearTimeout(t);
  }, [on]);
  return show ? (
    <div className="offline" role="status">
      <span aria-hidden="true" />
      Offline - showing what it had
    </div>
  ) : null;
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
