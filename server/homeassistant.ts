/*
===============================================================================
 Family Chalk Planner | Server | homeassistant.ts
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-11-14
 Updated:   2026-12-23

 Purpose:
     Talking to Home Assistant, when the board runs as its app: who its
     people are (and which are admins), its calendars and their events
     (read, add, change, delete), and its to-do lists. Everything goes
     through the Supervisor's proxy with the app's own token
     (SUPERVISOR_TOKEN, given to the app because its config.yaml asks for
     homeassistant_api), so the board never holds anyone's password.
 How it fits:
     REST for reading (http://supervisor/core/api); the websocket API
     (ws://supervisor/core/websocket) for what REST doesn't offer: the list
     of people, and changing or deleting a calendar event. The tests point
     both at test/mock-homeassistant.ts (HA_API_URL, HA_WS_URL).
 Used by:
     server/main.ts, server/access/access.ts, server/calendar/source.ts,
     server/chores.ts
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.0.0     2026-11-14   joshua    New file.
                        claude

 1.4.0     2026-11-28   joshua    A service call (turning a screen off and
                        claude    on).

 1.5.0     2026-12-06   joshua    Watching motion sensors, so a screen wakes
                        claude    when someone walks in.

 1.6.0    2026-12-15   joshua    Any change of state, and every entity's state
                        claude    (Home Assistant alerts).

 1.7.0     2026-12-23   joshua    Which Home Assistant: the app's own, or an
                        claude    address and token typed in the console.

 1.7.0     2026-12-23   joshua    Adding to a to-do list and clearing its
                        claude    ticked items (the shopping list).

 1.7.0     2026-12-23   joshua    🙋 notifyServices: the notify services.
                        claude

 1.7.0     2026-12-23   joshua    🛒 How much: a to-do item's description.
                        claude
===============================================================================
*/

import { checkedAddress, safeFetch } from './address.ts';

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// --------- //
// | Types | //
// --------- //
export interface HaPerson {
  id: string;
  name: string;
  admin: boolean;
}
export interface HaCalendar {
  id: string; // calendar.family
  name: string;
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
}
// one event as Home Assistant's REST API gives it
export interface HaEvent {
  summary: string;
  start: { date?: string; dateTime?: string };
  end: { date?: string; dateTime?: string };
  uid?: string | null;
  recurrence_id?: string | null;
  rrule?: string | null;
  description?: string | null;
  location?: string | null;
}
// an event to add or change: all day (dtstart/dtend as YYYY-MM-DD, the end the day after) or timed (ISO)
export interface HaEventIn {
  summary: string;
  dtstart: string;
  dtend: string;
}
export interface HaTodoList {
  id: string; // todo.chores
  name: string;
}
export interface HaTodoItem {
  uid: string;
  summary: string;
  status: 'needs_action' | 'completed';
  due?: string | null;
  description?: string | null; // 🛒 how much
}

