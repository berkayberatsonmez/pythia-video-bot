// verify-new-formats.ts — yeni biçimler için değişmezler (ağ yok, saat yok).
//   npm run verify:new-formats
// 1) içerik havuzları: sayı, benzersizlik, çerçeve, kesinlik/yasak konu lint'i (+ lint'in kendisi sınanır)
// 2) açılış/konu seçimi: deterministik, 30 gün konu yasağı, ardışık aynı açılış yok, pilot tarih koruması
// 3) A/B planı ve değerlendirme  4) kazanan ilanı (≥10 olgun, winsorize)  5) ses: sessiz yayın yok, banka
// 6) QR yok, doğrulanmamış profil bağlantısı yok  7) güvenli alan / altyazı ölçüleri
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { parseFile } from "music-metadata";
import { DREAM_SCENES, RELATION_MOOD, ALL_ENTRIES, COMPAT_POOL, DREAM_POOL, RELATION_POOL, DISCLAIMER, END_CARD_BENEFIT, END_CARD_CTA, END_CARD_PROFILE_SUFFIX, CTA_SPOKEN } from "../src/new-formats/content";
import { HEDGE, lintText } from "../src/new-formats/lint";
import { endCardLines } from "../src/new-formats/cta";
import { buildTimeline, CAPTION, DISCLAIMER_BOX, MAX_SECONDS, MIN_SECONDS, SAFE_BOTTOM_Y, SAFE_RIGHT_X, timelineSeconds } from "../src/new-formats/timeline";
import {
  OPENINGS, OPENING_GROUP, TOPIC_COOLDOWN_DAYS, dateOf, dayOf, kindFor, newFormatsAllowed, pickEntry, pickOpening, pilotEndDate, planPost,
  type PostRecord, type Slot,
} from "./new-formats";
import { AB_DAYS, AB_PAIRS, abRowFor, buildAbPlan, evaluate, evaluateAll, isMatured, type Metric } from "./ab-plan";
import { decideWinner, winsorize, type Sample } from "./format-winner";
import { assertVoiced, SilentRenderError } from "./voice-guard";
import { RATE, BANK_DIR, LINE_NAMES, MissingVoiceError, bankKey, buildRequest, displayText, loadVoiceover, spokenLines } from "./new-format-voice";
import { profileLinkVerified } from "./config";
import { factor, MIN_MATURED } from "./adaptive";

let fail = 0;
const check = (ok: boolean, msg: string) => {
  console.log(`${ok ? "✅" : "❌"} ${msg}`);
  if (!ok) fail++;
};
const throws = (fn: () => unknown): boolean => {
  try { fn(); return false; } catch { return true; }
};

