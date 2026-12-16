// V2 gündem sinyali: eşleşme doğrulama, sabitleme (durumsuz yeniden oynatma), kota, 30 gün, dil dengesi, bayat/bozuk veri → sinyalsiz ile birebir,
// kapı kapalıyken taban, gundem-v2.py (ağ yok: fixture XML). Ağ yok, render yok. npm run verify:v2-trend
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { V2_BRAND, V2_START_DAY, dateOfDay, v2Pick, v2Props, type V2Platform, type V2Record } from "./v2-queue";
import { GUNDEM_WEEKLY_QUOTA, cleanMatch, gundemGate, loadGundem, pinnedMatches, type GundemFile, type GundemMatch } from "./v2-trend";

let n = 0;
const ok = (name: string, fn: () => void) => { fn(); n++; console.log("  ✓", name); };
const TMP = mkdtempSync(join(tmpdir(), "v2t-"));
process.on("exit", () => rmSync(TMP, { recursive: true, force: true }));

const rec = (id: string, over: Partial<V2Record> = {}): V2Record => ({
  id, file: `v2/${id}.mp4`, sha256: "0".repeat(64), format: "A x", topic: "t", hook: `Hook ${id}`, lang: "en", voice: "konusmasiz", cta: "kart",
  durationSec: 6, approved: true, approvedAt: "2026-12-16", captions: { instagram: "x", tiktok: "x\ny", youtubeTitle: "x", youtubeDescription: "x" }, ...over,
});
// Hedef videolar (gündemin öne alacağı) formatça sonda: sinyalsiz seçim önce 'a…' formatlarını verir.
const TARGET = (V2_BRAND as string) === "conveyor" ? ["seal-asmr-rising", "wait-for-the-last-one"] : ["ruyada-ucmak-ekran", "duserken-uyanmak"];
const TITLE = (V2_BRAND as string) === "conveyor" ? "Satisfying asmr videos" : "Dolunay burç yorumları";
const FILL = ["f1", "f2", "f3", "f4", "f5", "f6", "f7", "f8"].map((id, i) => rec(id, { format: `${"BCDEFGHI"[i]} f${i}`, hook: `Dolgu ${i}` }));
const TRG = TARGET.map((id, i) => rec(id, { format: `${"YZ"[i]} hedef${i}`, hook: `Hedef ${i}` }));
const ALL = [...FILL, ...TRG];
let seq = 0;
const makeRoot = (recs: V2Record[] = ALL, gundem?: unknown): string => {
  const root = join(TMP, `r${++seq}`);
  mkdirSync(root, { recursive: true });
  writeFileSync(join(root, "queue.json"), JSON.stringify({ surum: 1, kayitlar: recs }));
  if (gundem !== undefined) writeFileSync(join(root, "gundem.json"), typeof gundem === "string" ? gundem : JSON.stringify(gundem));
  return root;
};
const ENV = { V2_QUEUE: "1" };
const day = (i: number) => V2_START_DAY + i;
const pickOf = (root: string, d: number, platform: V2Platform = "instagram", gundem?: GundemFile | null) =>
  v2Pick(platform, d, { env: ENV, root, healthy: () => true, ...(gundem !== undefined ? { gundem } : {}) });
const sig = (p: ReturnType<typeof v2Pick>) => (p ? JSON.stringify([p.id, p.role, p.neden, p.format]) : "null");
const match = (video: string[], over: Partial<GundemMatch> = {}): GundemMatch => ({ konu: "satisfying", kaynak: "google_trends", tarih: "2026-12-30", guven: "dusuk", etki: 0.05, video, kanca: [], ...over });
/** `d`. gün için sabit kayıt: gün başlamadan 10 saat önce yazılmış, 8 saat önce toplanmış. */
const pin = (d: number, matches: GundemMatch[], over: Record<string, number> = {}) => {
  const start = Date.parse(dateOfDay(day(d))) / 1000;
  return { yazildi: start - 10 * 3600, toplama: start - 10 * 3600, eslesmeler: matches, ...over };
};
const file = (sabit: Record<string, unknown>, extra: Record<string, unknown> = {}) => ({ surum: 1, stamp: 0, sabit, ...extra }) as unknown as GundemFile;
const dk = (d: number) => dateOfDay(day(d));

