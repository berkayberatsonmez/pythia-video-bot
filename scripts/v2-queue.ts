// ═══════════════════════════════════════════════════════════════════════════
// v2-queue.ts — "Onaylı hazır video kuyruğu" (V2): SAF seçim + bütünlük denetimi
//
// (Pythia) V2 videoları başka bir motorla önceden üretilir, galeride insan onayından geçer ve
// v2/queue.json + v2/<id>.mp4 olarak depoya girer. Bu modül günlük üretimde HANGİ
// onaylı videonun hangi platforma gideceğini seçer. Remotion render'ı ve finish
// (kaplama/bitirme) V2'ye UYGULANMAZ: video bitmiş hâlde kopyalanır.
//
// KAPI (hepsi birden; biri bile yoksa V2 yoktur ve mevcut seçim AYNEN sürer):
//   V2_QUEUE === "1"  VE  gün >= 2026-12-29  VE  kayıt approved  VE  dosya var
//   VE  sha256 doğru (+ ses/format denetimi)  VE  son 30 günde AYNI platformda kullanılmamış
//   VE  son 30 günde AYNI platformda aynı hook metni yok.
//
// DURUMSUZ: dışarıda tutulan geçmiş dosyası YOKTUR. Aynı (platform, gün) her zaman aynı
// seçimi verir: seçim V2_START_DAY'den o güne kadar baştan yeniden oynatılır (format-rotation.ts
// ile aynı felsefe). Böylece cron yedeği / yeniden çalıştırma aynı videoyu seçer, mükerrer
// koruması ve slot-guard bozulmaz. Bir kaydın onay günü (approvedAt) o günden ÖNCEKİ günlerin
// oynatmasına girmez; sonradan onaylanan video geçmişi değiştirmez.
//
// Seçim kuralı: 60 / 25 / 15 (kazanan / varyasyon / keşif) 20'lik sabit döngüyle; format
// puanları FORMAT_MODEL'den (adaptive.history) gelir. EKSİK ÖLÇÜM null'dır, sıfır değil.
// Puanlı format sayısı < 2 ise kazanan ilan edilmez: en az kullanılan format seçilir
// (dengeli keşif) ve neden metni bunu açıkça yazar. Dil dengesi (TR/EN) formattan ÖNCE gelir.
// ═══════════════════════════════════════════════════════════════════════════
import { createHash } from "node:crypto";
import { existsSync, readFileSync, statSync, copyFileSync, mkdirSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { history } from "./adaptive";
import { gundemGate, gundemNote, gundemWhy, loadGundem, pinnedMatches, type GundemFile, type GundemMatch, type GundemNote } from "./v2-trend";
import { v3RecordById, v3RecordFor } from "./v3-queue";
import { deneyB, deneyKurulu } from "./v3-deney";
import { videoCampaign, type CampaignPlatform } from "./analytics/campaign";
export { videoCampaign };

export const V2_BRAND = "pythia" as const;
/** İlk canlı gün: 2026-12-29 (sabit 14 günlük pilotun bittiği gün). */
export const V2_START_DAY = Date.parse("2026-12-29") / 86400000;
export const V2_COOLDOWN_DAYS = 30;
export const V2_MAX_BYTES = 8 * 1024 * 1024;
export const V2_PLATFORMS = ["instagram", "tiktok", "youtube"] as const;
export type V2Platform = (typeof V2_PLATFORMS)[number];
export type V2Role = "kazanan" | "varyasyon" | "keşif" | "dengeli-keşif";

/** 20'lik sabit döngü: 12 kazanan (%60), 5 varyasyon (%25), 3 keşif (%15). */
export const ROLE_CYCLE: readonly ("kazanan" | "varyasyon" | "keşif")[] = [
  "kazanan", "kazanan", "varyasyon", "kazanan", "kazanan", "keşif", "kazanan", "varyasyon", "kazanan", "kazanan",
  "varyasyon", "kazanan", "keşif", "kazanan", "varyasyon", "kazanan", "kazanan", "varyasyon", "kazanan", "keşif",
];

export type V2Captions = { instagram: string; tiktok: string; youtubeTitle: string; youtubeDescription: string };
export type V2Record = {
  id: string;
  /** Depo köküne göre yol: v2/<id>.mp4 */
  file: string;
  sha256: string;
  format: string;
  topic: string;
  /** Videonun ekrandaki hook METNİ (tekrar denetiminin anahtarı). */
  hook: string;
  /** Hook'un türü/etiketi (teslim JSON'undaki "hook" alanı). */
  hookType?: string | null;
  lang: string;
  voice: string;
  cta: string;
  durationSec: number;
  approved: boolean;
  /** Onay günü (YYYY-MM-DD). Bu günden önceki günlerin oynatmasına girmez. */
  approvedAt?: string | null;
  captions: V2Captions;
};
export type V2Queue = { surum: 1; kayitlar: V2Record[] };

export type V2Decision = {
  day: number;
  platform: V2Platform;
  id: string;
  hook: string;
  lang: string;
  format: string;
  role: V2Role;
  neden: string;
  /** Yalnız seçimi gündem DEĞİŞTİRDİYSE: konu kimliği, kaynak, tarih, güven (v2-trend.ts). */
  gundem?: GundemNote;
};
export type V2Pick = V2Decision & { record: V2Record; path: string; slot: "morning" | "evening"; contentId: string; category: string };

// ─── Küçük yardımcılar ──────────────────────────────────────────────────────
export const dateOfDay = (day: number): string => new Date(day * 86400000).toISOString().slice(0, 10);
const TR_MAP: Record<string, string> = { ı: "i", İ: "i", ş: "s", Ş: "s", ç: "c", Ç: "c", ğ: "g", Ğ: "g", ö: "o", Ö: "o", ü: "u", Ü: "u" };
export function formatSlug(format: string): string {
  return format.replace(/[ıİşŞçÇğĞöÖüÜ]/g, (c) => TR_MAP[c]).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}
export const v2Category = (format: string) => `v2-${formatSlug(format)}`;
export const isV2Category = (category: string) => /^v2-[a-z0-9-]+$/.test(category);
/** Video kimliğiyle izlenebilir kampanya (bir video, bir platform: tek satır). */
export const v2Campaign = (recordId: string, platform: CampaignPlatform) => videoCampaign(V2_BRAND, recordId, platform);
export const v2ContentId = (recordId: string, day: number) => `v2-${recordId}-${dateOfDay(day).replace(/-/g, "")}`;
export function parseV2ContentId(id: string): { recordId: string; date: string } | null {
  const m = /^v2-([a-z0-9-]+)-(\d{8})$/.exec(id);
  return m ? { recordId: m[1], date: m[2] } : null;
}
export const normalizeHook = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
export const v2Live = (day: number, env: Record<string, string | undefined> = process.env): boolean =>
  env.V2_QUEUE === "1" && day >= V2_START_DAY;
/** Test/yerel geçersiz kılma: V2_DIR. Üretimde tanımsızdır → <depo>/v2. */
export const v2Root = (env: Record<string, string | undefined> = process.env): string => resolve(env.V2_DIR || join(process.cwd(), "v2"));

/** Platform bu gün yayın yapar mı? (TikTok işi ayın tek günlerinde koşar: tiktok-auto.yml, her 2 günde bir.) */
export function postsOn(platform: V2Platform, day: number): boolean {
  if (platform === "tiktok") return new Date(day * 86400000).getUTCDate() % 2 === 1;
  return true;
}
/** Günün V2 yayını hangi slota düşer (günde platform başına EN FAZLA BİR V2; tek slotlu platformlarda sabah). */
export function v2Slot(platform: V2Platform, day: number): "morning" | "evening" {
  return platform === "instagram" && day % 2 !== 0 ? "evening" : "morning";
}

// ─── Kuyruk dosyası ─────────────────────────────────────────────────────────
export function loadQueue(root: string = v2Root()): V2Queue | null {
  const f = join(root, "queue.json");
  if (!existsSync(f)) return null;
  try {
    const q = JSON.parse(readFileSync(f, "utf8")) as V2Queue;
    return q && q.surum === 1 && Array.isArray(q.kayitlar) ? q : null;
  } catch {
    return null;
  }
}
export const recordPath = (rec: V2Record, root: string = v2Root()) => join(root, basename(rec.file));
export function recordForContentId(contentId: string, root: string = v2Root()): V2Record | null {
  const p = parseV2ContentId(contentId);
  return p ? (loadQueue(root)?.kayitlar.find((r) => r.id === p.recordId) ?? v3RecordById(p.recordId, root)) : null;
}

/** İlk yorum: TikTok açıklamasının soru satırı; kayıt yoksa nötr bir soru. */
export function v2FirstComment(rec: V2Record | null): string {
  const ask = rec?.captions.tiktok.split("\n")[1]?.trim();
  return ask ? (ask.includes("👇") ? ask : `${ask} 👇`) : "Sen ne düşünüyorsun? 👇";
}

// ─── Bütünlük: dosya, sha256, boyut, ses/format ─────────────────────────────
export function sha256File(path: string): string {
  return createHash("sha256").update(readFileSync(path)).digest("hex");
}
export type MediaCheck = { ok: boolean; problems: string[]; durationSec?: number };
/** ffprobe ile 9:16, ses akışı, süre ve codec denetimi. ffprobe yoksa KAPALI (ok=false). */
export function probeMedia(path: string, expectedSec?: number): MediaCheck {
  const r = spawnSync("ffprobe", ["-v", "error", "-print_format", "json", "-show_streams", "-show_format", path], { encoding: "utf8", timeout: 30000 });
  if (r.error || r.status !== 0) return { ok: false, problems: ["ffprobe çalışmadı veya dosya okunamadı"] };
  const problems: string[] = [];
  let j: { streams?: { codec_type?: string; codec_name?: string; width?: number; height?: number }[]; format?: { duration?: string } };
  try {
    j = JSON.parse(r.stdout);
  } catch {
    return { ok: false, problems: ["ffprobe çıktısı okunamadı"] };
  }
  const v = j.streams?.find((s) => s.codec_type === "video");
  const a = j.streams?.find((s) => s.codec_type === "audio");
  if (!v) problems.push("görüntü akışı yok");
  else if (!v.width || !v.height || Math.abs(v.height / v.width - 16 / 9) > 0.02) problems.push(`9:16 değil (${v.width}x${v.height})`);
  if (v && v.codec_name !== "h264") problems.push(`görüntü codec'i h264 değil (${v.codec_name})`);
  if (!a) problems.push("ses akışı yok");
  else if (a.codec_name !== "aac") problems.push(`ses codec'i aac değil (${a.codec_name})`);
  const dur = Number(j.format?.duration);
  if (!Number.isFinite(dur) || dur < 3 || dur > 60) problems.push(`süre aralık dışı (${j.format?.duration})`);
  else if (expectedSec !== undefined && Math.abs(dur - expectedSec) > 1) problems.push(`süre kayıtla uyuşmuyor (${dur.toFixed(1)} sn ≠ ${expectedSec} sn)`);
  return { ok: problems.length === 0, problems, durationSec: Number.isFinite(dur) ? dur : undefined };
}
export type Health = { ok: boolean; reason: string };
const healthCache = new Map<string, Health>();
/** Dosya var, ≤ 8 MB, sha256 doğru, ses/format sağlam. Sonuç dosya imzasıyla önbelleğe alınır. */
export function recordHealth(rec: V2Record, root: string = v2Root()): Health {
  const p = recordPath(rec, root);
  if (!existsSync(p)) return { ok: false, reason: "dosya yok" };
  const st = statSync(p);
  const key = `${p}|${st.size}|${st.mtimeMs}|${rec.sha256}|${rec.durationSec}`;
  const hit = healthCache.get(key);
  if (hit) return hit;
  let res: Health;
  if (st.size > V2_MAX_BYTES) res = { ok: false, reason: `dosya ${V2_MAX_BYTES / 1048576} MB'dan büyük` };
  else if (sha256File(p) !== rec.sha256) res = { ok: false, reason: "sha256 uyuşmuyor" };
  else {
    const m = probeMedia(p, rec.durationSec);
    res = m.ok ? { ok: true, reason: "" } : { ok: false, reason: m.problems.join("; ") };
  }
  healthCache.set(key, res);
  return res;
}
/** Doğrulayarak kopyala (workflow render adımının yerine). Bozuksa hata atar, hedefi yazmaz. */
export function copyVerified(rec: V2Record, dest: string, root: string = v2Root()): void {
  const h = recordHealth(rec, root);
  if (!h.ok) throw new Error(`V2 videosu doğrulanamadı (${rec.id}): ${h.reason}`);
  mkdirSync(dirname(dest), { recursive: true });
  copyFileSync(recordPath(rec, root), dest);
}

// ─── Öğrenme verisi: format puanları (FORMAT_MODEL; eksik = null) ───────────
export type ScoreMap = Record<string, number | null>;
export type ScoresFor = (platform: V2Platform, day: number) => ScoreMap | null;
/** adaptive.history satırı: son ≤ 21 gün içindeki, "v2-<format>" anahtarlı puanlar. */
export const defaultScoresFor: ScoresFor = (platform, day) => {
  const row = history(platform).filter((r) => r.from <= day).pop();
  if (!row || day - row.from >= 21) return null;
  const out: ScoreMap = {};
  for (const [k, v] of Object.entries(row.scores)) if (k.startsWith("v2-")) out[k] = typeof v === "number" && Number.isFinite(v) ? v : null;
  return out;
};

// ─── Seçim ──────────────────────────────────────────────────────────────────
export type DecideCtx = {
  queue: V2Queue;
  root: string;
  healthy: (rec: V2Record) => boolean;
  scoresFor: ScoresFor;
  /** Gün için SABİTLENMİŞ gündem eşleşmeleri (v2-trend.pinnedMatches); yoksa gündem etkisiz. */
  gundemFor?: (date: string) => GundemMatch[];
};
const fmtScore = (n: number | null) => (n === null ? "null" : n.toFixed(2));

function decideDay(platform: V2Platform, day: number, hist: V2Decision[], ctx: DecideCtx): V2Decision | null {
  const date = dateOfDay(day);
  const recent = hist.filter((h) => day - h.day < V2_COOLDOWN_DAYS);
  const usedIds = new Set(recent.map((h) => h.id));
  const usedHooks = new Set(recent.map((h) => normalizeHook(h.hook)));
  const cands = ctx.queue.kayitlar
    .filter((r) => r.approved && (!r.approvedAt || r.approvedAt <= date))
    .filter((r) => !usedIds.has(r.id) && !usedHooks.has(normalizeHook(r.hook)))
    .filter((r) => ctx.healthy(r))
    .sort((a, b) => a.id.localeCompare(b.id));
  if (!cands.length) return null;

  const formatSlugs = [...new Set(cands.map((r) => formatSlug(r.format)))].sort();
  const raw = ctx.scoresFor(platform, day) ?? {};
  const score = (slug: string): number | null => {
    const v = raw[`v2-${slug}`];
    return typeof v === "number" && Number.isFinite(v) ? v : null;
  };
  const usage = (slug: string) => hist.filter((h) => formatSlug(h.format) === slug).length;
  const known = formatSlugs.filter((s) => score(s) !== null);
  const cycleNo = hist.length % ROLE_CYCLE.length;

  let role: V2Role;
  let order: string[];
  let why: string;
  if (known.length < 2) {
    role = "dengeli-keşif";
    order = [...formatSlugs].sort((a, b) => usage(a) - usage(b) || a.localeCompare(b));
    why = `veri yetersiz (puanlı format ${known.length}/${formatSlugs.length}, en az 2 gerekir; puanlar: ${formatSlugs.map((s) => `${s}=${fmtScore(score(s))}`).join(", ")}) → kazanan ilan edilmedi, dengeli keşif: en az kullanılan format "${order[0]}" (${usage(order[0])} kullanım)`;
  } else {
    const ranking = [...known].sort((a, b) => (score(b) as number) - (score(a) as number) || a.localeCompare(b));
    const rest = formatSlugs.filter((s) => !ranking.includes(s));
    role = ROLE_CYCLE[cycleNo];
    if (role === "kazanan") {
      order = [...ranking, ...rest];
      why = `kazanan: en yüksek puanlı format "${ranking[0]}" (${fmtScore(score(ranking[0]))})`;
    } else if (role === "varyasyon") {
      order = [ranking[1], ranking[0], ...ranking.slice(2), ...rest];
      why = `varyasyon: ikinci en yüksek puanlı format "${ranking[1]}" (${fmtScore(score(ranking[1]))}), kazanan "${ranking[0]}" yerine`;
    } else {
      order = [...formatSlugs].sort((a, b) => usage(a) - usage(b) || (score(a) === null ? 0 : 1) - (score(b) === null ? 0 : 1) || a.localeCompare(b));
      why = `keşif: en az kullanılan format "${order[0]}" (${usage(order[0])} kullanım, puan ${fmtScore(score(order[0]))})`;
    }
    why = `[döngü ${cycleNo + 1}/${ROLE_CYCLE.length}] ${why}`;
  }

  // Dil dengesi (TR/EN): son 30 günde en az kullanılan dil; eşitse bir öncekinden farklı olan.
  const langs = [...new Set(cands.map((r) => r.lang))].sort();
  let pref: string | null = null;
  let langWhy = "";
  if (langs.length >= 2) {
    const counts = langs.map((l) => recent.filter((h) => h.lang === l).length);
    const min = Math.min(...counts);
    const lows = langs.filter((_, i) => counts[i] === min);
    const last = recent[recent.length - 1]?.lang;
    pref = lows.length === 1 ? lows[0] : (lows.find((l) => l !== last) ?? lows[0]);
    langWhy = `dil dengesi (son ${V2_COOLDOWN_DAYS} gün: ${langs.map((l, i) => `${l}=${counts[i]}`).join(" ")}) → ${pref}`;
  }

  const usesOf = (id: string) => hist.filter((h) => h.id === id).length;
  const choose = (lang: string | null) => {
    for (const slug of order) {
      const pool = cands.filter((r) => formatSlug(r.format) === slug && (lang === null || r.lang === lang));
      if (pool.length) return pool.sort((a, b) => usesOf(a.id) - usesOf(b.id) || a.id.localeCompare(b.id))[0];
    }
    return null;
  };
  let rec = pref ? choose(pref) : choose(null);
  if (!rec && pref) {
    rec = choose(null);
    langWhy += " (tercih edilen dilde aday yok, dil gevşetildi)";
  }
  if (!rec) return null;
  // Gündem: yalnız sıralama. Aday havuzu (cands) dışına çıkılmaz; dil dengesi korunur (aynı dil); kota kapalıysa hiçbir şey değişmez.
  let gundem: GundemMatch | undefined;
  let gundemWhyText = "";
  const gm = ctx.gundemFor?.(date) ?? [];
  if (gm.length) {
    const gate = gundemGate(hist, day);
    if (gate.open) {
      const base = rec;
      for (const m of gm) {
        const pool = cands.filter((r) => m.video.includes(r.id) && r.lang === base.lang);
        if (!pool.length) continue;
        const hookRank = (r: V2Record) => (m.kanca.includes((r.hookType ?? "").toLowerCase()) ? 0 : 1);
        pool.sort((a, b) => hookRank(a) - hookRank(b) || usesOf(a.id) - usesOf(b.id) || a.id.localeCompare(b.id));
        if (pool[0].id !== base.id) {
          rec = pool[0];
          gundem = m;
          gundemWhyText = `; ${gundemWhy(m)}`;
        }
        break;
      }
    } else if (gm.some((m) => cands.some((r) => m.video.includes(r.id)))) gundemWhyText = `; gündem eşleşmesi var ama uygulanmadı: ${gate.why}`;
  }
  const skipped = order[0] !== formatSlug(rec.format) ? ` — "${order[0]}" formatında uygun aday kalmadığı için "${formatSlug(rec.format)}"` : "";
  return {
    day, platform, id: rec.id, hook: rec.hook, lang: rec.lang, format: rec.format, role,
    neden: `${why}${langWhy ? `; ${langWhy}` : ""}${skipped}; seçilen ${rec.id} (${rec.lang}, ${cands.length} uygun aday)${gundemWhyText}`,
    ...(gundem ? { gundem: gundemNote(gundem) } : {}),
  };
}

/** V2_START_DAY'den `day`'e kadar yeniden oynatır; `day` günü için karar (yoksa null) ve geçmişi döndürür. */
export function replay(platform: V2Platform, day: number, ctx: DecideCtx): { today: V2Decision | null; history: V2Decision[] } {
  const hist: V2Decision[] = [];
  for (let d = V2_START_DAY; d <= day; d++) {
    if (d < day && !postsOn(platform, d)) continue;
    const dec = decideDay(platform, d, hist, ctx);
    if (dec) hist.push(dec);
  }
  const last = hist[hist.length - 1];
  return { today: last && last.day === day ? last : null, history: hist };
}

export type V2Options = {
  env?: Record<string, string | undefined>; root?: string; scoresFor?: ScoresFor; healthy?: (rec: V2Record) => boolean;
  /** Test: gündem dosyası (varsayılan <root>/gundem.json; yok/bozuksa sinyalsiz). */
  gundem?: GundemFile | null;
};
/** Ana giriş: kapı kapalıysa / uygun video yoksa null → çağıran mevcut seçimi AYNEN sürdürür. */
export function v2Pick(platform: V2Platform, day: number, opts: V2Options = {}): V2Pick | null {
  const env = opts.env ?? process.env;
  if (deneyKurulu(env)) {
    // A/B deneyi: V2 kuyruğu durur; öğrenen sistem yalnız Instagram'ın o gün atanan saatinde çıkar.
    const slot = platform === "instagram" ? deneyB(day, env) : null;
    const p = slot && v3Pick(platform, day, opts);
    return p ? { ...p, slot, neden: `A/B deneyi: öğrenen sistem, ${slot === "morning" ? "sabah" : "akşam"}` } : null;
  }
  const q = v2PickQueue(platform, day, opts);
  // 30 günü dolmuş bir V2 videosunu ikinci kez göstermektense hiç yayınlanmamış V3 videosu öne geçer.
  return (q && !q.again ? q.pick : null) ?? v3Pick(platform, day, opts) ?? q?.pick ?? null;
}
/** V2 havuzu o gün boşsa: güne sabitlenmiş, denetimden geçmiş V3 videosu (V3_QUEUE=1; yoksa null). */
export function v3Pick(platform: V2Platform, day: number, opts: V2Options = {}): V2Pick | null {
  const env = opts.env ?? process.env;
  if (!postsOn(platform, day)) return null;
  const root = opts.root ?? v2Root(env);
  const record = v3RecordFor(dateOfDay(day), root, env, opts.healthy ?? ((r) => recordHealth(r, root).ok));
  if (!record) return null;
  return {
    day, platform, id: record.id, hook: record.hook, lang: record.lang, format: record.format, role: "dengeli-keşif",
    neden: "V3 havuzu: güne planlanmış, otomatik denetimden geçmiş video",
    record, path: recordPath(record, root), slot: v2Slot(platform, day), contentId: v2ContentId(record.id, day), category: v2Category(record.format),
  };
}
function v2PickQueue(platform: V2Platform, day: number, opts: V2Options = {}): { pick: V2Pick; again: boolean } | null {
  const env = opts.env ?? process.env;
  if (!v2Live(day, env)) return null;
  const root = opts.root ?? v2Root(env);
  const queue = loadQueue(root);
  if (!queue || !queue.kayitlar.some((r) => r.approved)) return null;
  const ctx: DecideCtx = {
    queue, root,
    healthy: opts.healthy ?? ((r) => recordHealth(r, root).ok),
    scoresFor: opts.scoresFor ?? defaultScoresFor,
    gundemFor: (() => {
      const g = opts.gundem !== undefined ? opts.gundem : loadGundem(root);
      return (date: string) => pinnedMatches(g, date);
    })(),
  };
  const { today: dec, history: hist } = replay(platform, day, ctx);
  if (!dec) return null;
  const record = queue.kayitlar.find((r) => r.id === dec.id)!;
  const pick: V2Pick = { ...dec, record, path: recordPath(record, root), slot: v2Slot(platform, day), contentId: v2ContentId(record.id, day), category: v2Category(record.format) };
  return { pick, again: hist.some((h) => h.id === dec.id && h.day < day) };
}

/** Günlük kayıt (analytics) için: seçimin nedenini ve dilini taşıyan props. */
export const v2Props = (p: V2Pick) => ({
  v2: { id: p.id, role: p.role, neden: p.neden, lang: p.lang, format: p.format, sha256: p.record.sha256, platform: p.platform, ...(p.gundem ? { gundem: p.gundem } : {}) },
});

// ─── CLI ────────────────────────────────────────────────────────────────────
//   tsx scripts/v2-queue.ts preview [--days N] [--from YYYY-MM-DD]   → seçimleri yazdırır (kapıdan bağımsız, V2_QUEUE=1 varsayar)
//   tsx scripts/v2-queue.ts copy <id> <hedef.mp4>                    → doğrulayıp kopyalar (workflow render adımının yerine)
if (process.argv[1]?.replace(/\\/g, "/").endsWith("/v2-queue.ts")) {
  const [cmd, a, b] = process.argv.slice(2);
  if (cmd === "copy") {
    const rec = loadQueue()?.kayitlar.find((r) => r.id === a) ?? v3RecordById(a ?? "", v2Root());
    if (!rec || !b) throw new Error("Kullanım: v2-queue.ts copy <kayıt-id> <hedef.mp4>");
    copyVerified(rec, b);
    console.log(`✓ V2 kopyalandı: ${rec.id} → ${b}`);
  } else if (cmd === "preview") {
    const flag = (n: string, d: string) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : d);
    const from = Date.parse(flag("--from", dateOfDay(Math.max(V2_START_DAY, Math.floor(Date.now() / 86400000))))) / 86400000;
    const days = Number(flag("--days", "7"));
    for (let d = from; d < from + days; d++)
      for (const p of V2_PLATFORMS) {
        const pick = v2Pick(p, d, { env: { ...process.env, V2_QUEUE: "1" } });
        console.log(`${dateOfDay(d)} ${p.padEnd(9)} ${pick ? `${pick.slot.padEnd(7)} ${pick.id} — ${pick.neden}` : "—"}`);
      }
  } else console.log("Komutlar: preview | copy");
}