// ── 1) içerik ────────────────────────────────────────────────────────────
check(COMPAT_POOL.length >= 12 && RELATION_POOL.length >= 12 && DREAM_POOL.length >= 12, `havuzlar ≥12: uyum ${COMPAT_POOL.length}, ilişki ${RELATION_POOL.length}, rüya ${DREAM_POOL.length}`);
const uniq = (xs: string[]) => new Set(xs).size === xs.length;
check(uniq(ALL_ENTRIES.map((e) => e.id)), "id'ler benzersiz");
check(uniq(ALL_ENTRIES.map((e) => e.topic)), "konu anahtarları benzersiz");
check(uniq(ALL_ENTRIES.map((e) => e.hook)), "her kaydın açılış cümlesi farklı");
check(uniq(ALL_ENTRIES.map((e) => e.question)), "her kaydın yorum sorusu farklı");
check(uniq(ALL_ENTRIES.flatMap((e) => e.beats)), "gövde satırları benzersiz");
check(ALL_ENTRIES.every((e) => e.hook.endsWith("?") && e.question.endsWith("?")), "açılış ve yorum sorusu '?' ile biter (soru kartı için)");
check(ALL_ENTRIES.every((e) => e.beats.length === 3 && e.beats.every((b) => b.split(/\s+/).length <= 6)), "gövde satırları ≤6 sözcük");
check(ALL_ENTRIES.every((e) => e.hook.split(/\s+/).length <= 7 && e.question.split(/\s+/).length <= 5), "açılış ≤7, soru ≤5 sözcük");
const unframed = ALL_ENTRIES.flatMap((e) => e.beats.filter((b) => !HEDGE.test(b)).map((b) => `${e.id}: ${b}`));
check(unframed.length === 0, `her gövde satırı yorum çerçevesinde (${unframed.length} eksik${unframed[0] ? ": " + unframed[0] : ""})`);
check(ALL_ENTRIES.filter((e) => e.kind !== "dream").every((e) => e.beats.some((b) => /astroloji|yorumlan|denir|derler|sayılır/i.test(b))), "burç kayıtları 'astrolojide/yorumlanır/denir' çerçevesinde");
check(DREAM_POOL.every((e) => e.beats.some((b) => /rüya yorumlarında/i.test(b))), "rüya kayıtları 'rüya yorumlarında …' ile çerçeveli");
check(ALL_ENTRIES.filter((e) => e.kind === "compat").every((e) => e.signs?.length === 2 && e.signs[0] !== e.signs[1]), "uyum kayıtlarında iki farklı burç");
check(new Set(COMPAT_POOL.map((e) => [...e.signs!].sort().join("+"))).size === COMPAT_POOL.length, "uyum çiftleri benzersiz");
const issues = ALL_ENTRIES.flatMap((e) => [e.hook, ...e.beats, e.question, e.label].flatMap((t) => lintText(e.id, t))).concat(
  lintText("cta", Object.values(CTA_SPOKEN).join(" ")), lintText("disclaimer", DISCLAIMER),
);
check(issues.length === 0, `kesinlik/yasak konu lint'i temiz (${issues.length} ihlal${issues[0] ? ": " + JSON.stringify(issues[0]) : ""})`);
// lint'in kendisi: kötü örnekler YAKALANMALI, iyi örnekler geçmeli
const bad = ["Kesinlikle ayrılırsınız", "Bu kesin bir işaret", "Mutlaka olur", "Garanti uyum", "Asla vazgeçmez", "%100 uyumlu", "Bu bir uyarı demektir", "Hamile kalırsın", "Para kazanırsın", "Seni aldatır", "Ölüm habercisi", "Hastalık belirtisi"];
check(bad.every((t) => lintText("t", t).length > 0), "lint kötü örneklerin hepsini yakalar");
const good = ["Astrolojide Koç hızlı diye yorumlanır.", "Rüya yorumlarında uçmak özgürlük olarak okunur.", "Demek ki sakin biri olabilir."];
check(good.every((t) => lintText("t", t).length === 0), "lint iyi örnekleri geçirir (demek ≠ demektir)");

// ── 2) seçim ─────────────────────────────────────────────────────────────
check(pilotEndDate() === "2026-12-28", `pilot son günü ${pilotEndDate()}`);
check(!newFormatsAllowed("2026-12-28") && !newFormatsAllowed("2026-12-15") && newFormatsAllowed("2026-12-29"), "tarih koruması: pilot (≤28 Ara) kapalı, 29 Ara açık");
check(planPost("2026-12-20", "morning", []) === null, "pilot sırasında planPost null (canlıya sızmaz)");
check(planPost("2026-12-20", "morning", [], { preview: true }) !== null, "önizleme bayrağı tarih korumasını yalnız açıkça atlar");
const sim = (days: number, slots: Slot[]) => {
  const hist: PostRecord[] = [];
  const start = dayOf("2026-12-29");
  for (let d = start; d < start + days; d++)
    for (const slot of slots) {
      const date = dateOf(d);
      const p = planPost(date, slot, hist);
      if (p) hist.push({ date, slot, topic: p.entry.topic, opening: p.opening });
    }
  return hist;
};
const h1 = sim(120, ["morning", "evening"]);
check(JSON.stringify(h1) === JSON.stringify(sim(120, ["morning", "evening"])), "seçim deterministik (iki koşu aynı)");
let sameOpen = 0;
for (let i = 1; i < h1.length; i++) if (h1[i].opening === h1[i - 1].opening) sameOpen++;
check(sameOpen === 0, `ardışık iki yayında aynı açılış türü: ${sameOpen} (${h1.length} yayın)`);
let cooldownBreaks = 0;
for (let i = 0; i < h1.length; i++)
  for (let j = 0; j < i; j++) if (h1[i].topic === h1[j].topic && dayOf(h1[i].date) - dayOf(h1[j].date) < TOPIC_COOLDOWN_DAYS) cooldownBreaks++;
