// V3 havuzu: kapılar, güne sabitlik, V2 önceliği, bozuk dosya ve iş akışı bağlantısı. Ağ yok, yayın yok.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { V2_BRAND, V2_PLATFORMS, dateOfDay, loadQueue, postsOn, recordForContentId, v2Pick, v3Pick, type V2Record } from "./v2-queue";
import { buildCaptions, v3Ask } from "./v2-import";
import { loadV3, prepare } from "./v3-queue";

let n = 0;
const ok = (name: string, fn: () => void) => { fn(); n++; console.log("  ✓", name); };
const day = (s: string) => Date.parse(s) / 86400000;
const tmp = () => mkdtempSync(join(tmpdir(), "v3-"));
const cap = (d: unknown) => buildCaptions(d as Parameters<typeof buildCaptions>[0]);
const sha = (b: string) => createHash("sha256").update(b).digest("hex");
const kunye = (id: string, over = {}) => ({ id, marka: V2_BRAND, format: "Z deneme", konu: "konu", hook: "soru", hook_metni: `Hook ${id}`, dil: (V2_BRAND as string) === "pythia" ? "tr" : "en", seslendirme: "konusmasiz", cta: "kart", sure: 9, aciklama: "Sen hangisini seçerdin?\n#etiket #iki", ...over });
function havuz(days: string[], over = {}) {
  const src = tmp(), root = tmp();
  const hazir: Record<string, unknown> = {};
  for (const d of days) {
    const id = `aile-${d.replace(/-/g, "")}`, f = `${V2_BRAND}-${d}-${id}.mp4`;
    writeFileSync(join(src, f), id);
    hazir[d] = { dosya: f, sha256: sha(id), kunye: kunye(id, over) };
  }
  writeFileSync(join(src, "havuz.json"), JSON.stringify({ surum: 1, [V2_BRAND]: { plan: {}, hazir, gecmis: [{ t: Date.parse("2027-01-10T09:00:00Z") / 1000, kunye: kunye("eski-1"), sha256: "x" }], red: [] } }));
  return { src, root };
}
const AUTO = { V3_QUEUE: "1", V3_OTOMATIK: "1" };
const DAYS = ["2027-01-12", "2027-01-13", "2027-01-14"];
const healthy = () => true;

