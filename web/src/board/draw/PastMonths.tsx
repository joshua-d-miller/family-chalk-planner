/*
===============================================================================
 Family Chalk Planner | Screens | Drawing | PastMonths.tsx
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-05
 Updated:   2026-12-05

 Purpose:
     🗂️ From past months: an earlier month (last year's same month first),
     its calendar and art small and untouched, with the list of its pieces
     beside it. A tap in the month picks a piece (with the rest of its
     picture), a drag picks what's in the box, and the list ticks the same
     pieces. Place them: they follow the finger like a stamp, as one
     picture. Nothing is copied by itself: the days fall on other weekdays
     each year.

 Used by:
     web/src/board/Board.tsx
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0    2026-12-05   joshua    New file.
                        claude
===============================================================================
*/

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import { tr } from '../../../../shared/i18n.ts';
import { get } from '../../lib/api.ts';
import { Btn } from '../../ui/bits.tsx';
import { Sheet } from '../../ui/Sheet.tsx';
import { Art } from '../Art.tsx';
import type { ArtItem } from '../Art.tsx';
import { Month, MONTHS } from '../Month.tsx';
import type { Border, MonthData } from '../Month.tsx';
import { BORDER_PAD, hits, inRect, relayout, unionBox } from '../geom.ts';
import type { Box } from '../geom.ts';
import { Thumb } from './Library.tsx';
import type { Stamp } from './Library.tsx';
import { pastOrder, piecesOf } from './pieces.ts';

const W = 1252;
const H = 642;
const nameOf = (ym: string) => `${tr(MONTHS[Number(ym.slice(5)) - 1])} ${ym.slice(0, 4)}`;

