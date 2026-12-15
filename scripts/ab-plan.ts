// ═══════════════════════════════════════════════════════════════════════════
// ab-plan.ts — 14 günlük A/B planı (veri + saf fonksiyonlar; ağ/saat yok).
//
// Değişken TEK: açılış. A = hareketli olay (warp/collide/tear), B = soru kartı
// (card/bubble). 7 çift = 14 ardışık gün; her çift iki gün, İKİSİ AYNI YUVADA ve
// AYNI biçim türünde; çiftler arasında sıra DEĞİŞİR (A→B, B→A, …) ve yuva
// sabah/akşam dönüşümlü olur. B'nin iki düzeni (card/bubble) ardışık B'lerde
// (çift sınırında B,B) "ardışık aynı açılış yok" kuralını korumak içindir.
// Platformlar (Instagram, TikTok) AYRI değerlendirilir.
// Karar: 7 çiftten ≥6'sı B'yi tutuyor VE çift farklarının medyanı ≥ %20 değilse
// sonuç "belirsiz". Eksik metrik null'dır (0 sayılmaz); yalnız ≥72 saat
// olgunlaşmış yayınlar sayılır.
// ═══════════════════════════════════════════════════════════════════════════

import { dateOf, dayOf, hash, OPENING_GROUP, OPENINGS, type Opening, type Slot } from "./new-formats";
import type { FormatKind } from "../src/new-formats/content";

export const AB_START = "2026-12-29";
export const AB_PAIRS = 7;
export const AB_DAYS = AB_PAIRS * 2;
export const MATURE_HOURS = 72;
export const MIN_FAVOUR = 6;
export const MIN_MEDIAN_LIFT = 0.2;
export type Variant = "A" | "B";
export type Platform = "instagram" | "tiktok";
export const PLATFORMS: Platform[] = ["instagram", "tiktok"];

export type AbRow = { pair: number; day: number; date: string; slot: Slot; variant: Variant; kind: FormatKind; opening: Opening };

const KINDS: FormatKind[] = ["compat", "relation", "dream"];

export function buildAbPlan(start = AB_START): AbRow[] {
  const rows: AbRow[] = [];
  let prev: Opening | undefined;
  for (let pair = 0; pair < AB_PAIRS; pair++) {
    const slot: Slot = pair % 2 === 0 ? "morning" : "evening";
    const kind = KINDS[pair % KINDS.length];
    const order: Variant[] = pair % 2 === 0 ? ["A", "B"] : ["B", "A"];
    order.forEach((variant, i) => {
      const day = dayOf(start) + pair * 2 + i;
      const date = dateOf(day);
      const group = variant === "A" ? "moving" : "question";
      const pool = OPENINGS.filter((o) => OPENING_GROUP[o] === group && o !== prev);
      const opening = pool[hash(`${date}|${slot}|ab-opening`) % pool.length];
      prev = opening;
      rows.push({ pair, day: pair * 2 + i, date, slot, variant, kind, opening });
    });
  }
  return rows;
}

export const abRowFor = (date: string, plan = buildAbPlan()): AbRow | undefined => plan.find((r) => r.date === date);

// ─── Değerlendirme ─────────────────────────────────────────────────────────
export type Metric = { platform: Platform; date: string; views: number | null; publishedAt: string | null };

export const isMatured = (publishedAt: string | null, nowMs: number): boolean => {
  if (!publishedAt) return false;
  const t = Date.parse(publishedAt);
  return Number.isFinite(t) && nowMs - t >= MATURE_HOURS * 3600000;
};

export const median = (v: number[]): number | null => {
  if (!v.length) return null;
  const s = [...v].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

export type PairResult = { pair: number; status: "ok" | "bekliyor" | "eksik"; a: number | null; b: number | null; lift: number | null };
export type AbResult = {
  platform: Platform;
  result: "B" | "belirsiz";
  favourB: number;
  favourA: number;
  evaluablePairs: number;
  totalPairs: number;
  medianLift: number | null;
  pairs: PairResult[];
};

/** Bir çiftin farkı: (B − A) / max(A, 1) — A=0 bölme hatası vermesin. */
export const lift = (a: number, b: number): number => (b - a) / Math.max(a, 1);

export function evaluate(platform: Platform, metrics: Metric[], nowMs: number, plan = buildAbPlan()): AbResult {
  const find = (date: string) => metrics.find((m) => m.platform === platform && m.date === date);
  const pairs: PairResult[] = [];
  for (let p = 0; p < AB_PAIRS; p++) {
    const rows = plan.filter((r) => r.pair === p);
    const ra = rows.find((r) => r.variant === "A")!;
    const rb = rows.find((r) => r.variant === "B")!;
    const ma = find(ra.date);
    const mb = find(rb.date);
    if (!ma || !mb) {
      pairs.push({ pair: p, status: "eksik", a: null, b: null, lift: null });
      continue;
    }
    if (!isMatured(ma.publishedAt, nowMs) || !isMatured(mb.publishedAt, nowMs)) {
      pairs.push({ pair: p, status: "bekliyor", a: null, b: null, lift: null });
      continue;
    }
    if (ma.views === null || mb.views === null) {
      // Eksik metrik 0 DEĞİLDİR: çift değerlendirme dışı kalır.
      pairs.push({ pair: p, status: "eksik", a: ma.views, b: mb.views, lift: null });
      continue;
    }
    pairs.push({ pair: p, status: "ok", a: ma.views, b: mb.views, lift: lift(ma.views, mb.views) });
  }
  const ok = pairs.filter((x) => x.status === "ok");
  const favourB = ok.filter((x) => x.lift! > 0).length;
  const favourA = ok.filter((x) => x.lift! < 0).length;
  const medianLift = median(ok.map((x) => x.lift!));
  const win = favourB >= MIN_FAVOUR && medianLift !== null && medianLift >= MIN_MEDIAN_LIFT;
  return { platform, result: win ? "B" : "belirsiz", favourB, favourA, evaluablePairs: ok.length, totalPairs: AB_PAIRS, medianLift, pairs };
}

export const evaluateAll = (metrics: Metric[], nowMs: number, plan = buildAbPlan()): Record<Platform, AbResult> => ({
  instagram: evaluate("instagram", metrics, nowMs, plan),
  tiktok: evaluate("tiktok", metrics, nowMs, plan),
});
