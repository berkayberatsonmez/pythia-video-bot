// Canlı hatta yeni biçimin seslendirmesi: YALNIZ audio/bank (ağ yok). Eksikse
// MissingVoiceError ile açık hata — sessiz video yayına çıkmaz (voice-guard.ts).
import { getEntry } from "../src/new-formats/content";
import { loadVoiceover, type NewVoiceover } from "./new-format-voice";
import { assertVoiced } from "./voice-guard";

export async function loadLiveVoiceover(id: string): Promise<NewVoiceover> {
  const e = getEntry(id);
  if (!e) throw new Error(`Bilinmeyen yeni biçim kaydı: ${id}`);
  const v = await loadVoiceover(e);
  assertVoiced(`newformat/${id}`, true, Boolean(v));
  return v;
}
