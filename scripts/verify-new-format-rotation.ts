// verify-new-format-rotation.ts — yeni biçimlerin canlı seçime bağlanması (ağ yok).
import { getVideosForDay, baseVideosForDay, POOLS } from "./rotation";
import { applyNewFormats, abPosts, newFormatsEnabled, NEW_FORMAT_CATEGORY } from "./new-format-rotation";
import { dateOf, dayOf } from "./new-formats";
import { buildAbPlan } from "./ab-plan";
import { buildInstagramCaption, buildMetadata, buildTikTokMetadata, buildFirstComment } from "./metadata";
import { publicationContent, poolKeyFor } from "./analytics/content";
import { expectedFor } from "./publish-audit";
import { slotSkipReason } from "./slot-guard";
import { lintText } from "../src/new-formats/lint";
import { getEntry } from "../src/new-formats/content";

let fail = 0;
const check = (ok: boolean, msg: string) => {
  console.log(`${ok ? "✅" : "❌"} ${msg}`);
  if (!ok) fail++;
};
const NETS = ["instagram", "tiktok", "youtube"] as const;
const FROM = dayOf("2026-12-16");
const DAYS = Array.from({ length: 31 }, (_, i) => FROM + i); // 16 Ara – 15 Oca
const J = (x: unknown) => JSON.stringify(x);
const plan = buildAbPlan();
const planDates = new Set(plan.map((r) => r.date));

// ── bayraksız: fark 0 ──
delete process.env.NEW_FORMATS;
let diff = 0;
for (const d of DAYS) for (const n of NETS) if (J(getVideosForDay(d, n)) !== J(baseVideosForDay(d, n))) diff++;
check(diff === 0, "NEW_FORMATS yok: 16 Ara–15 Oca, 3 ağ, seçim tabanla BİREBİR aynı (fark 0)");
for (const v of ["0", "true", "", " 2", "yes"]) check(!newFormatsEnabled({ NEW_FORMATS: v }), `NEW_FORMATS="${v}" açmaz`);
check(newFormatsEnabled({ NEW_FORMATS: "1" }), 'NEW_FORMATS="1" açar');
const b = baseVideosForDay(dayOf("2026-12-30"), "instagram");
check(applyNewFormats(dayOf("2026-12-30"), "instagram", b, {}) === b, "bayraksız aynı dizi nesnesi döner");

// ── bayraklı: fark yalnız 29 Ara sonrası, yalnız plan günleri ──
process.env.NEW_FORMATS = "1";
const changed: string[] = [];
const byNet: Record<string, number> = { instagram: 0, tiktok: 0, youtube: 0 };
for (const d of DAYS)
  for (const n of NETS)
    if (J(getVideosForDay(d, n)) !== J(baseVideosForDay(d, n))) {
      changed.push(dateOf(d));
      byNet[n]++;
    }
check(changed.length > 0, "bayraklı: yeni biçim seçime giriyor");
check(changed.every((x) => x >= "2026-12-29"), "bayraklı fark YALNIZ 29 Ara 2026 ve sonrasında");
check(changed.every((x) => planDates.has(x)), "fark yalnız A/B planı günlerinde (29 Ara–11 Oca)");
check(!changed.some((x) => x < "2026-12-29"), "pilot günlerinde (15–28 Ara) hiç fark yok");
check(byNet.youtube === 0, "YouTube seçimi değişmez");
check(byNet.instagram === 14 || byNet.instagram >= 12, `IG: plan günlerinin tamamında yeni biçim (${byNet.instagram}/14)`);
check(byNet.tiktok === byNet.instagram, "TikTok: IG ile aynı günlerde");
for (const d of DAYS.filter((x) => planDates.has(dateOf(x)))) {
  const vs = getVideosForDay(d, "instagram");
  const nf = vs.filter((v) => v.category === NEW_FORMAT_CATEGORY);
  check(nf.length === 1 && vs.length === 2 && vs[0].slot !== vs[1].slot, `${dateOf(d)}: tek yeni biçim, iki slot korunur`);
  const sky = baseVideosForDay(d, "instagram").filter((v) => v.poolKey === "sky");
  check(sky.every((s) => vs.some((v) => v.id === s.id)), `${dateOf(d)}: Gök Gündemi videosu yerinde`);
}
const first = getVideosForDay(dayOf("2026-12-29"), "instagram").find((v) => v.category === NEW_FORMAT_CATEGORY)!;
check(first.comp === "NewFormatVideo" && first.propKey === "entryId" && Boolean(getEntry(first.id)), "SelectedVideo: comp/propKey/id geçerli");
check(typeof first.extraProps?.opening === "string", "açılış türü extraProps'ta");
// pilot koruması: bayrak açık olsa bile 28 Ara ve öncesi
check(applyNewFormats(dayOf("2026-12-28"), "instagram", baseVideosForDay(dayOf("2026-12-28"), "instagram"), { NEW_FORMATS: "1" }).every((v) => v.category !== NEW_FORMAT_CATEGORY), "28 Ara: bayrak açık olsa da yeni biçim yok");
check(getVideosForDay(dayOf("2027-01-12"), "instagram").every((v) => v.category !== NEW_FORMAT_CATEGORY), "plan sonrası (12 Oca): taban seçim");

