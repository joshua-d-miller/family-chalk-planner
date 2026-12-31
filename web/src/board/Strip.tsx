/*
===============================================================================
 Family Chalk Planner | Screens | Board | Strip.tsx
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Colby Way, Claude
 Updated:   2026-12-24

 Purpose:
     The cork under the board when it's being changed: on a family
     screen, the pages (☰ Menu, 📅 Calendar, the pinned ones) and the
     board's tools in a drawer; on a phone or tablet, just the tools.

     A screen that picked the ☰ button instead: no cork. The button sits
     in a bottom corner; its drawer has + Add event and the board's tools
     above the pages; a ✏️ Draw button can sit beside the ☰ too (the
     screen's choice). Drawing, the tools pop over just above the buttons
     (hide them to draw underneath), and ✏️ Done takes the ☰'s corner.
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 0.13.0    2026-11-07   joshua    The new board on a tablet (next/edit):
                        claude    events, the month's title and border, the
                                  board style.

 0.14.0    2026-11-07   joshua    ☰ Menu, with its word.
                        claude

                                  The pages on the cork, and the tools in a
                                  drawer (✏️ Edit the calendar).

 0.17.0    2026-11-12   joshua    The ☰ button, its drawer and the drawing
                        colby     tools popping over beside it, on the right or
                        claude    the left, for a screen that picked them
                                  instead of the cork.

 1.2.0    2026-11-21   colby     The menu in the Notes column (Colby Way's
                        joshua    dock): the ☰ and the buttons this screen
                        claude    picked, in the column's last row.

 1.4.0     2026-11-30   joshua    Quick buttons beside the ☰ in a corner: a
                        colby     row of up to 4, then two rows of 3.
                        claude

 1.6.0    2026-12-13   joshua    The ✍️ Write in button.
                        claude

 1.6.0    2026-12-15   joshua    The 🗓️ Plan next week button.
                        claude

 1.7.0     2026-12-23   joshua    🛒 The shopping list button.
                        claude
 1.7.0     2026-12-24   joshua    Opening Settings comes from
                        claude    lib/settingsOpen.tsx, so the wall doesn't
                                  download Settings to start.
===============================================================================
*/

import type { CSSProperties, ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Menu } from '../ui/Menu.tsx';
import { CorkNav, MenuFab, useBarZoom, useShell } from '../ui/Shell.tsx';
import { DOCK_BTNS } from '../lib/menuStyle.ts';
import type { DockBtn } from '../lib/menuStyle.ts';
import { navigate } from '../lib/nav.ts';
import { showSettings } from '../lib/settingsOpen.tsx';

// what the Notes column's buttons do on the calendar (the pages' ones just go there)
export interface DockActions {
  add?: () => void; // + Add event
  slides?: () => void; // ▶ the slideshow (when there are photos)
  week?: () => void; // 🗓️ the week, or 📅 back to the month
  weekly?: boolean; // (on the week now)
  today?: () => void; // 📍 back to this month (or week)
  write?: () => void; // ✍️ write in the days, and done
  plan?: () => void; // 🗓️ plan next week
  writing?: boolean; // (writing in now)
}
const PAGE_BTNS: DockBtn[] = ['chores', 'meals', 'reminders', 'timers', 'pantry', 'shopping', 'jars'];

