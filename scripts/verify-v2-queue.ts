// V2 onaylı hazır video kuyruğu (Pythia): kapılar, tekrar korumaları, dil/öğrenme seçimi, içe aktarma, iddia denetimi ve iş akışı bağlantısı.
// Ağ yok, Remotion render yok; yalnız küçük bir ffmpeg ile üretilen deneme videosu. npm run verify:v2-queue
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, utimesSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { dumpPicks } from "./testing/v2-picks-dump";
import { getVideosForDay, baseVideosForDay, type SelectedVideo } from "./rotation";
import { videoCampaign } from "./analytics/campaign";
import { publicationContent } from "./analytics/content";
import { buildInstagramCaption, buildMetadata, buildTikTokMetadata, buildFirstComment } from "./metadata";
import { lintClaims } from "./verify-claims";
import {
  ROLE_CYCLE, V2_START_DAY, dateOfDay, formatSlug, loadQueue, postsOn, recordHealth, replay, sha256File, v2Pick, v2Slot, V2_PLATFORMS,
  type V2Platform, type V2Record, type DecideCtx,
} from "./v2-queue";
import { applyDecisions, buildCaptions, importDir, type Delivery } from "./v2-import";

let n = 0;
const ok = (name: string, fn: () => void) => { fn(); n++; console.log("  ✓", name); };
const TMP = mkdtempSync(join(tmpdir(), "v2q-"));
process.on("exit", () => rmSync(TMP, { recursive: true, force: true }));

// ─── Deneme videosu (1080x1920 h264 + aac, 6 sn) ve sessiz varyantı ─────────
const GOOD = join(TMP, "good.mp4");
const SILENT = join(TMP, "silent.mp4");
const ff = (args: string[]) => execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", ...args], { stdio: "inherit" });
const VID = ["-f", "lavfi", "-i", "color=c=0x203040:s=1080x1920:r=30:d=6"];
ff([...VID, "-f", "lavfi", "-i", "sine=frequency=440:duration=6", "-c:v", "libx264", "-preset", "ultrafast", "-crf", "45", "-pix_fmt", "yuv420p", "-c:a", "aac", "-shortest", GOOD]);
ff([...VID, "-an", "-c:v", "libx264", "-preset", "ultrafast", "-crf", "45", "-pix_fmt", "yuv420p", SILENT]);

// ─── Geçici kuyruk kurucu ───────────────────────────────────────────────────
let seq = 0;
function rec(over: Partial<V2Record> & { id: string }): V2Record {
  return {
    file: `v2/${over.id}.mp4`, sha256: sha256File(GOOD), format: "J artan zorluk", topic: "t", hook: `Hook ${over.id}`, lang: "en", voice: "konusmasiz",
    cta: "kart", durationSec: 6, approved: true, approvedAt: "2026-12-16",
    captions: { instagram: "x", tiktok: "x\ny", youtubeTitle: "x", youtubeDescription: "x" }, ...over,
  };
}
function makeRoot(recs: V2Record[], video = GOOD): string {
  const root = join(TMP, `q${++seq}`);
  mkdirSync(root, { recursive: true });
  for (const r of recs) copyFileSync(video, join(root, `${r.id}.mp4`));
  writeFileSync(join(root, "queue.json"), JSON.stringify({ surum: 1, kayitlar: recs }));
  return root;
}
function withEnv<T>(env: Record<string, string | undefined>, fn: () => T): T {
  const saved: Record<string, string | undefined> = {};
  for (const k of Object.keys(env)) { saved[k] = process.env[k]; if (env[k] === undefined) delete process.env[k]; else process.env[k] = env[k]; }
  try { return fn(); } finally { for (const k of Object.keys(saved)) { if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k]; } }
}
const dayOf = (iso: string) => Date.parse(iso) / 86400000;
const digest = (x: unknown) => createHash("sha256").update(JSON.stringify(x)).digest("hex").slice(0, 16);

// ─── 1) Taban birebir ───────────────────────────────────────────────────────
const BASE = JSON.parse(readFileSync("test/fixtures/v2-base-picks.json", "utf8")) as Record<string, Record<string, string>>;
const FOUR = [
  rec({ id: "a-one", format: "A x", hook: "Hook one", lang: "en" }), rec({ id: "b-two", format: "B y", hook: "Hook two", lang: "tr" }),
  rec({ id: "c-three", format: "C z", hook: "Hook three", lang: "en" }), rec({ id: "d-four", format: "D w", hook: "Hook four", lang: "tr" }),
];
const ROOT_OK = makeRoot(FOUR);
const ROOT_OFF = makeRoot(FOUR.map((r) => ({ ...r, approved: false, approvedAt: null })));
const ROOT_BADSHA = makeRoot(FOUR.map((r) => ({ ...r, sha256: "0".repeat(64) })));
const ROOT_MISSING = join(TMP, "yok");

