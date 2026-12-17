// A/B deneyi: mevcut sistem (A) ile öğrenen sistem (B, V3 havuzu). Kural bbs-instagram-brands/v3/deney3.py ile birebir aynıdır;
// scripts/v3-deney-ornek.json iki dilin ortak örneğidir. V3_DENEY=YYYY-AA-GG (en erken 2026-12-29) deneyin ilk günüdür.
// Boşsa hiçbir etkisi yoktur. Dolu ama geçersizse, başlamadıysa ya da süresi dolduysa herkes mevcut sistemde kalır.
import { createHash } from "node:crypto";
export const DENEY_AD = "ogrenen-1";
export const DENEY_MARKA = "pythia";
export const DENEY_GUN = 63;
type Env = Record<string, string | undefined>;
export const deneyKurulu = (env: Env): boolean => !!(env.V3_DENEY ?? "").trim();
/** Çiftin hangi üyesi öğrenen sistem: 0 sabah, 1 akşam. */
export const bUyesi = (marka: string, cift: number): 0 | 1 =>
  (createHash("sha256").update(`${DENEY_AD}:${marka}:${cift}`).digest()[0] & 1) as 0 | 1;
export function deneyBaslangic(env: Env): number | null {
  const s = (env.V3_DENEY ?? "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || s < "2026-12-29") return null;
  const t = Date.parse(s);
  return Number.isFinite(t) && new Date(t).toISOString().slice(0, 10) === s ? t / 86400000 : null;
}
/** Bugün öğrenen sistemin Instagram saati; deney yoksa null. */
export function deneyB(day: number, env: Env): "morning" | "evening" | null {
  const b = deneyBaslangic(env);
  if (b === null || day < b || day >= b + DENEY_GUN) return null;
  return bUyesi(DENEY_MARKA, day - b) ? "evening" : "morning";
}
