// ═══════════════════════════════════════════════════════════════════════════
// publish-audit.ts — Dünün (TR günü) yayın denetimi. YALNIZ OKUR.
//
//   npx tsx scripts/publish-audit.ts [--date YYYY-MM-DD]
//
// Beklenen yayınlar mevcut rotasyon/zamanlama kurallarından çıkarılır
// (Instagram: planlayıcının sabah/akşam yuvaları; YouTube: günde 1; TikTok:
// tiktok-auto.yml "0 9 */2 * *" → ayın tek günleri, gecikme payıyla) ve yayın günlüğü
// (out/analytics/events.jsonl) + okunabiliyorsa Instagram'ın gerçek listesiyle
// karşılaştırılır. Sonuç türleri:
//   var · eksik · mükerrer · doğrulanamadı
// Okunamayan kaynak ASLA "eksik" ya da 0 sayılmaz: ayrı "doğrulanamadı".
// Çıktı GITHUB_STEP_SUMMARY'ye Türkçe tablo (kimlik/token/başlık YAZILMAZ).
// eksik, mükerrer ya da doğrulanamadı varsa exit 1 (GitHub kendi hata bildirimini gönderir).
// Otomatik tekrar paylaşım YAPILMAZ; yayın/yükleme koduna dokunulmaz.
// ═══════════════════════════════════════════════════════════════════════════

import { appendFileSync } from "node:fs";
import { latestPublications, readEvents, type Event } from "./analytics/ledger";

export type Plat = "instagram" | "youtube" | "tiktok";
export type Slot = "morning" | "evening";
export type RowState = "var" | "eksik" | "mükerrer" | "doğrulanamadı" | "gecikti";
export type Row = { platform: Plat; slot: Slot | "gün"; state: RowState; note: string };

const IST_MS = 3 * 3600 * 1000;
export const istDate = (ms: number): string => new Date(ms + IST_MS).toISOString().slice(0, 10);
export const yesterdayIst = (nowMs: number): string => istDate(nowMs - 86400000);
const istHour = (ms: number): number => new Date(ms + IST_MS).getUTCHours();

/** Bu durumlar "yayın var / zamanlanmış / taslakta" demektir. */
export const PRESENT = new Set(["published", "scheduled", "submitted", "draft", "private", "unlisted"]);
/** Sonucu belirsiz denemeler: eksik DEĞİL, doğrulanamadı. */
export const AMBIGUOUS = new Set(["started", "unknown"]);

export type Expected = { platform: Plat; slot: Slot | "gün" }[];

/** Beklenen yayınlar; igSlots planlayıcıdan gelir (enjekte → test edilebilir). */
export function expectedFor(date: string, igSlots: Slot[]): Expected {
  const out: Expected = igSlots.map((slot) => ({ platform: "instagram" as const, slot }));
  out.push({ platform: "youtube", slot: "gün" });
  out.push({ platform: "tiktok", slot: "gün" }); // hangi güne baktığı: tiktokWindow
  return out;
}

/**
 * TikTok penceresi. Zamanlayıcı ayın TEK günleri 09:00 UTC'de kurulu (tiktok-auto.yml) ama GitHub onu bu
 * depoda 13-17 saat geç başlatıyor (11, 13 Aralık 2026 ölçümü): yayın çoğu kez ERTESİ TR gününe düşer.
 * O yüzden takvim gününe değil, son beklenen zamandan bir sonraki zamana kadar olan aralığa bakılır.
 */
export const TIKTOK_GRACE_MS = 30 * 3600 * 1000;
export function tiktokWindow(date: string): { fromMs: number; toMs: number; day: string } {
  const at = (ms: number) => Date.parse(new Date(ms).toISOString().slice(0, 10) + "T09:00:00Z");
  let from = at(Date.parse(date + "T00:00:00Z"));
  while (new Date(from).getUTCDate() % 2 === 0) from -= 86400000;
  let to = from + 86400000;
  while (new Date(to).getUTCDate() % 2 === 0) to += 86400000;
  return { fromMs: from, toMs: to, day: new Date(from).toISOString().slice(0, 10) };
}

export type PlatformList = { ok: boolean; timestamps?: string[] };
export type Input = {
  date: string; // TR günü
  expected: Expected;
  ledger: { ok: boolean; events: Event[] };
  lists: Partial<Record<Plat, PlatformList>>;
  nowMs?: number; // gecikme payı için; verilmezse günün sonu + 1 gün
};

/** Olayın ait olduğu TR günü: zamanlanmış yayında publishAt, değilse publishedAt, değilse kayıt anı. */
export function eventMs(e: Event): number {
  return Date.parse(e.publishAt || e.publishedAt || e.at);
}
export function eventSlot(e: Event): Slot | undefined {
  if (e.content.slot === "morning" || e.content.slot === "evening") return e.content.slot;
  const ms = eventMs(e);
  return Number.isFinite(ms) ? (istHour(ms) < 16 ? "morning" : "evening") : undefined;
}
const norm = (s: string | undefined) => (s ?? "").toLocaleLowerCase("tr").replace(/\s+/g, " ").trim();