// ─── 1) Doğrulama birimleri ─────────────────────────────────────────────────
ok("cleanMatch: etki güven tavanına kırpılır, bozuk/eksik/eşik altı eşleşme atılır", () => {
  assert.equal(cleanMatch(match(["a"], { etki: 0.9 }))!.etki, 0.05);
  assert.equal(cleanMatch(match(["a"], { guven: "yuksek", etki: 0.9 }))!.etki, 0.15);
  for (const bad of [null, 5, "x", {}, match([]), match(["a"], { etki: 0.01 }), match(["a"], { kaynak: "signals" }), match(["a"], { tarih: "dün" }), match(["a"], { guven: "?" as never }), { ...match(["a"]), video: "a" }, { ...match(["a"]), etki: NaN }])
    assert.equal(cleanMatch(bad), null, JSON.stringify(bad));
});
ok("pinnedMatches: sonradan yazılan, bayat, tutarsız, bozuk kayıt yok sayılır; sıra etkiye göre", () => {
  const d = 3, start = Date.parse(dk(d)) / 1000;
  const g = (p: unknown) => file({ [dk(d)]: p });
  const m2 = match(["b"], { konu: "z", guven: "yuksek", etki: 0.12 });
  assert.deepEqual(pinnedMatches(g(pin(d, [match(["a"]), m2])), dk(d)).map((m) => m.video[0]), ["b", "a"]);
  assert.deepEqual(pinnedMatches(g(pin(d, [match(["a"])], { yazildi: start })), dk(d)), [], "gün başlarken yazılan geçersiz");
  assert.deepEqual(pinnedMatches(g(pin(d, [match(["a"])], { yazildi: start + 5 })), dk(d)), [], "gün içinde yazılan geçersiz");
  assert.deepEqual(pinnedMatches(g(pin(d, [match(["a"])], { toplama: start - 49 * 3600, yazildi: start - 3600 })), dk(d)), [], "48 saatten eski toplama");
  assert.equal(pinnedMatches(g(pin(d, [match(["a"])], { toplama: start - 47 * 3600, yazildi: start - 3600 })), dk(d)).length, 1);
  assert.deepEqual(pinnedMatches(g(pin(d, [match(["a"])], { toplama: start - 100, yazildi: start - 3600 })), dk(d)), [], "toplama yazımdan sonra olamaz");
  for (const bad of [null, 5, "x", [], {}, { yazildi: "x", toplama: 1, eslesmeler: [] }, { ...pin(d, []), eslesmeler: "x" }, { ...pin(d, [null, 7, match([])] as never) }]) assert.deepEqual(pinnedMatches(g(bad), dk(d)), []);
  assert.deepEqual(pinnedMatches(null, dk(d)), []);
  assert.deepEqual(pinnedMatches({ surum: 1, sabit: null } as never, dk(d)), []);
  assert.deepEqual(pinnedMatches(g(pin(d, [match(["a"])])), dk(d + 1)), [], "başka günün kaydı");
});
ok("gundemGate: üst üste yok; kayan 7 günde en çok 2; eski gündem seçimi haftadan düşer", () => {
  assert.equal(gundemGate([], 5).open, true);
  assert.equal(gundemGate([{ day: 4, gundem: {} }], 5).open, false);
  assert.equal(gundemGate([{ day: 1, gundem: {} }, { day: 3, gundem: {} }, { day: 4 }], 5).open, false);
  assert.equal(GUNDEM_WEEKLY_QUOTA, 2);
  assert.equal(gundemGate([{ day: 1, gundem: {} }, { day: 3, gundem: {} }, { day: 4 }], 8).open, true, "gün 1 yedi günlük pencereden çıktı");
  assert.equal(gundemGate([{ day: 1, gundem: {} }, { day: 4 }], 5).open, true);
});

