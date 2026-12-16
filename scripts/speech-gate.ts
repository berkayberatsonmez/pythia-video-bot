// ═══════════════════════════════════════════════════════════════════════════
// speech-gate.ts — "Konuşmalı olması gereken video konuşmasız yayınlanmaz"
//
// expectsSpeech: kategorinin anlatım metni var mı? (buildNarration ya da hikâye)
//   metin VAR  → konuşma zorunlu. Ses üretilemezse SpeechMissing: render de yayın da yapılmaz, iş kırmızı biter.
//   metin YOK  → video bilerek konuşmasız (ör. "name" ailesi). Müzik ve efektle normal yayınlanır.
// Yedek cron aynı slotu sonra yeniden dener; slot yalnız gerçek yayında dolar.
// Acil çıkış: SES_ZORUNLU=0 (eski davranış: konuşmasız da yayınla).
// ═══════════════════════════════════════════════════════════════════════════
import { spawnSync } from "node:child_process";
import { getStoryById } from "../src/data/story-scripts";
import { buildNarration } from "./narration";

export type SpeechState = "hazir" | "bilerek-yok" | "eksik";
export class SpeechMissing extends Error {}
export const expectsSpeech = (category: string, id: string): boolean =>
  category === "story" ? Boolean(getStoryById(id)) : buildNarration(category, id) !== null;

export function speechState(category: string, id: string, spoken: boolean): SpeechState {
  return spoken ? "hazir" : expectsSpeech(category, id) ? "eksik" : "bilerek-yok";
}
/** Render'dan önce çağrılır. "eksik" ise hata; "bilerek-yok" ise not düşer. */
export function requireSpeech(category: string, id: string, spoken: boolean, reason = "", env: Record<string, string | undefined> = process.env): SpeechState {
  const s = speechState(category, id, spoken);
  if (s === "bilerek-yok") console.log(`   🎵 ${category}/${id}: bilerek konuşmasız (müzik ve efekt)`);
  if (s === "eksik" && env.SES_ZORUNLU !== "0") throw new SpeechMissing(`${category}/${id} konuşmalı olmalı, ses yok. Yayınlanmadı. ${reason}`.trim());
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
