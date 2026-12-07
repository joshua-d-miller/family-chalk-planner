/*
===============================================================================
 Family Chalk Planner | Demo | express.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-07
 Updated:   2026-12-07

 Purpose:
     The part of Express the board's routes use, for the demo: the same
     app.get/post/use calls, answering a fetch Request with a Response
     inside the browser instead of listening on a port. Also lists every
     route it was given (the demo's check that it has all the board's).
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0     2026-12-07   joshua    New file.
                        claude

                                  Tidied what GitHub code scanning flagged.
===============================================================================
*/

import { Buffer } from 'buffer';

type Next = (err?: unknown) => void;
type Handler = (req: DemoReq, res: DemoRes, next: Next) => unknown;
type Layer = { method: string | null; re: RegExp | null; keys: string[]; fns: Handler[]; mount: boolean };
export type DemoReq = {
  method: string;
  path: string;
  baseUrl: string;
  url: string;
  originalUrl: string;
  params: Record<string, string>;
  query: Record<string, string>;
  body: unknown;
  ip: string;
  protocol: string;
  secure: boolean;
  socket: { remoteAddress: string };
  headers: Record<string, string>;
  get(name: string): string | undefined;
  is(type: string): boolean;
  on(event: string, fn: () => void): void;
};
export type DemoRes = {
  statusCode: number;
  status(code: number): DemoRes;
  set(name: string | Record<string, string>, value?: string): DemoRes;
  get(name: string): string | null;
  type(t: string): DemoRes;
  append(name: string, value: string): DemoRes;
  removeHeader(name: string): void;
  json(body: unknown): DemoRes;
  send(body?: unknown): DemoRes;
  sendStatus(code: number): DemoRes;
  sendFile(file: string, cb?: (err?: Error) => void): void;
  redirect(a: number | string, b?: string): void;
  write(chunk: string | Uint8Array): boolean;
  flushHeaders(): void;
  end(body?: unknown): void;
};
export type DemoApp = ReturnType<typeof express>;
// (the names the board's route files import)
export type Express = DemoApp;
export type Request = DemoReq;
export type Response = DemoRes;
export type NextFunction = Next;

// files for res.sendFile (the demo's in-memory files: demo/node/fs.ts sets it)
let readFile: (file: string) => Uint8Array | null = () => null;
// A response's cookies: a browser drops Set-Cookie from a Response a page or worker makes, so the demo keeps
// them on the response itself as well (the demo's screens keep them, demo/screens.ts)
const COOKIES = Symbol('cookies');
export const setCookiesOf = (r: globalThis.Response): string[] =>
  (r as globalThis.Response & { [COOKIES]?: string[] })[COOKIES] || [];
export const setFileReader = (fn: typeof readFile) => (readFile = fn);

const TYPES: Record<string, string> = {
  svg: 'image/svg+xml',
  png: 'image/png',
  gif: 'image/gif',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  js: 'text/javascript',
  css: 'text/css',
  json: 'application/json',
  html: 'text/html; charset=utf-8',
  woff2: 'font/woff2',
  ics: 'text/calendar'
};

// '/api/clip/:name.svg' → a pattern and its keys (whole route), or a prefix (app.use)
function compile(p: string | RegExp, prefix: boolean) {
  if (p instanceof RegExp) return { re: p, keys: [] as string[] };
  const keys: string[] = [];
  const src = p
    .replace(/[.+?^$()[\]\\]/g, '\\$&')
    .replace(/:(\w+)/g, (_m, k) => (keys.push(k), '([^/]+?)'))
    .replace(/\/$/, '');
  return { re: new RegExp('^' + src + (prefix ? '(?=/|$)' : '/?$'), 'i'), keys };
}

