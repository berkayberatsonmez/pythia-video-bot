// ═══════════════════════════════════════════════════════════════════════════
// v2-import.ts — Teslim klasöründen V2 kuyruğunu oluşturur / günceller (TEKRAR ÇALIŞTIRILABİLİR)
//
//   tsx scripts/v2-import.ts [--src <klasör>] [--kararlar <galeri-kararları.json>] [--dry-run]
//
// Teslim: <klasör>/<id>.mp4 + <id>.json (id, marka, format, konu, hook, hook_metni, dil,
// seslendirme, muzik, sure, cta, hedef, amac, deney). Yazar: v2/queue.json ve v2/<id>.mp4.
//
//   • YENİ kayıt HER ZAMAN approved:false. Var olan kaydın approved/approvedAt alanı KORUNUR —
//     ama video içeriği değiştiyse (sha256 farklı) onay DÜŞER: onaylanan şey artık o dosya değil.
//   • Henüz üretilmekte olan dosya (json/mp4 eksik, çok yeni, ffprobe okuyamıyor) ATLANIR; sonra
//     yeniden çalıştırılınca alınır.
//   • --kararlar: galeriden inen { surum:2, kararlar:{ "pythia/<id>": { karar } } }. Yalnız
//     "Onaylandı" approved:true yapar (onay günü = bugün, İstanbul). "Revizyon"/"Reddedildi"
//     onayı GERİ ALIR. Başka markanın kararları yok sayılır.
//   • mp4 ≤ 8 MB, 9:16 h264 + aac ses; aksi hâlde kayıt alınmaz.
// ═══════════════════════════════════════════════════════════════════════════
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { profileLinkVerified } from "./config";
import { V2_BRAND, V2_MAX_BYTES, loadQueue, probeMedia, sha256File, v2Root } from "./v2-queue";
import type { V2Captions, V2Queue, V2Record } from "./v2-queue";

export type Delivery = {
  id: string; marka?: string; format: string; konu: string; hook?: string | null; hook_metni: string; dil: string;
  seslendirme: string; muzik?: string | null; sure: number; cta: string; hedef?: string; amac?: string; deney?: string | null;
  /** V3: senaryonun kendi sorusu (ilk etiketsiz satırlar). */
  aciklama?: string;
};
export const istanbulToday = (now = Date.now()) => new Date(now + 3 * 3600000).toISOString().slice(0, 10);
const MIN_AGE_MS = 20000;

// ─── Açıklamalar (marka kuralları: profil linki yok, karekod yok, iki mağaza adı, TikTok'ta mağaza/link yok;
//     eğlence notu zorunlu; kesin iddia yok: buildCaptions çıktısı lintClaims'ten geçmelidir — verify:v2-queue) ───
type Copy = { lead: string; ask: string; tag: string };
const FORMAT_COPY: Record<string, Copy> = {
  a: { lead: "Gece yarısı gelen bir mesaj. Sen ne yapardın?", ask: "Sen olsan ne yazardın? Yorumlara yaz.", tag: "#ilişki" },
  b: { lead: "Bu sahne sana tanıdık geldi mi? Rüyalar farklı okunabilir.", ask: "Sen de gördün mü? Rüyanı yorumlara yaz.", tag: "#rüyatabiri" },
  c: { lead: "Pythia'da bir bakış: yorum olarak oku, eğlen.", ask: "Aklındaki burç çiftini yorumlara yaz.", tag: "#burçuyumu" },
  h: { lead: "Burç mizahı: herkes içinden kendinden bir parça bulabilir.", ask: "Bu videoyu o burca gönder.", tag: "#burçlar" },
};
const GENERIC: Copy = { lead: "Pythia'dan kısa bir an.", ask: "Sen ne düşünüyorsun? Yorumlara yaz.", tag: "#mistik" };
const DISCLAIMER = "* Yalnızca eğlence amaçlıdır.";

/** V3 açıklamasından etiket satırları dışındaki ilk 140 karakter. */
export const v3Ask = (a?: string): string =>
  (a ?? "").split("\n").map((x) => x.trim()).filter((x) => x && !x.startsWith("#")).join(" ").slice(0, 140).trim();
