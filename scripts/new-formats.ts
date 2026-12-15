// ═══════════════════════════════════════════════════════════════════════════
// new-formats.ts — Yeni formatların seçimi (SAF: ağ, saat, rastgelelik yok).
//
//  • Tarih koruması: sabit 14 günlük pilot (adaptive.startDay + 14 = 29 Aralık 2026)
//    bitmeden canlı rotasyonda KULLANILAMAZ (newFormatsAllowed).
//  • Konu seçimi tarihe göre deterministik; aynı konu 30 gün içinde tekrar etmez.
//  • Açılış türü tarihe göre deterministik; ardışık iki yayında aynı tür olmaz.
//
// Bu dosya rotation.ts'e BAĞLI DEĞİL: canlı planlayıcı değişmedi (README).
// ═══════════════════════════════════════════════════════════════════════════

import { ALL_ENTRIES, COMPAT_POOL, DREAM_POOL, RELATION_POOL, type FormatKind, type NewEntry } from "../src/new-formats/content";

export const DAY_MS = 86400000;
/** Pilot: adaptive.startDay (15 Aralık) + 14 gün → son pilot günü 28 Aralık. */
export const PILOT_START_DATE = "2026-12-15";
export const PILOT_DAYS = 14;
export const NEW_FORMATS_FROM_DATE = "2026-12-29";
export const TOPIC_COOLDOWN_DAYS = 30;

export const dayOf = (date: string): number => Math.floor(Date.parse(date + "T00:00:00Z") / DAY_MS);
export const dateOf = (day: number): string => new Date(day * DAY_MS).toISOString().slice(0, 10);
export const pilotEndDate = (): string => dateOf(dayOf(PILOT_START_DATE) + PILOT_DAYS - 1); // 2026-12-28

/** Canlı rotasyonda kullanılabilir mi? Pilot bitmeli VE tarih ≥ 29 Aralık. */
export function newFormatsAllowed(date: string): boolean {
  return dayOf(date) >= Math.max(dayOf(NEW_FORMATS_FROM_DATE), dayOf(PILOT_START_DATE) + PILOT_DAYS);
}

export type Slot = "morning" | "evening";
export type Opening = "warp" | "collide" | "tear" | "card" | "bubble";
export type OpeningGroup = "moving" | "question";
export const OPENINGS: Opening[] = ["warp", "collide", "tear", "card", "bubble"];
export const OPENING_GROUP: Record<Opening, OpeningGroup> = {
  warp: "moving",
  collide: "moving",
  tear: "moving",
  card: "question",
  bubble: "question",
};

export type PostRecord = { date: string; slot: Slot; topic: string; opening: Opening };

const slotNo = (date: string, slot: Slot): number => dayOf(date) * 2 + (slot === "evening" ? 1 : 0);

/** FNV-1a — küçük, deterministik, bağımlılıksız. */
export function hash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

const before = (history: PostRecord[], date: string, slot: Slot): PostRecord[] =>
  history.filter((p) => slotNo(p.date, p.slot) < slotNo(date, slot)).sort((a, b) => slotNo(a.date, a.slot) - slotNo(b.date, b.slot));

const POOLS: Record<FormatKind, NewEntry[]> = { compat: COMPAT_POOL, relation: RELATION_POOL, dream: DREAM_POOL };
const KIND_ORDER: FormatKind[] = ["compat", "relation", "dream"];

/** Tarihe göre biçim türü (uyum / ilişki / rüya) döngüsü. */
export function kindFor(date: string, slot: Slot): FormatKind {
  const n = slotNo(date, slot) - dayOf(NEW_FORMATS_FROM_DATE) * 2;
  return KIND_ORDER[((n % 3) + 3) % 3];
}

/** Aynı konu 30 gün içinde yayınlandı mı? */
export function topicOnCooldown(topic: string, history: PostRecord[], date: string, slot: Slot): boolean {
  const now = dayOf(date);
  return before(history, date, slot).some((p) => p.topic === topic && now - dayOf(p.date) < TOPIC_COOLDOWN_DAYS);
}

/**
 * Tarih+yuva için konu seç. Aday kalmazsa null döner (sessizce tekrar ETMEZ).
 * kind verilmezse kindFor(date, slot).
 */
export function pickEntry(date: string, slot: Slot, history: PostRecord[], kind: FormatKind = kindFor(date, slot)): NewEntry | null {
  const candidates = POOLS[kind].filter((e) => !topicOnCooldown(e.topic, history, date, slot));
  if (!candidates.length) return null;
  return candidates[hash(`${date}|${slot}|${kind}|entry`) % candidates.length];
}

/** Açılış türü: önceki yayınla aynı olmaz; group verilirse yalnız o gruptan. */
export function pickOpening(date: string, slot: Slot, history: PostRecord[], group?: OpeningGroup): Opening {
  const prev = before(history, date, slot).pop()?.opening;
  const pool = OPENINGS.filter((o) => (!group || OPENING_GROUP[o] === group) && o !== prev);
  return pool[hash(`${date}|${slot}|opening`) % pool.length];
}

export type Plan = { date: string; slot: Slot; entry: NewEntry; opening: Opening };

/** Tek yayın için konu + açılış; canlıda kullanılamaz tarihlerde null. */
export function planPost(date: string, slot: Slot, history: PostRecord[], opts: { group?: OpeningGroup; preview?: boolean } = {}): Plan | null {
  if (!opts.preview && !newFormatsAllowed(date)) return null;
  const entry = pickEntry(date, slot, history);
  if (!entry) return null;
  return { date, slot, entry, opening: pickOpening(date, slot, history, opts.group) };
}

export const entryCount = (): number => ALL_ENTRIES.length;
