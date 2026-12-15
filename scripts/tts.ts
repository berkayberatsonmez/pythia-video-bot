// ═══════════════════════════════════════════════════════════════════════════
// tts.ts — Ücretsiz Edge neural TTS (Türkçe "kahin" sesi) + süre ölçümü
//
// synth(text, outPath) → mp3 yazar, saniye cinsinden süreyi döndürür.
// Süre, kompozisyon segmentlerini sese göre boyutlamak için gerekli.
// Ses: varsayılan tr-TR-EmelNeural (voice parametresiyle tr-TR-AhmetNeural da; scripts/variety.ts), hafif yavaş + kalın (mistik ton). API key YOK, bedava.
// ═══════════════════════════════════════════════════════════════════════════

import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";
import { parseFile } from "music-metadata";
import { createWriteStream, mkdirSync, existsSync, copyFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname } from "node:path";
import { pipeline } from "node:stream/promises";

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
  const tts = new MsEdgeTTS();
  await tts.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);
  const { audioStream } = tts.toStream(text, {
    rate: prosody.rate ?? RATE,
    pitch: prosody.pitch ?? PITCH,
  });
  await pipeline(audioStream, createWriteStream(outPath));
  const meta = await parseFile(outPath);
  if(!meta.format.duration || meta.format.duration<0.15) throw Error("Empty speech");
  return meta.format.duration ?? 0;
}
