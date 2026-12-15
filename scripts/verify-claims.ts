// ═══════════════════════════════════════════════════════════════════════════
// verify-claims.ts — ESKİ içerik havuzlarında kesin/yanıltıcı ifade denetimi.
//
// new-formats/lint.ts CERTAINTY listesini (genişletilmiş hâliyle) TÜM havuzlara,
// TÜM buildNarration çıktılarına, caption/başlık/ilk yorum/TikTok metinlerine
// uygular. Sentetik kötü örnekler lint'in gerçekten ateşlendiğini kanıtlar.
// Allowlist yalnız YAZILI GEREKÇEYLE (ALLOW). Kullanım: npm run verify:claims
// (CLAIMS_DUMP=1 → tüm metinleri /tmp/claims-dump.json'a yazar.)
// ═══════════════════════════════════════════════════════════════════════════
import { writeFileSync } from "node:fs";
import { CERTAINTY, FORBIDDEN_TOPICS, HEDGE, type LintIssue } from "../src/new-formats/lint";
import { DREAM_SYMBOLS } from "../src/data/dream-symbols";
import { TAROT_CARDS } from "../src/data/tarot-cards";
import { NUMBERS } from "../src/data/numbers";
import { ZODIAC_SIGNS } from "../src/data/zodiac-signs";
import { MANIFESTATIONS } from "../src/data/manifestation";
import { ZODIAC_RANKINGS } from "../src/data/zodiac-rankings";
import { SEASON_RANKINGS } from "../src/data/zodiac-season-rankings";
import { ZODIAC_BEHAVIORS } from "../src/data/zodiac-behaviors";
import { ZODIAC_COMPATIBILITY } from "../src/data/zodiac-compatibility";
import { NAMES } from "../src/data/names";
import { NAME_HOOKS } from "../src/data/name-hooks";
import { NUMBER_COMPAT, nameNumber, nameNumberLine } from "../src/data/name-number";
import { STORY_SCRIPTS, storySpeech } from "../src/data/story-scripts";
import { PLANET_COPY, MOON_COPY } from "../src/data/sky-copy";
import { POOLS } from "./rotation";
import { buildNarration } from "./narration";
import { buildMetadata, buildInstagramCaption, buildFirstComment, buildTikTokMetadata } from "./metadata";
import { buildSkyCard, skyEventForDay, dateToDay } from "./sky-events";
import { speechText } from "./story-voice";

// ─── Eski içerik için EK desenler (CERTAINTY'ye ek) ──────────────────────
// (a) kişi/izleyici hakkında kesin gelecek/olgu, (d) uydurma aciliyet/istatistik.
export const EXTRA: { re: RegExp; label: string }[] = [
  { re: /habercisi/iu, label: "habercisidir" },
  { re: /(^|[^\p{L}])(işaretidir|işaretidir|müjdesidir|müjdecisi)/iu, label: "X'in işaretidir" },
  { re: /geri dönüşü yok/iu, label: "geri dönüşü yok" },
  { re: /ruh eşin(?![\p{L}])/iu, label: "ruh eşin" },
  { re: /tesadüf değil/iu, label: "tesadüf değil" },
  { re: /(^|[^\p{L}])kesinlikle/iu, label: "kesinlikle" },
  { re: /(^|[^\p{L}])(hiç kimse|kimse bilmiyor|kimsenin bilmediği)/iu, label: "mutlak iddia" },
  { re: /(^|[^\p{L}])(bilimsel|araştırmalara göre|uzmanlara göre|istatistik|yüzde \d+|%\s*\d+)/iu, label: "uydurma kaynak/istatistik" },
  { re: /(^|[^\p{L}])(son şans|hemen şimdi|bugün son|kaçırma sakın|aksi hâlde|aksi halde)/iu, label: "uydurma aciliyet" },
  { re: /(aldatılıyorsun|aldatıyor|aldatıyorsun|ihanet ediyor|ayrılacaksınız|ölecek|hastalan|hamile kal|hamilesin|zengin olacaksın|para gelecek|piyango)/iu, label: "korkutucu/kesin iddia" },
  { re: /(^|[^\p{L}])(şüphesiz|kaçınılmaz|elbette|tabii ki|herkes aynı|her şeyi çözer|her şey değişecek)/iu, label: "mutlak ifade" },
  { re: /(^|[^\p{L}])(belli etmez|asla belli)/iu, label: "kesin kişilik iddiası" },
  { re: /evren\s+(sana|seni|bana|beni|benden|seninle|bugün|duy|dinli|ödül|aç|çalış|'evet'|temiz)/iu, label: "evren iddiası" },
  { re: /(yolda|kapıda)\s*[.!?…—]*\s*$|kapına geliyor|yakında geliyor/imu, label: "kesin gelecek vaadi" },
];

