/*
===============================================================================
 Family Chalk Planner | Screens | Helpers | lang.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-11-21
 Updated:   2026-12-05

 Purpose:
     This screen's language: the board's (⚙️ Board in the admin console),
     or its own (⚙️ Settings → This screen). Started before the board is
     drawn, from what this browser remembers, so it doesn't flash English
     first; then the board's answer (/api/lang), and the page starts again
     if that's another language.

 Used by:
     web/src/main.tsx
     web/src/pages/Settings.tsx
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.2.0    2026-11-21   joshua    New file.
                        claude

 1.3.0    2026-11-26   joshua    The Spanish dictionary is downloaded only by
                        claude    a screen that speaks Spanish.

 1.5.0    2026-12-05   joshua    Each dictionary is its file's default export;
                        claude    any language in shared/languages.ts.
===============================================================================
*/

import { language, startTranslating } from '../../../shared/i18n.ts';
import { isLanguage } from '../../../shared/languages.ts';
export { LANGUAGES } from '../../../shared/languages.ts';
import { post, url } from './api.ts';
import { subscribe, useLive } from './live.ts';

export type Lang = string; // a code from LANGUAGES
const KEY = 'chalkLang';
const remembered = (): Lang => {
  try {
    const l = localStorage.getItem(KEY);
    return isLanguage(l) ? l : 'en'; // (one taken off the list since: English)
  } catch {
    return 'en';
  }
};
const remember = (l: Lang) => {
  try {
    if (l === 'en') localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, l);
  } catch {
    /* (private browsing: asked again next time) */
  }
};

// before the board is drawn: the language this browser remembers, then the board's say. The dictionary
// is only downloaded by a screen that speaks that language (it's the biggest part of the screens' code)
export async function startLanguage() {
  const l = remembered();
  if (l !== 'en')
    try {
      startTranslating((await import(`../../../shared/i18n-${l}.ts`)).default, l);
    } catch {
      /* couldn't be fetched (offline): English until the next load */
    }
  const check = () =>
    fetch(url('api/lang'), { credentials: 'same-origin' })
      .then(r => (r.ok ? r.json() : null))
      .then((d: { lang?: string } | null) => {
        const l = d?.lang;
        const want: Lang = isLanguage(l) ? l : 'en';
        if (want === language()) return;
        remember(want);
        location.reload(); // (the simplest way to have every word in the new language)
      })
      .catch(() => {});
  void check();
  subscribe('lang', () => void check()); // changed here, or for this screen in the admin console
}

// ⚙️ Settings → This screen
export function useLanguage() {
  return useLive<{ lang: Lang; mine: Lang | null; board: Lang }>('api/lang', ['lang']).data;
}
export async function setLanguage(l: Lang | null) {
  await post('api/lang', { lang: l });
}