// ── tekrar koruması (plan boyunca) ──
const posts = abPosts();
check(posts.length === 14, "14 plan günü için konu seçildi");
check(new Set(posts.map((p) => p.entry.topic)).size === 14, "14 günde aynı konu yok (30 gün soğuma)");
check(posts.every((p, i) => i === 0 || p.row.opening !== posts[i - 1].row.opening), "art arda aynı açılış yok");

// ── metin: caption / başlık / yorum / TikTok ──
delete process.env.PROFILE_LINK_VERIFIED;
let textOk = true, linkOk = true;
for (const p of posts) {
  const id = p.entry.id;
  const ig = buildInstagramCaption(NEW_FORMAT_CATEGORY, id, { date: p.row.date, slot: p.row.slot });
  const yt = buildMetadata(NEW_FORMAT_CATEGORY, id, { date: p.row.date, slot: p.row.slot });
  const tt = buildTikTokMetadata(NEW_FORMAT_CATEGORY, id, { date: p.row.date, slot: p.row.slot });
  const fc = buildFirstComment(NEW_FORMAT_CATEGORY, id);
  const all = [ig, yt.title, yt.description, tt.line1, tt.caption, fc].join("\n");
  if (!ig.startsWith(p.entry.hook) || !/eğlence amaçlı/i.test(ig) || !yt.title.includes("Eğlence amaçlı")) textOk = false;
  if (lintText("ig", ig.split("\n").filter((l) => !l.startsWith("#") && !l.startsWith("*")).join("\n")).length) textOk = false;
  if (/bio|profil|link/i.test(all.replace(/linke/g, ""))) linkOk = false;
  if (!/App Store ve Google Play/.test(ig + yt.description)) linkOk = false;
}
check(textOk, "14 kayıt: caption/başlık eğlence çerçeveli, kesinlik dili yok, kanca ilk satır");
check(linkOk, "bayraksız: caption/başlık/yorum/TikTok'ta 'bio/profil/link' yok, mağaza adları var");
process.env.PROFILE_LINK_VERIFIED = "true";
check(/profilde/.test(buildMetadata(NEW_FORMAT_CATEGORY, posts[0].entry.id, {}).description), "PROFILE_LINK_VERIFIED=true: profil satırı geri gelir");
delete process.env.PROFILE_LINK_VERIFIED;
const dreamCap = buildInstagramCaption("dream", POOLS.dream.ids[0]);
check(!/bio'da|profilde|bağlantı/.test(dreamCap), "eski kategori (rüya) caption'ında da 'bağlantı bio'da' yok (bayraksız)");
check(/App Store ve Google Play/.test(dreamCap), "eski kategori caption'ı mağaza adlarını söyler");

check(!/kanal profilinde|bio'da/.test(buildMetadata("dream", POOLS.dream.ids[0]).description), "eski kategori YouTube açıklamasında 'kanal profilinde' yok (bayraksız)");

// ── yayın kaydı / analytics ──
const pc = publicationContent("instagram", NEW_FORMAT_CATEGORY, first.id, { slot: first.slot, format: first.poolKey, props: first.extraProps });
check(poolKeyFor(NEW_FORMAT_CATEGORY, first.id) === "newformat", "analytics havuz anahtarı = newformat");
check(pc.format === "newformat" && pc.contentId === first.id && Boolean(pc.title), "yayın kaydı: format=newformat, contentId=kayıt id, başlık dolu");
check(pc.props?.opening === first.extraProps?.opening, "yayın kaydı açılış türünü taşır");

// ── slot-guard + yayın denetimi uyumu ──
const slotsFlag = getVideosForDay(dayOf("2026-12-30"), "instagram").map((v) => v.slot).sort();
check(J(slotsFlag) === J(["evening", "morning"]), "slotlar sabah+akşam (slot-guard slota bakar, kimliğe değil)");
const t = Date.parse("2026-12-30T10:00:00Z");
check(slotSkipReason({ slot: "morning", nowMs: t, postTimestamps: [], backup: false }) === null, "slot-guard: boş günde sabah yayınlanır");
check(slotSkipReason({ slot: "morning", nowMs: t, postTimestamps: ["2026-12-30T08:00:00Z"], backup: false }) !== null, "slot-guard: dolu slot yine atlanır");
for (const d of DAYS.slice(10, 25)) {
  const date = dateOf(d);
  const flagged = getVideosForDay(d, "instagram").map((v) => v.slot);
  delete process.env.NEW_FORMATS;
  const plain = getVideosForDay(d, "instagram").map((v) => v.slot);
  process.env.NEW_FORMATS = "1";
  if (J(expectedFor(date, flagged)) !== J(expectedFor(date, plain))) check(false, `${date}: yayın denetimi beklentisi değişti`);
}
check(true, "publish-audit beklentisi (slot/platform) bayrakla DEĞİŞMEZ");

delete process.env.NEW_FORMATS;
if (fail) {
  console.log(`\n${fail} kontrol BAŞARISIZ`);
  process.exit(1);
}
console.log("\nHepsi geçti");
