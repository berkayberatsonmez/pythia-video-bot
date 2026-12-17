// verify-publish-audit.ts — günlük yayın denetimi birim testleri (ağ yok).
import { readFileSync } from "node:fs";
import type { Event } from "./analytics/ledger";
import { audit, exitCode, expectedFor, renderSummary, tiktokWindow, yesterdayIst, type Input, type Row } from "./publish-audit";

let fail = 0;
const check = (ok: boolean, msg: string) => {
  console.log(`${ok ? "✅" : "❌"} ${msg}`);
  if (!ok) fail++;
};
const D = "2027-01-05"; // tek gün → TikTok beklenir
let n = 0;
const ev = (platform: Event["platform"], over: Partial<Event> & { slot?: string; title?: string; id?: string } = {}): Event => ({
  schema: 1, eventId: "e" + ++n, at: D + "T07:00:00Z", runId: "r", kind: "publication", platform,
  provider: platform === "tiktok" ? "postpeer" : platform, attemptId: "a" + n, state: "published", providerId: "p" + n,
  content: { contentId: over.id ?? "c" + n, format: "dream", title: over.title ?? "t" + n, slot: over.slot },
  ...over,
} as Event);
const base = (events: Event[], extra: Partial<Input> = {}): Input => ({
  date: D, expected: expectedFor(D, ["morning", "evening"]), ledger: { ok: true, events }, lists: {}, ...extra,
});
const state = (rows: Row[], p: string, s: string) => rows.find((r) => r.platform === p && r.slot === s)?.state;

const full = [
  ev("instagram", { slot: "morning", at: D + "T07:10:00Z" }), ev("instagram", { slot: "evening", at: D + "T15:10:00Z" }),
  ev("youtube", { at: D + "T00:00:00Z", publishAt: D + "T10:00:00Z", state: "scheduled" }), ev("tiktok", { at: D + "T09:05:00Z", state: "draft" }),
];
let rows = audit(base(full));
check(rows.length === 4 && rows.every((r) => r.state === "var") && exitCode(rows) === 0, "her şey yerinde → 4 var, exit 0");
check(expectedFor("2027-01-06", ["morning"]).length === 3, "tek IG yuvası + YouTube + son beklenen TikTok");
check(tiktokWindow("2027-01-06").day === "2027-01-05" && tiktokWindow("2027-01-05").day === "2027-01-05" && tiktokWindow("2027-02-01").day === "2027-02-01" && tiktokWindow("2027-01-31").toMs === Date.parse("2027-02-01T09:00:00Z"), "TikTok penceresi tek günden bir sonraki tek güne");
{
  const gec = full.map((e) => (e.platform === "tiktok" ? { ...e, at: "2027-01-06T01:57:00Z" } : e)); // GitHub 17 saat geç başlattı
  check(state(audit(base(gec)), "tiktok", "gün") === "var", "ertesi güne sarkan TikTok → var (yanlış alarm yok)");
  const yok = full.filter((e) => e.platform !== "tiktok");
  const erken = audit(base(yok, { nowMs: Date.parse("2027-01-05T23:00:00Z") }));
  check(state(erken, "tiktok", "gün") === "gecikti" && exitCode(erken) === 0, "30 saat dolmadan TikTok yok → gecikti, hata değil");
  check(state(audit(base(yok, { nowMs: Date.parse("2027-01-07T07:37:00Z") })), "tiktok", "gün") === "eksik", "30 saat geçti, TikTok yok → eksik");
  check(state(audit(base([...yok, ev("tiktok", { at: D + "T10:00:00Z", state: "failed" })], { nowMs: Date.parse("2027-01-05T12:00:00Z") })), "tiktok", "gün") === "eksik", "TikTok denemesi başarısız → beklemeden eksik");
  check(audit(base(full, { lists: { youtube: { ok: true, timestamps: [] } } })).some((r) => r.platform === "youtube" && r.state === "eksik"), "günlük 'yayınlandı' diyor ama platformda yok → eksik");
}
check(yesterdayIst(Date.parse("2027-01-06T00:30:00Z")) === "2027-01-05" && yesterdayIst(Date.parse("2027-01-05T21:30:00Z")) === "2027-01-05", "dün = TR günü (UTC+3)");

rows = audit(base(full.filter((e) => e.content.slot !== "evening")));
check(state(rows, "instagram", "evening") === "eksik" && state(rows, "instagram", "morning") === "var" && exitCode(rows) === 1, "akşam yayını yok → eksik, exit 1");
rows = audit(base([...full, ev("instagram", { slot: "morning", at: D + "T07:40:00Z" })]));
check(state(rows, "instagram", "morning") === "mükerrer" && exitCode(rows) === 1, "aynı yuvada iki yayın → mükerrer, exit 1");
rows = audit(base([...full.filter((e) => e.platform !== "youtube"), ev("youtube", { title: "Aynı", at: D + "T06:00:00Z", state: "scheduled" }), ev("youtube", { title: "Aynı", at: D + "T06:30:00Z", state: "scheduled", id: "baska" })]));
check(state(rows, "youtube", "gün") === "mükerrer", "YouTube'a iki kayıt → mükerrer");
const dupTitle = [ev("instagram", { slot: "morning", title: "Aynı Başlık" }), ev("instagram", { slot: "evening", title: "aynı  başlık" }), ...full.slice(2)];
check(audit(base(dupTitle)).some((r) => r.state === "mükerrer"), "farklı yuva ama aynı başlık → mükerrer");
const dupId = [ev("instagram", { slot: "morning", id: "x" }), ev("instagram", { slot: "evening", id: "x" }), ...full.slice(2)];
check(audit(base(dupId)).some((r) => r.state === "mükerrer"), "aynı içerik kimliği iki yuvada → mükerrer");
rows = audit(base([...full, ev("instagram", { slot: "evening", at: D + "T16:30:00Z" })]));
check(rows.some((r) => r.platform === "instagram" && r.state === "mükerrer"), "üçüncü fazladan IG gönderisi → mükerrer");

