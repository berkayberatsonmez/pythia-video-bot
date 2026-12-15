// ═══════════════════════════════════════════════════════════════════════════
// new-format-voice.ts — Yeni biçimlerin seslendirmesi: metinler, ses isteği,
// BANKADAN (audio/bank, depoda) yükleme. Ağ KULLANMAZ: banka dosyası yoksa
// açık hatayla durur — hizmete bağımlı üretim ve sessiz yayın yok.
//
//   npx tsx scripts/new-format-voice.ts --request <yol.json>
//     → özel depodaki ses akışının (tts/istek-pythia.json) okuduğu istek dosyası
//   npx tsx scripts/new-format-voice.ts --import <ses-klasörü>
//     → <klasör>/pythia-r14-<anahtar>.mp3 dosyalarını audio/bank/<anahtar>.mp3'e kopyalar
//
// Banka anahtarı = sha256(metin)[:20] (scripts/tts.ts ile aynı) → synth() de bulur.
// ═══════════════════════════════════════════════════════════════════════════

import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseFile } from "music-metadata";
import { ALL_ENTRIES, CTA_SPOKEN, type NewEntry } from "../src/new-formats/content";
import type { Durations } from "../src/new-formats/timeline";

export const BANK_DIR = "audio/bank";
export const RATE = "+14%";
export const PITCH = "+0Hz";
// İstek anahtarı hızı da taşır: metin aynı kalıp hız değişirse eski dosya yeniden kullanılmaz.
export const REQUEST_PREFIX = "pythia-r14-";
export const bankKey = (text: string): string => createHash("sha256").update(text).digest("hex").slice(0, 20);

export type LineName = keyof Durations;
export const LINE_NAMES: LineName[] = ["hook", "b1", "b2", "b3", "q", "cta"];

/** Seslendirilen metin ("Paytia" = TTS'in Pythia'yı doğru okuması için fonetik yazım). */
export function spokenLines(e: NewEntry): Record<LineName, string> {
  return { hook: e.hook, b1: e.beats[0], b2: e.beats[1], b3: e.beats[2], q: e.question, cta: CTA_SPOKEN[e.voice] };
}
/** Ekranda görünen altyazı: telaffuz yazımı düzeltilir. */
export const displayText = (s: string): string => s.replace(/Paytia/gi, "Pythia");

/** Tüm benzersiz satırlar → ses isteği. */
export function buildRequest(entries: NewEntry[] = ALL_ENTRIES): Record<string, [string, string, string, string]> {
  const out: Record<string, [string, string, string, string]> = {};
  for (const e of entries) {
    for (const text of Object.values(spokenLines(e))) {
      out[REQUEST_PREFIX + bankKey(text)] = [e.voice, text, RATE, PITCH];
    }
  }
  return out;
}

/** Bir metnin banka dosyası eksik mi? (check-bank.ts de bunu kullanır) */
export const missingInBank = (text: string): boolean => !existsSync(join(BANK_DIR, bankKey(text) + ".mp3"));

export type LoadedLine = { src: string; dur: number; text: string };
export type NewVoiceover = Record<LineName, LoadedLine>;

export class MissingVoiceError extends Error {
  constructor(public missing: string[]) {
    super(`Ses bankasında eksik satır: ${missing.length} (${missing.slice(0, 3).join(" | ")}…). Sessiz render yapılmaz.`);
  }
}

/** BANKADAN yükle (ağ yok). Eksik/boş dosya → MissingVoiceError. public/ altına kopyalar. */
export async function loadVoiceover(e: NewEntry, publicDir = "public"): Promise<NewVoiceover> {
  const lines = spokenLines(e);
  const out = {} as NewVoiceover;
  const missing: string[] = [];
  for (const name of LINE_NAMES) {
    const text = lines[name];
    const file = join(BANK_DIR, bankKey(text) + ".mp3");
    if (!existsSync(file)) {
      missing.push(text);
      continue;
    }
    const dur = (await parseFile(file)).format.duration ?? 0;
    if (dur < 0.3) {
      missing.push(text);
      continue;
    }
    const rel = `voiceover/new/${bankKey(text)}.mp3`;
    mkdirSync(join(publicDir, "voiceover/new"), { recursive: true });
    copyFileSync(file, join(publicDir, rel));
    out[name] = { src: rel, dur, text: displayText(text) };
  }
  if (missing.length) throw new MissingVoiceError(missing);
  return out;
}

export const durationsOf = (v: NewVoiceover): Durations => ({
  hook: v.hook.dur,
  b1: v.b1.dur,
  b2: v.b2.dur,
  b3: v.b3.dur,
  q: v.q.dur,
  cta: v.cta.dur,
});

/** Edge TTS her klibin başına/sonuna ~0,5 sn sessizlik koyar: kırp (süre bütçesi için), mp3'e yeniden kodla. */
export function trimCopy(src: string, dest: string): void {
  const af = "silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.02,areverse,silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.06,areverse";
  const r = spawnSync("ffmpeg", ["-v", "error", "-y", "-i", src, "-af", af, "-ac", "1", "-b:a", "64k", dest], { stdio: "inherit" });
  if (r.status !== 0) throw new Error("ses kırpma başarısız: " + src);
}

async function main() {
  const argv = process.argv.slice(2);
  const ri = argv.indexOf("--request");
  if (ri >= 0) {
    const req = buildRequest();
    writeFileSync(argv[ri + 1], JSON.stringify(req, null, 1) + "\n", "utf8");
    console.log(`İstek yazıldı: ${Object.keys(req).length} satır → ${argv[ri + 1]}`);
  }
  const ii = argv.indexOf("--import");
  if (ii >= 0) {
    const dir = argv[ii + 1];
    mkdirSync(BANK_DIR, { recursive: true });
    let n = 0;
    for (const f of readdirSync(dir)) {
      const m = /^pythia-r14-([0-9a-f]{20})\.mp3$/.exec(f);
      if (!m) continue;
      trimCopy(join(dir, f), join(BANK_DIR, m[1] + ".mp3"));
      n++;
    }
    console.log(`Bankaya kopyalanan: ${n}`);
  }
}
if (process.argv[1]?.endsWith("new-format-voice.ts")) main();
