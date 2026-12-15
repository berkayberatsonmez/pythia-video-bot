// ═══════════════════════════════════════════════════════════════════════════
// new-format-rotation.ts — Yeni biçimleri CANLI seçime bağlayan saf katman.
//
// KURAL: yalnız NEW_FORMATS=1 VE gün >= 29 Aralık 2026 (pilot sonrası) VE gün
// A/B planında (14 gün) iken seçim değişir; aksi hâlde taban seçim BİREBİR aynı
// döner (aynı dizi nesnesi). A/B planı bittikten sonra da taban seçim kalır;
// kazananı tanıyıp rotasyona almak ayrı, elle verilen bir karardır.
//
// Hangi slot: planın satırındaki slot (IG sabah/akşam). Gök Gündemi (sky)
// videosu olan slot DEĞİŞTİRİLMEZ; plan slotu sky ise diğer slot kullanılır.
// TikTok günde tek gönderi (IG sabah klibi = dizinin [0]'ı): plan gününde o
// gönderi yeni biçim olur, plan slotu ne olursa olsun.
// YouTube'a dokunulmaz (youtubeOnly yolu kendi seçimini kullanır).
// ═══════════════════════════════════════════════════════════════════════════

import { buildAbPlan, type AbRow } from "./ab-plan";
import { dateOf, newFormatsAllowed, pickEntry, type PostRecord } from "./new-formats";
import type { NewEntry } from "../src/new-formats/content";
import type { SelectedVideo } from "./rotation";

export const NEW_FORMAT_CATEGORY = "newformat";
export const newFormatsEnabled = (env: Record<string, string | undefined> = process.env): boolean => (env.NEW_FORMATS ?? "").trim() === "1";

export type AbPost = { row: AbRow; entry: NewEntry };

/** Plan satırları sırayla işlenir; konu geçmişi (30 gün soğuma) planın kendi yayınlarından kurulur. */
export function abPosts(plan: AbRow[] = buildAbPlan()): AbPost[] {
  const history: PostRecord[] = [];
  const out: AbPost[] = [];
  for (const row of plan) {
    const entry = pickEntry(row.date, row.slot, history, row.kind);
    if (!entry) continue; // aday yok → o gün taban seçim (sessizce tekrar etmez)
    history.push({ date: row.date, slot: row.slot, topic: entry.topic, opening: row.opening });
    out.push({ row, entry });
  }
  return out;
}

export const abPostFor = (date: string): AbPost | undefined => abPosts().find((p) => p.row.date === date);

export function newFormatVideo(p: AbPost, slot: "morning" | "evening"): SelectedVideo {
  return {
    slot,
    poolKey: "newformat",
    label: `Yeni biçim (${p.entry.kind}, ${p.row.variant})`,
    comp: "NewFormatVideo",
    category: NEW_FORMAT_CATEGORY,
    propKey: "entryId",
    id: p.entry.id,
    extraProps: { opening: p.row.opening, abVariant: p.row.variant, abPair: p.row.pair },
  };
}

export type Network = "instagram" | "tiktok" | "youtube";

export function applyNewFormats(day: number, network: Network, base: SelectedVideo[], env: Record<string, string | undefined> = process.env): SelectedVideo[] {
  if (!newFormatsEnabled(env)) return base;
  const date = dateOf(day);
  if (!newFormatsAllowed(date) || network === "youtube") return base;
  const post = abPostFor(date);
  if (!post) return base;
  const out = base.slice();
  if (network === "tiktok") {
    if (!out.length || out[0].poolKey === "sky") return base;
    out[0] = newFormatVideo(post, out[0].slot);
    return out;
  }
  const other = post.row.slot === "morning" ? "evening" : "morning";
  for (const slot of [post.row.slot, other] as const) {
    const i = out.findIndex((v) => v.slot === slot);
    if (i >= 0 && out[i].poolKey !== "sky") {
      out[i] = newFormatVideo(post, slot);
      return out;
    }
  }
  return base;
}
