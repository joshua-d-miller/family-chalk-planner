/*
===============================================================================
 Family Chalk Planner | Demo | node | stub.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-07
 Updated:   2026-12-07

 Purpose:
     The Node parts the demo has no use for (the network, other programs,
     streams to disk): the board's code loads, and anything that reaches
     for one of them gets "Not in the demo", as an outside fetch does.
     Used for node:dns, http, https, child_process, stream and
     stream/promises (demo/build.ts), and for sharp and tesseract.js.
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0     2026-12-07   joshua    New file.
                        claude
===============================================================================
*/

const no = () => {
  throw new Error('Not in the demo');
};
export class Readable {
  static from = no;
}
export class Transform {
  constructor() {
    no();
  }
}
export const pipeline = async () => no();
export const lookup = no;
export const request = no;
export const get = no;
export const execFile = (...a: unknown[]) => {
  const cb = a.find(x => typeof x === 'function') as ((e: Error) => void) | undefined;
  if (cb) queueMicrotask(() => cb(new Error('Not in the demo')));
};
export const createWorker = async () => no();
export default new Proxy({}, { get: () => no });
