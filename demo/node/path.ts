/*
===============================================================================
 Family Chalk Planner | Demo | node | path.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-07
 Updated:   2026-12-07

 Purpose:
     node:path for the demo (forward slashes: the demo's files are all in
     memory).
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0     2026-12-07   joshua    New file.
                        claude
===============================================================================
*/

const clean = (p: string) => {
  const abs = p.startsWith('/');
  const parts: string[] = [];
  for (const s of p.split('/')) {
    if (!s || s === '.') continue;
    if (s === '..' && parts.length && parts[parts.length - 1] !== '..') parts.pop();
    else if (s !== '..' || !abs) parts.push(s);
  }
  return (abs ? '/' : '') + parts.join('/') || (abs ? '/' : '.');
};
export const sep = '/';
export const join = (...p: string[]) => clean(p.filter(Boolean).join('/'));
export const resolve = (...p: string[]) => {
  let out = '';
  for (const s of p) out = s.startsWith('/') ? s : out + '/' + s;
  return clean(out.startsWith('/') ? out : '/' + out);
};
export const normalize = clean;
export const dirname = (p: string) => clean(p).replace(/\/[^/]*$/, '') || '/';
export const basename = (p: string, ext?: string) => {
  const b = clean(p).replace(/^.*\//, '');
  return ext && b.endsWith(ext) ? b.slice(0, -ext.length) : b;
};
export const extname = (p: string) => (/[^/.]\.([^./]*)$/.exec(p) ? '.' + /\.([^./]*)$/.exec(p)![1] : '');
export const relative = (from: string, to: string) => {
  const a = resolve(from).split('/').filter(Boolean),
    b = resolve(to).split('/').filter(Boolean);
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return [...a.slice(i).map(() => '..'), ...b.slice(i)].join('/');
};
export const isAbsolute = (p: string) => p.startsWith('/');
const path = { sep, join, resolve, normalize, dirname, basename, extname, relative, isAbsolute };
export const posix = path;
export default path;