// ─── 2) Taban: sinyal yok / bozuk / bayat / kapı kapalı → sinyalsizle BİREBİR ────
const baseRoot = makeRoot();
const baseline = (platform: V2Platform = "instagram") => Array.from({ length: 12 }, (_, i) => sig(pickOf(baseRoot, day(i), platform, null)));
ok("gundem.json yok ya da null: seçim sinyalsiz seçimle birebir (12 gün, üç platform)", () => {
  for (const p of ["instagram", "tiktok", "youtube"] as const) {
    assert.ok(baseline(p).some((s) => s !== "null"));
    assert.deepEqual(Array.from({ length: 12 }, (_, i) => sig(pickOf(makeRoot(), day(i), p))), baseline(p));
  }
});
ok("bozuk/biçimsiz/bayat/geleceğe yazılmış gundem.json: seçim sinyalsizle birebir", () => {
  const stale = (d: number) => pin(d, [match(TARGET)], { toplama: Date.parse(dk(d)) / 1000 - 72 * 3600, yazildi: Date.parse(dk(d)) / 1000 - 3600 });
  const late = (d: number) => pin(d, [match(TARGET)], { yazildi: Date.parse(dk(d)) / 1000 + 60 });
  const cases: unknown[] = ["{bozuk", "[]", "null", '{"surum":2,"sabit":{}}', '{"surum":1,"sabit":[]}', '{"surum":1}',
    file(Object.fromEntries(Array.from({ length: 12 }, (_, i) => [dk(i), stale(i)]))), file(Object.fromEntries(Array.from({ length: 12 }, (_, i) => [dk(i), late(i)]))),
    file(Object.fromEntries(Array.from({ length: 12 }, (_, i) => [dk(i), { yazildi: "x" }])))];
  for (const c of cases) assert.deepEqual(Array.from({ length: 12 }, (_, i) => sig(pickOf(makeRoot(ALL, c), day(i)))), baseline(), JSON.stringify(c).slice(0, 60));
});
ok("kapı kapalıyken (V2_QUEUE yok / 29 Aralık öncesi) gündem dosyası olsa da v2Pick null", () => {
  const root = makeRoot(ALL, file({ [dk(0)]: pin(0, [match(TARGET)]) }));
  assert.equal(v2Pick("instagram", day(0), { env: {}, root, healthy: () => true }), null);
  assert.equal(v2Pick("instagram", day(0), { env: { V2_QUEUE: "0" }, root, healthy: () => true }), null);
  assert.equal(v2Pick("instagram", day(-1), { env: ENV, root, healthy: () => true }), null);
});