function express() {
  const layers: Layer[] = [];
  const named: string[] = [];
  const missed = new Set<string>();
  const add =
    (method: string | null, prefix: boolean) =>
    (first: string | RegExp | (string | RegExp)[] | Handler, ...rest: Handler[]) => {
      if (typeof first === 'function') layers.push({ method, re: null, keys: [], fns: [first, ...rest], mount: false });
      else
        for (const p of Array.isArray(first) ? first : [first]) {
          layers.push({ method, ...compile(p, prefix), fns: rest, mount: prefix });
          if (method) named.push(`${method === 'ALL' ? 'ALL' : method} ${String(p)}`);
        }
      return app;
    };
  const app = {
    use: add(null, true),
    get: add('GET', false),
    post: add('POST', false),
    put: add('PUT', false),
    delete: add('DELETE', false),
    patch: add('PATCH', false),
    all: add('ALL', false),
    set: (_k: string, _v?: unknown) => app,
    listen: () => ({ close() {} }),
    routes: () => [...named],
    unhandled: () => [...missed],
    // the request, its folder (the demo's address, so /demo/api/x is /api/x) and the screen's cookies
    async handle(request: globalThis.Request, base = '/', cookie = ''): Promise<globalThis.Response> {
      const u = new URL(request.url);
      const path = '/' + u.pathname.slice(u.pathname.startsWith(base) ? base.length : 1);
      const headers: Record<string, string> = {};
      request.headers.forEach((v, k) => (headers[k] = v));
      if (cookie) headers.cookie = cookie;
      const ct = headers['content-type'] || '';
      const raw =
        request.method === 'GET' || request.method === 'HEAD' ? null : Buffer.from(await request.arrayBuffer());
      return new Promise(resolve => {
        const out = new Headers();
        const cookies: string[] = [];
        let done = false;
        let stream: ReadableStreamDefaultController<Uint8Array> | null = null;
        const closers: (() => void)[] = [];
        const finish = (body: BodyInit | null) => {
          if (done) return;
          done = true;
          resolve(
            Object.assign(
              new Response(request.method === 'HEAD' || [204, 304].includes(res.statusCode) ? null : body, {
                status: res.statusCode,
                headers: out
              }),
              { [COOKIES]: cookies }
            )
          );
        };
        const req: DemoReq = {
          method: request.method,
          path,
          baseUrl: '',
          url: path + u.search,
          originalUrl: path + u.search,
          params: {},
          query: Object.fromEntries(u.searchParams),
          body: raw && raw.length ? raw : undefined,
          ip: '192.168.1.50',
          protocol: 'https',
          secure: true,
          socket: { remoteAddress: '192.168.1.50' },
          headers,
          get: h => headers[h.toLowerCase()] ?? (h.toLowerCase() === 'host' ? u.host : undefined),
          is: t => ct.includes(t.replace(/^\*\/\*$/, '')),
          on: (e, f) => void (e === 'close' && closers.push(f))
        };
        const bytes = (b: unknown): BodyInit | null =>
          b == null ? null : typeof b === 'string' || b instanceof Uint8Array ? (b as BodyInit) : JSON.stringify(b);
        const res: DemoRes = {
          statusCode: 200,
          status(c) {
            res.statusCode = c;
            return res;
          },
          set(k, v) {
            if (typeof k === 'string') {
              if (k.toLowerCase() === 'set-cookie') cookies.splice(0, cookies.length, v!);
              out.set(k, v!);
            } else for (const [n, x] of Object.entries(k)) res.set(n, x);
            return res;
          },
          get: k => out.get(k),
          type(t) {
            out.set('content-type', TYPES[t.replace(/^\./, '')] || t);
            return res;
          },
          append(k, v) {
            if (k.toLowerCase() === 'set-cookie') cookies.push(v);
            out.append(k, v);
            return res;
          },
          removeHeader: k => out.delete(k),
          json(o) {
            if (!out.has('content-type')) out.set('content-type', 'application/json; charset=utf-8');
            finish(JSON.stringify(o));
            return res;
          },
          send(b) {
            if (b !== null && typeof b === 'object' && !(b instanceof Uint8Array)) return res.json(b);
            if (typeof b === 'string' && !out.has('content-type')) out.set('content-type', 'text/html; charset=utf-8');
            finish(bytes(b));
            return res;
          },
          sendStatus(c) {
            res.statusCode = c;
            finish(String(c));
            return res;
          },
          sendFile(file, cb) {
            const b = readFile(file);
            if (!b) {
              const e = Object.assign(new Error('ENOENT ' + file), { code: 'ENOENT', status: 404 });
              return cb ? cb(e) : void res.sendStatus(404);
            }
            if (!out.has('content-type'))
              out.set('content-type', TYPES[file.replace(/^.*\./, '')] || 'application/octet-stream');
            finish(b as BodyInit);
            cb?.();
          },
          redirect(a, b) {
            res.statusCode = typeof a === 'number' ? a : 302;
            out.set('location', String(b ?? a));
            finish(null);
          },
          flushHeaders() {
            if (stream || done) return;
            finish(
              new ReadableStream<Uint8Array>({
                start: c => void (stream = c),
                cancel: () => closers.forEach(f => f())
              })
            );
          },
          write(s) {
            if (!stream) res.flushHeaders();
            try {
              stream!.enqueue(typeof s === 'string' ? new TextEncoder().encode(s) : s);
            } catch {
              /* the page went away */
            }
            return true;
          },
          end(b) {
            if (stream) {
              if (b) res.write(b as string);
              try {
                stream.close();
              } catch {
                /* closed already */
              }
            } else finish(bytes(b));
          }
        };
        let i = 0,
          j = 0,
          mounted = '';
        const next: Next = err => {
          if (done && !stream) return;
          if (err) {
            if (done) return console.error(err);
            const e = err as { status?: number; message?: string };
            res.statusCode = e.status && e.status >= 400 ? e.status : 500;
            return void res.json({ error: e.message || 'Something went wrong' });
          }
          while (i < layers.length) {
            const l = layers[i];
            if (j === 0) {
              if (
                l.method &&
                l.method !== 'ALL' &&
                l.method !== req.method &&
                !(l.method === 'GET' && req.method === 'HEAD')
              ) {
                i++;
                continue;
              }
              mounted = '';
              if (l.re) {
                const m = l.re.exec(path);
                if (!m) {
                  i++;
                  continue;
                }
                mounted = l.mount ? m[0] : '';
                req.params = {};
                if (l.keys.length) l.keys.forEach((k, n) => (req.params[k] = decodeURIComponent(m[n + 1])));
                else m.slice(1).forEach((v, n) => v !== undefined && (req.params[n] = v));
              }
            }
            // (as Express: inside app.use('/api', …) the path is what's left, and baseUrl what matched)
            req.baseUrl = mounted;
            req.path = path.slice(mounted.length) || '/';
            req.url = req.path + u.search;
            const fn = l.fns[j++];
            if (j >= l.fns.length) {
              i++;
              j = 0;
            }
            try {
              const r = fn(req, res, next) as Promise<unknown> | undefined;
              if (r && typeof r.catch === 'function') r.catch(next);
            } catch (e) {
              next(e);
            }
            return;
          }
          missed.add(`${req.method} ${path}`);
          res.statusCode = 404;
          res.json({ error: 'Not in the demo' });
        };
        next();
      });
    }
  };
  return app;
}

// the body readers: req.body starts as the raw bytes (a Buffer) or undefined
type Mw = (req: DemoReq, res: DemoRes, next: Next) => void;
const body =
  (as: 'json' | 'text' | 'raw' | 'form'): ((_o?: unknown) => Mw) =>
  () =>
  (req, res, next) => {
    const b = req.body;
    if (!(b instanceof Uint8Array)) return next();
    if (as === 'raw') return next();
    const ct = req.get('content-type') || '';
    if (as === 'json') {
      if (!/json/.test(ct)) return next();
      try {
        req.body = JSON.parse(Buffer.from(b).toString('utf8'));
      } catch {
        return void res.status(400).json({ error: 'Bad JSON' });
      }
      return next();
    }
    if (as === 'form') {
      if (!/x-www-form-urlencoded/.test(ct)) return next();
      req.body = Object.fromEntries(new URLSearchParams(Buffer.from(b).toString('utf8')));
      return next();
    }
    req.body = Buffer.from(b).toString('utf8');
    next();
  };
express.json = body('json');
express.text = body('text');
express.raw = body('raw');
express.urlencoded = body('form');
// the board's files are written out at build time (demo/build.ts): nothing to serve here
express.static = (): Mw => (_q, _s, next) => next();

export default express;