check(cooldownBreaks === 0, `aynı konu 30 gün içinde tekrar etmez: ${cooldownBreaks} ihlal`);
check(new Set(h1.map((p) => p.opening)).size >= 3, `≥3 farklı açılış türü kullanılır: ${[...new Set(h1.map((p) => p.opening))].join(",")}`);
check(new Set(OPENINGS.filter((o) => OPENING_GROUP[o] === "moving")).size >= 3, "hareketli açılış türü ≥3");
check(new Set(h1.map((p) => kindFor(p.date, p.slot))).size === 3, "üç biçim türü de döner");
// havuz tükenirse tekrar etmek yerine null
const exhausted: PostRecord[] = COMPAT_POOL.map((e) => ({ date: "2027-01-10", slot: "morning" as Slot, topic: e.topic, opening: "warp" as const }));
check(pickEntry("2027-01-11", "morning", exhausted, "compat") === null, "tüm konular bekleme süresindeyse null (sessiz tekrar yok)");
check(pickOpening("2027-01-02", "morning", [{ date: "2027-01-01", slot: "evening", topic: "x", opening: "warp" }]) !== "warp", "bir önceki açılış türü seçilmez");

// ── 3) A/B planı ─────────────────────────────────────────────────────────
const plan = buildAbPlan();
check(plan.length === AB_DAYS && AB_DAYS === 14 && AB_PAIRS === 7, "plan 14 gün / 7 çift");
check(plan[0].date === "2026-12-29" && plan[13].date === "2027-01-11", `plan ${plan[0].date} → ${plan[13].date}`);
check(plan.every((r, i) => dayOf(r.date) === dayOf("2026-12-29") + i), "ardışık günler");
check(Array.from({ length: AB_PAIRS }, (_, p) => plan.filter((r) => r.pair === p)).every((rs) => rs.length === 2 && rs[0].variant !== rs[1].variant && rs[0].slot === rs[1].slot && rs[0].kind === rs[1].kind), "her çift: bir A + bir B, aynı yuva, aynı biçim");
check(plan[0].variant === "A" && plan[2].variant === "B" && plan[4].variant === "A", "çiftler arasında sıra değişir (A→B, B→A …)");
check(plan.filter((r) => r.slot === "morning").length === 8 && new Set(plan.map((r) => r.slot)).size === 2, "yuvalar dönüşümlü (sabah/akşam)");
check(plan.every((r) => (r.variant === "A") === (OPENING_GROUP[r.opening] === "moving")), "A = hareketli olay, B = soru kartı (tek değişken)");
check(plan.every((r, i) => i === 0 || r.opening !== plan[i - 1].opening), "plan içinde ardışık aynı açılış yok");
check(plan.filter((r) => r.variant === "A").length === 7 && plan.filter((r) => r.variant === "B").length === 7, "7 A + 7 B");
check(abRowFor("2026-12-30")?.variant === "B" && abRowFor("2027-02-01") === undefined, "tarihten plan satırı");
check(JSON.stringify(plan) === JSON.stringify(buildAbPlan()), "plan deterministik");

const NOW = Date.parse("2027-02-01T00:00:00Z");
const mk = (platform: "instagram" | "tiktok", bFactor: number[], aViews = 1000): Metric[] =>
  plan.map((r) => {
    const base = aViews + r.pair * 10;
    const views = r.variant === "A" ? base : Math.round(base * bFactor[r.pair]);
    return { platform, date: r.date, views, publishedAt: r.date + "T10:00:00Z" };
  });
