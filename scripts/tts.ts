// ═══════════════════════════════════════════════════════════════════════════
// tts.ts — Ücretsiz Edge neural TTS (Türkçe "kahin" sesi) + süre ölçümü
//
// synth(text, outPath) → mp3 yazar, saniye cinsinden süreyi döndürür.
// Süre, kompozisyon segmentlerini sese göre boyutlamak için gerekli.
// Sıra: depodaki ses bankası → Edge (tekrar denemeli) → edge-tts → Piper (tts-fallback.ts). Hepsi ücretsiz, anahtarsız.
// Ses: varsayılan tr-TR-EmelNeural (voice parametresiyle tr-TR-AhmetNeural da; scripts/variety.ts), hafif yavaş + kalın (mistik ton). API key YOK, bedava.
// ═══════════════════════════════════════════════════════════════════════════

import { synthWithFallback } from "./tts-fallback";
import { parseFile } from "music-metadata";
import { mkdirSync, existsSync, copyFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname } from "node:path";

export const TTS_VOICE = "tr-TR-EmelNeural";
const RATE = "+12%"; // snappier — retention (izleyici 4.6sn'de kaçıyordu, tempo artır)
const PITCH = "+0Hz"; // doğal ton (kalın değil)

/** Metni seslendirip outPath'e mp3 yazar; süreyi (saniye) döndürür. */
export async function synth(
  text: string,
  outPath: string,
  voice: string = TTS_VOICE,
  prosody: { rate?: string; pitch?: string } = {},
): Promise<number> {
  mkdirSync(dirname(outPath), { recursive: true });
  const key = createHash("sha256").update(text).digest("hex").slice(0,20);
  const cached = "audio/bank/" + key + ".mp3";
  if (existsSync(cached)) {
    const duration = (await parseFile(cached)).format.duration;
    if (duration && duration > 0.15) {
      copyFileSync(cached, outPath);
      return duration;
    }
  }
  return synthWithFallback(text, outPath, voice, { rate: prosody.rate ?? RATE, pitch: prosody.pitch ?? PITCH });
}
