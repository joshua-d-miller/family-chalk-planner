/*
===============================================================================
 Family Chalk Planner | Demo | screens.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-07
 Updated:   2026-12-07

 Purpose:
     The demo's four screens: the wall (a paired screen that only shows),
     the family screen, Lily's tablet, and the admin console (Mom, signed
     in). Each is the cookies a real one would have, made through the
     board's own pairing; the demo's worker sends each page's requests with
     its screen's cookies.
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0     2026-12-07   joshua    New file.
                        claude
===============================================================================
*/

import type { DemoBoard } from './board.ts';
import { setCookiesOf } from './express.ts';
import { admins, call, cookieOf } from './family.ts';

export type ScreenName = 'wall' | 'family' | 'kid' | 'admin';
export type Screens = { jar(name: ScreenName): string; keep(name: ScreenName, res: Response): void };
const ROLE: Record<Exclude<ScreenName, 'admin'>, string> = { wall: 'view', family: 'family', kid: 'kid:lily' };
const NAME: Record<Exclude<ScreenName, 'admin'>, string> = {
  wall: 'Kitchen wall',
  family: 'Family tablet',
  kid: 'Lily’s tablet'
};
// (the board asks a tablet what it is; an Android tablet, as most are)
const TABLET =
  'Mozilla/5.0 (Linux; Android 14; Tablet) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36';

const parse = (c: string) =>
  new Map(
    c
      .split('; ')
      .filter(Boolean)
      .map(kv => [kv.split('=')[0], kv] as const)
  );

// after seedFamily (it made the admin)
export async function screens(board: DemoBoard): Promise<Screens> {
  const admin = admins.get(board);
  if (!admin) throw new Error('The sample family isn’t set up yet');
  const jars = new Map<ScreenName, Map<string, string>>([['admin', parse(admin)]]);
  for (const name of ['wall', 'family', 'kid'] as const) {
    const start = await call(board, '/api/pair/start', {}, '', TABLET);
    const { code } = (await start.json()) as { code: string };
    await call(board, '/api/devices/approve', { code, name: NAME[name], role: ROLE[name] }, admin);
    jars.set(name, parse(cookieOf(await call(board, '/api/pair/status', undefined, cookieOf(start), TABLET))));
  }
  return {
    jar: name => [...jars.get(name)!.values()].join('; '),
    keep(name, res) {
      const jar = jars.get(name)!;
      for (const c of setCookiesOf(res)) {
        const kv = c.split(';')[0];
        const k = kv.split('=')[0];
        if (/=$/.test(kv) || /max-age=0|expires=thu, 01 jan 1970/i.test(c)) jar.delete(k);
        else jar.set(k, kv);
      }
    }
  };
}
