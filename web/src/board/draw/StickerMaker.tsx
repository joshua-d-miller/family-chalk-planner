/*
===============================================================================
 Family Chalk Planner | Screens | Board | Draw | StickerMaker.tsx
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-06
 Updated:   2026-12-06

 Purpose:
     📷 A sticker from a drawing: a photo of a kid's drawing on paper (the
     camera in the board over HTTPS, else the tablet's own camera app);
     its corners dragged onto the paper's; two sliders and a preview on
     the board's colour; a name and whose it is; Keep it. All of it on
     this screen (web/src/lib/trace.ts): only the finished sticker goes to
     the board. The photo is let go when it's kept, closed or left.
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0     2026-12-06   joshua    New file.
                        claude

                                  The live camera is ready once its first
                                  picture is in, so 📷 Take the picture always
                                  takes one.
===============================================================================
*/

import { useEffect, useMemo, useRef, useState } from 'react';
import { Sheet } from '../../ui/Sheet.tsx';
import { get, post } from '../../lib/api.ts';
import { findCorners, straighten, toSticker, type Img, type Pt, type Sticker } from '../../lib/trace.ts';

export type Drawing = {
  id: string;
  name: string;
  kid_id: string | null;
  kid: string | null;
  made: string;
  status: 'kept' | 'waiting' | 'kid';
  width: number;
  height: number;
};
const HTTPS_GUIDE =
  'https://github.com/joshua-d-miller/family-chalk-planner/blob/main/docs/install.md#5-https-and-a-nice-name-recommended';