// ⛶ full screen, on and off again: only where the browser can (none on an iPhone; an older iPad has only
// Safari's own webkit… calls). A "no" from the browser does nothing.
type WebkitDoc = Document & {
  webkitFullscreenEnabled?: boolean;
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => void;
};
type WebkitEl = HTMLElement & { webkitRequestFullscreen?: () => void };
function fullScreen() {
  const doc = document as WebkitDoc;
  const el = document.documentElement as WebkitEl;
  if (!doc.fullscreenEnabled && !doc.webkitFullscreenEnabled) return undefined; // (no ⛶ at all)
  return () => {
    if (doc.fullscreenElement || doc.webkitFullscreenElement) {
      if (doc.exitFullscreen) void doc.exitFullscreen().catch(() => {});
      else doc.webkitExitFullscreen?.();
    } else if (el.requestFullscreen) void el.requestFullscreen().catch(() => {});
    else el.webkitRequestFullscreen?.();
  };
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ------------- //
// | The strip | //
// ------------- //
// On a family screen (or a computer) the cork starts like on every page: ☰  //
// Menu, Calendar and the pinned pages, then + Add event and ✏ Edit the      //
// calendar, which slides the board's tools out along the cork over the      //
// pages until ✕ Done. On a phone or tablet the pages are in the tab bar, so //
// the cork is just the tools.                                               //
export function Strip({
  drawing,
  onDraw,
  drawLabel = 'Draw',
  tools,
  add,
  dock = null,
  actions = {},
  children
}: {
  drawing: boolean;
  onDraw?: () => void; // ✏️ Draw / Decorate, and Done
  drawLabel?: string; // what ✏️ says on this screen (Draw, or Decorate on a family screen)
  tools?: ReactNode; // the drawing tools, while drawing
  add?: ReactNode; // + Add event
  dock?: HTMLElement | null; // the menu in the Notes column: the row its buttons go in
  actions?: DockActions; // and what they do
  children: ReactNode; // the board's own buttons
}) {
  const { kind, side } = useShell();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (drawing) setOpen(true);
  }, [drawing]);
  if (kind === 'cork' && side)
    return (
      <SideStrip
        side={side}
        drawing={drawing}
        onDraw={onDraw}
        drawLabel={drawLabel}
        tools={tools}
        add={add}
        dock={dock}
        actions={actions}
      >
        {children}
      </SideStrip>
    );
  if (kind !== 'cork')
    return (
      <div className="cork">
        <span className="gap" />
        {tools}
        {children}
        {add && <span className="groove" aria-hidden="true" />}
        {add}
      </div>
    );
  const shown = open || drawing;
  // + Add event stays at the right end either way; the pages and the tools take turns beside it
  return (
    <div className={'cork' + (shown ? ' open' : '')}>
      <div className="corkarea">
        <div className="corknav" inert={shown}>
          <CorkNav />
          <span className="gap" />
          <button type="button" className="pill" id="editBtn" aria-expanded={shown} onClick={() => setOpen(true)}>
            <span className="ic" aria-hidden="true">
              ✏️
            </span>{' '}
            Edit the calendar
          </button>
        </div>
        <div className="drawer" inert={!shown} aria-label="The calendar's tools">
          {!drawing && (
            <button type="button" className="pill" id="doneBtn" onClick={() => setOpen(false)}>
              <span className="ic" aria-hidden="true">
                ✕
              </span>{' '}
              Done
            </button>
          )}
          {!drawing && <span className="groove" aria-hidden="true" />}
          {tools}
          {children}
        </div>
      </div>
      {add && <span className="groove" aria-hidden="true" />}
      {add}
    </div>
  );
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ------------------------------- //
// | The ☰ button, on the board | //
// ------------------------------- //
// Put on the page itself (not in the board, which is scaled and moved), so  //
// the buttons and the drawer keep their size and place. Not drawing: the ☰  //
// (and ✏️ beside it, if this screen wants it), and the drawer with + Add    //
// event and the board's buttons over the pages. Drawing: the tools pop over //
// just above the buttons, 🎨 hides or shows them (to draw underneath), and  //
// ✏️ Done sits in the ☰'s corner. The board never moves for any of it.     //
function SideStrip({
  side,
  drawing,
  onDraw,
  drawLabel,
  tools,
  add,
  dock,
  actions,
  children
}: {
  side: 'left' | 'right';
  drawing: boolean;
  onDraw?: () => void;
  drawLabel: string;
  tools?: ReactNode;
  add?: ReactNode;
  dock: HTMLElement | null;
  actions: DockActions;
  children: ReactNode;
}) {
  const { who, here, quick, dock: picked } = useShell();
  const [open, setOpen] = useState(false); // the drawer
  const [shown, setShown] = useState(true); // the drawing tools' pop-over
  const z = useBarZoom();
  useEffect(() => {
    if (drawing) {
      setOpen(false);
      setShown(true); // every time drawing starts, the tools are out
    }
  }, [drawing]);
  // ------------------------------- //
  // | The menu in the Notes column | //
  // ------------------------------- //
  // (Colby Way's dock) The buttons this screen picked, then the ☰, in the   //
  // Notes column's last row; drawing, ✏️ Done and 🎨 are in the corner.     //
  const inDock = !!(dock && picked) && !drawing;
  // one quick button (in the Notes column's row, or beside the ☰ in the corner)
  const btn = (b: DockBtn) => {
    const [, icon, name] = DOCK_BTNS.find(([x]) => x === b)!;
    const label = b === 'draw' ? drawLabel : name;
    const page = PAGE_BTNS.includes(b);
    const run =
      b === 'add'
        ? actions.add
        : b === 'slides'
          ? actions.slides
          : b === 'week'
            ? actions.week
            : b === 'draw'
              ? onDraw
              : b === 'reload'
                ? () => location.reload()
                : b === 'today'
                  ? actions.today
                  : b === 'write'
                    ? actions.write
                    : b === 'plan'
                      ? actions.plan
                      : b === 'settings'
                        ? () => showSettings() // (the card over the board, as the ☰ menu opens it)
                        : b === 'fullscreen'
                          ? fullScreen()
                          : page
                            ? () => navigate(b)
                            : undefined;
    if (!run) return null; // (no photos yet: no ▶; no full screen here: no ⛶)
    const week = b === 'week' && actions.weekly;
    return (
      <button
        key={b}
        type="button"
        className="menufab inrow"
        id={'dock-' + b}
        aria-label={b === 'week' ? (week ? 'The month' : 'The week') : label}
        title={b === 'week' ? (week ? 'The month' : 'The week') : label}
        onClick={run}
      >
        <span aria-hidden="true">{b === 'week' && week ? '📅' : icon}</span>
      </button>
    );
  };
  const dockRow = inDock && (
    <div className="dockrow">
      {picked!.map(btn)}
      <MenuFab side={side} open={open} onClick={() => setOpen(true)} label="Menu and the calendar's tools" inRow />
    </div>
  );
  // the buttons, the ☰ (or ✏️ Done) in the corner, or the ☰ and its buttons in the Notes column
  return createPortal(
    <>
      {inDock && createPortal(dockRow, dock!)}
      <div className={'fabwrap ' + side + (inDock ? ' docked' : '')} style={{ zoom: z }}>
        {drawing && shown && (
          <div className="cork drawpop" id="drawPop" aria-label="Drawing tools">
            {tools}
          </div>
        )}
        <div className="fabrow">
          {drawing ? (
            <>
              <button
                type="button"
                className={'menufab inrow small' + (shown ? ' on' : '')}
                id="toolsFab"
                aria-label={shown ? 'Hide the drawing tools' : 'Show the drawing tools'}
                aria-expanded={shown}
                onClick={() => setShown(v => !v)}
              >
                <span aria-hidden="true">🎨</span>
              </button>
              <button type="button" className="menufab inrow done" id="doneFab" onClick={onDraw}>
                <span aria-hidden="true">✏️</span> Done
              </button>
            </>
          ) : inDock ? null : (
            <>
              {quick && quick.length > 0 && (
                <div
                  className="quickgrid"
                  style={
                    {
                      '--cols': quick.length <= 4 ? quick.length : 3,
                      '--qs': (quick.length <= 3 ? 58 : quick.length === 4 ? 50 : 48) + 'px'
                    } as CSSProperties
                  }
                >
                  {quick.map(btn)}
                </div>
              )}
              <MenuFab
                side={side}
                open={open}
                onClick={() => setOpen(true)}
                label="Menu and the calendar's tools"
                inRow
              />
            </>
          )}
        </div>
      </div>
      {open && !drawing && (
        <Menu
          who={who}
          here={here}
          side={side}
          toolsTitle="The calendar"
          tools={
            <>
              {add}
              {children}
            </>
          }
          onClose={() => setOpen(false)}
        />
      )}
    </>,
    document.body
  );
}
// how much of the bottom of the screen the ☰ button takes, in the cork's own pixels (the button, and
// the gap under and over it): the Notes column's list stops above it
export const FAB_BAND = 16 + 58 + 8;

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