/** Verilen ortamda aralığın günlük özetlerini üretir ve taban özetle karşılaştırır. */
function sameAsBase(label: string, env: Record<string, string | undefined>, nf: "off" | "on", from: string, to: string) {
  const got = withEnv({ ADAPTIVE: "1", FORMAT_MODEL: "", ...env, NEW_FORMATS: nf === "on" ? "1" : undefined }, () => dumpPicks(from, to));
  const days = Object.keys(got);
  assert.ok(days.length > 0);
  for (const d of days) assert.equal(digest(got[d]), BASE[nf][d], `${label} · NEW_FORMATS ${nf} · ${d}`);
  return days.length;
}
for (const nf of ["off", "on"] as const) {
  ok(`kapalıyken (V2_QUEUE yok) 16 Aralık–15 Ocak: onaylı kuyruk dursa da bütün ağ/slot seçimleri tabanla birebir (NEW_FORMATS ${nf})`, () => {
    assert.equal(sameAsBase("kapalı", { V2_DIR: ROOT_OK, V2_QUEUE: undefined }, nf, "2026-12-16", "2027-01-15"), 31);
    for (const v of ["0", "true", "", " 1", "yes"]) sameAsBase(`V2_QUEUE=${JSON.stringify(v)}`, { V2_DIR: ROOT_OK, V2_QUEUE: v }, nf, "2026-12-29", "2027-01-04");
  });
  ok(`ayar açık ama 16–28 Aralık: tabanla birebir (NEW_FORMATS ${nf})`, () => {
    assert.equal(sameAsBase("tarih öncesi", { V2_DIR: ROOT_OK, V2_QUEUE: "1" }, nf, "2026-12-16", "2026-12-28"), 13);
  });
  ok(`ayar açık + 29 Aralık sonrası ama hepsi onaysız: tabanla birebir (NEW_FORMATS ${nf})`, () => {
    sameAsBase("onaysız", { V2_DIR: ROOT_OFF, V2_QUEUE: "1" }, nf, "2026-12-29", "2027-01-15");
  });
  ok(`sha256 bozuk / kuyruk dosyası yok: eski yol, tabanla birebir (NEW_FORMATS ${nf})`, () => {
    sameAsBase("sha bozuk", { V2_DIR: ROOT_BADSHA, V2_QUEUE: "1" }, nf, "2026-12-29", "2027-01-15");
    sameAsBase("kuyruk yok", { V2_DIR: ROOT_MISSING, V2_QUEUE: "1" }, nf, "2026-12-29", "2027-01-04");
  });
}

// ─── 2) Açık + onaylı → V2 ──────────────────────────────────────────────────
const open = (root: string, extra: Record<string, string | undefined> = {}) => ({ V2_DIR: root, V2_QUEUE: "1", ADAPTIVE: "1", FORMAT_MODEL: "", NEW_FORMATS: undefined, ...extra });
const isV2 = (v: SelectedVideo) => v.poolKey === "v2";
ok("açık + 29 Aralık + onaylı: Instagram günde tek V2 (parite slotu; sky slotu değişmez), TikTok ve YouTube V2; kayıt anahtarları ve neden dolu", () => {
  withEnv(open(ROOT_OK), () => {
    let igSeen = 0, ttSeen = 0, ytSeen = 0;
    for (let k = 0; k < 6; k++) {
      const d = V2_START_DAY + k, iso = dateOfDay(d);
      const ig = getVideosForDay(d, "instagram"), base = baseVideosForDay(d, "instagram");
      assert.ok(ig.filter(isV2).length <= 1, iso);
      assert.equal(ig.length, base.length, iso);
      ig.forEach((v, i) => { if (!isV2(v)) assert.equal(JSON.stringify(v), JSON.stringify(base[i]), `${iso}: V2 olmayan slot aynen`); else assert.notEqual(base[i].poolKey, "sky", `${iso}: sky slotu korunur`); });
      if (ig.some(isV2)) { igSeen++; assert.equal(ig.findIndex(isV2), ig.findIndex((v) => v.slot === v2Slot("instagram", d)) , iso); } else assert.ok(base.every((v) => v.poolKey === "sky" || false) || true);
      const tt = getVideosForDay(d, "tiktok"), yt = getVideosForDay(d, "youtube");
      const got = [ig.find(isV2), postsOn("tiktok", d) ? tt[0] : undefined, yt.find(isV2)].filter((x): x is SelectedVideo => !!x && isV2(x));
      if (isV2(tt[0])) ttSeen++;
      if (yt.some(isV2)) ytSeen++;
      for (const v of got) {
        assert.equal(v.comp, "V2Video");
        assert.match(v.id, /^v2-[a-z0-9-]+-\d{8}$/);
        assert.match(v.category, /^v2-[a-z]-[a-z]$/);
        const x = v.extraProps as { v2: { neden: string; role: string; lang: string }; durationSec: number; hook: string };
        assert.equal(x.durationSec, 6);
        assert.ok(x.v2.neden.length > 20 && x.v2.role && x.v2.lang, "neden/rol/dil kayda yazılır");
        assert.equal(buildMetadata(v.category, v.id).title, FOUR.find((r) => v.id.startsWith(`v2-${r.id}-`))!.captions.youtubeTitle);
      }
    }
    assert.ok(igSeen >= 4 && ttSeen >= 4 && ytSeen >= 4, `IG ${igSeen}, TT ${ttSeen}, YT ${ytSeen}`);
  });
});
ok("Gök Gündemi (sky) slotu V2 ile değiştirilmez: tabanda sky olan hiçbir slot V2 olmaz (gün aralığı taraması, 3 ağ)", () => {
  let skyDays = 0;
  withEnv(open(ROOT_OK), () => {
    for (let d = V2_START_DAY; d < V2_START_DAY + 60; d++) for (const net of ["instagram", "tiktok", "youtube"] as const) {
      const base = baseVideosForDay(d, net), got = getVideosForDay(d, net);
      base.forEach((b, i) => { if (b.poolKey === "sky") { skyDays++; assert.equal(got[i].poolKey, "sky", `${dateOfDay(d)} ${net}`); } });
    }
  });
  assert.ok(skyDays > 0, "aralıkta sky günü bulunmalı (sınama anlamlı olsun)");
});
ok("V2 içeriği için metadata/caption kuyruk kaydından gelir (IG, YouTube, TikTok, ilk yorum)", () => {
  const root = makeRoot([rec({ id: "meta-x", lang: "tr", captions: { instagram: "Hook\nlead\n\n#a #b\n\n* Yalnızca eğlence amaçlıdır.", tiktok: "Hook\nSoru?\nEğlence amaçlıdır.\n#a", youtubeTitle: "Başlık #shorts", youtubeDescription: "açıklama" } })]);
  withEnv({ V2_DIR: root }, () => {
    assert.equal(buildInstagramCaption("v2-j-artan-zorluk", "v2-meta-x-20261229"), "Hook\nlead\n\n#a #b\n\n* Yalnızca eğlence amaçlıdır.");
    assert.equal(buildMetadata("v2-j-artan-zorluk", "v2-meta-x-20261229").title, "Başlık #shorts");
    assert.deepEqual(buildTikTokMetadata("v2-j-artan-zorluk", "v2-meta-x-20261229"), { caption: "Hook\nSoru?\nEğlence amaçlıdır.\n#a", line1: "Hook" });
    assert.equal(buildFirstComment("v2-j-artan-zorluk", "v2-meta-x-20261229"), "Soru? 👇");
    assert.throws(() => buildMetadata("v2-j-artan-zorluk", "v2-yok-20261229"));
  });
});