export function audit(i: Input): Row[] {
  const rows: Row[] = [];
  const tw = tiktokWindow(i.date);
  const nowMs = i.nowMs ?? Date.parse(i.date + "T00:00:00Z") + 2 * 86400000;
  const pubs = latestPublications(i.ledger.events).filter((e) => {
    const ms = eventMs(e);
    if (!Number.isFinite(ms)) return false;
    return e.platform === "tiktok" ? ms >= tw.fromMs && ms < tw.toMs : istDate(ms) === i.date;
  });
  for (const platform of ["instagram", "youtube", "tiktok"] as Plat[]) {
    const want = i.expected.filter((x) => x.platform === platform);
    if (!want.length) continue;
    const mine = pubs.filter((e) => e.platform === platform);
    const present = mine.filter((e) => PRESENT.has(e.state));
    const ambiguous = mine.filter((e) => AMBIGUOUS.has(e.state));
    const list = i.lists[platform];
    const listCount =
      list?.ok && list.timestamps ? list.timestamps.filter((t) => Number.isFinite(Date.parse(t)) && istDate(Date.parse(t)) === i.date).length : null;

    // Aynı başlık/içerik iki kez (aynı gün, aynı platform)
    const seen = new Map<string, number>();
    for (const e of present) {
      for (const k of [`t:${norm(e.content.title)}`, `c:${norm(e.content.contentId)}`]) if (!k.endsWith(":")) seen.set(k, (seen.get(k) ?? 0) + 1);
    }
    const dupContent = [...seen.values()].some((n) => n > 1);

    // Platformun kendi listesi okunduysa günlükten üstündür: günlük "yayınlandı" dese de listede yoksa eksiktir.
    if (listCount !== null && listCount < want.length && present.length >= want.length) {
      rows.push({ platform, slot: "gün", state: "eksik", note: `günlükte ${present.length} kayıt var, platformda ${listCount} gönderi görünüyor` });
      continue;
    }
    for (const w of want) {
      const slotPresent = w.slot === "gün" ? present : present.filter((e) => eventSlot(e) === w.slot);
      const slotAmbiguous = w.slot === "gün" ? ambiguous : ambiguous.filter((e) => eventSlot(e) === w.slot);
      if (slotPresent.length > 1) {
        rows.push({ platform, slot: w.slot, state: "mükerrer", note: `aynı yuvada ${slotPresent.length} kayıt` });
      } else if (slotPresent.length === 1) {
        rows.push({ platform, slot: w.slot, state: dupContent ? "mükerrer" : "var", note: dupContent ? "aynı başlık/içerik iki kez" : (listCount !== null ? "platformda görüldü" : platform === "tiktok" ? `günlükte var (${tw.day} yayını)` : "günlükte var, platformdan doğrulanmadı") });
      } else if (listCount !== null && listCount < want.length && slotAmbiguous.length) {
        rows.push({ platform, slot: w.slot, state: "eksik", note: `deneme başlamış ama platformda görünmüyor (${listCount}/${want.length})` });
      } else if (slotAmbiguous.length) {
        rows.push({ platform, slot: w.slot, state: "doğrulanamadı", note: "deneme kaydı var, sonucu belirsiz" });
      } else if (listCount !== null && listCount >= want.length) {
        rows.push({ platform, slot: w.slot, state: "var", note: "günlükte yok, platform listesinde var" });
      } else if (!i.ledger.ok) {
        rows.push({ platform, slot: w.slot, state: "doğrulanamadı", note: "yayın günlüğü okunamadı" });
      } else if (list && !list.ok) {
        rows.push({ platform, slot: w.slot, state: "eksik", note: "günlükte kayıt yok, platform listesi de okunamadı (anahtarın süresi dolmuş olabilir)" });
      } else if (platform === "tiktok" && !mine.some((e) => e.state === "failed") && nowMs - tw.fromMs < TIKTOK_GRACE_MS) {
        rows.push({ platform, slot: w.slot, state: "gecikti", note: `${tw.day} yayını henüz başlamadı; GitHub zamanlayıcısı bu işi geç çalıştırıyor` });
      } else {
        const failed = mine.some((e) => e.state === "failed");
        rows.push({ platform, slot: w.slot, state: "eksik", note: failed ? "yayın denemesi başarısız" : "günlükte kayıt yok" });
      }
    }
    // Planlanandan FAZLA yayın (ör. 2 yuvaya 3 gönderi) ya da liste fazlası: mükerrer
    if (present.length > want.length && !rows.some((r) => r.platform === platform && r.state === "mükerrer"))
      rows.push({ platform, slot: "gün", state: "mükerrer", note: `${want.length} beklenirken ${present.length} kayıt` });
    if (listCount !== null && listCount > want.length && !rows.some((r) => r.platform === platform && r.state === "mükerrer"))
      rows.push({ platform, slot: "gün", state: "mükerrer", note: `${want.length} beklenirken platform listesinde ${listCount} gönderi` });
  }
  return rows;
}

