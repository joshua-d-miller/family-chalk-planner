/*
===============================================================================
 Family Chalk Planner | Tests | haos | haos.ts
===============================================================================
 Version:   1.5.3
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-12
 Updated:   2026-12-12

 Purpose:
     The board as a family installs it on Home Assistant OS: a real HAOS
     (booted in a VM by .github/workflows/haos.yml), its owner made through
     onboarding, the app's repository added and the app installed and
     started through the Supervisor, then every page looked at: from Home
     Assistant's sidebar as its owner, and on port 3002 as a wall screen
     would. Fails if any page offers to create an admin (Home Assistant's
     admins are the board's admins) or the console doesn't open for the
     owner. Screenshots and the app's log go to test-results-haos/.

 Usage:
     node test/haos/haos.ts            (HAOS on 127.0.0.1:8123 and :3002)
     ADDON_REPO=<git url> node ...     (another copy of the app's repository)
     EXPECT_VERSION=1.5.3 node ...     (fails unless that version installed)
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.3     2026-12-12   joshua    New file.
                        claude
===============================================================================
*/

import fs from 'node:fs';
import { chromium } from '@playwright/test';
import type { Frame, Page } from '@playwright/test';
import { setUpHomeAssistant, waitForHomeAssistant } from '../real-homeassistant/setup-homeassistant.ts';