export function PastMonths({
  now,
  bg,
  onClose,
  onPick
}: {
  now: string; // the month being decorated (never offered)
  bg: number;
  onClose: () => void;
  onPick: (st: Stamp) => void;
}) {
  const [months, setMonths] = useState<string[] | null>(null);
  const [at, setAt] = useState(0);
  const [raw, setRaw] = useState<ArtItem[] | null>(null);
  // its border, and the layout its art was placed on (artPad): what the board itself reads
  const [meta, setMeta] = useState<{ border?: Border | null; artPad?: number } | null>(null);
  const [cal, setCal] = useState<MonthData | null>(null);
  const [picked, setPicked] = useState<Set<number>>(new Set()); // the items' ids
  const [band, setBand] = useState<Box | null>(null);
  const [err, setErr] = useState('');
  const ym = months?.[at];

  useEffect(() => {
    get<{ months: { ym: string }[] }>('api/art/months').then(
      r => setMonths(pastOrder(r.months, now)),
      () => setErr('Couldn’t load the months')
    );
  }, [now]);
  useEffect(() => {
    if (!ym) return;
    let on = true;
    setRaw(null);
    setMeta(null);
    setCal(null);
    setPicked(new Set());
    setErr('');
    get<ArtItem[]>('api/art?ym=' + ym).then(
      r => on && setRaw(r.filter(x => !x.e)),
      () => on && setErr('Couldn’t load that month')
    );
    get<{ border?: Border | null; artPad?: number }>('api/meta?ym=' + ym).then(
      r => on && setMeta(r),
      () => on && setMeta({}) // (no border, then)
    );
    // its calendar, for where things were; without it, the art over a plain slate
    get<MonthData>('api/month?ym=' + ym).then(
      r => on && setCal(r),
      () => {}
    );
    return () => {
      on = false;
    };
  }, [ym]);

  // the art on the days as the month has them now, as the board shows it: picked, and placed, as seen
  const border = meta?.border || null;
  const items = useMemo(
    () => (raw && meta ? relayout(raw, meta.artPad || 0, border ? BORDER_PAD[border.size] || BORDER_PAD.m : 0) : null),
    [raw, meta, border]
  );
  const pieces = useMemo(() => piecesOf(items || []), [items]);
  const chosen = (items || []).filter(it => picked.has(it.id));
  // a list entry is ticked when all of it is picked
  const whole = (p: { items: ArtItem[] }) => p.items.every(it => picked.has(it.id));
  // each picked picture outlined (a loose line on its own)
  const groups = new Map<string, ArtItem[]>();
  for (const it of chosen) {
    const key = it.g ? 'g' + it.g : 'i' + it.id;
    groups.set(key, [...(groups.get(key) || []), it]);
  }
  const outlines = [...groups.values()].map(list => unionBox(list)).filter((b): b is Box => !!b);
  // an item comes with the rest of its picture, as Select does
  const withGroup = (list: ArtItem[]) =>
    (items || []).filter(it => list.some(x => x.id === it.id || (x.g && x.g === it.g)));
  const toggle = (list: ArtItem[], on?: boolean) =>
    setPicked(cur => {
      const next = new Set(cur);
      const add = on ?? !list.every(it => cur.has(it.id));
      for (const it of list)
        if (add) next.add(it.id);
        else next.delete(it.id);
      return next;
    });

  // ---- the preview: a tap picks a piece, a drag picks what's in the box ----
  // as wide as the popup allows
  const body = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState(600);
  useLayoutEffect(() => {
    const el = body.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setRoom(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, [ym]);
  const k = Math.min(0.6, room / W);
  const box = useRef<HTMLDivElement>(null);
  const start = useRef<[number, number] | null>(null);
  const pt = (e: PointerEvent): [number, number] => {
    const r = box.current!.getBoundingClientRect();
    return [(e.clientX - r.left) / k, (e.clientY - r.top) / k];
  };
  const down = (e: PointerEvent) => {
    if (!e.isPrimary) return;
    (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
    start.current = pt(e);
  };
  const move = (e: PointerEvent) => {
    if (!start.current) return;
    const [x, y] = pt(e);
    const [x0, y0] = start.current;
    setBand({ x1: Math.min(x0, x), y1: Math.min(y0, y), x2: Math.max(x0, x), y2: Math.max(y0, y) });
  };
  const up = (e: PointerEvent) => {
    const from = start.current;
    start.current = null;
    setBand(null);
    if (!from || !items || !e.isPrimary) return;
    const [x, y] = pt(e);
    const [x0, y0] = from;
    if (Math.abs(x - x0) * k < 8 && Math.abs(y - y0) * k < 8) {
      const hit = [...items].reverse().find(it => hits(it, x, y, 8 / k));
      if (hit) toggle(withGroup([hit]));
      return;
    }
    const r = { x1: Math.min(x0, x), y1: Math.min(y0, y), x2: Math.max(x0, x), y2: Math.max(y0, y) };
    toggle(withGroup(items.filter(it => inRect(it, r))), true);
  };

  const n = outlines.length; // pictures and lines picked
  // made once a month, so dragging a box only redraws the box (a busy month has thousands of lines)
  const calEl = useMemo(() => cal && <Month data={cal} bins={null} bg={bg} border={border} />, [cal, bg, border]);
  const artEl = useMemo(() => items && <Art items={items} bg={bg} res={1} gifsPlay={false} />, [items, bg]);
  const thumbs = useMemo(() => new Map(pieces.map(p => [p.key, <Thumb items={p.items} bg={bg} />])), [pieces, bg]);
  return (
    <Sheet title="From past months" onClose={onClose} id="pastSheet" focus={false} tall>
      {err && <div className="empty">{err}</div>}
      {months && !months.length && <div className="empty">No earlier months have art yet.</div>}
      {ym && (
        <>
          <div className="pastnav">
            <button type="button" aria-label="Newer month" disabled={at === 0} onClick={() => setAt(at - 1)}>
              ‹
            </button>
            <select aria-label="Month" value={at} onChange={e => setAt(Number(e.target.value))}>
              {months!.map((m, i) => (
                <option key={m} value={i}>
                  {nameOf(m)}
                </option>
              ))}
            </select>
            <button
              type="button"
              aria-label="Older month"
              disabled={at === months!.length - 1}
              onClick={() => setAt(at + 1)}
            >
              ›
            </button>
          </div>
          <div className="pastbody" ref={body}>
            <div
              className="pastprev"
              ref={box}
              style={{ width: W * k, height: H * k }}
              onPointerDown={down}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={() => ((start.current = null), setBand(null))}
            >
              <div className="slate" inert style={{ transform: `scale(${k})`, transformOrigin: '0 0' }}>
                {calEl}
                {/* the Notes column's room, empty: art is kept on that layout (a wider calendar only stretches it) */}
                {cal && <div className="notes pastgap" aria-hidden="true" />}
                {artEl}
                <svg className="pastmarks" width={W} height={H} aria-hidden="true">
                  {outlines.map((b, i) => (
                    <rect key={i} x={b.x1 - 6} y={b.y1 - 6} width={b.x2 - b.x1 + 12} height={b.y2 - b.y1 + 12} />
                  ))}
                  {band && (
                    <rect
                      className="band"
                      x={band.x1}
                      y={band.y1}
                      width={band.x2 - band.x1}
                      height={band.y2 - band.y1}
                    />
                  )}
                </svg>
              </div>
            </div>
            <div className="pastlist" role="group" aria-label="Pieces">
              {pieces.map(p => (
                <label key={p.key} className={'pastpiece' + (whole(p) ? ' on' : '')}>
                  <input type="checkbox" checked={whole(p)} onChange={() => toggle(p.items)} />
                  {thumbs.get(p.key)}
                  <span translate={p.label.startsWith('🔤') ? 'no' : undefined}>{p.label}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="actions">
            <span className="dim">{n === 1 ? '1 picked' : `${n} picked`}</span>
            <Btn kind="go" disabled={!n} onClick={() => onPick({ name: nameOf(ym), items: chosen })}>
              Place them
            </Btn>
          </div>
        </>
      )}
    </Sheet>
  );
}