// okunamadı ≠ eksik ≠ 0
rows = audit(base([], { ledger: { ok: false, events: [] } }));
check(rows.every((r) => r.state === "doğrulanamadı") && exitCode(rows) === 1, "günlük okunamadı → hepsi doğrulanamadı, eksik DEĞİL ama kanıtsız gün kırmızı");
rows = audit(base(full.filter((e) => e.platform !== "instagram"), { lists: { instagram: { ok: false } } }));
check(state(rows, "instagram", "morning") === "eksik" && state(rows, "youtube", "gün") === "var" && exitCode(rows) === 1, "IG listesi okunamadı ve günlükte kayıt yok → eksik, diğerleri etkilenmez");
rows = audit(base(full, { lists: { instagram: { ok: false } } }));
check(rows.every((r) => r.state === "var") && exitCode(rows) === 0, "IG listesi okunamadı ama günlükte iki yayın var → yanlış alarm yok");
// GERÇEK OLAY 10 Aralık 2026: anahtarın süresi doldu, iki deneme 'started' kaldı, platformda 0 gönderi. Eski denetim 'doğrulanamadı' deyip yeşil bitiyordu.
rows = audit(base([...full.slice(2), ev("instagram", { slot: "morning", state: "started" }), ev("instagram", { slot: "evening", state: "started" })], { lists: { instagram: { ok: true, timestamps: [] } } }));
check(state(rows, "instagram", "morning") === "eksik" && state(rows, "instagram", "evening") === "eksik" && exitCode(rows) === 1, "deneme başlamış, platformda 0 gönderi → eksik");
// GERÇEK OLAY 5 Aralık 2026: YouTube işi 9 saat geç başladı, videoyu ertesi güne zamanladı, çalışma yeşil bitti.
const D1 = "2027-01-06";
rows = audit(base([...full.filter((e) => e.platform !== "youtube"), ev("youtube", { at: D + "T12:39:00Z", publishAt: D1 + "T10:00:00Z", state: "scheduled" })]));
check(state(rows, "youtube", "gün") === "eksik" && exitCode(rows) === 1, "iş yeşil ama video ertesi güne kaymış → o gün eksik");
rows = audit(base(full.filter((e) => e.platform !== "instagram"), { lists: { instagram: { ok: true, timestamps: [D + "T07:00:00Z", D + "T15:00:00Z"] } } }));
check(state(rows, "instagram", "morning") === "var" && state(rows, "instagram", "evening") === "var", "günlükte yok ama IG listesinde 2 gönderi → var");
rows = audit(base(full.filter((e) => e.platform !== "instagram"), { lists: { instagram: { ok: true, timestamps: [D + "T07:00:00Z"] } } }));
check(state(rows, "instagram", "morning") === "eksik", "IG listesi okundu ve 1 gönderi → eksik");
rows = audit(base([...full.slice(1), ev("instagram", { slot: "morning", state: "started" })]));
check(state(rows, "instagram", "morning") === "doğrulanamadı", "yalnız 'started' kaydı → doğrulanamadı");
check(exitCode(rows) === 1, "sonucu belirsiz deneme yeşil bitmez");
rows = audit(base([...full.slice(1), ev("instagram", { slot: "morning", state: "failed" })]));
check(state(rows, "instagram", "morning") === "eksik" && /başarısız/.test(rows.find((r) => r.slot === "morning")!.note), "'failed' → eksik (neden notlu)");
rows = audit(base(full, { lists: { instagram: { ok: true, timestamps: [D + "T07:00:00Z", D + "T15:00:00Z", D + "T16:00:00Z"] } } }));
check(rows.some((r) => r.platform === "instagram" && r.state === "mükerrer"), "platform listesinde fazla gönderi → mükerrer");
rows = audit(base([...full, { ...ev("instagram", { slot: "morning" }), at: "2027-01-04T07:00:00Z" }]));
check(rows.every((r) => r.state === "var"), "başka güne ait kayıt bu günü etkilemez");

// çıktı gizlilik
const md = renderSummary(D, audit(base(dupTitle)));
check(/\| Instagram \| sabah \|/.test(md) && /mükerrer/.test(md) && !/Aynı Başlık|\bp\d+\b|IG_ACCESS/.test(md) && !/token/i.test(md), "özet Türkçe tablo; başlık/kimlik/token içermez");
const wf = readFileSync(".github/workflows/video-analytics.yml", "utf8");
check(/cron: "37 7 \* \* \*"/.test(wf) && (wf.match(/cron:/g) ?? []).length === 1, "iş akışında yeni cron yok, zaman değişmedi");
check(/publish-audit/.test(wf.split("Yeni ölçümleri arşive ekle")[1] ?? "") && /if: always\(\)\n\s+env:[\s\S]*publish-audit/.test(wf.split("Yeni ölçümleri arşive ekle")[1]), "denetim adımı SON adım ve if: always()");
const src = readFileSync("scripts/publish-audit.ts", "utf8");
check(!/uploadReel|postReel|reserve\(|workflow_dispatch|createRelease|--upload/.test(src) && !/imap|gmail/i.test(src), "denetim kodu yayın/yeniden paylaşım/e-posta çağrısı içermez");

if (fail) { console.log(`\n❌ ${fail} kontrol başarısız`); process.exit(1); }
console.log("\n✅ yayın denetimi kontrolleri geçti");
