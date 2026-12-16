// ═══════════════════════════════════════════════════════════════════════════
// tts-fallback.ts — Bankada olmayan cümle için ses zinciri (hepsi ücretsiz, anahtarsız)
//
//   1) msedge-tts (Node)      3 deneme, her biri en çok 25 sn, arada 2 ve 6 sn
//   2) edge-tts (Python)      aynı servisin ayrı istemcisi; 2 deneme. Yoksa kurar.
//   3) Piper (çevrimdışı)     açık kaynak yerel model; servis tümden kapalıysa bile çalışır.
// Hepsi başarısızsa HATA atar. Sessiz dosya ya da yarım çıktı asla "başarılı" sayılmaz.
// Konuşmalı videoyu konuşmasız yayınlamama kuralı: speech-gate.ts
// ═══════════════════════════════════════════════════════════════════════════
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";
import { parseFile } from "music-metadata";
import { spawnSync } from "node:child_process";
import { createWriteStream, existsSync, mkdirSync, renameSync, rmSync, statSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { pipeline } from "node:stream/promises";

export type Prosody = { rate: string; pitch: string };
export type Engine = { name: string; tries: number; timeoutMs: number; run: (text: string, out: string, voice: string, p: Prosody) => Promise<void> };
const PY = process.platform === "win32" ? "python" : "python3";

async function edgeNode(text: string, out: string, voice: string, p: Prosody) {
  const tts = new MsEdgeTTS();
  try {
    await tts.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);
    await pipeline(tts.toStream(text, p).audioStream, createWriteStream(out));
  } finally {
    tts.close();
  }
}
function py(args: string[], timeout: number, input?: string) {
  const r = spawnSync(PY, args, { encoding: "utf8", timeout, input, windowsHide: true });
  if (r.status !== 0) throw new Error(`${args.slice(0, 3).join(" ")}: ${(r.stderr || r.error?.message || "hata").trim().split("\n").pop()?.slice(0, 160)}`);
}
function ensurePy(mod: string, pkg: string) {
  if (spawnSync(PY, ["-c", `import ${mod}`], { timeout: 30_000 }).status === 0) return;
  py(["-m", "pip", "install", "-q", "--user", ...(process.platform === "linux" ? ["--break-system-packages"] : []), pkg], 180_000);
}
async function edgePython(text: string, out: string, voice: string, p: Prosody) {
  ensurePy("edge_tts", "edge-tts==7.4.2");
  py(["-m", "edge_tts", "--voice", voice, `--rate=${p.rate}`, `--pitch=${p.pitch}`, "--text", text, "--write-media", out], 60_000);
}
const PIPER: Record<string, string> = { tr: "tr/tr_TR/dfki/medium/tr_TR-dfki-medium", en: "en/en_US/lessac/medium/en_US-lessac-medium" };
async function piper(text: string, out: string, voice: string, p: Prosody) {
  const lang = voice.slice(0, 2);
  if (!PIPER[lang]) throw new Error(`Piper sesi yok: ${lang}`);
  ensurePy("piper", "piper-tts==1.9.2");
  const dir = process.env.PIPER_DIR || join(homedir(), ".cache", "piper");
  const model = join(dir, PIPER[lang].split("/").pop() + ".onnx");
  mkdirSync(dir, { recursive: true });
  for (const ext of ["", ".json"]) {
    const f = model + ext;
    if (existsSync(f) && statSync(f).size > 500) continue;
    const r = await fetch(`https://huggingface.co/rhasspy/piper-voices/resolve/v1.0.0/${PIPER[lang]}.onnx${ext}`, { signal: AbortSignal.timeout(120_000) });
    if (!r.ok || !r.body) throw new Error(`Piper modeli inmedi: ${r.status}`);
    await pipeline(r.body as unknown as NodeJS.ReadableStream, createWriteStream(f + ".tmp"));
    renameSync(f + ".tmp", f);
  }
  const wav = join(tmpdir(), `piper-${process.pid}-${Date.now()}.wav`);
  try {
    const speed = 1 + Number.parseFloat(p.rate) / 100;
    py(["-m", "piper", "-m", model, "-f", wav, "--length-scale", (1 / speed).toFixed(3)], 120_000, text);
    const r = spawnSync("ffmpeg", ["-v", "error", "-y", "-i", wav, "-ar", "24000", "-ac", "1", "-b:a", "96k", out], { encoding: "utf8", timeout: 60_000 });
    if (r.status !== 0) throw new Error("ffmpeg: " + (r.stderr || "").slice(0, 120));
  } finally {
    rmSync(wav, { force: true });
  }
}
export const ENGINES: Engine[] = [
  { name: "msedge-tts", tries: 3, timeoutMs: 25_000, run: edgeNode },
  { name: "edge-tts", tries: 2, timeoutMs: 300_000, run: edgePython },
  { name: "piper", tries: 1, timeoutMs: 480_000, run: piper },
];
/** Cümle uzunluğuna göre olması gereken en kısa süre (sn). Yarım gelen sesi yakalar. */
export const minDuration = (text: string) => Math.max(0.25, text.replace(/[^\p{L}\p{N}]/gu, "").length / 32);

const withTimeout = <T>(p: Promise<T>, ms: number) =>
  new Promise<T>((ok, no) => {
    const t = setTimeout(() => no(new Error(`zaman aşımı ${ms / 1000} sn`)), ms);
    p.then((v) => (clearTimeout(t), ok(v)), (e) => (clearTimeout(t), no(e)));
  });

export async function synthWithFallback(
  text: string, out: string, voice: string, p: Prosody,
  opts: { engines?: Engine[]; wait?: (ms: number) => Promise<void>; measure?: (f: string) => Promise<number | undefined> } = {},
): Promise<number> {
  const wait = opts.wait ?? ((ms) => new Promise((r) => setTimeout(r, ms)));
  const measure = opts.measure ?? (async (f) => (await parseFile(f, { duration: true })).format.duration);
  const only = process.env.TTS_ENGINE; // yalnız deneme işinde tek motoru zorlamak için
  const errors: string[] = [];
  for (const e of (opts.engines ?? ENGINES).filter((x) => !only || x.name === only)) {
    for (let i = 1; i <= e.tries; i++) {
      const tmp = `${out}.${e.name}.${i}.tmp.mp3`;   // zaman aşımından sonra geç yazan deneme hazır dosyayı bozmasın
      try {
        await withTimeout(e.run(text, tmp, voice, p), e.timeoutMs);
        const d = await measure(tmp);
        if (!d || d < minDuration(text)) throw new Error(`ses yarım ya da boş (${d?.toFixed(2) ?? "?"} sn)`);
        renameSync(tmp, out);
        if (errors.length) console.log(`   🔁 Ses yedekle üretildi: ${e.name} (önceki ${errors.length} deneme başarısız)`);
        return d;
      } catch (err) {
        errors.push(`${e.name}#${i}: ${err instanceof Error ? err.message.slice(0, 120) : err}`);
        rmSync(tmp, { force: true });
        if (i < e.tries) await wait(i * i * 2000 - (i - 1) * 2000);
      }
    }
  }
  throw new Error(`Ses üretilemedi. ${errors.join(" | ")}`);
}