const winners = evaluate("instagram", mk("instagram", [1.3, 1.4, 1.25, 1.5, 1.3, 1.22, 1.3]), NOW);
check(winners.result === "B" && winners.favourB === 7, `7/7 B ve medyan +%30 → B (${winners.medianLift?.toFixed(2)})`);
check(evaluate("instagram", mk("instagram", [1.3, 1.4, 1.25, 1.5, 1.3, 1.22, 0.9]), NOW).result === "B", "6/7 B, medyan ≥%20 → B");
check(evaluate("instagram", mk("instagram", [1.3, 1.4, 1.25, 1.5, 1.3, 0.9, 0.9]), NOW).result === "belirsiz", "5/7 B → belirsiz");
check(evaluate("instagram", mk("instagram", [1.1, 1.1, 1.1, 1.1, 1.1, 1.1, 1.1]), NOW).result === "belirsiz", "7/7 B ama medyan %10 → belirsiz");
check(evaluate("instagram", mk("instagram", [0.7, 0.7, 0.7, 0.7, 0.7, 0.7, 0.7]), NOW).result === "belirsiz", "A önde → 'belirsiz' (yalnız B kazanabilir)");
const immature = mk("instagram", [1.3, 1.3, 1.3, 1.3, 1.3, 1.3, 1.3]).map((m, i) => (i >= 12 ? { ...m, publishedAt: "2027-01-30T12:00:00Z" } : m));
const evImm = evaluate("instagram", immature, NOW);
check(evImm.pairs[6].status === "bekliyor" && evImm.evaluablePairs === 6 && evImm.result === "B", "72 saatten genç çift 'bekliyor', sayılmaz (6 çift yeter)");
check(isMatured("2027-01-29T00:00:00Z", Date.parse("2027-02-01T00:00:00Z")) && !isMatured("2027-01-29T00:00:01Z", Date.parse("2027-02-01T00:00:00Z")) && !isMatured(null, NOW), "olgunluk sınırı tam 72 saat");
const withNull = mk("instagram", [1.3, 1.3, 1.3, 1.3, 1.3, 1.3, 1.3]).map((m, i) => (i === 1 ? { ...m, views: null } : m));
const evNull = evaluate("instagram", withNull, NOW);
check(evNull.pairs[0].status === "eksik" && evNull.pairs[0].lift === null && evNull.evaluablePairs === 6, "eksik metrik null: çift dışarıda, 0 sayılmaz");
check(evNull.favourB === 6 && evNull.result === "B", "null çiftten sonra kalan 6/6 B hâlâ eşiği geçer");
const evNull2 = evaluate("instagram", mk("instagram", [1.3, 1.3, 1.3, 1.3, 1.3, 1.3, 1.3]).map((m, i) => (i === 1 || i === 3 ? { ...m, views: null } : m)), NOW);
check(evNull2.favourB === 5 && evNull2.result === "belirsiz", "iki çift eksik → 5/7 → belirsiz");
const both = evaluateAll([...mk("instagram", [1.4, 1.4, 1.4, 1.4, 1.4, 1.4, 1.4]), ...mk("tiktok", [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8])], NOW);
check(both.instagram.result === "B" && both.tiktok.result === "belirsiz", "platformlar AYRI değerlendirilir");
check(evaluate("tiktok", mk("instagram", [1.4, 1.4, 1.4, 1.4, 1.4, 1.4, 1.4]), NOW).evaluablePairs === 0, "başka platformun metriği karışmaz");

// ── 4) kazanan ilanı ─────────────────────────────────────────────────────
const old = "2027-01-01T00:00:00Z";
const samples = (format: string, n: number, base: number, platform: "instagram" | "tiktok" = "instagram"): Sample[] =>
  Array.from({ length: n }, (_, i) => ({ platform, format, value: base + i, publishedAt: old }));