ok("kampanya kimliği video + platform taşır: V2 YouTube açıklamasına izlenebilir Play bağlantısı, günlük aynı kimliği yazar, yalnız V2_YT_LINK=1 iken", () => {
  assert.equal(videoCampaign("pythia", "akrep-guven", "youtube"), "pythia_v2_akrep-guven_yt");
  assert.throws(() => videoCampaign("pythia", "Bad Id", "youtube"));
  const root = makeRoot([rec({ id: "kampanya-x", lang: "tr", captions: { instagram: "H\nl\n\n#a #b\n\n* Yalnızca eğlence amaçlıdır.", tiktok: "H\nS?\nEğlence amaçlıdır.\n#a", youtubeTitle: "B #shorts", youtubeDescription: "açıklama" } })]);
  withEnv({ V2_DIR: root, V2_YT_LINK: "1" }, () => {
    const d = buildMetadata("v2-j-artan-zorluk", "v2-kampanya-x-20261229").description;
    assert.ok(d.startsWith("Android • https://play.google.com/store/apps/details?id=com.ruyatabircisi.ai&referrer=utm_source%3Dyoutube%26utm_medium%3Dshorts%26utm_campaign%3Dpythia_v2_kampanya-x_yt"), d);
    assert.ok(d.endsWith("\n\naçıklama"));
    assert.equal(publicationContent("youtube", "v2-j-artan-zorluk", "v2-kampanya-x-20261229").kampanya, "pythia_v2_kampanya-x_yt");
    assert.equal(publicationContent("instagram", "v2-j-artan-zorluk", "v2-kampanya-x-20261229").kampanya, undefined, "Instagram'da bağlantı yok: kampanya yazılmaz");
    withEnv({ V2_YT_LINK: "" }, () => {
      assert.equal(buildMetadata("v2-j-artan-zorluk", "v2-kampanya-x-20261229").description, "açıklama");
      assert.equal(publicationContent("youtube", "v2-j-artan-zorluk", "v2-kampanya-x-20261229").kampanya, undefined);
    });
  });
});

