// ═══════════════════════════════════════════════════════════════════════════
// speech-gate.ts — "Konuşmalı olması gereken video konuşmasız yayınlanmaz"
//
// Bilerek konuşmasız olan AÇIK LİSTEDEDİR (BILEREK_KONUSMASIZ). Listede olmayan her şey konuşmalıdır:
//   bilinmeyen kategori, bulunamayan kimlik, boş ya da yarım anlatım, eksik klip → SpeechMissing.
//   Render de yayın da yapılmaz, iş kırmızı biter. Müziğin olması bunu değiştirmez.
// Kapatma ayarı YOKTUR. Yedek cron aynı slotu sonra yeniden dener; slot yalnız gerçek yayında dolar.
// ═══════════════════════════════════════════════════════════════════════════
import { spawnSync } from "node:child_process";
import { NAMES } from "../src/data/names";
import { getStoryById, storySpeech } from "../src/data/story-scripts";
import { buildNarration } from "./narration";

export type SpeechState = "hazir" | "bilerek-yok" | "eksik";
export class SpeechMissing extends Error {}
/** Konuşmasız tasarlanan şablonlar ve kayıtlı kimlikleri. Yeni konuşmasız şablon yalnız buraya yazılarak eklenir. */
export const BILEREK_KONUSMASIZ: Readonly<Record<string, ReadonlySet<string>>> = {
  name: new Set(NAMES.map((n) => n.id)), // NameNumberVideo: ekranda sayı açılır, müzik ve efekt
};
const KONUSMALI = new Set(["dream", "tarot", "number", "zodiac", "manifest", "ranking", "behavior", "compat", "story", "sky"]);

/** Söylenecek cümleler. Kayıt yoksa ya da bir bölüm boşsa hata (asla "gerekmiyor" sayılmaz). */
export function speechLines(category: string, id: string): string[] {
  if (!KONUSMALI.has(category)) throw new SpeechMissing(`Bilinmeyen kategori: ${category}/${id}. Konuşmasızsa BILEREK_KONUSMASIZ listesine yazılmalı.`);
  let lines: string[];
  if (category === "story") {
    const s = getStoryById(id);
    if (!s) throw new SpeechMissing(`Kayıt bulunamadı: ${category}/${id}`);
    lines = storySpeech(s).map((p) => p.text);
  } else {
    const n = buildNarration(category, id);
    if (!n) throw new SpeechMissing(`Kayıt bulunamadı: ${category}/${id}`);
    lines = [n.intro, n.m1, n.m2, n.m3, n.close];
  }
  if (!lines.length || lines.some((t) => typeof t !== "string" || !/\p{L}{2,}/u.test(t) || /\b(undefined|null|NaN)\b/.test(t)))
    throw new SpeechMissing(`Anlatım boş ya da bozuk: ${category}/${id}`);
  return lines;
}
export function expectsSpeech(category: string, id: string): boolean {
  const sessiz = BILEREK_KONUSMASIZ[category];
  if (sessiz) {
    if (!sessiz.has(id)) throw new SpeechMissing(`Kayıt bulunamadı: ${category}/${id}`);
    return false;
  }
  return speechLines(category, id).length > 0;
}

type Clip = { src: string; dur: number; text: string };
/** Ses nesnesindeki bütün klipler (iç içe diziler dahil). Eksik yuva undefined olarak döner. */
function clips(v: unknown): (Clip | undefined)[] {
  if (v === undefined || v === null) return [undefined];
  if (Array.isArray(v)) return v.flatMap(clips);
  if (typeof v !== "object") return [];
  return "src" in v ? [v as Clip] : Object.values(v).flatMap(clips);
}
/** voice: üretilen ses nesnesi (Voiceover ya da StoryVoice). Yok, yarım ya da sıfır süreli klip "eksik"tir. */
export function speechState(category: string, id: string, voice: unknown): SpeechState {
  if (!expectsSpeech(category, id)) return "bilerek-yok";
  if (!voice || typeof voice !== "object") return "eksik";
  const c = clips(voice);
  return c.length >= speechLines(category, id).length && c.every((x) => x && x.src && x.dur > 0.2) ? "hazir" : "eksik";
}
/** Render'dan önce çağrılır. "eksik" ise hata; "bilerek-yok" ise not düşer. */
export function requireSpeech(category: string, id: string, voice: unknown, reason = ""): SpeechState {
  const s = speechState(category, id, voice);
  if (s === "bilerek-yok") console.log(`   🎵 ${category}/${id}: bilerek konuşmasız (müzik ve efekt)`);
  if (s === "eksik") throw new SpeechMissing(`${category}/${id} konuşmalı olmalı, ses yok ya da yarım. Yayınlanmadı. ${reason}`.trim());
  return s;
}

/** Bitmiş dosyanın ortalama ses düzeyi (dB). Ses kanalı yoksa ya da okunamazsa -Infinity. */
export function meanVolume(file: string): number {
  const r = spawnSync("ffmpeg", ["-hide_banner", "-nostdin", "-i", file, "-map", "0:a:0", "-af", "volumedetect", "-f", "null", "-"], { encoding: "utf8", timeout: 90_000 });
  const m = /mean_volume: (-?[\d.]+) dB/.exec(r.stderr || "");
  return r.status === 0 && m ? Number(m[1]) : Number.NEGATIVE_INFINITY;
}
/** Konuşmasız video da müzikli olmalı: tümüyle sessiz dosya hiçbir platforma gitmez. */
export function requireAudible(file: string, read: (f: string) => number = meanVolume): void {
  const v = read(file);
  if (v < -45) throw new SpeechMissing(`Bitmiş videoda ses yok ya da duyulmuyor (${v} dB): ${file}`);
}
