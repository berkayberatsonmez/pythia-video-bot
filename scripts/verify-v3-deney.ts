// V3_DENEY: atama Python ile aynı, kapalıyken seçim aynı, açıkken yalnız atanan saat öğrenen sistemde. Ağ ve render yok.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { bUyesi, deneyB, deneyBaslangic, DENEY_GUN, DENEY_MARKA } from "./v3-deney";
import { execFileSync } from "node:child_process";
import { measuredDuration } from "./duration";
import { publicationContent } from "./analytics/content";
import { applyV2Queue } from "./v2-rotation";
import { v2Pick, V2_START_DAY, type V2Record } from "./v2-queue";
let n = 0;
const ok = (ad: string, f: () => void) => { f(); n++; console.log("  ✓", ad); };
const ornek = JSON.parse(readFileSync("scripts/v3-deney-ornek.json", "utf8"));
const E = { V3_DENEY: "2026-12-29", V3_QUEUE: "1", V2_QUEUE: "1", V3_OTOMATIK: "1" };
ok("atama Python örneğiyle aynı", () => {
  for (const m of Object.keys(ornek.b)) assert.equal(Array.from(ornek.b[m], (_, i) => bUyesi(m, i)).join(""), ornek.b[m], m);
  assert.equal(ornek.son[DENEY_MARKA], DENEY_GUN);
});
ok("geçersiz ya da erken tarih deneyi açmaz", () => {
  for (const x of ["", "1", "2026-12-28", "2027-02-31", "29.12.2026"]) assert.equal(deneyBaslangic({ V3_DENEY: x }), null, x);
  assert.equal(deneyB(V2_START_DAY - 1, E), null);
  assert.equal(deneyB(V2_START_DAY + DENEY_GUN, E), null);
});
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
const root = mkdtempSync(join(tmpdir(), "deney-"));
const rec = (id: string) => ({ id, file: `v2/${id}.mp4`, sha256: "", format: "x", topic: "k", hook: "h", hookType: null, lang: "tr", voice: "yok", cta: "", durationSec: 10, approved: true, approvedAt: "2026-12-29", captions: {} }) as unknown as V2Record;
const gunler: Record<string, V2Record> = {};
for (let i = 0; i < 80; i++) gunler[new Date((V2_START_DAY + i) * 86400000).toISOString().slice(0, 10)] = rec(`v3-${i}`);
writeFileSync(join(root, "v3.json"), JSON.stringify({ surum: 1, gunler }));
const pick = (p: "instagram" | "youtube" | "tiktok", d: number, env: Record<string, string>) => v2Pick(p, d, { env, root, healthy: () => true, scoresFor: () => null, gundem: null } as never);
ok("deney açıkken Instagram'da atanan saat, YouTube ve TikTok mevcut sistem", () => {
  for (let i = 0; i < DENEY_GUN; i++) {
    const d = V2_START_DAY + i, p = pick("instagram", d, E);
    assert.equal(p?.slot, deneyB(d, E)); assert.equal(p?.id, `v3-${i}`);
    assert.equal(pick("youtube", d, E), null); assert.equal(pick("tiktok", d, E), null);
  }
});
ok("başlamadan önce, süre dolunca ve yazım hatasında yalnız mevcut sistem", () => {
  assert.equal(pick("instagram", V2_START_DAY + DENEY_GUN, E), null);
  assert.equal(pick("instagram", V2_START_DAY, { ...E, V3_DENEY: "2027-01-10" }), null);
  assert.equal(pick("instagram", V2_START_DAY, { ...E, V3_DENEY: "evet" }), null);
});
ok("hazır video yoksa ya da V3 kapalıysa mevcut sistem", () => {
  assert.equal(pick("instagram", V2_START_DAY, { V3_DENEY: "2026-12-29" }), null);
  assert.equal(v2Pick("instagram", V2_START_DAY, { env: E, root: tmpdir(), healthy: () => true } as never), null);
});
ok("deney anahtarı boşken davranış değişmez", () => {
  const { V3_DENEY: _, ...K } = E;
  for (let i = 0; i < 10; i++) assert.deepEqual(pick("instagram", V2_START_DAY + i, { ...K, V3_DENEY: "" }), pick("instagram", V2_START_DAY + i, K));
  assert.ok(pick("youtube", V2_START_DAY, K));
});
ok("dört iş akışı anahtarı depo değişkeninden alıyor", () => {
  for (const f of ["daily-video.yml", "reel-preview.yml", "tiktok-auto.yml", "video-analytics.yml"])
    assert.match(readFileSync(join(".github/workflows", f), "utf8"), /^\s*V3_DENEY: \$\{\{ vars\.V3_DENEY \}\}$/m, f);
});
ok("Gök Gündemi atanan saatteyse video diğer saate kaydırılmaz", () => {
  const d = V2_START_DAY, b = deneyB(d, E)!;
  const base = (["morning", "evening"] as const).map((slot) => ({ slot, poolKey: slot === b ? "sky" : "dream" })) as never;
  const o = { env: E, root, healthy: () => true } as never;
  assert.equal(applyV2Queue(d, "instagram", base, o), base);
  const iki = (["morning", "evening"] as const).map((slot) => ({ slot, poolKey: "dream" })) as never;
  assert.deepEqual((applyV2Queue(d, "instagram", iki, o) as { slot: string; poolKey: string }[]).filter((v) => v.poolKey === "v2").map((v) => v.slot), [b]);
});
ok("Instagram gönderisinin gerçek süresi deftere yazılıyor, ölçülemeyen süre uydurulmuyor", () => {
  const f = join(root, "a.mp4");
  execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", "color=s=64x64:d=2.5", f]);
  assert.ok(Math.abs(measuredDuration(f).durationSec! - 2.5) < 0.1);
  writeFileSync(join(root, "b.mp4"), "bozuk");
  assert.deepEqual(measuredDuration(join(root, "b.mp4")), {});
  assert.deepEqual(measuredDuration(join(root, "yok.mp4")), {});
  assert.equal(publicationContent("instagram", "dream", "yilan", { slot: "morning", ...measuredDuration(f) }).durationSec, measuredDuration(f).durationSec);
  assert.match(readFileSync("scripts/render-rotation.ts", "utf8"), /postReelFromFile\(bitmis,[\s\S]{0,300}\.\.\.measuredDuration\(bitmis\)/);
});
console.log(`${n} denetim geçti`);
