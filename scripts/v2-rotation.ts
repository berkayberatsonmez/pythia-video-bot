// ═══════════════════════════════════════════════════════════════════════════
// v2-rotation.ts — V2 onaylı hazır video kuyruğunu CANLI seçime bağlayan saf katman.
//
// KURAL: V2_QUEUE=1 VE gün >= 29 Aralık 2026 VE kuyrukta onaylı, sağlam (dosya + sha256 +
// ses/format) ve son 30 günde kullanılmamış video varsa seçim değişir; aksi hâlde taban
// seçim BİREBİR aynı döner (aynı dizi nesnesi). Seçimin kendisi v2-queue.ts'tedir.
//
// Hangi slot: platform başına günde EN FAZLA BİR V2. Instagram'da çift gün sabah, tek gün
// akşam (v2Slot); Gök Gündemi (sky) olan slot DEĞİŞTİRİLMEZ, o gün diğer slot kullanılır.
// Bu slotun sky/başka kaydı yoksa taban seçim kalır. TikTok = dizinin [0]'ı (sabah klibi);
// sky ise taban kalır. YouTube sabah slotu.
// ═══════════════════════════════════════════════════════════════════════════
import type { SelectedVideo } from "./rotation";
import { deneyKurulu } from "./v3-deney";
import { v2Pick, v2Props, type V2Options, type V2Pick } from "./v2-queue";

export type Network = "instagram" | "tiktok" | "youtube";
export const V2_POOL_KEY = "v2";

export function v2Video(p: V2Pick, slot: "morning" | "evening"): SelectedVideo {
  return {
    slot,
    poolKey: V2_POOL_KEY,
    label: `V2 hazır video (${p.record.format}, ${p.role})`,
    comp: "V2Video",
    category: p.category,
    propKey: "v2Id",
    id: p.contentId,
    extraProps: { ...v2Props(p), v2Id: p.contentId, v2Record: p.record.id, durationSec: p.record.durationSec, hook: p.record.hook },
  };
}

export function applyV2Queue(day: number, network: Network, base: SelectedVideo[], opts: V2Options = {}): SelectedVideo[] {
  const p = v2Pick(network, day, opts);
  if (!p) return base;
  const out = base.slice();
  if (network === "tiktok") {
    if (!out.length || out[0].poolKey === "sky") return base;
    out[0] = v2Video(p, out[0].slot);
    return out;
  }
  if (deneyKurulu(opts.env ?? process.env)) {
    // Deneyde saat atanmıştır, kaydırılmaz: Gök Gündemi varsa o çift değerlendirmeye girmez.
    const i = out.findIndex((v) => v.slot === p.slot);
    if (i < 0 || out[i].poolKey === "sky") return base;
    out[i] = v2Video(p, p.slot);
    return out;
  }
  const other = p.slot === "morning" ? "evening" : "morning";
  for (const slot of [p.slot, other] as const) {
    const i = out.findIndex((v) => v.slot === slot);
    if (i >= 0 && out[i].poolKey !== "sky") {
      out[i] = v2Video(p, slot);
      return out;
    }
  }
  return base;
}
