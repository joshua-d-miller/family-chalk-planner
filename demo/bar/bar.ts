/*
===============================================================================
 Family Chalk Planner | Demo | bar/bar.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-07
 Updated:   2026-12-07

 Purpose:
     The demo bar, first in every demo page: it starts the demo (the
     service worker, demo/worker.ts, or with none the board in the page,
     demo/inpage.ts), then lets the page's own scripts run. It shows what
     this is (a demo that keeps nothing), the way to install your own, and
     the four screens to switch between. In the console, a note beside what
     only works on a real board.
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0     2026-12-07   joshua    New file.
                        claude
===============================================================================
*/

type ScreenName = 'wall' | 'family' | 'kid' | 'admin';

const me = document.currentScript as HTMLScriptElement;
const root = new URL('.', me.src).href; // the demo's folder
const onConsole = /\/(admin|join)\/?$/.test(location.pathname);

// ------------------- //
// | This tab's screen | //
// ------------------- //
const KEY = 'fcp-demo-screen';
const NEXT = 'fcp-demo-next'; // set just before going to another demo page: not a fresh visit
const hadScreen = !!sessionStorage.getItem(KEY); // (this tab was in the demo already)
let screen = (sessionStorage.getItem(KEY) as ScreenName | null) || 'family';
if (onConsole) screen = 'admin';
else if (screen === 'admin') screen = 'family';
sessionStorage.setItem(KEY, screen);
const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
// fresh: a new tab, or a reload; never the switcher's own (even where going to the same page counts as a
// reload), and never a link inside the demo (the console sends no referrer, so the tab decides, not it)
const fresh = !sessionStorage.getItem(NEXT) && (nav?.type === 'reload' || !hadScreen);
sessionStorage.removeItem(NEXT);

// ------------- //
// | The words | //
// ------------- //
let dict: Record<string, string> = {};
const t = (en: string) => dict[en] || en;
const SCREENS: [ScreenName, string, string][] = [
  ['wall', '🖼️', 'Wall'],
  ['family', '👪', 'Family screen'],
  ['kid', '🧒', 'Lily’s tablet'],
  ['admin', '🔑', 'Admin console']
];
// in the console: beside each part, by an id in it (public/admin.html)
const NOTES: [string, string][] = [
  [
    'dvCode',
    'In the demo the four screens are already paired. On your own board, a new screen shows a code to type here.'
  ],
  ['bfCaldav', 'The demo’s calendar is a sample one. Connecting iCloud or another calendar works on your own board.'],
  ['bfGoogle', 'Connecting Google works on your own board.'],
  ['upGo', 'Updates work on your own board.'],
  ['bkCard', 'Backups are kept on your own board’s disk. The demo keeps nothing.'],
  ['sfPasskey', 'Passkeys work on your own board.']
];

function go(to: ScreenName) {
  sessionStorage.setItem(KEY, to);
  sessionStorage.setItem(NEXT, '1');
  location.assign(new URL(to === 'admin' ? 'admin' : to === 'family' ? 'edit' : './', root).href);
}

function drawBar(inPage: boolean) {
  document.getElementById('fcp-demo-bar')?.remove();
  const bar = document.createElement('div');
  bar.id = 'fcp-demo-bar';
  bar.setAttribute('role', 'region');
  bar.setAttribute('aria-label', t('Demo'));
  const what = document.createElement('span');
  what.className = 'fcp-demo-what';
  what.textContent = t('Demo · nothing is kept');
  const own = document.createElement('a');
  own.href = new URL('..', root).href;
  own.textContent = t('Install your own');
  bar.append(what, own);
  const pick = document.createElement('span');
  pick.className = 'fcp-demo-screens';
  for (const [id, icon, name] of SCREENS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = `${icon} ${t(name)}`;
    b.setAttribute('aria-pressed', String(id === screen));
    b.addEventListener('click', () => go(id));
    pick.append(b);
  }
  bar.append(pick);
  if (inPage) {
    const n = document.createElement('span');
    n.className = 'fcp-demo-note';
    n.textContent = t('Switching starts the demo over');
    bar.append(n);
  }
  document.body.append(bar);
}