export function buildCaptions(d: Delivery, env: Record<string, string | undefined> = process.env): V2Captions {
  const q = v3Ask(d.aciklama);
  const c = q ? { ...GENERIC, ask: q } : FORMAT_COPY[d.format.trim().charAt(0).toLowerCase()] ?? GENERIC;
  const hook = d.hook_metni.trim();
  const verified = profileLinkVerified(env);
  const igTags = [...new Set(["#pythia", "#burç", c.tag, "#mistik", "#rüya"])].slice(0, 5).join(" ");
  const instagram = [
    hook, c.lead, "", c.ask, "",
    "🔮 Pythia — AI ile rüya tabiri, tarot, burç, numeroloji",
    verified ? "📱 Pythia — bağlantı bio'da" : "📱 Pythia — App Store ve Google Play'de",
    "", igTags, "", DISCLAIMER,
  ].join("\n");
  const tiktok = [hook, c.ask, "Eğlence amaçlıdır.", [...new Set(["#pythia", "#burç", c.tag])].join(" ")].join("\n");
  const title = `${hook} #shorts`;
  const youtubeTitle = title.length > 100 ? `${hook.slice(0, 89).trimEnd()}… #shorts` : title;
  const youtubeDescription = [
    c.lead, c.ask, "",
    "📱 Pythia — AI ile rüya tabiri, tarot, burç, numeroloji",
    "🌍 8 dilde, 175 ülkede",
    verified ? "Pythia’yı kanal profilinde bulabilirsin." : "Pythia’yı App Store ve Google Play’de bulabilirsin.",
    "", "#Shorts #Pythia #burç", "", DISCLAIMER,
  ].join("\n");
  return { instagram, tiktok, youtubeTitle, youtubeDescription };
}

// ─── İçe aktarma ────────────────────────────────────────────────────────────
export type ImportReport = { added: string[]; updated: string[]; unchanged: string[]; skipped: { id: string; reason: string }[]; reset: string[] };

export function importDir(src: string, root: string, opts: { dryRun?: boolean; now?: number; env?: Record<string, string | undefined> } = {}): { queue: V2Queue; report: ImportReport } {
  const now = opts.now ?? Date.now();
  const queue: V2Queue = loadQueue(root) ?? { surum: 1, kayitlar: [] };
  const byId = new Map(queue.kayitlar.map((r) => [r.id, r]));
  const report: ImportReport = { added: [], updated: [], unchanged: [], skipped: [], reset: [] };
  const skip = (id: string, reason: string) => report.skipped.push({ id, reason });
  if (!opts.dryRun) mkdirSync(root, { recursive: true });

  for (const name of readdirSync(src).filter((f) => f.endsWith(".json")).sort()) {
    const id = name.slice(0, -5);
    const mp4 = join(src, `${id}.mp4`);
    if (!/^[a-z0-9-]+$/.test(id)) { skip(id, "geçersiz id (yalnız a-z 0-9 -)"); continue; }
    if (!existsSync(mp4)) { skip(id, "mp4 henüz yok (üretiliyor olabilir)"); continue; }
    let d: Delivery;
    try { d = JSON.parse(readFileSync(join(src, name), "utf8")); } catch { skip(id, "json okunamadı (yazılıyor olabilir)"); continue; }
    if ((d.marka ?? V2_BRAND) !== V2_BRAND) { skip(id, `başka marka (${d.marka})`); continue; }
    if (d.id !== id || !d.format || !d.hook_metni || !d.dil || !d.seslendirme || !d.cta || typeof d.sure !== "number") { skip(id, "json alanları eksik/uyumsuz"); continue; }
    const st = statSync(mp4);
    if (now - st.mtimeMs < MIN_AGE_MS) { skip(id, "mp4 çok yeni, hâlâ yazılıyor olabilir"); continue; }
    if (st.size > V2_MAX_BYTES) { skip(id, `mp4 ${(st.size / 1048576).toFixed(1)} MB > ${V2_MAX_BYTES / 1048576} MB`); continue; }
    const media = probeMedia(mp4, d.sure);
    if (!media.ok) { skip(id, `ses/format: ${media.problems.join("; ")}`); continue; }

    const sha = sha256File(mp4);
    const prev = byId.get(id);
    const keepApproval = !!prev && prev.sha256 === sha;
    const rec: V2Record = {
      id, file: `v2/${id}.mp4`, sha256: sha, format: d.format, topic: d.konu, hook: d.hook_metni.trim(), hookType: d.hook ?? null,
      lang: d.dil, voice: d.seslendirme, cta: d.cta, durationSec: Math.round((media.durationSec ?? d.sure) * 10) / 10,
      approved: keepApproval ? prev!.approved : false,
      approvedAt: keepApproval ? (prev!.approvedAt ?? null) : null,
      captions: buildCaptions(d, opts.env),
    };
    if (prev && !keepApproval && prev.approved) report.reset.push(id);
    if (!opts.dryRun) {
      const dest = join(root, `${id}.mp4`);
      if (!existsSync(dest) || sha256File(dest) !== sha) copyFileSync(mp4, dest);
    }
    if (!prev) report.added.push(id);
    else if (JSON.stringify(prev) !== JSON.stringify(rec)) report.updated.push(id);
    else report.unchanged.push(id);
    byId.set(id, rec);
  }
  queue.kayitlar = [...byId.values()].sort((a, b) => a.id.localeCompare(b.id));
  if (!opts.dryRun) writeFileSync(join(root, "queue.json"), JSON.stringify(queue, null, 2) + "\n");
  return { queue, report };
}