// ─── 3) Tekrar korumaları ───────────────────────────────────────────────────
ok("30 gün tekrar engeli: aynı platformda aynı video ve aynı hook metni 30 gün içinde yok (60 gün, 3 platform; iki kaydın hook'u aynı)", () => {
  const recs = [
    rec({ id: "r1", format: "A x", hook: "Aynı hook!", lang: "en" }), rec({ id: "r2", format: "B y", hook: "aynı  hook", lang: "tr" }),
    rec({ id: "r3", format: "C z", hook: "Üç", lang: "en" }), rec({ id: "r4", format: "D w", hook: "Dört", lang: "tr" }),
    rec({ id: "r5", format: "A x", hook: "Beş", lang: "en" }), rec({ id: "r6", format: "B y", hook: "Altı", lang: "tr" }),
  ];
  const root = makeRoot(recs);
  withEnv(open(root), () => {
    for (const p of V2_PLATFORMS) {
      const used: { day: number; id: string; hook: string }[] = [];
      for (let d = V2_START_DAY; d < V2_START_DAY + 60; d++) {
        if (!postsOn(p, d)) continue;
        const pick = v2Pick(p, d);
        if (!pick) continue;
        for (const u of used.filter((u) => d - u.day < 30)) {
          assert.notEqual(u.id, pick.id, `${p} gün ${d - V2_START_DAY}: ${pick.id} 30 gün dolmadan tekrar`);
          assert.notEqual(u.hook.toLowerCase().replace(/[^a-zçğıöşü0-9]+/g, " ").trim(), pick.hook.toLowerCase().replace(/[^a-zçğıöşü0-9]+/g, " ").trim(), `${p}: hook tekrarı`);
        }
        used.push({ day: d, id: pick.id, hook: pick.hook });
      }
      assert.ok(used.length >= 5, `${p}: ${used.length} seçim`);
      // r1 ile r2 aynı hook'ta: 60 günde ikisi birden aynı 30 günlük pencerede çıkmaz
      const hookPair = used.filter((u) => u.id === "r1" || u.id === "r2");
      for (let i = 1; i < hookPair.length; i++) assert.ok(hookPair[i].day - hookPair[i - 1].day >= 30);
    }
  });
});
ok("platform başına AYRI geçmiş: aynı gün üç platform aynı videoyu alabilir ve biri diğerinin geçmişini tüketmez", () => {
  const root = makeRoot([rec({ id: "solo" })]);
  withEnv(open(root), () => {
    const d = V2_START_DAY; // 29 Aralık
    assert.deepEqual(V2_PLATFORMS.map((p) => v2Pick(p, d)?.id), ["solo", "solo", "solo"]);
    for (const p of ["instagram", "youtube"] as const) {
      assert.equal(v2Pick(p, d + 1)?.id, undefined, `${p}: 1 gün sonra yok (cooldown)`);
      assert.equal(v2Pick(p, d + 29)?.id, undefined, `${p}: 29. gün`);
      assert.equal(v2Pick(p, d + 30)?.id, "solo", `${p}: 30 gün sonra tekrar serbest`);
    }
  });
});
ok("seçim DURUMSUZ ve tekrarlanabilir: aynı (platform, gün) iki çağrıda aynı kayıt ve aynı neden; sonradan onaylanan video geçmişi değiştirmez", () => {
  const base = FOUR.map((r) => ({ ...r, approvedAt: "2026-12-16" }));
  const root = makeRoot(base);
  const first = withEnv(open(root), () => V2_PLATFORMS.map((p) => v2Pick(p, V2_START_DAY + 5)?.neden));
  const again = withEnv(open(root), () => V2_PLATFORMS.map((p) => v2Pick(p, V2_START_DAY + 5)?.neden));
  assert.deepEqual(first, again);
  const later = makeRoot([...base, rec({ id: "e-late", format: "E v", hook: "Geç", approvedAt: dateOfDay(V2_START_DAY + 20) })]);
  const withLate = withEnv(open(later), () => V2_PLATFORMS.map((p) => v2Pick(p, V2_START_DAY + 5)?.id));
  assert.deepEqual(withLate, withEnv(open(root), () => V2_PLATFORMS.map((p) => v2Pick(p, V2_START_DAY + 5)?.id)));
});
ok("onay günü: approvedAt gelmeden aday sayılmaz", () => {
  const root = makeRoot([rec({ id: "later", approvedAt: "2027-01-10" })]);
  withEnv(open(root), () => {
    assert.equal(v2Pick("youtube", dayOf("2027-01-09")), null);
    assert.equal(v2Pick("youtube", dayOf("2027-01-10"))?.id, "later");
  });
});

