// ═══════════════════════════════════════════════════════════════════════════
// story-voice.ts — Animasyonlu hikâyenin İKİ SESLİ seslendirmesi
//
// buildStoryVoice(id):
//   storySpeech(script) parçalarını sırayla seslendirir →
//   public/voiceover/story-<id>/<key>.mp3, StoryVoice prop'unu döndürür.
//   Pi: tr-TR-EmelNeural, biraz ince ve canlı. "Sen": tr-TR-AhmetNeural.
// Seslendirme kalıbı tts.ts'teki gibi (Edge neural, ücretsiz, anahtar yok).
// render-rotation / tiktok-rotation "story" kategorisinde bunu çağırır;
// başarısız olursa video sessiz (yalnız efekt + müzik) render edilir.
// ═══════════════════════════════════════════════════════════════════════════

import { join } from "node:path";
import { synth } from "./tts";
import {
  getStoryById,
  storySpeech,
  type Speaker,
  type StoryVoice,
  type VoiceClip,
} from "../src/data/story-scripts";

export const STORY_VOICES: Record<Speaker, { voice: string; rate: string; pitch: string }> = {
  pi: { voice: "tr-TR-EmelNeural", rate: "+14%", pitch: "+12Hz" },
  insan: { voice: "tr-TR-AhmetNeural", rate: "+18%", pitch: "+0Hz" },
};

/** TTS için metin: **vurgu**, satır sonu ve emoji temizlenir; "Pythia" fonetik yazılır. */
export function speechText(raw: string): string {
  return raw
    .replace(/\*\*/g, "")
    .replace(/\n+/g, " ")
    .replace(/[\p{Extended_Pictographic}\u{FE0F}]/gu, "")
    .replace(/Pythia/g, "Paytia") // narration.ts ile aynı: TTS doğru okusun, ekranda "Pythia"
    .replace(/\s+/g, " ")
    .trim();
}

export async function buildStoryVoice(id: string): Promise<StoryVoice | null> {
  const script = getStoryById(id);
  if (!script) return null;
  const clips: Record<string, VoiceClip> = {};
  for (const part of storySpeech(script)) {
    const v = STORY_VOICES[part.speaker];
    const rel = `voiceover/story-${id}/${part.key}.mp3`;
    const dur = await synth(speechText(part.text), join("public", rel), v.voice, {
      rate: v.rate,
      pitch: v.pitch,
    });
    clips[part.key] = { src: rel, dur, text: part.text };
  }
  return {
    hook: clips.hook,
    dialog: script.dialog.map((_, i) => clips[`dialog-${i}`]),
    intro: clips.intro,
    meanings: script.meaningIndexes.map((_, i) => clips[`meaning-${i}`]),
    punchline: script.punchline.map((_, i) => clips[`punchline-${i}`]),
    cta: clips.cta,
  };
}