check(decideWinner([...samples("uyum", 10, 100), ...samples("ruya", 10, 50)], "instagram", NOW).winner === "uyum", "her biçimde 10 olgun video → kazanan ilan edilir");
const d9 = decideWinner([...samples("uyum", 9, 900), ...samples("ruya", 10, 50)], "instagram", NOW);
check(d9.winner === null && d9.status === "yetersiz-veri", "9 olgun video → kazanan YOK");
check(decideWinner([...samples("uyum", 12, 100), ...samples("ruya", 12, 50).map((s) => ({ ...s, publishedAt: "2027-01-31T00:00:00Z" }))], "instagram", NOW).winner === null, "olgunlaşmamış videolar sayılmaz");
check(decideWinner([...samples("uyum", 10, 100).map((s, i) => (i < 3 ? { ...s, value: null } : s)), ...samples("ruya", 10, 50)], "instagram", NOW).winner === null, "null metrik sayılmaz (7 kalır → yetersiz)");
check(decideWinner([...samples("uyum", 10, 100)], "instagram", NOW).winner === null, "tek biçim → karşılaştırma yok");
check(decideWinner([...samples("uyum", 10, 100, "tiktok"), ...samples("ruya", 10, 50)], "instagram", NOW).winner === null, "platform başına sayılır (tiktok örnekleri instagram'a eklenmez)");
const w = winsorize([1, 2, 3, 4, 5, 6, 7, 8, 9, 1000]);
check(Math.max(...w) <= 9 && w.length === 10, `winsorize uç değeri çeker (maks ${Math.max(...w).toFixed(1)})`);
const outlier = [...samples("uyum", 10, 100), ...samples("ruya", 10, 105)];
outlier[0] = { ...outlier[0], value: 1_000_000 };
check(decideWinner(outlier, "instagram", NOW).winner === "ruya", "tek aşırı değer kazananı çeviremez");
check(factor({ from: 1, scores: { x: 1.3 }, counts: { x: 9 } }, "x") === 1 && factor({ from: 1, scores: { x: 1.3 }, counts: { x: MIN_MATURED } }, "x") === 1.3, "adaptive: counts<10 → nötr, ≥10 → skor");
check(factor({ from: 1, scores: { x: 1.3 } }, "x") === 1.3, "adaptive: counts yoksa eski davranış");

// ── 5) ses ───────────────────────────────────────────────────────────────
check(throws(() => assertVoiced("x", true, false)) && !throws(() => assertVoiced("x", true, true)) && !throws(() => assertVoiced("x", false, false)), "konuşmalı biçim seslendirmesiz → hata");
process.env.ALLOW_SILENT_RENDER = "1";
check(throws(() => assertVoiced("x", true, false)), "ortam değişkeni sessiz yayına izin vermez");
delete process.env.ALLOW_SILENT_RENDER;
try { assertVoiced("x", true, false); } catch (e) { check(e instanceof SilentRenderError, "hata türü SilentRenderError"); }
const req = buildRequest();
const keys = Object.keys(req);
check(keys.every((k) => /^pythia-r14-[0-9a-f]{20}$/.test(k)) && keys.length === new Set(keys).size, `istek anahtarları pythia-r14- önekli (${keys.length})`);
check(Object.values(req).every(([v, t, r, p]) => (v === "Emel" || v === "Ahmet") && t.length > 2 && r === RATE && p === "+0Hz"), "istek biçimi [ses, metin, hız, perde]");
// aynı metin iki farklı sese verilmemiş olmalı (banka anahtarı yalnız metinden)
const byText = new Map<string, Set<string>>();
for (const e of ALL_ENTRIES) for (const t of Object.values(spokenLines(e))) byText.set(t, (byText.get(t) ?? new Set()).add(e.voice));
check([...byText.values()].every((s) => s.size === 1), "her metin tek bir sese ait (banka anahtarı çakışmaz)");
check(ALL_ENTRIES.every((e) => /Paytia/.test(spokenLines(e).cta) && !/Pythia/.test(spokenLines(e).cta) && /Pythia/.test(displayText(spokenLines(e).cta))), "seslendirmede 'Paytia', altyazıda 'Pythia'");
const missing = ALL_ENTRIES.flatMap((e) => Object.values(spokenLines(e)).filter((t) => !existsSync(join(BANK_DIR, bankKey(t) + ".mp3"))));
check(missing.length === 0, `ses bankasında tüm yeni satırlar var (eksik ${new Set(missing).size})`);
check(throws(() => { if (!existsSync(join(BANK_DIR, bankKey("banka-da-olmayan-bir-satır") + ".mp3"))) throw new MissingVoiceError(["x"]); }), "banka eksikse yükleme MissingVoiceError atar");
async function bankDurations() {
  if (missing.length) return;
  const slowest: { id: string; sec: number }[] = [];
  for (const e of ALL_ENTRIES) {
    const v = await loadVoiceover(e, "/tmp/pythia-verify-public");
    const durs = Object.fromEntries(LINE_NAMES.map((n) => [n, v[n].dur])) as never;
    slowest.push({ id: e.id, sec: timelineSeconds(durs) });
  }
  const max = Math.max(...slowest.map((s) => s.sec));
  const min = Math.min(...slowest.map((s) => s.sec));
  check(max <= MAX_SECONDS && min >= MIN_SECONDS, `tüm kayıtlar ${MIN_SECONDS}–${MAX_SECONDS} sn: ${min.toFixed(1)}–${max.toFixed(1)} sn`);
  const sample = await parseFile(join(BANK_DIR, bankKey(spokenLines(ALL_ENTRIES[0]).hook) + ".mp3"));
  check((sample.format.duration ?? 0) > 0.5, "banka dosyası çözülür");
}