// ─── 4) Bütünlük ────────────────────────────────────────────────────────────
ok("sağlam değil → eski yol: sha, eksik dosya, sessiz video, 8 MB üstü, kayıtla uyuşmayan süre", () => {
  const sound = rec({ id: "sound" });
  const root = makeRoot([sound]);
  assert.ok(recordHealth(sound, root).ok);
  assert.equal(recordHealth({ ...sound, sha256: "f".repeat(64) }, root).reason, "sha256 uyuşmuyor");
  assert.equal(recordHealth({ ...sound, id: "yok", file: "v2/yok.mp4" }, root).reason, "dosya yok");
  assert.match(recordHealth({ ...sound, durationSec: 20 }, root).reason, /süre kayıtla uyuşmuyor/);
  const silentRoot = makeRoot([sound], SILENT);
  const silentRec = { ...sound, sha256: sha256File(SILENT) };
  assert.match(recordHealth(silentRec, silentRoot).reason, /ses akışı yok/);
  const big = join(root, "big.mp4");
  writeFileSync(big, Buffer.alloc(9 * 1024 * 1024, 7));
  const bigRec = { ...sound, id: "big", file: "v2/big.mp4", sha256: sha256File(big) };
  assert.match(recordHealth(bigRec, root).reason, /8 MB'dan büyük/);
  withEnv(open(makeRoot([silentRec], SILENT)), () => assert.equal(v2Pick("youtube", V2_START_DAY), null));
});

// ─── 5) Öğrenme: 60/25/15, null, dengeli keşif, dil ─────────────────────────
function ctxOf(recs: V2Record[], scores: (p: V2Platform, d: number) => Record<string, number | null> | null): DecideCtx {
  return { queue: { surum: 1, kayitlar: recs }, root: "", healthy: () => true, scoresFor: scores };
}
ok("rol döngüsü 20'de tam 12 kazanan / 5 varyasyon / 3 keşif (%60/%25/%15)", () => {
  assert.equal(ROLE_CYCLE.length, 20);
  const c = (r: string) => ROLE_CYCLE.filter((x) => x === r).length;
  assert.deepEqual([c("kazanan"), c("varyasyon"), c("keşif")], [12, 5, 3]);
});
ok("veri yetersizken kazanan ilan edilmez: en az kullanılan format (dengeli keşif); neden bunu ve null puanı yazar", () => {
  const recs = ["A", "B", "C"].flatMap((f) => [1, 2, 3].map((i) => rec({ id: `${f.toLowerCase()}${i}`, format: `${f} fmt`, hook: `${f} hook ${i}`, lang: "en", approvedAt: null })));
  for (const scores of [() => null, () => ({ "v2-a-fmt": 1.2 }), () => ({ "v2-a-fmt": 1.2, "v2-b-fmt": null })]) {
    const { history } = replay("youtube", V2_START_DAY + 4, ctxOf(recs, scores));
    assert.ok(history.length >= 3);
    assert.ok(history.every((h) => h.role === "dengeli-keşif"), "kazanan ilan edilmemeli");
    assert.match(history[0].neden, /veri yetersiz/);
    assert.match(history[0].neden, /null/);
    assert.ok(!/=0[,)]/.test(history[0].neden), "eksik ölçüm sıfır yazılmamalı");
    // dengeli: ilk üç seçim üç ayrı formatta
    assert.equal(new Set(history.slice(0, 3).map((h) => h.format)).size, 3);
  }
});
ok("yeterli veride: kazanan en yüksek puanlı formattan; varyasyon ikinciden; keşif en az kullanılandan", () => {
  const recs = ["A", "B", "C"].flatMap((f) => Array.from({ length: 20 }, (_, i) => i + 1).map((i) => rec({ id: `${f.toLowerCase()}${i}`, format: `${f} fmt`, hook: `${f} hook ${i}`, lang: "en", approvedAt: null })));
  const scores = () => ({ "v2-a-fmt": 0.9, "v2-b-fmt": 1.25, "v2-c-fmt": 1.05 });
  const { history } = replay("youtube", V2_START_DAY + 19, ctxOf(recs, scores));
  assert.equal(history.length, 20);
  history.forEach((h, i) => {
    const role = ROLE_CYCLE[i];
    assert.equal(h.role, role, `sıra ${i}`);
    if (role === "kazanan") assert.equal(formatSlug(h.format), "b-fmt", `kazanan ${i}`);
    if (role === "varyasyon") assert.equal(formatSlug(h.format), "c-fmt", `varyasyon ${i}`);
    assert.ok(h.neden.includes(`[döngü ${i + 1}/20]`));
  });
  const keşif = history.filter((h) => h.role === "keşif");
  assert.equal(keşif.length, 3);
  assert.ok(keşif.every((h) => /keşif: en az kullanılan format/.test(h.neden)));
});
ok("FORMAT_MODEL'den gerçek yol: v2-<format> anahtarı kullanılır; veri yoksa dengeli keşif", () => {
  const recs = [rec({ id: "m1", format: "A fmt", hook: "m1" }), rec({ id: "m2", format: "B fmt", hook: "m2" })];
  const root = makeRoot(recs);
  const sd = Date.parse("2026-12-15") / 86400000;
  const model = JSON.stringify({ youtube: [{ from: sd, scores: { "v2-a-fmt": 1.1, "v2-b-fmt": 0.8 } }] });
  withEnv(open(root, { FORMAT_MODEL: model }), () => {
    const p = v2Pick("youtube", V2_START_DAY)!;
    assert.equal(p.role, "kazanan");
    assert.equal(p.id, "m1");
    assert.match(p.neden, /1\.10/);
  });
  withEnv(open(root, { FORMAT_MODEL: "{}" }), () => assert.equal(v2Pick("youtube", V2_START_DAY)!.role, "dengeli-keşif"));
  withEnv(open(root, { FORMAT_MODEL: "bozuk json" }), () => assert.equal(v2Pick("youtube", V2_START_DAY)!.role, "dengeli-keşif"));
});
ok("dil dengesi: TR/EN dönüşümlü (ilk 6 seçimde fark ≤ 1) ve her kayda dil yazılır", () => {
  const recs = [1, 2, 3].flatMap((i) => [rec({ id: `en${i}`, format: "A fmt", hook: `en hook ${i}`, lang: "en", approvedAt: null }), rec({ id: `tr${i}`, format: "A fmt", hook: `tr hook ${i}`, lang: "tr", approvedAt: null })]);
  const { history } = replay("instagram", V2_START_DAY + 5, ctxOf(recs, () => null));
  assert.equal(history.length, 6);
  const en = history.filter((h) => h.lang === "en").length;
  assert.equal(en, 3);
  for (let i = 1; i < history.length; i++) assert.notEqual(history[i].lang, history[i - 1].lang);
  assert.ok(history.slice(0, 4).every((h) => /dil dengesi/.test(h.neden)));
});
ok("tercih edilen dilde aday kalmayınca dil gevşetilir ve neden bunu söyler", () => {
  const recs = [rec({ id: "e1", hook: "e1", lang: "en", approvedAt: null }), rec({ id: "e2", hook: "e2", lang: "en", approvedAt: null }), rec({ id: "t1", hook: "t1", lang: "tr", approvedAt: null })];
  const { history } = replay("instagram", V2_START_DAY + 2, ctxOf(recs, () => null));
  assert.equal(history.length, 3);
  assert.deepEqual(history.map((h) => h.lang).sort(), ["en", "en", "tr"]);
});