export type Kararlar = { surum?: number; kararlar?: Record<string, { karar?: string }> };
export function applyDecisions(queue: V2Queue, k: Kararlar, today: string): { approved: string[]; revoked: string[]; unknown: string[] } {
  const out = { approved: [] as string[], revoked: [] as string[], unknown: [] as string[] };
  if (k.surum !== 2 || !k.kararlar) throw new Error("Karar dosyası tanınmadı (surum:2 ve kararlar bekleniyor)");
  for (const [key, v] of Object.entries(k.kararlar)) {
    const [brand, id] = key.split("/");
    if (brand !== V2_BRAND) continue;
    const rec = queue.kayitlar.find((r) => r.id === id);
    if (!rec) { out.unknown.push(id); continue; }
    if (v.karar === "Onaylandı") {
      if (!rec.approved) { rec.approved = true; rec.approvedAt = today; out.approved.push(id); }
    } else if (v.karar === "Revizyon" || v.karar === "Reddedildi") {
      if (rec.approved) { rec.approved = false; rec.approvedAt = null; out.revoked.push(id); }
    }
  }
  return out;
}

if (process.argv[1]?.replace(/\\/g, "/").endsWith("/v2-import.ts")) {
  const flag = (n: string) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : undefined);
  const dryRun = process.argv.includes("--dry-run");
  const root = v2Root();
  const src = flag("--src");
  let queue: V2Queue = loadQueue(root) ?? { surum: 1, kayitlar: [] };
  if (src) {
    const r = importDir(resolve(src), root, { dryRun });
    queue = r.queue;
    console.log(`İçe aktarma${dryRun ? " (kuru)" : ""}: +${r.report.added.length} yeni, ~${r.report.updated.length} güncellendi, =${r.report.unchanged.length} aynı, ${r.report.skipped.length} atlandı`);
    for (const id of r.report.added) console.log("  + ", id, "(approved:false)");
    for (const id of r.report.reset) console.log("  ! ", id, "video değişti → onay düşürüldü");
    for (const s of r.report.skipped) console.log("  – ", s.id, ":", s.reason);
  }
  const kf = flag("--kararlar");
  if (kf) {
    const res = applyDecisions(queue, JSON.parse(readFileSync(resolve(kf), "utf8")), istanbulToday());
    console.log(`Kararlar: ${res.approved.length} onaylandı, ${res.revoked.length} onay geri alındı, ${res.unknown.length} bilinmeyen id`);
    for (const id of res.approved) console.log("  ✓ ", id);
    for (const id of res.revoked) console.log("  ✗ ", id);
    for (const id of res.unknown) console.log("  ? ", id);
    if (!dryRun) writeFileSync(join(root, "queue.json"), JSON.stringify(queue, null, 2) + "\n");
  }
  if (!src && !kf) console.log("Kullanım: v2-import.ts [--src <klasör>] [--kararlar <dosya>] [--dry-run]");
}
