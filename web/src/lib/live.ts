/*
===============================================================================
 Family Chalk Planner | Screens | Helpers | live.ts
===============================================================================
 Version:   1.3.0
 Author:    Joshua D. Miller, Colby Way, Claude
 Created:   2026-11-07
 Updated:   2026-11-28

 Purpose:
     Live updates: one connection to the board (/api/stream) for the whole
     page. A change anywhere arrives as an event ("chores", "meals"...),
     and whatever shows that list fetches it again.

 Used by:
     web/src/board/Alerts.tsx
     web/src/board/Board.tsx
     web/src/board/Notes.tsx
     web/src/board/Slideshow.tsx
     web/src/board/Weather.tsx
     web/src/lib/favorites.ts
     web/src/lib/timers.ts
     web/src/lib/today.ts
     web/src/lib/who.ts
     web/src/pages/Chores.tsx
     web/src/pages/Jars.tsx
     web/src/pages/Meals.tsx
     web/src/pages/Pantry.tsx
     web/src/pages/Reminders.tsx
     web/src/pages/Settings.tsx
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 0.13.0    2026-11-07   joshua    The new screens (React + TypeScript): meal
                        colby     plan, reminders, timers, pantry, jars and
                        claude    chores.

                                  The new screens take over: /, /edit and
                                  /chores are the React board; the old one
                                  stays at /classic.

 1.1.1    2026-11-18   joshua    A screen that wakes up reads everything
                        claude    again (it may have missed a new day while
                                  asleep).

 1.3.0    2026-11-28   joshua    useLive('') fetches nothing.
                        claude

 1.7.0     2026-12-26   joshua    One copy of each address for the whole page
                        claude    (fetched once, not once for each part
                                  that shows it).
===============================================================================
*/

import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { ApiError, get, url } from './api.ts';

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ---------------------- //
// | The one connection | //
// ---------------------- //
// Opened by the first thing that subscribes, shared by everything on the    //
// page. A new board version (the hello event) reloads the page; after a     //
// reconnect everything is fetched again, since anything may have changed    //
// meanwhile.                                                                //
type Handler = (data: unknown) => void;
const handlers = new Map<string, Set<Handler>>();
let source: EventSource | null = null;
let version: string | null = null;

function connect() {
  if (source) return;
  source = new EventSource(url('api/stream'));
  source.addEventListener('hello', e => {
    const v = (JSON.parse((e as MessageEvent).data) as { v: string }).v;
    // a new version of the board was installed: load it (the page's own state is all on the server)
    if (version && v !== version) location.reload();
    version = v;
    emit('hello', {}); // after a reconnect: everything may have changed meanwhile
  });
  source.onmessage = null;
  source.onopen = () => setOnline(true);
  source.onerror = () => setOnline(false); // EventSource keeps trying by itself
  // a screen that was asleep (turned off overnight, a kiosk app in the background) may have missed
  // updates, a new day among them: everything is read again as soon as it's seen
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') emit('hello', {});
  });
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ----------------- //
// | Online or not | //
// ----------------- //
// The board shows "Offline" when the connection has been down for a while.  //
let online = true;
const onlineSubs = new Set<(v: boolean) => void>();
function setOnline(v: boolean) {
  if (v === online) return;
  online = v;
  for (const f of onlineSubs) f(v);
}
export function useOnline() {
  const [v, setV] = useState(online);
  useEffect(() => {
    connect();
    onlineSubs.add(setV);
    return () => {
      onlineSubs.delete(setV);
    };
  }, []);
  return v;
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// -------------------------- //
// | Listening for an event | //
// -------------------------- //
function emit(event: string, data: unknown) {
  for (const h of handlers.get(event) || []) h(data);
}
// a change made on this screen that other parts of it show (the pins in the menu and in the bar)
export const tellThisScreen = (event: string) => emit(event, {});
const known = new Set<string>(['hello']);

export function subscribe(event: string, h: Handler) {
  connect();
  if (!known.has(event)) {
    known.add(event);
    source!.addEventListener(event, e => emit(event, JSON.parse((e as MessageEvent).data || '{}')));
  }
  if (!handlers.has(event)) handlers.set(event, new Set());
  handlers.get(event)!.add(h);
  return () => handlers.get(event)!.delete(h);
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ---------------------------------------------- //
// | Something from the server, kept up to date | //
// ---------------------------------------------- //
// Something from the server, kept up to date: fetched now, and again        //
// whenever one of `events` arrives. One copy per address for the whole      //
// page, however many parts of it show it: fetched once, once per change,    //
// and what one part sets (the server's answer to a change) all of them show //
interface Kept {
  snap: { data: unknown; error: ApiError | null };
  subs: Set<() => void>;
  busy: boolean; // a fetch on its way
  again: boolean; // something changed while it was: once more after it
  asked: boolean; // asked for already this moment (by several parts at once: one fetch)
}
const kept = new Map<string, Kept>();
const keptOf = (path: string) => {
  let k = kept.get(path);
  if (!k)
    kept.set(
      path,
      (k = { snap: { data: null, error: null }, subs: new Set(), busy: false, again: false, asked: false })
    );
  return k;
};
const tell = (k: Kept, snap: Kept['snap']) => {
  k.snap = snap;
  for (const f of k.subs) f();
};
function fetchKept(path: string) {
  const k = keptOf(path);
  if (k.asked) return;
  k.asked = true;
  queueMicrotask(() => {
    k.asked = false;
    start(path, k);
  });
}
function start(path: string, k: Kept) {
  if (k.busy) return void (k.again = true);
  k.busy = true;
  get(path)
    .then(
      d => tell(k, { data: d, error: null }),
      e => tell(k, { data: k.snap.data, error: e as ApiError })
    )
    .finally(() => {
      k.busy = false;
      if (k.again) {
        k.again = false;
        start(path, k);
      }
    });
}
const NONE = { data: null, error: null };

export function useLive<T>(path: string, events: string[]) {
  const k = path ? keptOf(path) : null; // (no address: nothing to fetch, as for an album not needed now)
  // (a plain state, not useSyncExternalStore: React draws the answers that come together once, not once each)
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  const snap = k?.snap || NONE;
  const drawn = useRef(snap);
  drawn.current = snap;
  useEffect(() => {
    if (!k) return;
    // nothing was listening, so it may have missed a change: fetched again (shown meanwhile as it was)
    if (!k.subs.size) fetchKept(path);
    k.subs.add(redraw);
    if (k.snap !== drawn.current) redraw(); // (it came between drawing and listening)
    return () => void k.subs.delete(redraw);
  }, [k, path]);
  // another address (the next month): what was shown stays until it comes, as a page doesn't go blank
  const shown = useRef(snap);
  if (!path) shown.current = NONE;
  else if (snap.data !== null || snap.error) shown.current = snap;
  const key = events.join(',');
  useEffect(() => {
    if (!path) return;
    const offs = [...key.split(','), 'hello'].map(ev => subscribe(ev, () => fetchKept(path)));
    return () => offs.forEach(off => off());
  }, [path, key]);
  const reload = useCallback(() => path && fetchKept(path), [path]);
  // a change this screen made: show the server's answer straight away (everywhere on the page)
  const set = useCallback(
    (d: T | null | ((cur: T | null) => T | null)) => {
      if (!k) return;
      const next = typeof d === 'function' ? (d as (cur: T | null) => T | null)(k.snap.data as T | null) : d;
      tell(k, { data: next, error: null });
    },
    [k]
  );
  return { data: shown.current.data as T | null, error: shown.current.error, reload, set };
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
