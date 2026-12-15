// ═══════════════════════════════════════════════════════════════════════════
// format-winner.ts — "Hangi biçim kazanıyor?" kararı (SAF).
//
// Kural: kazanan YALNIZ platform başına her karşılaştırılan biçimde ≥10
// OLGUNLAŞMIŞ (≥72 sa, metriği null olmayan) video varsa ilan edilir. Aksi halde
// winner=null, status="yetersiz-veri". Ölçüm winsorize edilir (uçlar %10/%90
// yüzdeliklere çekilir) → tek bir viral/ölü video sıralamayı çevirmez.
// ═══════════════════════════════════════════════════════════════════════════

import type { Platform } from "./ab-plan";

export const MIN_MATURED_PER_FORMAT = 10;
export const MATURE_HOURS = 72;
export const WINSOR_P = 0.1;

export type Sample = { platform: Platform; format: string; value: number | null; publishedAt: string | null };

export function winsorize(values: number[], p = WINSOR_P): number[] {
  const n = values.length;
  if (n < 3) return [...values];
  const s = [...values].sort((x, y) => x - y);
  // En yakın sıra: her uçtan floor(p·n) değer sınır değere çekilir (n=10 → en küçük/en büyük 1'er).
  // Doğrusal aradeğerleme KULLANILMAZ: uç değeri sınıra taşır ve winsorize'ı etkisiz bırakırdı.
  const k = Math.max(1, Math.floor(p * n));
  const lo = s[k];
  const hi = s[n - 1 - k];
  return values.map((v) => Math.min(hi, Math.max(lo, v)));
}

const mean = (v: number[]): number | null => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : null);

export type FormatSummary = { format: string; matured: number; winsorizedMean: number | null; enough: boolean };
export type WinnerDecision = {
  platform: Platform;
  status: "kazanan" | "yetersiz-veri";
  winner: string | null;
  formats: FormatSummary[];
};

export function summarize(samples: Sample[], platform: Platform, nowMs: number): FormatSummary[] {
  const by = new Map<string, number[]>();
  for (const s of samples) {
    if (s.platform !== platform) continue;
    if (!by.has(s.format)) by.set(s.format, []);
    const t = s.publishedAt ? Date.parse(s.publishedAt) : NaN;
    // Olgunlaşmamış ya da metriği olmayan (null) video SAYILMAZ; 0 yerine yok sayılır.
    if (s.value !== null && Number.isFinite(s.value) && Number.isFinite(t) && nowMs - t >= MATURE_HOURS * 3600000) by.get(s.format)!.push(s.value);
  }
  return [...by.entries()]
    .map(([format, v]) => ({ format, matured: v.length, winsorizedMean: mean(winsorize(v)), enough: v.length >= MIN_MATURED_PER_FORMAT }))
    .sort((a, b) => a.format.localeCompare(b.format));
}

export function decideWinner(samples: Sample[], platform: Platform, nowMs: number): WinnerDecision {
  const formats = summarize(samples, platform, nowMs);
  if (formats.length < 2 || formats.some((f) => !f.enough)) return { platform, status: "yetersiz-veri", winner: null, formats };
  const best = [...formats].sort((a, b) => b.winsorizedMean! - a.winsorizedMean! || a.format.localeCompare(b.format))[0];
  return { platform, status: "kazanan", winner: best.format, formats };
}