// ─── 3) Etki: uygun videoyu öne alır, nedeni ve kaynağı yazar ───────────────
ok("sabit gündem kaydı uygun videoyu ilk seçime getirir; neden, kaynak, tarih, güven kayda yazılır", () => {
  const root = makeRoot(ALL, file({ [dk(0)]: pin(0, [match(TARGET)]) }));
  const p0 = pickOf(root, day(0), "instagram", null)!, p = pickOf(root, day(0))!;
  assert.ok(!TARGET.includes(p0.id), "sinyalsiz seçim hedef değil: " + p0.id);
  assert.equal(p.id, [...TARGET].sort()[0], "hedefler arasında kimliğe göre ilk");
  assert.deepEqual(p.gundem, { konu: "satisfying", kaynak: "google_trends", tarih: "2026-12-30", guven: "dusuk" });
  for (const s of ["satisfying", "google_trends", "2026-12-30", "güven dusuk"]) assert.ok(p.neden.includes(s), s);
  assert.deepEqual((v2Props(p).v2 as { gundem?: unknown }).gundem, p.gundem);
  assert.equal((v2Props(p0).v2 as { gundem?: unknown }).gundem, undefined);
});
ok("30 gün kuralı ve onay bozulmaz: kullanılmış / onaysız / hook'u yeni kullanılmış video gündemle gelmez", () => {
  const g = (d: number) => file({ [dk(d)]: pin(d, [match([TARGET[0]])]) });
  // hedef 1. günde seçildi → 2. gün gündem hedef 0'ı yine isteyemez (cooldown)
  const r1 = makeRoot(ALL, file({ [dk(0)]: pin(0, [match([TARGET[0]])]), [dk(2)]: pin(2, [match([TARGET[0]])]) }));
  assert.equal(pickOf(r1, day(0))!.id, TARGET[0]);
  assert.ok(pickOf(r1, day(2))!.id !== TARGET[0]);
  assert.equal(pickOf(r1, day(2))!.gundem, undefined);
  // onaysız hedef
  const r2 = makeRoot(ALL.map((r) => (r.id === TARGET[0] ? { ...r, approved: false } : r)), g(0));
  assert.deepEqual(sig(pickOf(r2, day(0))), sig(pickOf(r2, day(0), "instagram", null)));
  // hook'u son 30 günde kullanılmış hedef: aynı hook'lu iki kayıt
  const r3 = makeRoot([...FILL, rec(TARGET[0], { format: "Y h", hook: "Ortak hook" }), rec("kopya", { format: "Z h", hook: "ortak hook" })], file({ [dk(0)]: pin(0, [match([TARGET[0]])]), [dk(1)]: pin(1, [match(["kopya"])]) }));
  assert.equal(pickOf(r3, day(0))!.id, TARGET[0]);
  assert.ok(pickOf(r3, day(1))!.id !== "kopya");
});
ok("dil dengesi korunur: yalnız taban seçimle AYNI dilden video öne alınır", () => {
  const recs = [...FILL, rec(TARGET[0], { format: "Y h", lang: "tr" }), rec(TARGET[1], { format: "Z h", lang: "en" })];
  const root = makeRoot(recs, file({ [dk(0)]: pin(0, [match([TARGET[0]])]) }));
  const p0 = pickOf(root, day(0), "instagram", null)!;
  assert.equal(p0.lang, "en");
  assert.deepEqual(sig(pickOf(root, day(0))), sig(p0), "tr hedef, en seçimin önüne geçemez");
  const root2 = makeRoot(recs, file({ [dk(0)]: pin(0, [match([TARGET[0], TARGET[1]])]) }));
  assert.equal(pickOf(root2, day(0))!.id, TARGET[1]);
});
ok("kota: üst üste iki gündem seçimi yok; kayan 7 günde en çok 2 (platform başına, 12 günlük deneme)", () => {
  // gündemin iki hedefi de her gün istenir; kota olmasa her gün hedef gelirdi
  const sabit = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [dk(i), pin(i, [match(TARGET)])]));
  const root = makeRoot(ALL, file(sabit));
  const used: { d: number; gundem: boolean }[] = [];
  for (let i = 0; i < 12; i++) { const p = pickOf(root, day(i)); if (p) used.push({ d: i, gundem: !!p.gundem }); }
  assert.ok(used.some((u) => u.gundem), "gündem hiç uygulanmadı");
  for (let i = 1; i < used.length; i++) assert.ok(!(used[i].gundem && used[i - 1].gundem), `gün ${used[i].d}: üst üste gündem`);
  for (const u of used) assert.ok(used.filter((x) => x.gundem && x.d <= u.d && u.d - x.d < 7).length <= 2, `gün ${u.d}: 7 günde 2'den fazla`);
  const bloklu = pickOf(root, day(1));
  assert.ok(bloklu === null || bloklu.gundem === undefined);
});
ok("platform başına AYRI kota ve geçmiş: tiktok/youtube gündemi birbirinin hakkını yemez", () => {
  const root = makeRoot(ALL, file({ [dk(0)]: pin(0, [match(TARGET)]), [dk(1)]: pin(1, [match(TARGET)]) }));
  const ig = [pickOf(root, day(0), "instagram"), pickOf(root, day(1), "instagram")];
  const yt = [pickOf(root, day(0), "youtube"), pickOf(root, day(1), "youtube")];
  assert.ok(ig[0]!.gundem && !ig[1]!.gundem && yt[0]!.gundem && !yt[1]!.gundem);
});

