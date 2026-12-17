import {finish} from "./finish";
import { target, taken, ytKey, igKey, istanbulDay } from "./adaptive";
import { checkInstagram } from "./upload-instagram";
// ═══════════════════════════════════════════════════════════════════════════
// render-rotation.ts — Bugünün 2 videosunu rotasyona göre render eder
//
//   npm run rotation         → bugünün 2 videosunu render et
//   npm run rotation:preview → sadece hangi 2 video seçileceğini göster
//
// Cron: 0 6 * * * cd /path && npm run rotation
// ═══════════════════════════════════════════════════════════════════════════

import { spawnSync } from "node:child_process";
import { writeFileSync, unlinkSync, mkdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { isV2Category, recordForContentId, copyVerified } from "./v2-queue";
import { getVideosForDay, dayNumber, getTodaysVideos, type SelectedVideo } from "./rotation";
import { themeFor, voiceFor } from "./variety";
import { authorize, uploadVideoFile } from "./upload-youtube";
import { postReelFromFile, recentPostTimestamps } from "./upload-instagram";
import { slotSkipReason } from "./slot-guard";
import { postToTikTokFromFile } from "./upload-tiktok";
import { buildVoiceover } from "./voiceover-build";
import { buildNarration } from "./narration";
import { measuredDuration } from "./duration";
import { assertVoiced } from "./voice-guard";
import { loadLiveVoiceover } from "./new-format-live";
import { profileLinkVerified } from "./config";
import { TTS_VOICE } from "./tts";
import { buildStoryVoice } from "./story-voice";
import { requireSpeech } from "./speech-gate";
import type { StoryVoice } from "../src/data/story-scripts";
import type { Voiceover } from "../src/components/voiceover";

const OUTPUT_DIR = join(process.cwd(), "out", "daily");

// CLI bayrakları:
//   --upload        YouTube'a da yükle
//   --now           zamanlı değil, hemen yayınla (test için)
//   --privacy <p>   --now ile birlikte gizlilik (public/unlisted/private)
const DO_UPLOAD = process.argv.includes("--upload");
const DO_INSTAGRAM = process.argv.includes("--instagram");
const DO_TIKTOK = process.argv.includes("--tiktok");
const UPLOAD_NOW = process.argv.includes("--now");
const IS_BACKUP = process.argv.includes("--backup"); // GitHub cron yedeği (slot-guard.ts)
// --slot morning|evening → sadece o slotun videosunu işle (IG zamanlı paylaşım için)
const SLOT_FILTER = process.argv.includes("--slot")
  ? process.argv[process.argv.indexOf("--slot") + 1]
  : null;
const PRIVACY = process.argv.includes("--privacy")
  ? process.argv[process.argv.indexOf("--privacy") + 1]
  : "public";

// ─── Optimal yayın saatleri (TR, UTC+3) ──────────────────────────────────
// YouTube Shorts en yüksek etkileşim: öğle 13:00 + akşam 20:00 TR
const SLOT_HOUR_TR: Record<"morning" | "evening", number> = {
  morning: 13,
  evening: 20,
};
const TR_UTC_OFFSET = 3; // TR sabit UTC+3 (DST yok)

/** Bir slot için bugünkü yayın zamanını UTC ISO döndürür. Saat geçtiyse yarına atar. */
function slotPublishAt(slot: "morning" | "evening"): string {
  const hourTR = SLOT_HOUR_TR[slot];
  const now = new Date();
  const d = new Date(
    Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate(),
      hourTR - TR_UTC_OFFSET,
      0,
      0,
    ),
  );
  // En az 20 dk sonrasına olmalı (YouTube anlık geçmiş publishAt kabul etmez)
  if (d.getTime() <= Date.now() + 20 * 60 * 1000) {
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return d.toISOString();
}

function todayStamp(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

/** Yayın günlüğü bağlamı: yeni biçim ve V2 için props (V2'de ayrıca hook metni). */
function ctxExtra(v: SelectedVideo): { props?: Record<string, unknown>; hook?: string } {
  if (!v.extraProps) return {};
  if (v.category === "newformat") return { props: v.extraProps };
  if (isV2Category(v.category)) return { props: v.extraProps, hook: String(v.extraProps.hook ?? "") || undefined };
  return {};
}

function renderOne(
  v: SelectedVideo,
  voiceover: Voiceover | null,
  storyVoice: StoryVoice | null = null,
): string {
  const outPath = join(
    OUTPUT_DIR,
    `${todayStamp()}_${v.slot}_${v.category}-${v.id}.mp4`,
  );
  if (isV2Category(v.category)) {
    // V2: video önceden üretildi ve onaylandı → Remotion render YOK; sha256 + ses/format doğrulanarak kopyalanır.
    const rec = recordForContentId(v.id);
    if (!rec) throw new Error(`V2 kaydı bulunamadı: ${v.id}`);
    copyVerified(rec, outPath);
    console.log(`\n📼 V2 hazır video → ${v.label} → ${v.id}  (${v.slot})\n   ${outPath}\n   neden: ${(v.extraProps as { v2?: { neden?: string } } | undefined)?.v2?.neden ?? "-"}`);
    return outPath;
  }
  const propsFile = join(tmpdir(), `pythia-rot-${Date.now()}-${v.slot}.json`);
  const props: Record<string, unknown> = { [v.propKey]: v.id };
  if (v.extraProps) Object.assign(props, v.extraProps);
  props.theme = themeFor(dayNumber(), v.slot); // arka plan teması + müzik ofseti (shared.tsx)
  props.profileLinkVerified = profileLinkVerified(); // 'profildeki bağlantı' yalnız doğrulanınca (varsayılan kapalı)
  if (voiceover) props.voiceover = voiceover;
  if (storyVoice) props.voice = storyVoice; // animasyonlu hikâye: iki sesli diyalog
  writeFileSync(propsFile, JSON.stringify(props));

  console.log(`\n🎬 ${v.label} → ${v.id}  (${v.slot})`);
  console.log(`   ${outPath}`);

  const result = spawnSync(
    "npx",
    ["remotion", "render", "src/index.ts", v.comp, outPath, `--props=${propsFile}`],
    { stdio: "inherit", shell: true },
  );

  try {
    unlinkSync(propsFile);
  } catch {
    // ignore
  }

  if (result.status !== 0) {
    throw new Error(`Render başarısız: ${v.label} ${v.id}`);
  }
  return outPath;
}

async function main() {
  const started=Date.now();
  const planned = target(started);
  const guarded = process.env.SLOT_GUARD==="1" && !process.argv.includes("--preview");
  const youtubeOnly = DO_UPLOAD && !DO_INSTAGRAM && !UPLOAD_NOW && SLOT_FILTER==="morning";
  if (guarded && youtubeOnly && await taken(ytKey(planned.toISOString()))) {
    console.log("YouTube slot already reserved", planned.toISOString());
    return;
  }
  if (guarded && DO_INSTAGRAM) {
    await checkInstagram();
    if(SLOT_FILTER && await taken(igKey(SLOT_FILTER))) {
      console.log("Instagram slot already reserved"); return;
    }
  }
  if (!existsSync(OUTPUT_DIR)) mkdirSync(OUTPUT_DIR, { recursive: true });

  // Upload hatalarını topla → job'ı KIRMIZIYA düşür. Eskiden her upload catch'i
  // hatayı yutup main() normal bitiyordu (exit 0), workflow yeşil kalıyordu →
  // IG token 60 günde bir ölünce günlerce sessiz kalıyordu. Artık yayın-yolu
  // (YouTube/IG) bir kez bile patlarsa çıkış kodu 1 olur, Actions kırmızı verir.
  const uploadErrors: string[] = [];

  let picks = youtubeOnly ? getVideosForDay(Math.floor(planned.getTime()/86400000),"youtube") : getTodaysVideos();
  if (SLOT_FILTER) {
    picks = picks.filter((v) => v.slot === SLOT_FILTER);
    console.log(`🎯 Slot filtresi: ${SLOT_FILTER} → ${picks.length} video`);
  }

  // Slot koruması (slot-guard.ts): IG slotu günde bir kez; geciken yedek
  // cron dispatch'in attığı slotu ikinci bir videoyla tekrar atmaz.
  // Render'dan ÖNCE — TikTok drafts'ı da mükerrer olmasın, boşuna render da yok.
  if (DO_INSTAGRAM && (SLOT_FILTER === "morning" || SLOT_FILTER === "evening") && !process.env.IG_FORCE) {
    const times = await recentPostTimestamps();
    if (!times) throw Error("Cannot verify prior posts. No publication attempted.");
    const reason = slotSkipReason({
      slot: SLOT_FILTER,
      nowMs: Date.now(),
      postTimestamps: times,
      backup: IS_BACKUP,
    });
    if (reason) {
      console.log(`⏭️ Slot koruması: ${reason} — hiçbir şey yayınlanmadı.`);
      return;
    }
  }

  console.log(`\n🌙 Pythia Rotasyon — ${todayStamp()}`);
  console.log(`   Mod: ${DO_UPLOAD ? `RENDER + UPLOAD (${PRIVACY})` : "sadece RENDER"}`);
  console.log("─".repeat(60));

  // 1) Render
  const rendered: { v: SelectedVideo; path: string; spoken: boolean }[] = [];
  for (const v of picks) {
    // Seslendirme üret. Konuşmalı olması gereken video ses olmadan render EDİLMEZ (speech-gate.ts).
    let voiceover: Voiceover | null = null;
    if (isV2Category(v.category)) {
      // V2: ses videonun içinde hazır (ffprobe ile doğrulanır); seslendirme/assertVoiced uygulanmaz.
      rendered.push({ v, path: renderOne(v, null, null), spoken: true });
      continue;
    }
    if (v.category === "newformat") {
      // Yeni biçim: ses yalnız bankadan; eksikse hata fırlar (sessiz yayın YOK).
      const nv = await loadLiveVoiceover(v.id);
      const path = renderOne(v, nv as unknown as Voiceover, null);
      rendered.push({ v, path, spoken: true });
      continue;
    }
    let speechError = "";
    try {
      let voice: string = voiceFor(dayNumber(), v.slot);
      try {
        voiceover = await buildVoiceover(v.category, v.id, voice);
      } catch (e) {
        // Seçilen ses (ör. Ahmet) alınamazsa varsayılan sese düş — video sessiz kalmasın.
        if (voice === TTS_VOICE) throw e;
        console.error(`   ⚠️ ${voice} başarısız, ${TTS_VOICE} deneniyor:`, e instanceof Error ? e.message : e);
        voice = TTS_VOICE;
        voiceover = await buildVoiceover(v.category, v.id, voice);
      }
      if (voiceover) console.log(`   🎙 Seslendirme hazır (${v.category}/${v.id}, ${voice}, tema ${themeFor(dayNumber(), v.slot)})`);
    } catch (e) {
      speechError = e instanceof Error ? e.message : String(e);
      console.error(
        `   ⚠️ Seslendirme üretilemedi (${v.category}/${v.id}):`,
        e instanceof Error ? e.message : e,
      );
    }
    // Konuşmalı biçim seslendirmesiz (sessiz) yayına ÇIKMAZ: açık hatayla durur.
    if (v.category !== "story") assertVoiced(`${v.category}/${v.id}`, buildNarration(v.category, v.id) !== null, Boolean(voiceover));
    // Animasyonlu hikâye: anlatıcı yerine iki sesli diyalog (Pi + "sen")
    let storyVoice: StoryVoice | null = null;
    if (v.category === "story") {
      try {
        storyVoice = await buildStoryVoice(v.id);
        if (storyVoice) console.log(`   🎙 Hikâye seslendirmesi hazır (story/${v.id}, iki ses)`);
      } catch (e) {
        speechError = e instanceof Error ? e.message : String(e);
        console.error(
          `   ⚠️ Hikâye seslendirmesi üretilemedi (story/${v.id}):`,
          e instanceof Error ? e.message : e,
        );
      }
    }
    try {
      requireSpeech(v.category, v.id, voiceover ?? storyVoice, speechError);
    } catch (e) {
      console.error(`   ⛔ ${e instanceof Error ? e.message : e}`);
      uploadErrors.push(`Ses ${v.label} ${v.id}: ${e instanceof Error ? e.message : e}`);
      continue;
    }
    const path = renderOne(v, voiceover, storyVoice);
    rendered.push({ v, path, spoken: Boolean(voiceover || storyVoice) });
  }

  console.log(`\n✅ ${rendered.length} video render edildi.`);

  // 2) Upload (opsiyonel)
  if (DO_UPLOAD) {
    console.log(
      `\n📤 YouTube'a yükleniyor (${UPLOAD_NOW ? `hemen, ${PRIVACY}` : "zamanlı yayın"})...`,
    );
    const auth = await authorize();
    for (const { v, path, spoken } of rendered) {
      try {
        // Zamanlı mod: slot saatinde otomatik public. Hemen mod: PRIVACY ile şimdi.
        const publishAt = UPLOAD_NOW ? undefined : youtubeOnly ? planned.toISOString() : slotPublishAt(v.slot);
        await uploadVideoFile(auth, finish(path, "youtube", v.category, v.slot, publishAt ?? istanbulDay(started), spoken), v.category, v.id, PRIVACY, publishAt, {
          slot: v.slot,
          format: isV2Category(v.category) ? v.category : v.poolKey,
          ...ctxExtra(v),
        });
      } catch (e) {
        console.error(`❌ Upload başarısız (${v.label} ${v.id}):`, e);
        uploadErrors.push(`YouTube ${v.label} ${v.id}: ${e instanceof Error ? e.message : e}`);
      }
    }
    console.log(`\n🎉 Rotasyon tamamlandı — ${rendered.length} video YouTube'da!`);
    if (!UPLOAD_NOW) {
      console.log(
        `   📅 Sabah video → 13:00 TR · Akşam video → 20:00 TR (otomatik yayın)`,
      );
      console.log(`   ℹ️ Yüklendikten sonra PC kapalı olsa bile YouTube yayınlar.`);
    }
  } else {
    console.log(`\n📋 YouTube'a yüklemek için:`);
    console.log(`   npm run rotation:test    (test → unlisted, hemen)`);
    console.log(`   npm run daily            (üretim → zamanlı yayın)`);
  }

  // 3) Instagram Reels (opsiyonel) — YouTube'dan bağımsız, anında yayın
  if (DO_INSTAGRAM) {
    console.log(`\n📸 Instagram Reels'e yükleniyor (anında yayın)...`);
    for (const { v, path, spoken } of rendered) {
      try {
        if(guarded) process.env.IG_CURRENT_SLOT=igKey(v.slot,started);
        const bitmis = finish(path, "instagram", v.category, v.slot, istanbulDay(started), spoken);
        const mediaId = await postReelFromFile(bitmis, v.category, v.id, "reels", {
          slot: v.slot,
          format: isV2Category(v.category) ? v.category : v.poolKey,
          ...ctxExtra(v),
          ...measuredDuration(bitmis),
        });
        if (mediaId === "skipped") {
          console.log(`   ⏭️ ${v.label} → atlandı (mükerrer koruması)`);
        } else {
          console.log(`   ✅ ${v.label} → Reels yayında (media ${mediaId})`);
        }
      } catch (e) {
        console.error(`   ❌ IG yayın başarısız (${v.label} ${v.id}):`, e);
        uploadErrors.push(`Instagram ${v.label} ${v.id}: ${e instanceof Error ? e.message : e}`);
      }
    }
    console.log(`\n🎉 Instagram Reels tamamlandı!`);
  }

  // 4) TikTok (opsiyonel) — drafts/inbox'a yükle; caption .tiktok.txt yanına.
  //    inbox upload caption set etmez → telefondan yayınlarken yapıştırılır.
  if (DO_TIKTOK) {
    console.log(`\n🎵 TikTok drafts'a yükleniyor...`);
    for (const { v, path, spoken } of rendered) {
      const pid = await postToTikTokFromFile(finish(path, "tiktok", v.category, v.slot, istanbulDay(started), spoken), v.category, v.id, v.slot);
      if (pid) {
        console.log(`   ✅ ${v.label} → TikTok drafts (publish_id ${pid})`);
      } else {
        console.log(`   ❌ ${v.label} → TikTok upload başarısız`);
      }
    }
    console.log(
      `\n🎉 TikTok tamamlandı — telefondan Inbox/Drafts'tan yayınla (caption .tiktok.txt'de).`,
    );
  }

  console.log();

  // Yayın-yolu (YouTube/IG) hatası varsa job'ı KIRMIZIYA düşür (sessiz kalma).
  if (uploadErrors.length > 0) {
    console.error(`\n💥 ${uploadErrors.length} yayın hatası:`);
    for (const msg of uploadErrors) console.error(`   • ${msg}`);
    // Actions annotation olarak da bas: log'a erişmeden (API: check-runs/annotations)
    // hatanın sebebi okunabilsin. Platform hata gövdeleri token içermez; yine de
    // bilinen sırlar maskelenir ve tek satıra indirilir.
    for (const msg of uploadErrors) console.log(`::error::${redactForAnnotation(msg)}`);
    process.exit(1);
  }
}

/** Annotation için: sırları maskele, satır sonlarını kaldır, uzunluğu sınırla. */
function redactForAnnotation(s: string): string {
  let out = String(s);
  for (const k of ["IG_ACCESS_TOKEN", "POSTPEER_API_KEY", "TIKTOK_CLIENT_SECRET", "GH_TOKEN"]) {
    const v = (process.env[k] || "").trim();
    if (v.length >= 8) out = out.split(v).join("***");
  }
  out = out.replace(/access_token=[^&\s"]+/gi, "access_token=***");
  return out.replace(/[\r\n]+/g, " ").slice(0, 600);
}

main().catch((e) => {
  console.error("\n💥 Rotasyon hatası:", e);
  process.exit(1);
});
