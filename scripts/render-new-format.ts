// ═══════════════════════════════════════════════════════════════════════════
// render-new-format.ts — Yeni biçimi YEREL render eder + sesi normalize eder.
// YAYIN YAPMAZ: yükleme/PostPeer/Instagram/TikTok kodu içe aktarılmaz.
//
//   npx tsx scripts/render-new-format.ts --entry iliski-scorpio-guven --opening collide \
//        --out /home/claude/onizleme/x.mp4 [--preview] [--browser /usr/bin/google-chrome]
//
// Seslendirme YALNIZ audio/bank'tan (ağ yok); eksikse açık hatayla durur.
// Canlı kullanım (--preview YOK): pilot bitmeden (29 Ara 2026) reddedilir.
// Ses: loudnorm iki geçiş, hedef −14 LUFS, gerçek tepe ≤ −1 dBTP.
// ═══════════════════════════════════════════════════════════════════════════

import { spawnSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { tmpdir } from "node:os";
import { bundle } from "@remotion/bundler";
import { enableTailwind } from "@remotion/tailwind-v4";
import { renderMedia, selectComposition } from "@remotion/renderer";
import { getEntry } from "../src/new-formats/content";
import { loadVoiceover } from "./new-format-voice";
import { profileLinkVerified } from "./config";
import { assertVoiced } from "./voice-guard";
import { newFormatsAllowed, type Opening } from "./new-formats";

const arg = (n: string, d?: string) => {
  const i = process.argv.indexOf("--" + n);
  return i >= 0 ? process.argv[i + 1] : d;
};

export function loudnorm(input: string, output: string, target = -14, tp = -1.5) {
  const f = `loudnorm=I=${target}:TP=${tp}:LRA=11`;
  const pass1 = spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-i", input, "-af", f + ":print_format=json", "-vn", "-f", "null", "-"], { encoding: "utf8" });
  const m = /\{[\s\S]*"target_offset"[\s\S]*?\}/.exec(pass1.stderr);
  if (!m) throw new Error("loudnorm ölçümü okunamadı");
  const j = JSON.parse(m[0]);
  const af = `${f}:measured_I=${j.input_i}:measured_TP=${j.input_tp}:measured_LRA=${j.input_lra}:measured_thresh=${j.input_thresh}:offset=${j.target_offset}:linear=true,alimiter=limit=0.84:level=false`;
  const r = spawnSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-i", input, "-c:v", "copy", "-af", af, "-ar", "48000", "-c:a", "aac", "-b:a", "192k", output], { stdio: "inherit" });
  if (r.status !== 0) throw new Error("ses normalizasyonu başarısız");
}

async function main() {
  const id = arg("entry");
  const opening = arg("opening", "warp") as Opening;
  const out = arg("out", "out/new-format.mp4")!;
  const preview = process.argv.includes("--preview");
  const entry = id ? getEntry(id) : undefined;
  if (!entry) throw new Error("Bilinmeyen --entry: " + id);
  const today = new Date().toISOString().slice(0, 10);
  if (!preview && !newFormatsAllowed(today)) throw new Error(`Yeni biçimler ${today} tarihinde canlı kullanıma kapalı (pilot 28 Ara 2026'ya dek). Önizleme için --preview.`);

  const voiceover = await loadVoiceover(entry); // eksikse MissingVoiceError — sessiz render YOK
  assertVoiced(entry.id, true, Boolean(voiceover));

  const inputProps = { entryId: entry.id, opening, voiceover, profileLinkVerified: profileLinkVerified() };
  const serveUrl = await bundle({ entryPoint: join(process.cwd(), "src/index.ts"), webpackOverride: (c) => enableTailwind(c) });
  const browserExecutable = arg("browser", process.env.REMOTION_BROWSER) ?? null;
  const composition = await selectComposition({ serveUrl, id: "NewFormatVideo", inputProps, browserExecutable });
  mkdirSync(dirname(out), { recursive: true });
  const raw = join(tmpdir(), `nf-${Date.now()}.mp4`);
  await renderMedia({ composition, serveUrl, codec: "h264", outputLocation: raw, inputProps, browserExecutable, concurrency: 1, chromiumOptions: { gl: "angle" } });
  loudnorm(raw, out);
  console.log("Hazır:", out, `(${(composition.durationInFrames / 30).toFixed(1)} sn)`);
}
main().catch((e) => {
  console.error("❌", e instanceof Error ? e.message : e);
  process.exit(1);
});