export const exitCode = (rows: Row[]): number => (rows.some((r) => r.state === "eksik" || r.state === "mükerrer" || r.state === "doğrulanamadı") ? 1 : 0); // kanıtsız gün de kırmızı

const PLAT_TR: Record<Plat, string> = { instagram: "Instagram", youtube: "YouTube", tiktok: "TikTok" };
const SLOT_TR: Record<string, string> = { morning: "sabah", evening: "akşam", gün: "gün" };
const ICON: Record<RowState, string> = { var: "✅ var", eksik: "❌ eksik", mükerrer: "⚠️ mükerrer", doğrulanamadı: "❔ doğrulanamadı", gecikti: "⏳ gecikti" };

export function renderSummary(date: string, rows: Row[]): string {
  const lines = [
    `## Günlük yayın denetimi — ${date} (TR günü)`,
    "",
    "| Platform | Yuva | Durum | Not |",
    "|---|---|---|---|",
    ...rows.map((r) => `| ${PLAT_TR[r.platform]} | ${SLOT_TR[r.slot]} | ${ICON[r.state]} | ${r.note} |`),
    "",
  ];
  const n = (s: RowState) => rows.filter((r) => r.state === s).length;
  lines.push(`Özet: ${n("var")} var · ${n("eksik")} eksik · ${n("mükerrer")} mükerrer · ${n("doğrulanamadı")} doğrulanamadı · ${n("gecikti")} gecikti.`);
  if (n("doğrulanamadı")) lines.push("", "> Doğrulanamayanlar eksik sayılmadı, ama yayının çıktığı da kanıtlanamadı; iş bu yüzden kırmızı biter. Yalnız okuma yapıldı, otomatik tekrar paylaşım yapılmadı.");
  if (exitCode(rows)) lines.push("", "> Eksik, mükerrer ya da doğrulanamayan yayın var; iş kasıtlı olarak başarısız bitti (GitHub bildirimi). Otomatik yeniden paylaşım yapılmaz.");
  return lines.join("\n") + "\n";
}

async function main() {
  const di = process.argv.indexOf("--date");
  const date = di >= 0 ? process.argv[di + 1] : yesterdayIst(Date.now());
  const day = Math.floor(Date.parse(date + "T00:00:00Z") / 86400000);

  // Beklenen Instagram yuvaları: planlayıcının kendisi (rotation.ts).
  let igSlots: Slot[] = ["morning", "evening"];
  try {
    const { getVideosForDay } = await import("./rotation");
    igSlots = getVideosForDay(day, "instagram").map((v) => v.slot);
  } catch (e) {
    console.log("::warning::Planlayıcı okunamadı, varsayılan sabah+akşam varsayıldı");
  }

  let ledger: Input["ledger"] = { ok: false, events: [] };
  try {
    const events = readEvents();
    ledger = { ok: events.length > 0, events }; // tamamen boş günlük = okunamadı sayılır
  } catch {
    /* okunamadı → doğrulanamadı */
  }
  const lists: Input["lists"] = {};
  if ((process.env.IG_ACCESS_TOKEN || "").trim()) {
    try {
      const { recentPostTimestamps } = await import("./upload-instagram");
      const ts = await recentPostTimestamps();
      lists.instagram = ts ? { ok: true, timestamps: ts } : { ok: false };
    } catch {
      lists.instagram = { ok: false };
    }
  }
  try {
    // Herkese açık kanal akışı; videoyu gerçekten yayında gösterir.
    const { getYoutubeFeed } = await import("./analytics/providers");
    const feed = await getYoutubeFeed();
    if (feed && feed.size) lists.youtube = { ok: true, timestamps: [...feed.values()].map((x) => x.publishedAt ?? "").filter(Boolean) };
  } catch { /* okunamadı → yalnız günlük */ }
  const rows = audit({ nowMs: Date.now(), date, expected: expectedFor(date, igSlots), ledger, lists });
  const md = renderSummary(date, rows);
  console.log(md);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, md);
  for (const r of rows.filter((x) => x.state === "eksik" || x.state === "mükerrer"))
    console.log(`::error::${PLAT_TR[r.platform]} ${SLOT_TR[r.slot]}: ${r.state} (${date})`);
  process.exit(exitCode(rows));
}
if (process.argv[1]?.endsWith("/publish-audit.ts")) main();
