/*
===============================================================================
 Family Chalk Planner | Shared | languages.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-05
 Updated:   2026-12-05

 Purpose:
     Every language the board speaks, each named in its own words. A new
     language is a line here and its dictionary, shared/i18n-<code>.ts
     (CONTRIBUTING.md → Adding a language). Plain data with no browser
     code, so the server reads it too; the admin console loads it as
     /languages.js.

 Used by:
     server/config.ts, server/settings.ts, server/favorites.ts,
     server/pages.ts, web/src/lib/lang.ts, public/admin.html
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0    2026-12-05   joshua    New file.
                        claude
===============================================================================
*/

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ------------- //
// | Languages | //
// ------------- //
// Its code (two letters, ISO 639-1) and its name, English first.          //
export const LANGUAGES: readonly (readonly [code: string, name: string])[] = [
  ['en', 'English'],
  ['es', 'Español']
];
export const isLanguage = (v: unknown): v is string => typeof v === 'string' && LANGUAGES.some(([c]) => c === v);
export const languageName = (code: string) => LANGUAGES.find(([c]) => c === code)?.[1] || 'English';
