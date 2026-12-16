// Ses zinciri ve yayın kapısı. Ağ yok, yayın yok.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildNarration } from "./narration";
import { POOLS } from "./rotation";
import { BILEREK_KONUSMASIZ, expectsSpeech, meanVolume, requireAudible, requireSpeech, speechLines, SpeechMissing, speechState } from "./speech-gate";
import { getStoryById, storySpeech, STORY_SCRIPTS } from "../src/data/story-scripts";
import { ALL_ENTRIES, type NewEntry } from "../src/new-formats/content";
import { loadVoiceover, MissingVoiceError } from "./new-format-voice";
import { loadLiveVoiceover } from "./new-format-live";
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
  const klip = (t: string) => ({ src: "a.mp3", dur: 2, text: t });
  const tam = () => Object.fromEntries(["intro", "m1", "m2", "m3", "close"].map((k) => [k, klip(k)]));
  await ok("konuşmalı video sessizse durur, müzik olması ya da ayar değişkeni bunu değiştirmez", () => {
    for (const yok of [null, undefined, false, true, {}]) assert.throws(() => requireSpeech("dream", "water", yok, "403"), SpeechMissing);
    process.env.SES_ZORUNLU = "0";
    assert.throws(() => requireSpeech("dream", "water", null), SpeechMissing);
    delete process.env.SES_ZORUNLU;
    assert.doesNotMatch(readFileSync("scripts/speech-gate.ts", "utf8"), /process\.env/);
    assert.equal(requireSpeech("dream", "water", tam()), "hazir");
  });
  await ok("yarım ses: eksik ya da sıfır süreli klip yayını durdurur", () => {
    const { close: _c, ...dort } = tam();
    assert.throws(() => requireSpeech("dream", "water", dort), SpeechMissing);
    assert.throws(() => requireSpeech("dream", "water", { ...tam(), m2: { ...klip("x"), dur: 0 } }), SpeechMissing);
    const h = getStoryById(STORY_SCRIPTS[0].id)!, parca = storySpeech(h).map((p) => klip(p.text));
    assert.equal(requireSpeech("story", h.id, { dialog: parca }), "hazir");
    assert.throws(() => requireSpeech("story", h.id, { dialog: [...parca.slice(1), undefined] }), SpeechMissing);
  });
  await ok("bilinmeyen kategori ve bulunamayan kimlik 'bilerek konuşmasız' sayılmaz", () => {
    for (const [k, i] of [["story", "yok-boyle-hikaye"], ["dream", "yok"], ["tarot", ""], ["name", "yok-boyle-isim"], ["yeni-kategori", "x"], ["", ""]]) {
      assert.throws(() => requireSpeech(k, i, null), SpeechMissing, `${k}/${i}`);
      assert.throws(() => requireSpeech(k, i, tam()), SpeechMissing, `${k}/${i} sesle de geçmez`);
    }
  });
  await ok("bilerek konuşmasız yalnız açık listededir ve durmaz", () => {
    assert.deepEqual(Object.keys(BILEREK_KONUSMASIZ), ["name"]);
    const ad = Object.values(POOLS).find((p) => p.category === "name")!.ids[0];
    assert.equal(requireSpeech("name", ad, null), "bilerek-yok");
  });
  await ok("rotasyondaki her kayıt tanınır: listedeki isimler konuşmasız, geri kalan hepsinin metni dolu", () => {
    let say = 0;
    for (const p of Object.values(POOLS)) for (const id of p.ids) {
      assert.equal(expectsSpeech(p.category, id), p.category !== "name", `${p.category}/${id}`);
      if (p.category !== "name") { assert.ok(speechLines(p.category, id).length >= 5); say++; }
    }
    assert.ok(say > 100, String(say));
    assert.equal(speechState("dream", "water", null), "eksik");
  });
  await ok("bütün motorlar kapalıyken Türkçe ve İngilizce cümlede üretim durur", async () => {
    for (const [t, v] of [[TXT, "tr-TR-EmelNeural"], ["Two seconds left. Drop it in the blue box.", "en-US-AriaNeural"]]) {
      const d3 = mkdtempSync(join(tmpdir(), "ses-"));
      await assert.rejects(synthWithFallback(t, join(d3, "x.mp3"), v, P, { engines: ENGINES.map((e) => fake(e.name, 1, () => new Error("403"))), measure, wait: async () => {} }), /Ses üretilemedi/);
      assert.deepEqual(readdirSync(d3), []);
    }
  });
  await ok("yeni biçim: Türkçe ya da İngilizce satırın sesi yoksa render'dan önce durur, kopya bırakmaz", async () => {
    const e = ALL_ENTRIES[0];
    const tr: NewEntry = { ...e, hook: "Bankada olmayan deneme cümlesi bu." };
    const en: NewEntry = { ...e, hook: "This line has no voice yet.", beats: ["One.", "Two.", "Three."] as unknown as NewEntry["beats"], question: "Is it silent?" };
    for (const x of [tr, en]) {
      const d4 = mkdtempSync(join(tmpdir(), "ses-"));
      await assert.rejects(loadVoiceover(x, d4), MissingVoiceError);
    }
    await assert.rejects(loadLiveVoiceover("yok-boyle-bicim"), /Bilinmeyen yeni biçim/);
    const r = readFileSync("scripts/render-rotation.ts", "utf8");
    const a = r.indexOf("await loadLiveVoiceover(v.id)");
    assert.ok(a > 0 && a < r.indexOf("renderOne(v, nv"), "ses, render'dan önce istenir");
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
      assert.ok(s.includes('v.category === "newformat"') && s.includes("loadLiveVoiceover(v.id)"), "yeni biçim kendi ses kapısından geçer: " + f);
    }
    assert.match(readFileSync("scripts/tiktok-rotation.ts", "utf8"), /if \(v\.category !== "newformat"\) requireSpeech\(/);
    assert.doesNotMatch(readFileSync("scripts/voice-guard.ts", "utf8"), /process\.env|ALLOW_SILENT/);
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