const HA = process.env.HA_URL || 'http://127.0.0.1:8123';
const BOARD = process.env.BOARD_URL || 'http://127.0.0.1:3002';
const REPO = process.env.ADDON_REPO || 'https://github.com/joshua-d-miller/family-chalk-planner-ha';
const OUT = 'test-results-haos';
fs.mkdirSync(OUT, { recursive: true });
const log = (s: string) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${s}`);

// one websocket command; the Supervisor's can take minutes (an image to pull)
function ws<T>(token: string, msg: Record<string, unknown>, seconds = 60): Promise<T> {
  return new Promise((resolve, reject) => {
    const s = new WebSocket(HA.replace(/^http/, 'ws') + '/api/websocket');
    const t = setTimeout(() => (s.close(), reject(new Error('no answer to ' + JSON.stringify(msg)))), seconds * 1000);
    s.onmessage = ev => {
      const m = JSON.parse(String(ev.data));
      if (m.type === 'auth_required') s.send(JSON.stringify({ type: 'auth', access_token: token }));
      else if (m.type === 'auth_ok') s.send(JSON.stringify({ id: 1, ...msg }));
      else if (m.type === 'auth_invalid') reject(new Error('token refused'));
      else if (m.type === 'result') {
        clearTimeout(t);
        s.close();
        if (m.success) resolve(m.result as T);
        else reject(new Error(`${JSON.stringify(msg)}: ${m.error?.message}`));
      }
    };
    s.onerror = () => reject(new Error('websocket error'));
  });
}
const supervisor = <T>(token: string, endpoint: string, method = 'get', data?: unknown, seconds = 60) =>
  ws<T>(token, { type: 'supervisor/api', endpoint, method, ...(data ? { data } : {}), timeout: null }, seconds);

const problems: string[] = [];
const offersSetup = (text: string) => /Create the admin account|setup code/i.test(text);

async function main() {
  // ---- Home Assistant OS, its owner, and the app ----
  log('waiting for Home Assistant (a first boot downloads it: several minutes)');
  await waitForHomeAssistant(HA, 1800);
  const ha = await setUpHomeAssistant(HA, HA + '/');
  log('onboarded: the owner is Alex');
  await supervisor(ha.token, '/store/repositories', 'post', { repository: REPO });
  const store = await supervisor<{ addons: { slug: string; name: string; version_latest: string }[] }>(
    ha.token,
    '/store/addons'
  );
  const app = store.addons.find(a => a.name === 'Family Chalk Planner');
  if (!app) throw new Error('the app is not in the store after adding ' + REPO);
  log(`installing ${app.slug} ${app.version_latest} (pulls the image)`);
  await supervisor(ha.token, `/store/addons/${app.slug}/install`, 'post', undefined, 1200);
  await supervisor(ha.token, `/addons/${app.slug}/start`, 'post', undefined, 300);
  for (let i = 0; i < 120; i++) {
    try {
      if ((await fetch(BOARD + '/api/health')).ok) break;
    } catch {
      /* starting */
    }
    await new Promise(r => setTimeout(r, 2000));
  }
  const info = await supervisor<{ state: string; version: string }>(ha.token, `/addons/${app.slug}/info`);
  log(`the app is ${info.state}, version ${info.version}`);
  // the release under test, not whatever the app's repository said before
  const want = process.env.EXPECT_VERSION;
  if (want && info.version !== want) throw new Error(`installed ${info.version}, not ${want}`);
  // "Show in sidebar", as a family turns it on on the app's page (it starts off)
  await supervisor(ha.token, `/addons/${app.slug}/options`, 'post', { ingress_panel: true });

  // ---- the pages ----
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  // signed in to Home Assistant as Alex (what its login page leaves behind)
  await page.addInitScript(
    tokens => {
      if (window === window.top && !localStorage.getItem('hassTokens')) localStorage.setItem('hassTokens', tokens);
    },
    JSON.stringify({
      ...ha.access,
      token_type: 'Bearer',
      expires: Date.now() + ha.access.expires_in * 1000,
      hassUrl: HA,
      clientId: HA + '/'
    })
  );
  // the app's sidebar entry, as Home Assistant lists it (it shows up a moment after the switch); the
  // app's slug is somewhere in its panel's config (its shape has changed between versions)
  type Panel = { url_path: string; config?: unknown };
  let panels: Record<string, Panel> = {},
    panel: Panel | undefined;
  for (let i = 0; i < 30 && !panel; i++) {
    if (i) await new Promise(r => setTimeout(r, 2000));
    panels = await ws<Record<string, Panel>>(ha.token, { type: 'get_panels' });
    panel = Object.values(panels).find(
      p => p.url_path === app.slug || JSON.stringify(p.config || {}).includes(app.slug)
    );
  }
  if (!panel) throw new Error('the app has no sidebar entry; the panels: ' + JSON.stringify(panels, null, 1));
  log(`its sidebar entry: /${panel.url_path}`);
  const inPanel = async (path: string, name: string, shows: RegExp, control?: string) => {
    await page.goto(`${HA}/${panel.url_path}`);
    const frame = await boardFrame(page);
    // from the board's root inside Ingress (/api/hassio_ingress/<token>), wherever the board went first
    const res =
      path === '/' ? null : await frame.goto(frame.url().replace(/(\/api\/hassio_ingress\/[^/]+).*$/, '$1') + path);
    await page.waitForTimeout(3000);
    const where = `sidebar, as the owner: ${path}`;
    // a control only that page has (the board, say, shows the same month as the editing board)
    if (
      control &&
      !(await frame
        .locator(control)
        .first()
        .waitFor({ state: 'visible', timeout: 15000 })
        .then(
          () => true,
          () => false
        ))
    )
      problems.push(`${where} has no ${control}`);
    await check(where, name, await frame.locator('body').innerText(), page, shows, res?.status());
    return frame;
  };
  // Home Assistant's people edit: the sidebar opens the editing board, with its "+ Add event"
  const MONTH = /monday/i;
  const EDITING = '#addBtn';
  const frame = await inPanel('/', 'panel-board', MONTH, EDITING);
  const who = await frame.evaluate(() => fetch('api/whoami').then(r => r.json()));
  log(
    'whoami in the sidebar: ' +
      JSON.stringify({ setup: who.setup, firstRun: who.firstRun, admin: who.admin, ha: who.ha })
  );
  if (who.setup || who.firstRun) problems.push('whoami in the sidebar says setup is open');
  if (!who.admin) problems.push('Home Assistant’s owner is not an admin on the board');
  const consoleText = await (await inPanel('/admin', 'panel-admin', /Admin console/)).locator('body').innerText();
  if (!/Signed in to Home Assistant as Alex/.test(consoleText))
    problems.push('the admin console did not open for the owner');
  await inPanel('/edit', 'panel-edit', MONTH, EDITING);

  // on port 3002, as a wall screen opens it
  // (a wall screen gets the pairing code; the rest point to Home Assistant, where people sign in)
  const DIRECT: [string, RegExp][] = [
    ['/', /Pair this screen/],
    ['/admin', /Open it from Home Assistant/],
    ['/edit', /Open it from Home Assistant/],
    ['/chores', /Open it from Home Assistant/]
  ];
  for (const [p, shows] of DIRECT) {
    const direct = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const res = await direct.goto(BOARD + p);
    await direct.waitForTimeout(3000);
    await check(
      `port 3002: ${p}`,
      'direct' + (p.replace(/\//g, '-') || ''),
      await direct.locator('body').innerText(),
      direct,
      shows,
      res?.status()
    );
    await direct.close();
  }
  await browser.close();

  const logs = await supervisor<string>(ha.token, `/addons/${app.slug}/logs`).catch(e => String(e));
  fs.writeFileSync(`${OUT}/app.log`, typeof logs === 'string' ? logs : JSON.stringify(logs, null, 2));
}

// the frame the board is in, inside Home Assistant's page
async function boardFrame(page: Page): Promise<Frame> {
  for (let i = 0; i < 60; i++) {
    const f = page.frames().find(f => f.url().includes('/api/hassio_ingress/'));
    if (f) return f;
    await page.waitForTimeout(1000);
  }
  throw new Error('the board never opened in Home Assistant’s page');
}

// One page: it loaded (an OK answer, and what that page shows), and it doesn't offer to create an admin
async function check(where: string, name: string, text: string, page: Page, shows: RegExp, status?: number) {
  const failed = status !== undefined && status >= 400 ? `answered ${status}` : '';
  const wrong = shows.test(text) ? '' : `doesn't show ${shows}`;
  const bad = offersSetup(text);
  await page.screenshot({ path: `${OUT}/${bad || failed || wrong ? 'FOUND-' : ''}${name}.png` });
  const mark = bad ? '✗ offers to create an admin' : failed || wrong ? `✗ ${failed || wrong}` : '✓';
  log(`${mark}  ${where}  — ${text.replace(/\s+/g, ' ').slice(0, 100)}`);
  if (bad) problems.push(`${where} offers to create an admin`);
  if (failed || wrong) problems.push(`${where} didn't load: ${[failed, wrong].filter(Boolean).join(', ')}`);
}

main().then(
  () => {
    if (problems.length) {
      console.error('\nProblems:\n- ' + problems.join('\n- '));
      process.exit(1);
    }
    log('every page as it should be');
  },
  e => {
    console.error(e);
    process.exit(1);
  }
);