const PHOTO_MAX = 1600; // the photo, at most this on its long side, for finding the paper
type Step = 'shoot' | 'corners' | 'tune';

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ------------------ //
// | The sticker maker | //
// ------------------ //
// kid: a kid's tablet's own kid (their name), or null (then "Whose?" asks) //
export function StickerMaker({
  kid,
  bg,
  onDone,
  onClose
}: {
  kid: string | null;
  bg: number; // the board's brightness (0 dark … 1 light): the preview's background
  onDone: (d: Drawing) => void;
  onClose: () => void;
}) {
  const [step, setStep] = useState<Step>('shoot');
  const [photo, setPhoto] = useState<Img | null>(null);
  const [corners, setCorners] = useState<Pt[]>([]);
  const [err, setErr] = useState('');
  // the sheet, straightened once for the sliders (not again on every change)
  const sheet = useMemo(() => (step === 'tune' && photo ? straighten(photo, corners) : null), [step, photo, corners]);
  const got = (img: Img) => {
    setPhoto(img);
    setCorners(findCorners(img));
    setStep('corners');
    setErr('');
  };
  return (
    <Sheet title="📷 A sticker from a drawing" onClose={onClose} id="stickerSheet" focus={false} tall>
      {step === 'shoot' && <Shoot onPhoto={got} setErr={setErr} />}
      {step === 'corners' && photo && (
        <Corners photo={photo} corners={corners} setCorners={setCorners} onNext={() => setStep('tune')} />
      )}
      {step === 'tune' && sheet && (
        <Tune
          sheet={sheet}
          kid={kid}
          bg={bg}
          onBack={() => setStep('corners')}
          onKept={d => {
            setPhoto(null);
            onDone(d);
          }}
        />
      )}
      {err && <div className="err">{err}</div>}
    </Sheet>
  );
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// -------------- //
// | The camera | //
// -------------- //
// Over HTTPS, the back camera in the board (nothing goes to the photo      //
// roll); otherwise, or if that fails, the tablet's own camera app.          //
function Shoot({ onPhoto, setErr }: { onPhoto: (i: Img) => void; setErr: (s: string) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const live = typeof window !== 'undefined' && window.isSecureContext && !!navigator.mediaDevices?.getUserMedia;
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!live) return;
    let stream: MediaStream | null = null;
    let gone = false;
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1920 } }, audio: false })
      .then(s => {
        if (gone) return s.getTracks().forEach(t => t.stop());
        stream = s;
        if (video.current) {
          video.current.srcObject = s;
          video.current.play().catch(() => {});
        }
      })
      .catch(() => setReady(false));
    return () => {
      gone = true;
      stream?.getTracks().forEach(t => t.stop());
    };
  }, [live]);
  const snap = () => {
    const v = video.current;
    if (!v || !v.videoWidth) return;
    onPhoto(pixels(v, v.videoWidth, v.videoHeight));
  };
  const file = (f: File | undefined) => {
    if (!f) return;
    const u = URL.createObjectURL(f);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(u);
      onPhoto(pixels(img, img.naturalWidth, img.naturalHeight));
    };
    img.onerror = () => {
      URL.revokeObjectURL(u);
      setErr('That photo couldn’t be opened');
    };
    img.src = u;
  };
  return (
    <div className="smShoot">
      <p className="sublbl">Lay the drawing flat, in good light, and fit the whole sheet in.</p>
      {live && (
        <div className="smLive" hidden={!ready}>
          {/* ready once its first picture is in, so 📷 Take the picture always takes one */}
          <video ref={video} playsInline muted onLoadedData={() => setReady(true)} />
          <button type="button" className="btn go" id="smSnap" onClick={snap}>
            📷 Take the picture
          </button>
        </div>
      )}
      <label className="seg smFile">
        {live && ready ? 'Or choose a photo' : '📷 Take a picture of the drawing'}
        <input
          type="file"
          accept="image/*"
          capture="environment"
          id="smFile"
          onChange={e => {
            file(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
      </label>
      {!live && (
        <p className="sublbl">
          Works best over HTTPS: the camera opens right here.{' '}
          <a href={HTTPS_GUIDE} target="_blank" rel="noreferrer">
            How to set it up
          </a>
        </p>
      )}
    </div>
  );
}
// a picture's pixels, at most PHOTO_MAX on its long side
function pixels(src: CanvasImageSource, w: number, h: number): Img {
  const k = Math.min(1, PHOTO_MAX / Math.max(w, h));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w * k));
  c.height = Math.max(1, Math.round(h * k));
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(src, 0, 0, c.width, c.height);
  const d = g.getImageData(0, 0, c.width, c.height);
  c.width = c.height = 0; // (the canvas let go at once)
  return { width: d.width, height: d.height, data: d.data };
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// --------------- //
// | The corners | //
// --------------- //
// The photo with four handles on the paper's corners, to drag where they   //
// belong.                                                                  //
function Corners({
  photo,
  corners,
  setCorners,
  onNext
}: {
  photo: Img;
  corners: Pt[];
  setCorners: (c: Pt[]) => void;
  onNext: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drag = useRef<number | null>(null);
  useEffect(() => {
    const c = canvas.current!;
    c.width = photo.width;
    c.height = photo.height;
    c.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(photo.data), photo.width), 0, 0);
    const keep = c;
    return () => {
      keep.width = keep.height = 0;
    };
  }, [photo]);
  const at = (e: React.PointerEvent): Pt => {
    const r = canvas.current!.getBoundingClientRect();
    return [
      Math.max(0, Math.min(photo.width, ((e.clientX - r.left) / r.width) * photo.width)),
      Math.max(0, Math.min(photo.height, ((e.clientY - r.top) / r.height) * photo.height))
    ];
  };
  const pts = corners.map(([x, y]) => `${x},${y}`).join(' ');
  return (
    <div className="smCorners">
      <p className="sublbl">Drag the four dots onto the paper’s corners.</p>
      <div
        className="smPhoto"
        onPointerDown={e => {
          const p = at(e);
          let best = 0;
          corners.forEach((c, i) => {
            if (Math.hypot(c[0] - p[0], c[1] - p[1]) < Math.hypot(corners[best][0] - p[0], corners[best][1] - p[1]))
              best = i;
          });
          drag.current = best;
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          setCorners(corners.map((c, i) => (i === best ? p : c)));
        }}
        onPointerMove={e => {
          if (drag.current === null) return;
          const p = at(e);
          setCorners(corners.map((c, i) => (i === drag.current ? p : c)));
        }}
        onPointerUp={() => (drag.current = null)}
      >
        <canvas ref={canvas} />
        <svg viewBox={`0 0 ${photo.width} ${photo.height}`} preserveAspectRatio="none">
          <polygon points={pts} />
          {corners.map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={Math.max(photo.width, photo.height) / 40} className="smDot" />
          ))}
        </svg>
      </div>
      <div className="actions">
        <button type="button" className="btn go" id="smNext" onClick={onNext}>
          Next
        </button>
      </div>
    </div>
  );
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ---------------------------------- //
// | The sliders, the name and Keep | //
// ---------------------------------- //
function Tune({
  sheet,
  kid,
  bg,
  onBack,
  onKept
}: {
  sheet: Img;
  kid: string | null;
  bg: number;
  onBack: () => void;
  onKept: (d: Drawing) => void;
}) {
  const [light, setLight] = useState(50);
  const [line, setLine] = useState(50);
  const [st, setSt] = useState<Sticker | null | undefined>(undefined);
  const [name, setName] = useState(kid ? `${kid}’s ` : '');
  const [kids, setKids] = useState<{ id: string; name: string }[]>([]);
  const [whose, setWhose] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  // traced afresh a moment after a slider stops
  useEffect(() => {
    const t = setTimeout(() => setSt(toSticker(sheet, { light, line })), 120);
    return () => clearTimeout(t);
  }, [sheet, light, line]);
  useEffect(() => {
    if (kid) return;
    get<{ people: { id: string; name: string; kid?: boolean }[] }>('api/chores').then(
      r => setKids(r.people.filter(p => p.kid)),
      () => setKids([])
    );
  }, [kid]);
  const keep = async () => {
    if (!st || !name.trim()) return;
    setBusy(true);
    setErr('');
    try {
      onKept(await post<Drawing>('api/kids/drawings', { ...st, name: name.trim(), kid_id: whose || undefined }));
    } catch (e) {
      setErr((e as Error).message);
      setBusy(false);
    }
  };
  const dark = bg < 0.5;
  return (
    <div className="smTune">
      <div className="smPreview" style={{ background: dark ? '#2b2b2b' : '#f4f1ea' }}>
        {st === undefined ? (
          <span className="sublbl">…</span>
        ) : st === null ? (
          <span className="sublbl" id="smNone">
            No drawing found: try the lighter / darker slider, or the corners again
          </span>
        ) : (
          <svg viewBox={`0 0 ${st.width} ${st.height}`} id="smSvg">
            <g fill={dark ? '#EDEAE0' : '#5a5a55'} fillRule="evenodd">
              <g opacity={0.55}>{st.fill.split('\n').map((d, i) => d && <path key={i} d={d} />)}</g>
              {st.lines.split('\n').map((d, i) => d && <path key={i} d={d} />)}
            </g>
          </svg>
        )}
      </div>
      <label className="smSlider">
        <span>Lighter</span>
        <input
          type="range"
          min={0}
          max={100}
          value={light}
          id="smLight"
          aria-label="Lighter or darker marks"
          onChange={e => setLight(+e.target.value)}
        />
        <span>Darker</span>
      </label>
      <label className="smSlider">
        <span>Fill</span>
        <input
          type="range"
          min={0}
          max={100}
          value={line}
          id="smLine"
          aria-label="Where a line ends and fill begins"
          onChange={e => setLine(+e.target.value)}
        />
        <span>Lines</span>
      </label>
      <label className="smName">
        Its name
        <input
          id="smName"
          value={name}
          maxLength={40}
          placeholder="Nora’s dragon"
          onChange={e => setName(e.target.value)}
        />
      </label>
      {!kid && kids.length > 0 && (
        <label className="smName">
          Whose is it?
          <select id="smWhose" value={whose} onChange={e => setWhose(e.target.value)}>
            <option value="">Nobody in particular</option>
            {kids.map(k => (
              <option key={k.id} value={k.id}>
                {k.name}
              </option>
            ))}
          </select>
        </label>
      )}
      {err && <div className="err">{err}</div>}
      <div className="actions">
        <button type="button" className="btn" onClick={onBack}>
          ‹ The corners
        </button>
        <button type="button" className="btn go" id="smKeep" disabled={!st || !name.trim() || busy} onClick={keep}>
          {kid ? 'Send it to a grown-up' : 'Keep it'}
        </button>
      </div>
    </div>
  );
}