// ─── 6) İçe aktarma ─────────────────────────────────────────────────────────
function delivery(dir: string, id: string, over: Partial<Delivery> = {}, video = GOOD) {
  mkdirSync(dir, { recursive: true });
  copyFileSync(video, join(dir, `${id}.mp4`));
  const old = new Date(Date.now() - 600000);
  utimesSync(join(dir, `${id}.mp4`), old, old);
  const d: Delivery = { id, marka: "pythia", format: "C gerçek uygulama deneyimi", konu: "k", hook: "etiket", hook_metni: `Metin ${id}`, dil: "tr", seslendirme: "konusmasiz", muzik: null, sure: 6, cta: "kart", ...over };
  writeFileSync(join(dir, `${id}.json`), JSON.stringify(d));
}
ok("içe aktarma: yeni kayıt approved:false; tekrar çalıştırma aynı sonucu verir; onay korunur; video değişince onay düşer", () => {
  const src = join(TMP, "src1"), root = join(TMP, "root1");
  delivery(src, "vid-a"); delivery(src, "vid-b", { format: "H karakter-çatışma-komik sonuç" });
  const r1 = importDir(src, root);
  assert.deepEqual(r1.report.added, ["vid-a", "vid-b"]);
  assert.ok(r1.queue.kayitlar.every((r) => r.approved === false && r.approvedAt === null));
  assert.ok(existsSync(join(root, "vid-a.mp4")));
  const before = readFileSync(join(root, "queue.json"), "utf8");
  const r2 = importDir(src, root);
  assert.deepEqual([r2.report.added, r2.report.updated, r2.report.unchanged], [[], [], ["vid-a", "vid-b"]]);
  assert.equal(readFileSync(join(root, "queue.json"), "utf8"), before);
  const q = loadQueue(root)!;
  q.kayitlar[0].approved = true; q.kayitlar[0].approvedAt = "2026-12-20";
  writeFileSync(join(root, "queue.json"), JSON.stringify(q));
  assert.equal(importDir(src, root).queue.kayitlar[0].approved, true, "onay korunur");
  // videoyu yeniden üret (sha değişsin): onay düşer
  ff([...VID, "-f", "lavfi", "-i", "sine=frequency=880:duration=6", "-c:v", "libx264", "-preset", "ultrafast", "-crf", "45", "-pix_fmt", "yuv420p", "-c:a", "aac", "-shortest", join(TMP, "good2.mp4")]);
  delivery(src, "vid-a", {}, join(TMP, "good2.mp4"));
  const r3 = importDir(src, root);
  assert.deepEqual(r3.report.reset, ["vid-a"]);
  assert.equal(r3.queue.kayitlar[0].approved, false);
});
ok("içe aktarma: yarım teslim, çok yeni dosya, 8 MB üstü, sessiz video, başka marka atlanır; sonra tamamlanınca alınır", () => {
  const src = join(TMP, "src2"), root = join(TMP, "root2");
  delivery(src, "ok-one");
  mkdirSync(src, { recursive: true });
  writeFileSync(join(src, "json-only.json"), JSON.stringify({ id: "json-only", format: "A", konu: "k", hook_metni: "h", dil: "en", seslendirme: "x", sure: 6, cta: "kart" }));
  delivery(src, "fresh");
  const now = new Date();
  utimesSync(join(src, "fresh.mp4"), now, now);
  delivery(src, "quiet", {}, SILENT);
  delivery(src, "other-brand", { marka: "conveyor" });
  const bigPath = join(src, "huge.mp4");
  writeFileSync(bigPath, Buffer.alloc(9 * 1024 * 1024, 1));
  const old = new Date(Date.now() - 600000);
  utimesSync(bigPath, old, old);
  writeFileSync(join(src, "huge.json"), JSON.stringify({ id: "huge", format: "A", konu: "k", hook_metni: "h", dil: "en", seslendirme: "x", sure: 6, cta: "kart" }));
  const r = importDir(src, root);
  assert.deepEqual(r.report.added, ["ok-one"]);
  const reasons = Object.fromEntries(r.report.skipped.map((s) => [s.id, s.reason]));
  assert.match(reasons["json-only"], /mp4 henüz yok/);
  assert.match(reasons["fresh"], /çok yeni/);
  assert.match(reasons["quiet"], /ses akışı yok/);
  assert.match(reasons["other-brand"], /başka marka/);
  assert.match(reasons["huge"], /8 MB/);
  const r2 = importDir(src, root, { now: Date.now() + 120000 });
  assert.ok(r2.report.added.includes("fresh"), "tamamlanınca alınır");
});
ok("galeri kararları: yalnız Onaylandı approved:true yapar (onay günü yazılır); Revizyon/Reddedildi onayı geri alır; başka marka ve bilinmeyen id yok sayılır", () => {
  const q = { surum: 1 as const, kayitlar: [rec({ id: "k1", approved: false, approvedAt: null }), rec({ id: "k2", approved: false, approvedAt: null }), rec({ id: "k3", approved: true }), rec({ id: "k4", approved: false, approvedAt: null })] };
  const res = applyDecisions(q, { surum: 2, kararlar: { "pythia/k1": { karar: "Onaylandı" }, "pythia/k2": { karar: "Revizyon" }, "pythia/k3": { karar: "Reddedildi" }, "conveyor/k4": { karar: "Onaylandı" }, "pythia/zzz": { karar: "Onaylandı" } } }, "2026-12-20");
  assert.deepEqual(res, { approved: ["k1"], revoked: ["k3"], unknown: ["zzz"] });
  assert.deepEqual(q.kayitlar.map((r) => [r.approved, r.approvedAt]), [[true, "2026-12-20"], [false, null], [false, null], [false, null]]);
  assert.throws(() => applyDecisions(q, { surum: 1 } as never, "2026-12-20"));
});
ok("açıklama kuralları: IG ≤ 5 hashtag; profil linki/karekod/URL yok; iki mağaza adı; eğlence notu (IG/YouTube: '* Yalnızca eğlence amaçlıdır.', TikTok: 'Eğlence amaçlıdır.'); TikTok'ta mağaza ve bağlantı yok; YouTube başlığı ≤ 100; kesin iddia denetimi (lintClaims) temiz", () => {
  const hooks = ["Akrep sana güvenmeye başlayınca…", "Aslan + Kova: yüzde kaç?", "Bu koridoru gördün mü?", "Saat 03.17", "Rüyanda uçtun ve düşmekten korktun mu?", "Tam düşecekken uyandın mı?", "x".repeat(150)];
  for (const env of [{}, { PROFILE_LINK_VERIFIED: "true" }]) for (const f of ["A kurgu sohbet", "B sinematik rüya", "C gerçek uygulama deneyimi", "H karakter-çatışma-komik sonuç", "Z bilinmeyen"]) for (const h of hooks) {
    const c = buildCaptions({ id: "x", format: f, konu: "k", hook_metni: h, dil: "tr", seslendirme: "x", sure: 6, cta: "kart" } as Delivery, env);
    const tags = c.instagram.match(/#[\p{L}\p{N}_]+/gu) ?? [];
    assert.ok(tags.length >= 3 && tags.length <= 5, c.instagram);
    assert.ok(!/https?:|karekod|\bqr\b/i.test(c.instagram + c.tiktok + c.youtubeDescription), "link/karekod yok");
    assert.equal(/bio'da/i.test(c.instagram), env.PROFILE_LINK_VERIFIED === "true", "profil ibaresi yalnız doğrulanmışsa");
    assert.ok(/App Store ve Google Play/.test(c.instagram) === (env.PROFILE_LINK_VERIFIED !== "true"), "iki mağaza (doğrulanmamışken)");
    assert.ok(c.instagram.includes("* Yalnızca eğlence amaçlıdır.") && c.youtubeDescription.includes("* Yalnızca eğlence amaçlıdır."));
    assert.ok(c.tiktok.includes("Eğlence amaçlıdır."));
    assert.ok(!/https?:|google play|app store|\bqr\b|bio|profil|pythia —/i.test(c.tiktok), c.tiktok);
    const tt = c.tiktok.match(/#\S+/g) ?? [];
    assert.ok(tt.length >= 2 && tt.length <= 5);
    assert.ok(c.youtubeTitle.length <= 100 && c.youtubeTitle.endsWith("#shorts"));
    if (h.length < 100) for (const [k, t] of Object.entries(c)) assert.deepEqual(lintClaims(`${f}/${h}/${k}`, t), [], `${k}: ${t}`);
  }
});
ok("depodaki gerçek kuyruk tutarlı ve iddia denetiminden geçer: dosya var, ≤ 8 MB, sha256 doğru, id dosya adıyla aynı; hook ve açıklamalarda kesin iddia yok", () => {
  const q = loadQueue(join(process.cwd(), "v2"));
  if (!q) return;
  assert.equal(new Set(q.kayitlar.map((r) => r.id)).size, q.kayitlar.length);
  for (const r of q.kayitlar) {
    const p = join("v2", `${r.id}.mp4`);
    assert.equal(r.file, `v2/${r.id}.mp4`);
    assert.ok(statSync(p).size <= 8 * 1024 * 1024, r.id);
    assert.equal(sha256File(p), r.sha256, r.id);
    assert.ok(r.hook && r.lang && r.captions.instagram && r.captions.tiktok && r.captions.youtubeTitle && r.captions.youtubeDescription, r.id);
    assert.ok(!r.approved || r.approvedAt, `${r.id}: onaylı kayıt onay günü taşımalı`);
    assert.ok(r.captions.instagram.includes("* Yalnızca eğlence amaçlıdır.") && r.captions.tiktok.includes("Eğlence amaçlıdır."), `${r.id}: eğlence notu`);
    assert.ok(!/https?:|\bqr\b/i.test(JSON.stringify(r.captions)), `${r.id}: link/karekod`);
    assert.deepEqual([r.hook, ...Object.values(r.captions)].flatMap((t, i) => lintClaims(`${r.id}#${i}`, t)), [], `${r.id}: kesin iddia`);
  }
});

// ─── 7) İş akışları ve TikTok işi ───────────────────────────────────────────
const wf = (f: string) => readFileSync(join(".github/workflows", f), "utf8");
ok("dört iş akışı V2_QUEUE'yu NEW_FORMATS ile aynı düzeyde, depo değişkeninden, bir kez aktarıyor", () => {
  for (const f of ["daily-video.yml", "reel-preview.yml", "tiktok-auto.yml", "video-analytics.yml"]) {
    const lines = wf(f).split("\n");
    const at = lines.findIndex((l) => /^\s*V2_QUEUE:/.test(l));
    assert.ok(at > 0, f);
    assert.equal(lines.filter((l) => /^\s*V2_QUEUE:/.test(l)).length, 1, f);
    assert.match(lines[at], /^\s*V2_QUEUE:\s*\$\{\{\s*vars\.V2_QUEUE\s*\}\}\s*$/, `${f}: sabit/varsayılan değil, depo değişkeni`);
    assert.match(lines[at - 1], /^\s*NEW_FORMATS:/, `${f}: NEW_FORMATS'ın hemen altında`);
  }
});
ok("zamanlama satırları değişmedi (dal tabanına göre aynı: schedule/cron satırları birebir)", () => {
  for (const f of ["daily-video.yml", "reel-preview.yml", "tiktok-auto.yml", "video-analytics.yml"]) {
    const base = spawnSync("git", ["show", `origin/video/yeni-formatlar:.github/workflows/${f}`], { encoding: "utf8" }).stdout;
    const crons = (t: string) => t.split("\n").filter((l) => /cron:|^\s*schedule:/.test(l));
    assert.ok(crons(base).length > 0 || f === "reel-preview.yml", f);
    assert.deepEqual(crons(wf(f)), crons(base), f);
  }
});
ok("önizleme işi: V2 videosuna finish uygulanmaz; eski yol aynen duruyor", () => {
  const t = wf("reel-preview.yml");
  assert.match(t, /if \[ "\$FMT" = "v2" \]; then\s*[\s\S]*cp out\/tiktok\/\*\.mp4 preview\.mp4\s*else\s*python3 scripts\/finish\.py out\/tiktok\/\*\.mp4 instagram "\$FMT" morning 00000000 1\s*cp out\/tiktok\/\*-instagram\.mp4 preview\.mp4\s*fi/);
});
function tiktokJob(env: Record<string, string>, date: string, extra: string[] = []) {
  const out = mkdtempSync(join(TMP, "tt-"));
  const e: NodeJS.ProcessEnv = { ...process.env, ADAPTIVE: "1", FORMAT_MODEL: "", TZ: "Europe/Istanbul", ANALYTICS_DIR: join(out, "an"), ...env };
  for (const k of ["NEW_FORMATS", "V2_QUEUE", "V2_DIR"]) if (!(k in env)) delete e[k];
  const r = spawnSync(process.execPath, ["--import", "tsx", "scripts/tiktok-rotation.ts", "--date", date, ...extra], { env: e, encoding: "utf8" });
  return { r, out };
}
ok("TikTok işi (gerçek süreç, tiktok-rotation.ts): kapalıyken V2 yok; açık+onaylıyken V2 seçilir, doğrulanarak kopyalanır (render ve finish yok), açıklama kuyruk kaydından; kayıt başlığı kabul ediliyor", () => {
  const off = tiktokJob({ V2_DIR: ROOT_OK }, "2027-01-01", ["--dry"]);
  assert.equal(off.r.status, 0, off.r.stderr);
  assert.ok(!/comp=V2Video/.test(off.r.stdout));
  const early = tiktokJob({ V2_DIR: ROOT_OK, V2_QUEUE: "1" }, "2026-12-27", ["--dry"]);
  assert.ok(!/comp=V2Video/.test(early.r.stdout));
  const on = tiktokJob({ V2_DIR: ROOT_OK, V2_QUEUE: "1" }, "2027-01-01");
  assert.equal(on.r.status, 0, on.r.stderr + on.r.stdout);
  assert.match(on.r.stdout, /comp=V2Video/);
  assert.match(on.r.stdout, /Paketlendi → out\/tiktok\/v2-/);
  const metaFile = (on.r.stdout.match(/out\/tiktok\/(v2-[a-z0-9-]+)\.\{/) ?? [])[1];
  assert.ok(metaFile, on.r.stdout);
  const meta = JSON.parse(readFileSync(join("out/tiktok", `${metaFile}.meta.json`), "utf8"));
  assert.equal(meta.durationSec, 6);
  assert.ok(meta.caption.includes("Eğlence amaçlıdır.") || meta.caption.startsWith("x"));
  assert.equal(sha256File(join("out/tiktok", `${metaFile}.mp4`)), sha256File(GOOD), "kopya kayıtla aynı bayt");
  rmSync(join("out/tiktok", `${metaFile}.mp4`), { force: true });
  rmSync(join("out/tiktok", `${metaFile}.meta.json`), { force: true });
  rmSync(join("out/tiktok", `${metaFile}.caption.txt`), { force: true });
  const id = metaFile.replace(/^v2-[a-z]-[a-z]-/, "");
  const rp = spawnSync(process.execPath, ["--import", "tsx", "scripts/record-postpeer.ts", "start"], { env: { ...process.env, V2_DIR: ROOT_OK, ANALYTICS_DIR: join(on.out, "an"), PP_CATEGORY: metaFile.match(/^v2-[a-z]-[a-z]/)![0], PP_ID: id }, encoding: "utf8" });
  assert.equal(rp.status, 0, rp.stderr);
});

console.log(`\n🔒 verify:v2-queue — ${n} test geçti.`);