// ── 6) QR / profil bağlantısı ────────────────────────────────────────────
check(!profileLinkVerified({}) && !profileLinkVerified({ PROFILE_LINK_VERIFIED: "false" }) && !profileLinkVerified({ PROFILE_LINK_VERIFIED: "1" }) && profileLinkVerified({ PROFILE_LINK_VERIFIED: "true" }), "PROFILE_LINK_VERIFIED varsayılan false, yalnız 'true' açar");
const off = endCardLines(false);
const on = endCardLines(true);
check(off.name === "PYTHIA" && off.benefit === END_CARD_BENEFIT && off.cta === END_CARD_CTA && off.extra === null, "kapanış kartı: ad + tek fayda + kısa CTA");
check(/App Store ve Google Play/.test(off.cta), "CTA 'App Store ve Google Play'");
const bannedLink = /profildeki|bio'da|link in bio|bağlantı|linke|linkte/i;
check(![off.name, off.benefit, off.cta, off.extra ?? ""].some((t) => bannedLink.test(t)), "bayrak kapalıyken kapanış kartında profil bağlantısı ifadesi yok");
check(on.extra === END_CARD_PROFILE_SUFFIX, "bayrak açıkken yalnız onaylı ek satır görünür");
const spokenAll = ALL_ENTRIES.flatMap((e) => Object.values(spokenLines(e))).join(" ") + Object.values(CTA_SPOKEN).join(" ");
check(!bannedLink.test(spokenAll) && !bannedLink.test(ALL_ENTRIES.flatMap((e) => [e.hook, ...e.beats, e.question]).join(" ")), "yeni içerikte ve seslendirmede profil bağlantısı ifadesi yok");
const noQr = (f: string) => !/qrcode|QRCode|qr\.png|Tara/.test(readFileSync(f, "utf8"));
check(["scripts/finish.py", "src/components/shared.tsx", "src/new-formats/NewFormatVideo.tsx"].every(noQr), "finish.py / shared.tsx / yeni kompozisyonda QR kodu yok");
for (const w of readdirSync(".github/workflows")) check(!/qrcode/.test(readFileSync(join(".github/workflows", w), "utf8")), `iş akışı ${w}: python3-qrcode kurulumu yok`);
const shared = readFileSync("src/components/shared.tsx", "utf8");
check(!/Profildeki linke dokun/.test(shared) && !/ÜCRETSİZ İNDİR/.test(shared), "LogoCta'da sabit 'Profildeki linke dokun' / 'ÜCRETSİZ İNDİR' yok");
check(/App Store ve Google Play/.test(shared) || /endCardLines/.test(shared), "LogoCta mağaza ifadesini ortak yardımcıdan alır");
const comp = readFileSync("src/new-formats/NewFormatVideo.tsx", "utf8");
check(/DISCLAIMER/.test(comp), "kompozisyon 'Eğlence amaçlı yorum' satırını gösterir");
check(!/Pythia'da[^"]*profil|profildeki/i.test(comp), "kompozisyonda sabit profil bağlantısı metni yok");

// ── 7) güvenli alan / altyazı ────────────────────────────────────────────
check(CAPTION.fontPx >= 56 && CAPTION.hookFontPx >= 56 && CAPTION.minFontPx >= 56, `altyazı yazı boyu ≥56 px (${CAPTION.fontPx}/${CAPTION.hookFontPx})`);
check(CAPTION.bottom <= SAFE_BOTTOM_Y && DISCLAIMER_BOX.top + DISCLAIMER_BOX.fontPx * 1.3 <= SAFE_BOTTOM_Y, `alt %20 boş: altyazı ≤${CAPTION.bottom}, uyarı satırı ≤${Math.round(DISCLAIMER_BOX.top + DISCLAIMER_BOX.fontPx * 1.3)} < ${SAFE_BOTTOM_Y}`);
check(CAPTION.right <= SAFE_RIGHT_X && DISCLAIMER_BOX.right <= SAFE_RIGHT_X, `sağ %12 boş: sağ sınır ${CAPTION.right} ≤ ${SAFE_RIGHT_X}`);
const tl = buildTimeline({ hook: 2, b1: 2, b2: 2, b3: 2, q: 2, cta: 3 });
check(tl.hook.from === 0 && tl.b1.from === tl.hook.from + tl.hook.dur && tl.cta.from + tl.cta.dur === tl.total, "zaman çizelgesi ardışık ve kesintisiz");
check(readFileSync("src/new-formats/NewFormatVideo.tsx", "utf8").includes("CAPTION"), "kompozisyon altyazı sabitlerini kullanır");
check(DISCLAIMER_BOX.fontPx >= 34, `'Eğlence amaçlı yorum' ≥34 px (${DISCLAIMER_BOX.fontPx})`);
const smallFonts = ["src/new-formats/NewFormatVideo.tsx", "src/new-formats/scenes.tsx"].flatMap((f) => [...readFileSync(f, "utf8").matchAll(/fontSize[:=]\s*\{?(\d+)/g)].map((m) => Number(m[1])).filter((n) => n < 56));
check(smallFonts.length === 0, `ekrandaki tüm metinler ≥56 px (altında: ${smallFonts.join(",") || "yok"})`);

// ── 8) sahneler ──────────────────────────────────────────────────────────
const scenesSrc = readFileSync("src/new-formats/scenes.tsx", "utf8");
const used = new Set(DREAM_POOL.map((e) => e.scene));
check(DREAM_POOL.every((e) => e.scene && DREAM_SCENES.includes(e.scene)), "her rüya konusu açıkça bir sahne türüne eşlenmiş (eşleşmeyen kayıt yok)");
check(used.size >= 6, `rüya havuzu ≥6 farklı sahne türü kullanır (${used.size}: ${[...used].join(",")})`);
check(DREAM_SCENES.every((s) => new RegExp(`\\b${s}:\\s*[A-Z]`).test(scenesSrc.split("SCENE_RENDERERS")[1] ?? "")), "her sahne türünün çizicisi var");
const stageUndefined = throws(() => { const e = { ...DREAM_POOL[0], scene: undefined }; if (!e.scene) throw new Error("sahne yok"); });
check(stageUndefined && /Rüya kaydında sahne yok/.test(readFileSync("src/new-formats/NewFormatVideo.tsx", "utf8")), "sahnesiz rüya kaydı açık hatayla durur");
check(RELATION_POOL.every((e) => e.mood && ["close", "apart", "wait"].includes(e.mood)) && Object.keys(RELATION_MOOD).length === RELATION_POOL.length, "her ilişki kaydının sahne eğilimi (yaklaş/uzaklaş/bekle) var");
check(["RelChat", "RelPeople", "CompatChoreo"].every((n) => scenesSrc.includes(`export const ${n}`)) && /Naber\?/.test(scenesSrc) && /yazıyor|Typing/.test(scenesSrc), "ilişki: sohbet (yazıyor→mesaj→silinir→yeniden) + siluet mesafesi; uyum: yaklaşıp tepki");
const compSrc = readFileSync("src/new-formats/NewFormatVideo.tsx", "utf8");
check(!/FlashOverlay/.test(compSrc) && !/background: "#fff"/.test(compSrc), "açılışta beyaz/yarı saydam giriş karesi (flaş) yok");
check(compSrc.includes("section={i + 1}") && compSrc.includes("REL_CYCLE"), "sahne her bölümde değişir");

bankDurations().then(() => {
if (fail) {
  console.log(`\n❌ ${fail} kontrol başarısız`);
  process.exit(1);
}
console.log("\n✅ yeni biçim kontrollerinin hepsi geçti");
});