function notes() {
  if (!onConsole) return;
  for (const [id, text] of NOTES) {
    const at = document.getElementById(id);
    // a part of its own (a div: shown and hidden with it), else the card a field or button is in
    const card = at?.tagName === 'DIV' ? at : at?.closest('.card') || at?.parentElement;
    if (!card || card.querySelector(`[data-for="${id}"]`)) continue;
    const n = document.createElement('p');
    n.className = 'fcp-demo-console-note';
    n.dataset.for = id;
    n.textContent = t('Demo:') + ' ' + t(text);
    card.append(n);
  }
}

function cannot() {
  const box = document.createElement('div');
  box.id = 'fcp-demo-cannot';
  box.textContent = t(
    'This browser can’t run the demo. It works in a current Chrome, Edge, Firefox or Safari, on a computer, phone or tablet.'
  );
  document.body.replaceChildren(box);
}

// ------------------ //
// | Starting the demo | //
// ------------------ //
function viaWorker(): Promise<boolean> {
  if (!('serviceWorker' in navigator)) return Promise.resolve(false);
  const sw = navigator.serviceWorker;
  return new Promise<boolean>(resolve => {
    const give = setTimeout(() => resolve(false), 20000); // (a worker that never takes the page: the page runs it)
    sw.addEventListener('message', e => {
      const m = (e.data || {}) as { type?: string };
      if (m.type === 'which') sw.controller?.postMessage({ type: 'screen', screen });
      if (m.type === 'keep') {
        // (the page is about to reload itself: not a fresh visit; a reload of the visitor's own later still is)
        sessionStorage.setItem(NEXT, '1');
        setTimeout(() => sessionStorage.removeItem(NEXT), 5000);
      }
      if (m.type === 'ready' || m.type === 'failed') {
        clearTimeout(give);
        resolve(m.type === 'ready');
      }
    });
    sw.startMessages();
    sw.register(new URL('worker.js', root).href, { scope: root })
      .then(() => sw.ready)
      .then(reg => {
        // a worker nobody asks for a while is stopped (Firefox: after a few minutes even with the live stream
        // open), losing the family: a tab that's open keeps it going
        setInterval(() => sw.controller?.postMessage({ type: 'alive' }), 20_000);
        const hello = () => sw.controller!.postMessage({ type: 'hello', fresh, screen });
        if (sw.controller) return hello();
        // a page the worker doesn't have yet (the first visit, a hard reload): it takes the page when asked
        sw.addEventListener('controllerchange', hello, { once: true });
        reg.active?.postMessage({ type: 'claim' });
      })
      .catch(() => {
        clearTimeout(give);
        resolve(false);
      });
  });
}

// the page's own scripts, held back by the demo's build until the board can answer them: in order
async function runPage() {
  for (const old of [...document.querySelectorAll<HTMLScriptElement>('script[type^="demo/"]')]) {
    const s = document.createElement('script');
    for (const a of [...old.attributes]) s.setAttribute(a.name, a.value);
    s.type = old.type === 'demo/module' ? 'module' : 'text/javascript';
    s.text = old.text;
    const loaded = old.src ? new Promise(r => (s.onload = s.onerror = r)) : null;
    old.replaceWith(s);
    if (loaded) await loaded;
  }
}

async function start() {
  let inPage = false;
  if (!(await viaWorker())) {
    try {
      const { startInPage } = (await import(new URL('inpage.js', root).href)) as {
        startInPage(root: string, s: ScreenName): Promise<void>;
      };
      await startInPage(root, screen);
      inPage = true;
    } catch (e) {
      console.error('The demo couldn’t start:', e);
      return cannot();
    }
  }
  try {
    const lang = ((await (await fetch(new URL('api/lang', root))).json()) as { lang?: string }).lang;
    if (lang && lang !== 'en') dict = (await import(new URL(`i18n-${lang}.js`, root).href)).default;
  } catch {
    /* English */
  }
  drawBar(inPage);
  await runPage();
  notes();
  new MutationObserver(notes).observe(document.body, { childList: true, subtree: true });
}

if (document.body) void start();
else document.addEventListener('DOMContentLoaded', () => void start(), { once: true });
