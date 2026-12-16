// Ses zinciri ve yayın kapısı. Ağ yok, yayın yok.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildNarration } from "./narration";
import { POOLS } from "./rotation";
import { expectsSpeech, meanVolume, requireAudible, requireSpeech, SpeechMissing, speechState } from "./speech-gate";
import { ENGINES, minDuration, synthWithFallback, type Engine } from "./tts-fallback";

let n = 0;
const ok = async (name: string, fn: () => unknown) => { await fn(); n++; console.log("  ✓", name); };
const TXT = "Rüyanda deniz gördüysen bir duygu büyüyor olabilir.";
const P = { rate: "+0%", pitch: "+0Hz" };
const dir = mkdtempSync(join(tmpdir(), "ses-"));
const fake = (name: string, tries: number, plan: (i: number) => string | Error, timeoutMs = 1000): Engine => {
  let i = 0;
  return { name, tries, timeoutMs, run: async (_t, out) => { const r = plan(i++); if (r instanceof Error) throw r; if (r === "as") return new Promise(() => {}); writeFileSync(out, r); } };
};
const measure = async (f: string) => Number(readFileSync(f, "utf8"));
const run = (engines: Engine[], waits: number[] = []) => synthWithFallback(TXT, join(dir, "a.mp3"), "tr-TR-EmelNeural", P, { engines, measure, wait: async (ms) => void waits.push(ms) });

(async () => {
  await ok("ilk deneme tutmazsa aynı motor artan aralıkla yeniden denenir", async () => {
    const w: number[] = [];
    assert.equal(await run([fake("a", 3, (i) => (i < 2 ? new Error("403") : "3.2"))], w), 3.2);
    assert.deepEqual(w, [2000, 6000]);
  });
  await ok("motor tümden kapalıysa sıradaki motora geçilir", async () => assert.equal(await run([fake("a", 3, () => new Error("403")), fake("b", 2, () => new Error("yok")), fake("c", 1, () => "4")]), 4));
  await ok("boş, yarım ve asılı kalan ses başarı sayılmaz", async () => {
    assert.ok(minDuration(TXT) > 1);
    assert.equal(await run([fake("a", 1, () => "0"), fake("b", 1, () => "0.4"), fake("c", 1, () => "as", 30), fake("d", 1, () => "5")]), 5);
  });
  await ok("hepsi başarısızsa hata atar, arkada dosya bırakmaz", async () => {
    const d2 = mkdtempSync(join(tmpdir(), "ses-"));
    await assert.rejects(synthWithFallback(TXT, join(d2, "x.mp3"), "v", P, { engines: [fake("a", 2, () => new Error("403")), fake("b", 1, () => "0.1")], measure, wait: async () => {} }), /Ses üretilemedi.*a#1.*a#2.*b#1/);
    assert.deepEqual(readdirSync(d2), []);
  });
  await ok("gerçek zincirde servisten bağımsız bir motor var ve anahtar istemiyor", () => {
    assert.deepEqual(ENGINES.map((e) => e.name), ["msedge-tts", "edge-tts", "piper"]);
    assert.doesNotMatch(readFileSync("scripts/tts-fallback.ts", "utf8"), /API_KEY|openai|elevenlabs/i);
  });
  await ok("konuşmalı olması gereken video sessizse durur; bilerek konuşmasız olan durmaz", () => {
    assert.throws(() => requireSpeech("dream", "water", false, "403", {}), SpeechMissing);
    assert.equal(requireSpeech("dream", "water", true, "", {}), "hazir");
    const ad = Object.values(POOLS).find((p) => p.category === "name")!.ids[0];
    assert.equal(requireSpeech("name", ad, false, "", {}), "bilerek-yok");
    assert.equal(requireSpeech("dream", "water", false, "", { SES_ZORUNLU: "0" }), "eksik");
  });
  await ok("rotasyondaki her video iki gruptan birine girer; yalnız isim videoları bilerek konuşmasız", () => {
    const yok = new Set<string>();
    let var_ = 0;
    for (const p of Object.values(POOLS)) for (const id of p.ids) (expectsSpeech(p.category, id) ? var_++ : yok.add(p.category));
    assert.deepEqual([...yok], ["name"]);
    assert.ok(var_ > 100, String(var_));
    assert.equal(speechState("story", "yok-boyle-hikaye", false), "bilerek-yok");
  });
  await ok("rotasyondaki anlatımların tamamı ses bankasında (ağ olmadan da konuşur)", () => {
    const eksik: string[] = [];
    for (const p of Object.values(POOLS)) for (const id of p.ids) for (const t of Object.values(buildNarration(p.category, id) ?? {}))
      if (!existsSync(`audio/bank/${createHash("sha256").update(t).digest("hex").slice(0, 20)}.mp3`)) eksik.push(`${p.category}/${id}`);
    assert.deepEqual([...new Set(eksik)], []);
  });
  await ok("iki üretici de kapıyı render'dan önce çağırır; 'sessiz devam et' yolu kalmadı", () => {
    for (const [f, r] of [["scripts/render-rotation.ts", "const path = renderOne("], ["scripts/tiktok-rotation.ts", 'spawnSync("npx"']] as const) {
      const s = readFileSync(f, "utf8");
      assert.ok(s.indexOf("requireSpeech(v.category") > 0 && s.indexOf("requireSpeech(v.category") < s.lastIndexOf(r), f);
      assert.doesNotMatch(s, /sessiz render/);
    }
  });
  await ok("ses kanalı olmayan, tümüyle sessiz ve sesli dosya ayırt edilir", () => {
    const mk = (ad: string, a: string[]) => { const f = join(dir, ad); assert.equal(spawnSync("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", "color=c=black:s=64x64:d=1", ...a, "-shortest", f]).status, 0); return f; };
    const yok = mk("yok.mp4", []), sus = mk("sus.mp4", ["-f", "lavfi", "-i", "anullsrc=r=44100"]), var_ = mk("var.mp4", ["-f", "lavfi", "-i", "sine=f=440:d=1"]);
    assert.throws(() => requireAudible(yok), SpeechMissing);
    assert.throws(() => requireAudible(sus), SpeechMissing);
    requireAudible(var_);
    assert.ok(meanVolume(var_) > -40);
  });
  console.log(`\n🔒 verify:speech — ${n} test geçti.`);
})();