// ─── 4) Durumsuz yeniden oynatma ────────────────────────────────────────────
ok("yeniden oynatma: aynı (platform, gün) aynı seçim; canlı sinyal, stamp ve YENİ sabit kayıtlar geçmiş günleri değiştirmez", () => {
  const sabit: Record<string, unknown> = Object.fromEntries([0, 2, 5].map((i) => [dk(i), pin(i, [match(TARGET)])]));
  const root = makeRoot(ALL, file(sabit, { stamp: 111, kayitlar: [{ konu: "x" }] }));
  const before = Array.from({ length: 8 }, (_, i) => sig(pickOf(root, day(i))));
  assert.deepEqual(Array.from({ length: 8 }, (_, i) => sig(pickOf(root, day(i)))), before, "ikinci çağrı");
  assert.ok(before.some((s) => s.includes("gündem")), "gündem etkisi gerçekten var");
  // günlük analiz işi yeni gün için kayıt ekledi, canlı sinyali ve damgayı değiştirdi
  const g2 = file({ ...sabit, [dk(9)]: pin(9, [match(TARGET)]) }, { stamp: 999999, kayitlar: [{ konu: "baska" }], durum: { google_trends_TR: "bozuk" } });
  writeFileSync(join(root, "gundem.json"), JSON.stringify(g2));
  assert.deepEqual(Array.from({ length: 8 }, (_, i) => sig(pickOf(root, day(i)))), before, "geçmiş günler değişmedi");
  // gün içinde SONRADAN yazılan kayıt (yazildi >= gün başı) o günün seçimini değiştirmez
  const gec = file({ ...sabit, [dk(1)]: pin(1, [match(TARGET)], { yazildi: Date.parse(dk(1)) / 1000 + 3600, toplama: Date.parse(dk(1)) / 1000 + 3600 }) });
  writeFileSync(join(root, "gundem.json"), JSON.stringify(gec));
  assert.deepEqual(Array.from({ length: 8 }, (_, i) => sig(pickOf(root, day(i)))), before, "geç yazılan sabit kayıt yok sayıldı");
  // sabit kayıt silinirse (yanlış müdahale) seçim sinyalsize döner: bozulma değil, güvenli düşüş
  delete sabit[dk(0)];
  writeFileSync(join(root, "gundem.json"), JSON.stringify(file(sabit)));
  assert.equal(sig(pickOf(root, day(0))), sig(pickOf(root, day(0), "instagram", null)));
});