ok("kapı kapalı, tarih erken ya da onay yokken V3 yok", () => {
  const { src, root } = havuz([...DAYS, "2026-12-28"]);
  prepare(src, root, V2_BRAND, AUTO, cap);
  assert.ok(v3Pick("instagram", day("2027-01-12"), { env: AUTO, root, healthy }));
  for (const env of [{}, { V3_OTOMATIK: "1" }, { V3_QUEUE: "0" }, { V2_QUEUE: "1" }]) assert.equal(v3Pick("instagram", day("2027-01-12"), { env, root, healthy }), null);
  assert.equal(v3Pick("instagram", day("2026-12-28"), { env: AUTO, root, healthy }), null);
  prepare(src, root, V2_BRAND, { V3_QUEUE: "1" }, cap);
  assert.equal(v3Pick("instagram", day("2027-01-12"), { env: { V3_QUEUE: "1" }, root, healthy }), null);
  writeFileSync(join(root, "v3-onay.json"), JSON.stringify(["aile-20270113"]));
  prepare(src, root, V2_BRAND, { V3_QUEUE: "1" }, cap);
  assert.equal(v3Pick("instagram", day("2027-01-13"), { env: { V3_QUEUE: "1" }, root, healthy })?.id, "aile-20270113");
  assert.equal(v3Pick("instagram", day("2027-01-12"), { env: { V3_QUEUE: "1" }, root, healthy }), null);
});
ok("aynı gün üç platformda aynı video, her gün farklı; yayın olmayan TikTok gününde boş", () => {
  const { src, root } = havuz(DAYS);
  prepare(src, root, V2_BRAND, AUTO, cap);
  for (const d of DAYS) for (const p of V2_PLATFORMS) {
    const a = v2Pick(p, day(d), { env: AUTO, root, healthy });
    if (!postsOn(p, day(d))) { assert.equal(a, null); continue; }
    assert.equal(a?.id, `aile-${d.replace(/-/g, "")}`);
    assert.deepEqual(a, v2Pick(p, day(d), { env: AUTO, root, healthy }));
    assert.equal(recordForContentId(a!.contentId, root)?.id, a!.id);
    assert.match(a!.category, /^v2-/);
  }
});
ok("V2 kuyruğunda uygun video varken V3 devreye girmez", () => {
  const { src, root } = havuz(DAYS);
  prepare(src, root, V2_BRAND, AUTO, cap);
  const rec: V2Record = { ...loadV3(root)!.gunler["2027-01-12"], id: "hazir-v2", file: "v2/hazir-v2.mp4", hook: "Başka", approved: true, approvedAt: "2027-01-12" };
  writeFileSync(join(root, "queue.json"), JSON.stringify({ surum: 1, kayitlar: [rec] }));
  assert.equal(loadQueue(root)!.kayitlar.length, 1);
  const env = { ...AUTO, V2_QUEUE: "1" };
  assert.equal(v2Pick("instagram", day("2027-01-12"), { env, root, healthy })?.id, "hazir-v2");
  assert.equal(v2Pick("instagram", day("2027-01-13"), { env, root, healthy })?.id, "aile-20270113");
});
ok("30 gün sonra tekrar sırası gelen V2 videosunun önüne yeni V3 geçer; V3 yoksa V2 sürer", () => {
  const days = Array.from({ length: 4 }, (_, i) => dateOfDay(day("2027-02-01") + i));
  const { src, root } = havuz(days);
  prepare(src, root, V2_BRAND, AUTO, cap);
  const rec: V2Record = { ...loadV3(root)!.gunler[days[0]], id: "hazir-v2", file: "v2/hazir-v2.mp4", hook: "Başka", approved: true, approvedAt: "2026-12-29" };
  writeFileSync(join(root, "queue.json"), JSON.stringify({ surum: 1, kayitlar: [rec] }));
  const env = { ...AUTO, V2_QUEUE: "1" };
  for (const d of days) assert.ok(v2Pick("instagram", day(d), { env, root, healthy })!.id.startsWith("aile-"), d);
  const tek = Array.from({ length: 60 }, (_, i) => v2Pick("instagram", day("2026-12-29") + i, { env: { V2_QUEUE: "1" }, root, healthy })?.id).filter(Boolean);
  assert.deepEqual(tek, ["hazir-v2", "hazir-v2"]);
});
ok("sahte ya da bozuk mp4 gerçek sağlık denetiminde reddedilir, çağıran eski üreticiye düşer", () => {
  const { src, root } = havuz(DAYS);
  prepare(src, root, V2_BRAND, AUTO, cap);
  assert.ok(existsSync(join(root, "aile-20270112.mp4")));
  assert.equal(v2Pick("instagram", day("2027-01-12"), { env: AUTO, root }), null);
});
ok("başka marka, güvensiz kimlik ve eksik alan içeri alınmaz; geçmiş kayıt kimlikle bulunur", () => {
  for (const over of [{ marka: "x" }, { id: "../kotu" }, { hook_metni: "" }, { sure: "9" }]) {
    const { src, root } = havuz(DAYS, over);
    assert.equal(Object.keys(prepare(src, root, V2_BRAND, AUTO, cap).gunler).length, 1);
  }
  const { src, root } = havuz(DAYS);
  prepare(src, root, V2_BRAND, AUTO, cap);
  assert.equal(recordForContentId("v2-eski-1-20270110", root)?.id, "eski-1");
});
ok("açıklama videonun kendi sorusunu taşır; bağlantı TikTok ve Instagram'a girmez", () => {
  assert.equal(v3Ask("Soru mu?\n#a #b"), "Soru mu?");
  const c = cap(kunye("x-1"));
  assert.ok(c.instagram.includes("Sen hangisini seçerdin?") && c.tiktok.includes("Sen hangisini seçerdin?"));
  assert.ok(!/https?:/.test(c.instagram + c.tiktok));
});
ok("iş akışları anahtarı depo değişkeninden alır ve havuz adımı kapalıyken atlanır", () => {
  for (const f of ["daily-video.yml", "tiktok-auto.yml", "video-analytics.yml", "reel-preview.yml"]) {
    const y = readFileSync(join(".github/workflows", f), "utf8");
    assert.match(y, /V3_QUEUE: \$\{\{ vars\.V3_QUEUE \}\}/, f);
    assert.match(y, /V3_OTOMATIK: \$\{\{ vars\.V3_OTOMATIK \}\}/, f);
    assert.match(y, /- name: V3 havuzunu hazırla\n\s+if: env\.V3_QUEUE == '1'\n\s+continue-on-error: true/, f);
  }
});
ok("havuz adımı yarının videosunu da indirir (YouTube işi akşam ertesi günü hazırlar) ve gece yarısında UTC/TR günü ayrılınca dosya eksik kalmaz", () => {
  const gun = (s: string) => new Date(Date.parse(s)).toISOString().slice(0, 10);
  for (const f of ["daily-video.yml", "tiktok-auto.yml", "video-analytics.yml", "reel-preview.yml"]) {
    const y = readFileSync(join(".github/workflows", f), "utf8");
    const run = /- name: V3 havuzunu hazırla[\s\S]*?run: \|\n((?: {10}.*\n)+)/.exec(y)![1];
    for (const an of ["2026-12-31T17:41:00Z", "2027-01-04T22:30:00Z"]) {
      const d = tmp(), log = join(d, "log");
      const real = execFileSync("which", ["date"], { encoding: "utf8" }).trim();
      const yaz = (ad: string, g: string) => writeFileSync(join(d, ad), "#!/bin/bash\n" + g + "\n", { mode: 0o755 });
      yaz("gh", `echo "$*" >> ${log}; exit 1`); yaz("npx", "exit 0");
      yaz("date", `a=(); t='${an}'; while [ $# -gt 0 ]; do if [ "$1" = -d ]; then t='${an} + 1 day'; shift; else a+=("$1"); fi; shift; done; exec ${real} -d "$t" "\${a[@]}"`);
      // ilk indirme (havuz.json) başarılı sayılsın, mp4'ler bulunmasa da adım sürsün
      yaz("gh", `echo "$*" >> ${log}; case "$*" in *havuz.json*) exit 0;; esac; exit 1`);
      execFileSync("bash", ["-e", "-c", run], { env: { ...process.env, PATH: `${d}:${process.env.PATH}` }, stdio: "pipe" });
      const L = readFileSync(log, "utf8");
      const t = Date.parse(an);
      for (const g of [gun(an), gun(new Date(t + 3 * 3600000).toISOString()), gun(new Date(t + 27 * 3600000).toISOString())])
        assert.ok(L.includes(`${V2_BRAND}-${g}-*.mp4`), `${f} ${an}: ${g} indirilmedi\n${L}`);
    }
  }
});
mkdirSync(tmpdir(), { recursive: true });
console.log(`\n🔒 verify:v3-queue — ${n} test geçti.`);