// calendar entity features (Home Assistant's CalendarEntityFeature)
const CREATE = 1,
  DELETE = 2,
  UPDATE = 4;

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ------------------------------------- //
// | Home Assistant, through the proxy | //
// ------------------------------------- //
export function makeHomeAssistant({
  token,
  api = 'http://supervisor/core/api',
  ws = 'ws://supervisor/core/websocket',
  safe = false
}: {
  token: string;
  api?: string;
  ws?: string;
  safe?: boolean; // an address an admin typed: through safeFetch() (where its name leads, every redirect)
}) {
  // ---------- //
  // | REST | //
  // ---------- //
  async function rest<T>(p: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
    const req = {
      method: init.method || 'GET',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      signal: AbortSignal.timeout(20000)
    };
    const r = safe ? await safeFetch(api + p, req) : await fetch(api + p, req);
    if (r.status === 401) throw new Error('Home Assistant didn’t accept the token');
    if (!r.ok)
      throw new Error(`Home Assistant answered ${r.status}${p.startsWith('/calendars/') ? ' for that calendar' : ''}`);
    return (await r.json()) as T;
  }

  // -------------------------------------------- //
  // | The websocket API, one command at a time | //
  // -------------------------------------------- //
  // A fresh connection per command: the board asks rarely (the people list  //
  // every few minutes, a change when someone makes one), so there's no      //
  // connection to keep alive or reopen.                                     //
  function command<T>(msg: Record<string, unknown>): Promise<T> {
    return new Promise((resolve, reject) => {
      let sock: WebSocket;
      try {
        sock = new WebSocket(ws);
      } catch (e) {
        return reject(e);
      }
      const done = (fn: () => void) => {
        clearTimeout(timer);
        try {
          sock.close();
        } catch {
          /* already closed */
        }
        fn();
      };
      const timer = setTimeout(() => done(() => reject(new Error('Home Assistant didn’t answer'))), 20000);
      sock.onerror = () => done(() => reject(new Error('Couldn’t reach Home Assistant')));
      sock.onmessage = ev => {
        let m: { type: string; success?: boolean; result?: T; error?: { message?: string } };
        try {
          m = JSON.parse(String(ev.data));
        } catch {
          return;
        }
        if (m.type === 'auth_required') sock.send(JSON.stringify({ type: 'auth', access_token: token }));
        else if (m.type === 'auth_invalid') done(() => reject(new Error('Home Assistant didn’t accept the token')));
        else if (m.type === 'auth_ok') sock.send(JSON.stringify({ id: 1, ...msg }));
        else if (m.type === 'result')
          done(() =>
            m.success ? resolve(m.result as T) : reject(new Error(m.error?.message || 'Home Assistant refused that'))
          );
      };
    });
  }

  // ------------ //
  // | People | //
  // ------------ //
  // Home Assistant's own people (not its system users), and which are       //
  // admins. Kept for five minutes; asked again sooner for someone new.      //
  let people: { at: number; list: HaPerson[] } | null = null;
  async function listPeople(fresh = false): Promise<HaPerson[]> {
    if (!fresh && people && Date.now() - people.at < 5 * 60e3) return people.list;
    const raw = await command<
      {
        id: string;
        name: string;
        username?: string;
        system_generated?: boolean;
        group_ids?: string[];
        is_owner?: boolean;
      }[]
    >({ type: 'config/auth/list' });
    const list = raw
      .filter(u => !u.system_generated)
      .map(u => ({
        id: u.id,
        name: u.name || u.username || 'Someone',
        admin: !!u.is_owner || (u.group_ids || []).includes('system-admin')
      }));
    people = { at: Date.now(), list };
    return list;
  }
  async function person(id: string): Promise<HaPerson | null> {
    let p = (await listPeople()).find(x => x.id === id);
    if (!p) p = (await listPeople(true)).find(x => x.id === id);
    return p || null;
  }

  // ------------- //
  // | Calendars | //
  // ------------- //
  async function calendars(): Promise<HaCalendar[]> {
    const states =
      await rest<{ entity_id: string; attributes?: { friendly_name?: string; supported_features?: number } }[]>(
        '/states'
      );
    return states
      .filter(s => s.entity_id.startsWith('calendar.'))
      .map(s => {
        const f = Number(s.attributes?.supported_features || 0);
        return {
          id: s.entity_id,
          name: s.attributes?.friendly_name || s.entity_id,
          canCreate: !!(f & CREATE),
          canUpdate: !!(f & UPDATE),
          canDelete: !!(f & DELETE)
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }
  const events = (entity: string, start: Date, end: Date) =>
    rest<HaEvent[]>(
      `/calendars/${encodeURIComponent(entity)}?start=${encodeURIComponent(start.toISOString())}&end=${encodeURIComponent(end.toISOString())}`
    );
  const createEvent = (entity: string, event: HaEventIn) =>
    command({ type: 'calendar/event/create', entity_id: entity, event });
  const updateEvent = (entity: string, uid: string, rid: string | null, event: HaEventIn) =>
    command({
      type: 'calendar/event/update',
      entity_id: entity,
      uid,
      ...(rid ? { recurrence_id: rid } : {}),
      event
    });
  const deleteEvent = (entity: string, uid: string, rid: string | null) =>
    command({ type: 'calendar/event/delete', entity_id: entity, uid, ...(rid ? { recurrence_id: rid } : {}) });

  // ------------------ //
  // | To-do lists | //
  // ------------------ //
  async function todoLists(): Promise<HaTodoList[]> {
    const states = await rest<{ entity_id: string; attributes?: { friendly_name?: string } }[]>('/states');
    return states
      .filter(s => s.entity_id.startsWith('todo.'))
      .map(s => ({ id: s.entity_id, name: s.attributes?.friendly_name || s.entity_id }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }
  async function todoItems(entity: string): Promise<HaTodoItem[]> {
    const r = await command<{ items: HaTodoItem[] }>({ type: 'todo/item/list', entity_id: entity });
    return r.items || [];
  }
  const setTodo = (entity: string, uid: string, done: boolean) =>
    rest('/services/todo/update_item', {
      method: 'POST',
      body: { entity_id: entity, item: uid, status: done ? 'completed' : 'needs_action' }
    });
  // the 🛒 shopping list (server/shopping.ts)
  const addTodo = (entity: string, summary: string, description = '') =>
    rest('/services/todo/add_item', {
      method: 'POST',
      body: { entity_id: entity, item: summary, ...(description ? { description } : {}) }
    });
  const describeTodo = (entity: string, uid: string, description: string) =>
    rest('/services/todo/update_item', { method: 'POST', body: { entity_id: entity, item: uid, description } });
  const clearTodos = (entity: string) =>
    rest('/services/todo/remove_completed_items', { method: 'POST', body: { entity_id: entity } });

  // ---------------------------------- //
  // | Motion sensors, as they turn on | //
  // ---------------------------------- //
  // One kept websocket for the motion sensors the screens wake on           //
  // (server/motion.ts): a trigger on each going to "on". When Home          //
  // Assistant restarts or the connection drops, it connects again after     //
  // reconnectMs and subscribes again. The function it returns stops it.     //
  // (to: null watches every change of state, and says the new one: Home Assistant alerts, server/haalerts.ts)
  function watchOn(
    entities: string[],
    on: (entity: string, state?: string) => void,
    reconnectMs = 30000,
    to: string | null = 'on'
  ): () => void {
    let stopped = false;
    let sock: WebSocket | null = null;
    let timer: NodeJS.Timeout | null = null;
    const again = () => {
      sock = null;
      if (stopped || timer) return;
      timer = setTimeout(() => {
        timer = null;
        open();
      }, reconnectMs);
      timer.unref?.();
    };
    const open = () => {
      if (stopped || !entities.length) return;
      let s: WebSocket;
      try {
        s = new WebSocket(ws);
      } catch {
        return again();
      }
      sock = s;
      s.onerror = () => s.close();
      s.onclose = () => {
        if (sock === s) again();
      };
      s.onmessage = ev => {
        let m: {
          type: string;
          event?: { variables?: { trigger?: { entity_id?: unknown; to_state?: { state?: unknown } | null } } };
        };
        try {
          m = JSON.parse(String(ev.data));
        } catch {
          return;
        }
        if (m.type === 'auth_required') s.send(JSON.stringify({ type: 'auth', access_token: token }));
        else if (m.type === 'auth_invalid') s.close();
        else if (m.type === 'auth_ok')
          s.send(
            JSON.stringify({
              id: 1,
              type: 'subscribe_trigger',
              trigger:
                to === null
                  ? { platform: 'state', entity_id: entities }
                  : { platform: 'state', entity_id: entities, to }
            })
          );
        else if (m.type === 'event') {
          const t = m.event?.variables?.trigger;
          const e = t?.entity_id;
          const st = t?.to_state?.state;
          if (typeof e === 'string' && entities.includes(e)) on(e, typeof st === 'string' ? st : undefined);
        }
      };
    };
    open();
    return () => {
      stopped = true;
      if (timer) clearTimeout(timer);
      const s = sock;
      sock = null;
      try {
        s?.close();
      } catch {
        /* already closed */
      }
    };
  }
  // the motion sensors (and any other on/off sensor) a screen can wake on
  async function binarySensors(): Promise<{ id: string; name: string }[]> {
    const states = await rest<{ entity_id: string; attributes?: { friendly_name?: string } }[]>('/states');
    return states
      .filter(s => s.entity_id.startsWith('binary_sensor.'))
      .map(s => ({ id: s.entity_id, name: s.attributes?.friendly_name || s.entity_id }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  // every entity's state now, with its name (Home Assistant alerts)
  async function states(): Promise<{ id: string; name: string; state: string }[]> {
    const all = await rest<{ entity_id: string; state: string; attributes?: { friendly_name?: string } }[]>('/states');
    return all.map(s => ({ id: s.entity_id, name: s.attributes?.friendly_name || s.entity_id, state: s.state }));
  }

  // a service call: { domain: 'homeassistant', name: 'turn_off', data: { entity_id } }
  const service = (domain: string, name: string, data: Record<string, unknown>) =>
    rest(`/services/${domain}/${name}`, { method: 'POST', body: data });
  // 🙋 the notify services (each phone with the Home Assistant app is one: mobile_app_…)
  async function notifyServices(): Promise<string[]> {
    const all = await rest<{ domain: string; services: Record<string, unknown> }[]>('/services');
    return Object.keys(all.find(d => d.domain === 'notify')?.services || {})
      .filter(s => /^[a-z0-9_]{1,200}$/.test(s))
      .sort();
  }
  // its version, for Check connections
  const config = () => rest<{ version: string }>('/config');
  return {
    config,
    service,
    watchOn,
    binarySensors,
    states,
    listPeople,
    person,
    calendars,
    events,
    createEvent,
    updateEvent,
    deleteEvent,
    todoLists,
    todoItems,
    setTodo,
    addTodo,
    describeTodo,
    clearTodos,
    notifyServices
  };
}
export type HomeAssistant = ReturnType<typeof makeHomeAssistant>;

// What went wrong talking to Home Assistant, in plain words (Check connections): a certificate it made itself
// (https:// at home) isn't one the board can trust, so its http:// address is the one to use there.
const CERT = ['SELF_SIGNED_CERT_IN_CHAIN', 'DEPTH_ZERO_SELF_SIGNED_CERT', 'UNABLE_TO_VERIFY_LEAF_SIGNATURE'];
export function haProblem(e: Error): string {
  const code = (e.cause as { code?: string } | undefined)?.code || '';
  if (CERT.includes(code))
    return 'Home Assistant’s certificate isn’t trusted: use its http:// address on your home network';
  if (e.message === 'fetch failed') return 'Couldn’t reach Home Assistant at that address';
  return e.message;
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ------------------------------- //
// | Which Home Assistant, if any | //
// ------------------------------- //
// The app's own, through the Supervisor (its token wins); else the address //
// and long-lived token typed in the admin console (⚙️ Board → Home         //
// Assistant), checked like every address the board fetches from; a home   //
// address is fine. Typed with a trailing / or /api, it's the same place.   //
export function haConnection(
  env: NodeJS.ProcessEnv
): { ha: HomeAssistant; app: boolean; api: string; ws: string } | null {
  if (env.SUPERVISOR_TOKEN) {
    const api = env.HA_API_URL || 'http://supervisor/core/api',
      ws = env.HA_WS_URL || 'ws://supervisor/core/websocket';
    return { ha: makeHomeAssistant({ token: env.SUPERVISOR_TOKEN, api, ws }), app: true, api, ws };
  }
  if (!env.HA_URL || !env.HA_TOKEN) return null;
  const base = checkedAddress(
    env.HA_URL.trim()
      .replace(/\/+$/, '')
      .replace(/\/api$/, '')
  );
  if (!base) return null;
  const api = base.replace(/\/$/, '') + '/api',
    ws = api.replace(/^http/, 'ws') + '/websocket';
  return { ha: makeHomeAssistant({ token: env.HA_TOKEN, api, ws, safe: true }), app: false, api, ws };
}
