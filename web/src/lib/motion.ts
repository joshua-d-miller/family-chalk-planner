/*
===============================================================================
 Family Chalk Planner | Screens | Helpers | motion.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-06
 Updated:   2026-12-06

 Purpose:
     Someone walking in, as this screen hears it, from the source the admin
     console chose for it (server/motion.ts):
       - fully: Fully Kiosk's own motion detection (Fully Plus, with motion
         detection on in Fully's settings), and Fully turning its screen on
         by itself; the event names are Fully's JavaScript interface's
       - ha: the board, when the screen's Home Assistant motion sensor turns
         on (every screen hears it; each keeps only its own)
       - camera: this screen's camera, compared a frame at a time on the
         screen itself; no picture is kept or sent anywhere

 Used by:
     web/src/board/Board.tsx
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0     2026-12-06   joshua    New file.
                        claude
===============================================================================
*/

import { useEffect, useRef } from 'react';
import { subscribe, useLive } from './live.ts';
import { useWho } from './who.ts';

export type MotionFrom = 'fully' | 'ha' | 'camera';

// -------------------------------- //
// | Two frames: how much changed | //
// -------------------------------- //
// The fraction of pixels (RGBA) whose grey moved by more than `level`: a   //
// small flicker or the light changing slowly doesn't count                //
export function changed(a: Uint8ClampedArray, b: Uint8ClampedArray, level = 24): number {
  const n = Math.min(a.length, b.length) / 4;
  if (!n) return 0;
  let moved = 0;
  for (let i = 0; i < n * 4; i += 4) {
    const ga = (a[i] + a[i + 1] + a[i + 2]) / 3;
    const gb = (b[i] + b[i + 1] + b[i + 2]) / 3;
    if (Math.abs(ga - gb) > level) moved++;
  }
  return moved / n;
}
export const MOVED = 0.04; // someone walking in: more than this much of the picture changed

type Fully = { bind?: (event: string, js: string) => void };

// ---------------------------- //
// | This screen's own motion | //
// ---------------------------- //
// onMove: someone moved. from: where it comes from here (null: a tap);     //
// power: the board can turn this screen off and on (📴 Screen off)         //
export function useMotion(onMove: () => void): { from: MotionFrom | null; power: boolean } {
  const src = useLive<{ mine: { from: MotionFrom } | null; power: boolean }>('api/motion', ['motion-source']).data;
  const from = src?.mine?.from || null;
  const me = useWho().data?.device?.id;
  const move = useRef(onMove);
  move.current = onMove;

  // the board saying this screen's sensor turned on
  useEffect(() => {
    if (from !== 'ha' || !me) return;
    const off = subscribe('motion', d => {
      if ((d as { id?: string })?.id === me) move.current();
    });
    return () => void off();
  }, [from, me]);

  // Fully Kiosk: its motion, and its own "screen on" (its "screen on on motion" setting)
  useEffect(() => {
    const fully = (window as unknown as { fully?: Fully }).fully;
    if (from !== 'fully' || !fully?.bind) return;
    const w = window as unknown as { __chalkMoved?: () => void };
    w.__chalkMoved = () => move.current();
    try {
      fully.bind('onMotion', 'window.__chalkMoved&&window.__chalkMoved()');
      fully.bind('screenOn', 'window.__chalkMoved&&window.__chalkMoved()');
    } catch {
      /* an older Fully Kiosk */
    }
    return () => void (w.__chalkMoved = undefined); // (Fully keeps its binds: they call nothing now)
  }, [from]);

  // the camera: 64×48 grey frames, two a second, only while the page shows
  useEffect(() => {
    if (from !== 'camera' || !navigator.mediaDevices?.getUserMedia) return;
    let stream: MediaStream | null = null;
    let timer: ReturnType<typeof setInterval> | null = null;
    let gone = false;
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 48;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    let prev: Uint8ClampedArray | null = null;
    const stop = () => {
      if (timer) clearInterval(timer);
      timer = null;
      stream?.getTracks().forEach(t => t.stop());
      stream = null;
      prev = null;
    };
    const start = async () => {
      if (gone || stream || document.visibilityState !== 'visible') return;
      try {
        const s = await navigator.mediaDevices.getUserMedia({ video: { width: 64, height: 48 }, audio: false });
        if (gone || document.visibilityState !== 'visible') return s.getTracks().forEach(t => t.stop());
        stream = s;
        video.srcObject = s;
        await video.play().catch(() => {});
        timer = setInterval(() => {
          if (!ctx || video.readyState < 2) return;
          ctx.drawImage(video, 0, 0, 64, 48);
          const cur = ctx.getImageData(0, 0, 64, 48).data;
          if (prev && changed(prev, cur) > MOVED) move.current();
          prev = cur;
        }, 500);
      } catch {
        /* no camera, or not allowed here (it needs HTTPS): the console says so */
      }
    };
    const seen = () => (document.visibilityState === 'visible' ? void start() : stop());
    document.addEventListener('visibilitychange', seen);
    void start();
    return () => {
      gone = true;
      document.removeEventListener('visibilitychange', seen);
      stop();
    };
  }, [from]);

  return { from, power: !!src?.power };
}