// ─── 5) gundem-v2.py (ağ yok: fixture XML) ──────────────────────────────────
const PY = join(process.cwd(), "scripts", "gundem-v2.py");
const py = (args: string[]) => spawnSync("python3", [PY, ...args], { encoding: "utf8" });
const rss = (items: string[], pub = "Tue, 05 Jan 2027 06:00:00 +0000") => `<?xml version="1.0"?><rss xmlns:ht="https://trends.google.com/trending/rss" version="2.0"><channel>${items.map((t) => `<item><title>${t}</title><pubDate>${pub}</pubDate></item>`).join("")}</channel></rss>`;
ok("gundem-v2.py: eşleşen konudan YARININ sabit kaydını bir kez yazar; dışlanan/alakasız konu eşleşmez; ikinci koşu üzerine yazmaz", () => {
  const out = join(TMP, "g1", "gundem.json"), tr = join(TMP, "tr1.xml"), tr2 = join(TMP, "tr2.xml");
  writeFileSync(tr, rss([TITLE, `Deprem ${TITLE}`, "Hava durumu"]));
  const r = py(["--cikti", out, "--simdi", "2027-01-05T07:23:00Z", "--girdi", `TR=${tr}`]);
  assert.equal(r.status, 0, r.stderr);
  const g = JSON.parse(readFileSync(out, "utf8"));
  assert.deepEqual(Object.keys(g.sabit), ["2027-01-06"]);
  const m = g.sabit["2027-01-06"].eslesmeler;
  assert.equal(m.length, 1, "dışlanan ve alakasız konu eşleşmedi");
  assert.deepEqual(m[0].video.slice(0, 2).sort(), m[0].video.slice(0, 2).sort());
  assert.ok(JSON.stringify(g.sabit).indexOf(TITLE.toLowerCase()) < 0, "üçüncü taraf başlık sabit kayda girmez");
  assert.equal(g.durum.google_trends_US, "erisilemedi");
  // Sabit kayıt TS tarafında geçerli ve etkili: gün başlamadan yazılmış
  assert.equal(pinnedMatches(loadGundem(join(TMP, "g1")), "2027-01-06").length, 1);
  // ikinci koşu: farklı veri, aynı gün için kayıt DEĞİŞMEZ; yeni gün eklenir
  writeFileSync(tr2, rss(["Hava durumu"]));
  assert.equal(py(["--cikti", out, "--simdi", "2027-01-05T09:00:00Z", "--girdi", `TR=${tr2}`]).status, 0);
  const g2 = JSON.parse(readFileSync(out, "utf8"));
  assert.deepEqual(g2.sabit["2027-01-06"], g.sabit["2027-01-06"]);
  assert.equal(g2.stamp, Date.parse("2027-01-05T09:00:00Z") / 1000);
});
ok("gundem-v2.py: ağ/XML hatası işi düşürmez (çıkış 0) ve mevcut dosyayı değiştirmez; bozuk dosya sabit kayıtları silmez/uydurmaz", () => {
  const out = join(TMP, "g2", "gundem.json"), tr = join(TMP, "tr3.xml"), bozuk = join(TMP, "bozuk.xml"), dtd = join(TMP, "dtd.xml");
  writeFileSync(tr, rss([TITLE]));
  py(["--cikti", out, "--simdi", "2027-01-05T07:23:00Z", "--girdi", `TR=${tr}`]);
  const once = readFileSync(out, "utf8");
  writeFileSync(bozuk, "<rss><item>");
  writeFileSync(dtd, '<!DOCTYPE a [<!ENTITY b "c">]><rss/>');
  for (const girdi of [["TR=/yok/yok.xml"], [`TR=${bozuk}`, `US=${dtd}`]]) {
    const r = py(["--cikti", out, "--simdi", "2027-01-06T07:23:00Z", "--girdi", ...girdi]);
    assert.equal(r.status, 0, r.stderr);
    assert.equal(readFileSync(out, "utf8"), once, "dosya değişmedi");
  }
  const r = py(["--cikti", join(TMP, "g3", "gundem.json"), "--simdi", "2027-01-06T07:23:00Z", "--girdi", "TR=/yok.xml"]);
  assert.equal(r.status, 0);
  assert.equal(py(["--cikti", join("/proc", "olmaz", "gundem.json"), "--simdi", "2027-01-06T07:23:00Z", "--girdi", `TR=${tr}`]).status, 0, "yazılamayan yol da işi düşürmez");
});
ok("uçtan uca: gundem-v2.py'nin yazdığı sabit kayıt ertesi gün (ilk V2 günü) v2Pick'te hedef videoyu öne alır; analiz işi tekrar koşsa da seçim aynı", () => {
  const root = makeRoot();
  const eski = "Mon, 28 Dec 2026 06:00:00 +0000";
  writeFileSync(join(TMP, "tr4.xml"), rss([TITLE], eski));
  py(["--cikti", join(root, "gundem.json"), "--simdi", "2026-12-28T07:23:00Z", "--girdi", `TR=${join(TMP, "tr4.xml")}`]);
  const d = V2_START_DAY;
  const p = v2Pick("instagram", d, { env: ENV, root, healthy: () => true })!;
  const taban = v2Pick("instagram", d, { env: ENV, root, healthy: () => true, gundem: null })!;
  assert.ok(taban.id !== p.id && !taban.gundem, "taban " + taban.id + " / gündemli " + p.id);
  assert.ok(TARGET.includes(p.id) && p.gundem && p.neden.includes("google_trends"));
  // analiz işi aynı gün bir kez daha koştu (canlı sinyal değişti, yeni gün kaydı eklendi): seçim aynı kalır
  writeFileSync(join(TMP, "tr5.xml"), rss(["Hava durumu"], eski));
  py(["--cikti", join(root, "gundem.json"), "--simdi", "2026-12-29T07:23:00Z", "--girdi", `TR=${join(TMP, "tr5.xml")}`]);
  assert.equal(sig(v2Pick("instagram", d, { env: ENV, root, healthy: () => true })), sig(p));
});

console.log(`\n🔒 verify:v2-trend — ${n} test geçti.`);
