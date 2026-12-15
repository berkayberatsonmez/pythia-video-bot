// ═══════════════════════════════════════════════════════════════════════════
// new-formats/timeline.ts — Süre planı ve güvenli alan sabitleri (saf, test edilir).
// Ses süreleri (sn) → kare ofsetleri. Videonun toplamı seslendirme + kuyruk.
// ═══════════════════════════════════════════════════════════════════════════

export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;

/** Platform arayüzü için boş bırakılan bölgeler (BBS isteği). */
export const SAFE = {
  bottomFrac: 0.2, // alt %20: y ≥ 1536 boş
  rightFrac: 0.12, // sağ %12: x ≥ 950 boş
} as const;
export const SAFE_BOTTOM_Y = Math.round(HEIGHT * (1 - SAFE.bottomFrac)); // 1536
export const SAFE_RIGHT_X = Math.round(WIDTH * (1 - SAFE.rightFrac)); // 950

/** Altyazı bölgesi: sol 50 px, sağ güvenli alanın içinde; alt sınır güvenli alanın üstünde. */
export const CAPTION = {
  left: 50,
  right: SAFE_RIGHT_X - 20, // 930
  top: 1080,
  bottom: 1440,
  minFontPx: 56,
  fontPx: 58,
  hookFontPx: 70,
} as const;
export const DISCLAIMER_BOX = { left: 50, right: SAFE_RIGHT_X - 20, top: 1470, fontPx: 34 } as const;

export const GAP = 0.12;
export const TAIL = 1.2;
export const MAX_SECONDS = 15;
export const MIN_SECONDS = 10;

export type Durations = { hook: number; b1: number; b2: number; b3: number; q: number; cta: number };
export type Seg = { from: number; dur: number };
export type Timeline = Record<keyof Durations, Seg> & { total: number };

export function buildTimeline(d: Durations, fps = FPS): Timeline {
  const f = (s: number) => Math.round(s * fps);
  const gap = f(GAP);
  const order: (keyof Durations)[] = ["hook", "b1", "b2", "b3", "q", "cta"];
  const out = {} as Timeline;
  let at = 0;
  for (const k of order) {
    const dur = f(d[k]) + (k === "cta" ? f(TAIL) : gap);
    out[k] = { from: at, dur };
    at += dur;
  }
  out.total = at;
  return out;
}

export const timelineSeconds = (d: Durations, fps = FPS): number => buildTimeline(d, fps).total / fps;
