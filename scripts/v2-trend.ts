// ═══════════════════════════════════════════════════════════════════════════
// v2-trend.ts — V2 kuyruğunda "gündem" sinyali: SAF okuma + kapı. Ağ yok, saat yok.
//
// Gündem yalnız SIRALAMAYI değiştirir: v2-queue.ts'in kendi adayları (onaylı, sağlam, 30 gündür kullanılmamış,
// hook'u son 30 günde yok) arasından gündem konusuna uyan video, aynı dilde ve kota açıksa, ilk seçime gelebilir.
// Kapı, 30 gün kuralı ve dil dengesi atlanmaz; onaysız ya da bozuk video gündemle de gelmez.
//
// DURUMSUZ YENİDEN OYNATMA (kritik): seçim her çağrıda V2_START_DAY'den baştan oynatılır. Gündem verisi her gün
// değiştiği için canlı sinyal oynatmaya GİRMEZ; yalnız "sabit" kayıt girer: v2/gundem.json → sabit["YYYY-MM-DD"] =
// { yazildi, toplama, eslesmeler }. Kural:
//   • Sabit kayıt günlük analiz işi tarafından BİR KEZ yazılır (üzerine yazılmaz, silinmez) ve YARININ günü için
//     yazılır; o gün başlamadan (00:00 UTC) yazılmış olmak zorundadır. Sonradan yazılan kayıt o günün seçimini değiştirmez.
//   • Toplama (toplama) gün başlangıcından en çok 48 saat önce olmalı; yoksa kayıt yok sayılır (bayat).
//   • Kayıt yoksa, bozuksa, eksikse: gündem etkisi YOKTUR ve seçim sinyalsiz seçimle BİREBİR aynıdır.
// Böylece aynı (platform, gün) cron yedeğinde, yeniden çalıştırmada ya da aylar sonra aynı videoyu seçer.
// ═══════════════════════════════════════════════════════════════════════════
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export const GUNDEM_MAX_AGE_H = 48;
export const GUNDEM_WEEKLY_QUOTA = 2;
export const GUNDEM_WEEK_DAYS = 7;
export const GUNDEM_MIN_EFFECT = 0.03;
export const GUNDEM_MAX_EFFECT = 0.15;
export const GUNDEM_SOURCES = ["google_trends", "youtube_rss", "takvim"] as const;
const CONFIDENCE_CAP: Record<string, number> = { dusuk: 0.05, orta: 0.1, yuksek: 0.15 };

export type GundemMatch = {
  /** Konu KİMLİĞİ (bizim tablomuzdan; üçüncü taraf metni değil). */
  konu: string;
  kaynak: string;
  /** Kaynak kaydının günü (YYYY-MM-DD). */
  tarih: string;
  guven: "dusuk" | "orta" | "yuksek";
  etki: number;
  /** Konuya uyan V2 kayıt kimlikleri. */
  video: string[];
  /** Konuya uyan açılış (kanca) tipleri; hazır videoda açılış videoyla birlikte sabit, bu yalnız ikinci sıralama ölçütüdür. */
  kanca: string[];
};
export type GundemPin = { yazildi: number; toplama: number; eslesmeler: GundemMatch[] };
export type GundemFile = { surum: 1; stamp?: number; durum?: Record<string, string>; kayitlar?: unknown[]; sabit: Record<string, GundemPin> };
/** Kayda yazılan gündem özeti: seçimi gündem DEĞİŞTİRDİYSE. */
export type GundemNote = { konu: string; kaynak: string; tarih: string; guven: string };

const isDate = (s: unknown): s is string => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(Date.parse(s));
const strs = (x: unknown): string[] | null => (Array.isArray(x) && x.every((s) => typeof s === "string") ? (x as string[]) : null);

/** Tek eşleşmeyi doğrular; bozuksa null. Etki güven tavanıyla kırpılır. */
export function cleanMatch(m: unknown): GundemMatch | null {
  if (!m || typeof m !== "object") return null;
  const o = m as Record<string, unknown>;
  const video = strs(o.video);
  const kanca = o.kanca === undefined ? [] : strs(o.kanca);
  if (typeof o.konu !== "string" || !o.konu || !GUNDEM_SOURCES.includes(o.kaynak as never) || !isDate(o.tarih) || !video || !video.length || !kanca) return null;
  const cap = typeof o.guven === "string" ? CONFIDENCE_CAP[o.guven] : undefined;
  if (cap === undefined || typeof o.etki !== "number" || !Number.isFinite(o.etki)) return null;
  const etki = Math.min(o.etki, cap, GUNDEM_MAX_EFFECT);
  if (etki < GUNDEM_MIN_EFFECT) return null;
  return { konu: o.konu, kaynak: o.kaynak as string, tarih: o.tarih, guven: o.guven as GundemMatch["guven"], etki, video, kanca };
}

/** v2/gundem.json'u güvenle okur. Yok/bozuk/biçimsiz → null (sinyalsiz). */
export function loadGundem(root: string): GundemFile | null {
  const f = join(root, "gundem.json");
  if (!existsSync(f)) return null;
  try {
    const g = JSON.parse(readFileSync(f, "utf8")) as GundemFile;
    return g && g.surum === 1 && g.sabit && typeof g.sabit === "object" && !Array.isArray(g.sabit) ? g : null;
  } catch {
    return null;
  }
}

/** `date` günü için geçerli sabit eşleşmeler (etkiye göre büyükten küçüğe). Geçersiz her durumda []. */
export function pinnedMatches(g: GundemFile | null, date: string): GundemMatch[] {
  try {
    const pin = g?.sabit?.[date];
    if (!pin || !isDate(date)) return [];
    const start = Date.parse(date);
    if (!Number.isFinite(pin.yazildi) || !Number.isFinite(pin.toplama) || !Array.isArray(pin.eslesmeler)) return [];
    if (pin.yazildi * 1000 >= start) return []; // gün başladıktan sonra yazılan kayıt geçmişi değiştiremez
    if (pin.toplama > pin.yazildi || start - pin.toplama * 1000 > GUNDEM_MAX_AGE_H * 3600_000) return []; // bayat ya da tutarsız
    return pin.eslesmeler
      .map(cleanMatch)
      .filter((m): m is GundemMatch => m !== null)
      .sort((a, b) => b.etki - a.etki || a.konu.localeCompare(b.konu) || a.kaynak.localeCompare(b.kaynak));
  } catch {
    return [];
  }
}

export type GateState = { day: number; gundem?: unknown };
/** Kota: üst üste iki gündem seçimi yok (platformun bir önceki seçimi); kayan 7 günde en çok 2. */
export function gundemGate(hist: GateState[], day: number): { open: boolean; why: string } {
  const last = hist[hist.length - 1];
  if (last?.gundem) return { open: false, why: "önceki seçim de gündemle yapılmıştı (üst üste olmaz)" };
  const n = hist.filter((h) => h.gundem && day - h.day < GUNDEM_WEEK_DAYS).length;
  if (n >= GUNDEM_WEEKLY_QUOTA) return { open: false, why: `${GUNDEM_WEEK_DAYS} günde ${GUNDEM_WEEKLY_QUOTA} gündem seçimi kotası dolu` };
  return { open: true, why: "" };
}

export const gundemNote = (m: GundemMatch): GundemNote => ({ konu: m.konu, kaynak: m.kaynak, tarih: m.tarih, guven: m.guven });
export const gundemWhy = (m: GundemMatch) => `gündem: “${m.konu}” (${m.kaynak}, ${m.tarih}, güven ${m.guven}, etki ${m.etki.toFixed(2)}) uygun videoyu öne aldı`;