/** YAZILI GEREKÇELİ allowlist: tam metin → gerekçe. Gerekçesiz giriş yok. */
// `onlyTopic: true` → yalnız "konu:" etiketli (yorum çerçevesiz konu) bulguyu muaf tutar;
// kesinlik sözcükleri (kesin*, asla, ...) hiçbir allowlist girdisiyle muaf OLMAZ.
export const ALLOW: { match: RegExp; reason: string; onlyTopic: boolean }[] = [
  {
    match: /^(#?[\p{L}]+|#[\p{L}]+(\s+#[\p{L}]+)*)$/u,
    reason: "Tek sözcük konu/sembol adı ya da hashtag (ör. 'BEBEK', 'PARA', '#bebek'): video konusunun adıdır, kişi hakkında iddia içermez.",
    onlyTopic: true,
  },
  {
    match: /(rüya|tarot|kart)/iu,
    reason: "Satır rüya sembolünü ya da kartı ADIYLA anıyor (başlık, soru, hook: 'Rüyada para görmek ne anlama gelir?', 'Ölüm kartı çıktı'). Konu adı iddia değildir; yorum cümleleri ayrıca ve çerçeveli yazılır, yukarıdaki kesinlik taramasından geçer.",
    onlyTopic: true,
  },
  {
    match: /tomar kâğıt para/iu,
    reason: "Hikâye diyaloğunda karakterin rüya anlatımı (iddia değil, sahne repliği).",
    onlyTopic: true,
  },
  {
    match: /^(#|\*|Bugün senin tarot kartın|Bugünün kartı)/iu,
    reason: "Hashtag satırı ya da kart adını söyleyen sabit başlık kalıbı.",
    onlyTopic: true,
  },
];

const RULES = [...CERTAINTY, ...EXTRA];
// Yasak konular (ölüm/sağlık/para/aldatma/hamilelik) eski içerikte SEMBOL/TEMA adı olarak geçebilir
// ("Rüyada para", "Ölüm kartı"). Bu yüzden yalnız YORUM ÇERÇEVESİ (HEDGE: yorum, derler, -ebilir...)
// TAŞIMAYAN satırda konu geçerse ihlaldir: çerçevesiz konu = kesin iddia riski.
export function lintClaims(where: string, text: string): LintIssue[] {
  const out: LintIssue[] = [];
  for (const { re, label } of RULES) if (re.test(text)) out.push({ where, text, label });
  if (!HEDGE.test(text)) for (const { re, label } of FORBIDDEN_TOPICS) if (re.test(text)) out.push({ where, text, label: `konu:${label} (yorum çerçevesiz)` });
  return out;
}

export type Item = { where: string; text: string };

function walk(where: string, v: unknown, out: Item[], key = ""): void {
  if (typeof v === "string") {
    if (/^(id|signId|sign1Id|sign2Id|icon|iconType|searchVolume|hashtag|kind|scene|emotion|speaker|comp|key)$/.test(key)) return;
    if (v.length > 2) out.push({ where: `${where}.${key}`, text: v });
  } else if (Array.isArray(v)) v.forEach((x, i) => walk(`${where}[${i}]`, x, out, key));
  else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) walk(where, x, out, k);
}

export function collectAll(): Item[] {
  const out: Item[] = [];
  const pools: [string, unknown][] = [
    ["dream-symbols", DREAM_SYMBOLS], ["tarot-cards", TAROT_CARDS], ["numbers", NUMBERS],
    ["zodiac-signs", ZODIAC_SIGNS], ["manifestation", MANIFESTATIONS], ["zodiac-rankings", ZODIAC_RANKINGS],
    ["season-rankings", SEASON_RANKINGS], ["zodiac-behaviors", ZODIAC_BEHAVIORS],
    ["zodiac-compatibility", ZODIAC_COMPATIBILITY], ["names", NAMES], ["story-scripts", STORY_SCRIPTS],
    ["planet-copy", PLANET_COPY], ["moon-copy", MOON_COPY], ["number-compat", NUMBER_COMPAT],
  ];
  for (const [n, v] of pools) walk(n, v, out);
  NAME_HOOKS.forEach((h, i) => out.push({ where: `name-hooks[${i}]`, text: h("Ayşe") }));
  for (const nm of NAMES.slice(0, 3)) out.push({ where: `name-number-line:${nm.id}`, text: nameNumberLine(nameNumber(nm.name)) });
  for (const s of STORY_SCRIPTS) storySpeech(s).forEach((p) => out.push({ where: `story-speech:${s.id}:${p.key}`, text: speechText(p.text) }));

  // buildNarration / metadata / caption / ilk yorum / TikTok — her havuzun her id'si
  for (const pool of Object.values(POOLS)) {
    for (const id of pool.ids) {
      const w = `${pool.category}/${id}`;
      for (const theme of pool.category === "dream" ? ["", "repeat", "emotion"] : [""]) {
        process.env.REEL_THEME = theme;
        const n = buildNarration(pool.category, id);
        if (n) for (const [k, t] of Object.entries(n)) out.push({ where: `narration:${w}:${theme}:${k}`, text: t });
      }
      process.env.REEL_THEME = "";
      const opts = { date: "2026-12-16", slot: "morning" as const, trends: [] as string[] };
      try {
        const m = buildMetadata(pool.category, id, opts);
        out.push({ where: `yt-title:${w}`, text: m.title }, { where: `yt-desc:${w}`, text: m.description });
        out.push({ where: `ig:${w}`, text: buildInstagramCaption(pool.category, id, opts) });
        out.push({ where: `comment:${w}`, text: buildFirstComment(pool.category, id) });
        out.push({ where: `tt:${w}`, text: buildTikTokMetadata(pool.category, id, opts).caption });
      } catch (e) {
        out.push({ where: `ERR:${w}`, text: String(e) });
      }
    }
  }
  // Gök gündemi: önümüzdeki ~2 yıl
  const start = dateToDay("2026-12-16");
  for (let d = start; d < start + 760; d++) {
    const ev = skyEventForDay(d);
    if (!ev) continue;
    const card = buildSkyCard(ev);
    walk(`sky-card:${ev.id}`, card, out);
    const n = buildNarration("sky", ev.id);
    if (n) for (const [k, t] of Object.entries(n)) out.push({ where: `narration:sky/${ev.id}:${k}`, text: t });
    try {
      const m = buildMetadata("sky", ev.id, { date: ev.eventDate, slot: "morning", trends: [] });
      out.push({ where: `yt-title:sky/${ev.id}`, text: m.title }, { where: `yt-desc:sky/${ev.id}`, text: m.description });
      out.push({ where: `ig:sky/${ev.id}`, text: buildInstagramCaption("sky", ev.id, { date: ev.eventDate, slot: "morning", trends: [] }) });
    } catch (e) {
      out.push({ where: `ERR:sky/${ev.id}`, text: String(e) });
    }
  }
  return out;
}

function allowed(text: string, label: string): string | null {
  for (const a of ALLOW) if (a.match.test(text) && (!a.onlyTopic || label.startsWith("konu:"))) return a.reason;
  return null;
}

// ─── Sentetik kötü örnekler: lint gerçekten ateşlenmeli ───────────────────
const BAD = [
  "Bu rüya geri dönüşü yoktur demektir.",
  "Kesinlikle iyi değildir.",
  "Bu burç asla belli etmez.",
  "Mutlaka para gelecek.",
  "Bu sayı bir değişimin habercisidir.",
  "Her şeyi çözer, garanti.",
  "%100 uyumlu, ruh eşin bu.",
  "Bilimsel olarak kanıtlanmış bir gerçek.",
  "Hemen şimdi harekete geç, son şans.",
  "Seni aldatıyor, aldatılıyorsun.",
  "Her zaman, daima böyledir.",
  "Evren bugün seninle konuşuyor.",
  "Büyük bir dönüşüm yolda.",
  "Bu kart kimsenin bilmediği gerçeği söylüyor, tesadüf değil.",
];
const GOOD = [
  "Rüya yorumlarında yılan genelde bir dönüşümle ilişkilendirilir.",
  "Koç burçları acele edebilir, derler.",
];

function main(): void {
  let fail = 0;
  // 1) lint ateşleniyor mu?
  for (const b of BAD) {
    if (lintClaims("sentetik", b).length === 0) {
      console.error(`✗ lint ateşlenmedi (sentetik kötü örnek): ${b}`);
      fail++;
    }
  }
  for (const g of GOOD) {
    const r = lintClaims("sentetik-iyi", g);
    if (r.length) {
      console.error(`✗ lint yanlış pozitif (sentetik iyi örnek): ${g} → ${r.map((x) => x.label)}`);
      fail++;
    }
  }
  console.log(`✓ lint sentetik: ${BAD.length} kötü örneğin hepsi yakalandı, ${GOOD.length} iyi örnek temiz`);
  // 2) gerçek içerik
  const items = collectAll();
  if (process.env.CLAIMS_DUMP) writeFileSync("/tmp/claims-dump.json", JSON.stringify(items, null, 1));
  let hits = 0;
  let allowedN = 0;
  const seen = new Set<string>();
  for (const it of items) {
    // metin satır satır (caption çok satırlı)
    for (const line of it.text.split("\n")) {
      const issues = lintClaims(it.where, line);
      for (const is of issues) {
        const why = allowed(line, is.label);
        if (why) { allowedN++; continue; }
        const k = `${is.label}|${line}`;
        if (seen.has(k)) continue;
        seen.add(k);
        hits++;
        console.error(`✗ [${is.label}] ${it.where}: ${line.slice(0, 160)}`);
      }
    }
  }
  console.log(`taranan metin: ${items.length}; allowlist (gerekçeli) eşleşme: ${allowedN}; benzersiz ihlal: ${hits}`);
  fail += hits;
  if (fail) {
    console.error(`\n✗ verify:claims BAŞARISIZ (${fail})`);
    process.exit(1);
  }
  console.log("✓ verify:claims geçti");
}

if (process.argv[1]?.endsWith("verify-claims.ts")) main();
