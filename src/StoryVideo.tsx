// ═══════════════════════════════════════════════════════════════════════════
// StoryVideo — animasyonlu, senaryolu rüya hikâyesi (v2)
//
// Maskot "Pi": ay başlı, mor pelerinli küçük kâhin. Senaryo StoryScript
// prop'u ile gelir (src/data/story-scripts.ts).
//
// Akış: RÜYA anı (senaryonun sahnesinde, kanca cümlesi) → kamera yatak
// odasına kayar → uyanış (ekran sarsıntısı + yakınlaşma) → diyalog →
// Pi'nin yorumu → ters köşe → CTA.
//
// v2: iki sesli seslendirme (`voice` prop'u; scripts/story-voice.ts),
// sentezlenmiş ses efektleri (public/sfx), yüz ifadeleri (senaryo satırındaki
// `emotion`), sahne arka planları (`scene`), kelime kelime vurgulanan
// (karaoke) altyazı. Ses yoksa süreler metin uzunluğundan hesaplanır.
//
// Güvenli alan: üst %12 (y < 230) ve alt %20 (y > 1536) boş bırakılır.
// ═══════════════════════════════════════════════════════════════════════════
import React from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  Img,
  interpolate,
  Sequence,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { BackgroundMusic, EntertainmentNote, GOLD } from "./components/shared";
import {
  lineSeconds,
  storyAppLine,
  storyLabel,
  storyMeanings,
  type HumanEmotion,
  type PiEmotion,
  type Speaker,
  type StoryLine,
  type StoryScene,
  type StoryScript,
  type StoryVoice,
  type VoiceClip,
} from "./data/story-scripts";

const FPS = 30;
const W = 1080;
const DREAM_SEC = 1.15; // rüya anı; sonra kamera yatak odasına kayar
const PAN_FRAMES = 14;
const HOOK_MIN_SEC = 3.6;
const INTRO_SEC = 2.2;
const MEANING_SEC = 3.3;
const CTA_SEC = 3.8;
const VOICE_PAD_SEC = 0.35; // klip sonrası nefes
const VOICE_DELAY = 3; // balon açıldıktan sonra sesin başlaması (kare)
const FONT = "Inter, 'Helvetica Neue', Arial, sans-serif";

const PAN_START = Math.round(DREAM_SEC * FPS);
/** Uyanış karesi: kamera yatak odasına vardığı an */
export const WAKE_FRAME = PAN_START + PAN_FRAMES;

// ─── Zaman çizelgesi ───────────────────────────────────────────────────────
type BeatBase = {
  from: number;
  dur: number;
  /** konuşan (yoksa null) ve konuştuğu kare sayısı (ağız animasyonu) */
  speaker: Speaker | null;
  talkFrames: number;
  clip?: VoiceClip;
  text: string;
  piEmotion: PiEmotion;
  humanEmotion: HumanEmotion;
};
type Beat =
  | (BeatBase & { kind: "hook" })
  | (BeatBase & { kind: "line"; line: StoryLine })
  | (BeatBase & { kind: "intro" })
  | (BeatBase & { kind: "meaning"; index: number; n: number })
  | (BeatBase & { kind: "cta" });

const sec = (s: number) => Math.round(s * FPS);

/** Ses varsa klip süresi + nefes; yoksa okuma süresi. En az `min` saniye. */
function beatFrames(clip: VoiceClip | undefined, silentSec: number, min: number, pad = VOICE_PAD_SEC) {
  if (clip) return Math.max(sec(min), VOICE_DELAY + sec(clip.dur + pad));
  return sec(silentSec);
}
function talkOf(clip: VoiceClip | undefined, dur: number) {
  return clip ? VOICE_DELAY + sec(clip.dur) : Math.max(1, dur - 10);
}

export function buildTimeline(script: StoryScript, voice?: StoryVoice): Beat[] {
  const beats: Beat[] = [];
  const meanings = storyMeanings(script);
  let t = 0;
  let pi: PiEmotion = "mutlu";
  let human: HumanEmotion = script.hookEmotion;
  const ctaPi: PiEmotion = [...script.dialog, ...script.punchline].some(
    (l) => l.speaker === "pi" && l.emotion === "gulen",
  )
    ? "gulen"
    : "mutlu";
  const push = (b: Beat) => {
    beats.push(b);
    t += b.dur;
  };
  const lineBeat = (line: StoryLine, clip?: VoiceClip): Beat => {
    if (line.speaker === "pi") pi = line.emotion as PiEmotion;
    else human = line.emotion as HumanEmotion;
    const dur = beatFrames(clip, lineSeconds(line), 1.5);
    return {
      kind: "line",
      from: t,
      dur,
      line,
      speaker: line.speaker,
      talkFrames: talkOf(clip, dur),
      clip,
      text: line.text,
      piEmotion: pi,
      humanEmotion: human,
    };
  };

  // Kanca: rüya anı + uyanış (insan kanca cümlesini söyler)
  {
    const clip = voice?.hook;
    const silent = Math.max(HOOK_MIN_SEC, lineSeconds({ speaker: "insan", text: script.hook, emotion: "korkmus" }) + 1.3);
    const dur = clip ? Math.max(sec(HOOK_MIN_SEC), 2 + sec(clip.dur + 0.6)) : sec(silent);
    push({
      kind: "hook",
      from: t,
      dur,
      speaker: "insan",
      talkFrames: clip ? 2 + sec(clip.dur) : dur - 12,
      clip,
      text: script.hook,
      piEmotion: pi,
      humanEmotion: human,
    });
  }
  script.dialog.forEach((line, i) => push(lineBeat(line, voice?.dialog[i])));
  {
    pi = "dusunceli";
    const clip = voice?.intro;
    const dur = beatFrames(clip, INTRO_SEC, 1.8);
    push({ kind: "intro", from: t, dur, speaker: "pi", talkFrames: talkOf(clip, dur), clip, text: script.meaningIntro, piEmotion: pi, humanEmotion: human });
  }
  script.meaningIndexes.forEach((index, i) => {
    pi = "mutlu";
    const clip = voice?.meanings[i];
    const dur = beatFrames(clip, MEANING_SEC, 2.6, 0.45);
    push({
      kind: "meaning",
      from: t,
      dur,
      index,
      n: i + 1,
      speaker: "pi",
      talkFrames: talkOf(clip, dur),
      clip,
      text: meanings[index].desc,
      piEmotion: pi,
      humanEmotion: human,
    });
  });
  script.punchline.forEach((line, i) => push(lineBeat(line, voice?.punchline[i])));
  {
    const clip = voice?.cta;
    const dur = clip ? Math.max(sec(3.0), VOICE_DELAY + sec(clip.dur + 1.0)) : sec(CTA_SEC);
    push({
      kind: "cta",
      from: t,
      dur,
      speaker: "pi",
      talkFrames: talkOf(clip, dur),
      clip,
      text: script.ctaQuestion,
      piEmotion: ctaPi,
      humanEmotion: "rahat",
    });
  }
  return beats;
}

export function storyDurationFrames(script: StoryScript, voice?: StoryVoice): number {
  return buildTimeline(script, voice).reduce((s, b) => s + b.dur, 0);
}

// ─── Metin: **vurgu** + kelime kelime (karaoke) ────────────────────────────
// Parça: boşlukla ayrılan kelime ya da kelimeye yapışık vurgu/noktalama
// ("**kafanda**." → "kafanda" + "."). Yapışık parçalar aynı satır kutusunda
// kalır, nokta tek başına alt satıra düşmez.
type Piece = { text: string; strong: boolean; weight: number; glue: boolean };

function splitPieces(text: string): (Piece | "space" | "br")[] {
  const out: (Piece | "space" | "br")[] = [];
  let afterSpace = true;
  text.split(/(\*\*[^*]+\*\*)/g).forEach((part) => {
    const strong = part.startsWith("**");
    const body = strong ? part.slice(2, -2) : part;
    body
      .split(/(\s+)/)
      .filter((w) => w.length > 0)
      .forEach((w) => {
        if (/^\s+$/.test(w)) {
          out.push(w.includes("\n") ? "br" : "space");
          afterSpace = true;
          return;
        }
        // noktalama sonrası kısa duraklama payı
        const pause = /[.,!?…:;]$/.test(w) ? 3 : 0;
        out.push({ text: w, strong, weight: w.length + 1 + pause, glue: !afterSpace });
        afterSpace = false;
      });
  });
  return out;
}

/** progress 0..1: konuşulan kısmın oranı. Şu anki kelime vurgulanır, gelecekler soluk. */
const Karaoke: React.FC<{ text: string; accent: string; progress: number; current?: string }> = ({
  text,
  accent,
  progress,
  current = accent,
}) => {
  const items = splitPieces(text);
  const pieces = items.filter((x): x is Piece => typeof x !== "string");
  const total = pieces.reduce((s, w) => s + w.weight, 0) || 1;
  const spoken = progress * total;
  const done = progress >= 1;
  // yapışık parçaları tek kutuda topla
  const groups: (Piece[] | "space" | "br")[] = [];
  for (const it of items) {
    if (typeof it === "string") groups.push(it);
    else if (it.glue && groups.length && Array.isArray(groups[groups.length - 1]))
      (groups[groups.length - 1] as Piece[]).push(it);
    else groups.push([it]);
  }
  let acc = 0;
  return (
    <>
      {groups.map((g, gi) => {
        if (g === "space") return <span key={gi}> </span>;
        if (g === "br") return <br key={gi} />;
        return (
          <span key={gi} style={{ display: "inline-block", whiteSpace: "nowrap" }}>
            {g.map((w, i) => {
              const start = acc;
              acc += w.weight;
              const state = spoken >= acc ? "done" : spoken >= start ? "now" : "next";
              return (
                <span
                  key={i}
                  style={{
                    color: state === "now" && !done ? current : w.strong ? accent : undefined,
                    fontWeight: w.strong ? 900 : undefined,
                    opacity: state === "next" && !done ? 0.5 : 1,
                  }}
                >
                  {w.text}
                </span>
              );
            })}
          </span>
        );
      })}
    </>
  );
};

function karaokeProgress(local: number, beat: BeatBase, delay = VOICE_DELAY): number {
  const span = beat.clip ? sec(beat.clip.dur) : Math.max(1, beat.talkFrames);
  const start = beat.clip ? delay : 0;
  return interpolate(local - start, [0, span], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
}

/** CTA klibi soru + kapanış cümlesini okur; karaoke yalnız sorunun payına yayılır. */
function ctaProgress(local: number, beat: BeatBase, question: string): number {
  const p = karaokeProgress(local, beat);
  if (!beat.clip) return p;
  const share = question.length / Math.max(question.length, beat.clip.text.replace(/\*\*/g, "").length);
  return Math.min(1, p / Math.max(0.2, share));
}

// ─── Sahneler ──────────────────────────────────────────────────────────────
const Twinkles: React.FC<{ n: number; seed: number; top?: number; height?: number }> = ({
  n,
  seed,
  top = 0,
  height = 900,
}) => {
  const frame = useCurrentFrame();
  return (
    <>
      {Array.from({ length: n }).map((_, i) => {
        const x = (i * 197 + seed * 53) % W;
        const y = top + ((i * 131 + seed * 17) % height);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x,
              top: y,
              width: 5 + (i % 3) * 2,
              height: 5 + (i % 3) * 2,
              borderRadius: 6,
              background: "#fff",
              opacity: 0.25 + 0.6 * Math.abs(Math.sin((frame + i * 11) / 17)),
            }}
          />
        );
      })}
    </>
  );
};

const Bedroom: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg, #120a2a 0%, #24124d 55%, #2e1760 100%)" }}>
      {/* pencere */}
      <div
        style={{
          position: "absolute",
          left: 720,
          top: 720,
          width: 250,
          height: 290,
          borderRadius: 125,
          background: "linear-gradient(180deg,#0b1236,#1d2a6b)",
          border: "14px solid #3b2475",
          overflow: "hidden",
          opacity: 0.55,
        }}
      >
        <div
          style={{
            position: "absolute",
            left: 130,
            top: 50,
            width: 64,
            height: 64,
            borderRadius: 32,
            background: "#f3e9c6",
            boxShadow: "0 0 40px #f3e9c688",
          }}
        />
        {[0, 1, 2, 3, 4].map((i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              left: 30 + i * 52,
              top: 180 + ((i * 37) % 110),
              width: 6,
              height: 6,
              borderRadius: 3,
              background: "#fff",
              opacity: 0.4 + 0.6 * Math.abs(Math.sin((frame + i * 13) / 18)),
            }}
          />
        ))}
      </div>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 1420,
          bottom: 0,
          background: "linear-gradient(180deg,#3a1d70,#1a0d38)",
        }}
      />
    </AbsoluteFill>
  );
};

const SchoolCorridor: React.FC = () => {
  const frame = useCurrentFrame();
  const flicker = 0.75 + 0.25 * Math.abs(Math.sin(frame / 5)) * (frame % 40 < 6 ? 0.3 : 1);
  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg,#151338 0%,#241f5c 60%,#1a1442 100%)" }}>
      <svg width={W} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute" }}>
        {/* zemin (perspektif) */}
        <polygon points="0,1920 1080,1920 640,1080 440,1080" fill="#2c2466" />
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const y = 1080 + (i * i * 26 + i * 40);
          const half = 100 + (y - 1080) * 0.65;
          return <line key={i} x1={540 - half} y1={y} x2={540 + half} y2={y} stroke="#3a3180" strokeWidth={4} />;
        })}
        {/* sol ve sağ dolaplar */}
        <polygon points="0,560 440,880 440,1080 0,1500" fill="#3b4fa8" />
        <polygon points="1080,560 640,880 640,1080 1080,1500" fill="#3b4fa8" />
        {[0, 1, 2, 3, 4].map((i) => {
          const x = 30 + i * 85;
          const k = x / 440;
          return (
            <g key={i}>
              <line x1={x} y1={560 + 320 * k} x2={x} y2={1500 - 420 * k} stroke="#2a3a85" strokeWidth={6} />
              <line x1={W - x} y1={560 + 320 * k} x2={W - x} y2={1500 - 420 * k} stroke="#2a3a85" strokeWidth={6} />
            </g>
          );
        })}
        {/* koridor sonu kapı */}
        <rect x={470} y={900} width={140} height={180} fill="#1a1540" stroke="#4a3d9c" strokeWidth={6} />
        {/* tavan ışıkları */}
        {[0, 1, 2].map((i) => {
          const y = 330 + i * 190;
          const w = 360 - i * 90;
          return <rect key={i} x={540 - w / 2} y={y} width={w} height={26 - i * 5} rx={8} fill="#e9e3ff" opacity={flicker * (0.9 - i * 0.2)} />;
        })}
      </svg>
      {/* duvar saati: yelkovan hızlı döner (geç kalma) */}
      <div style={{ position: "absolute", left: 790, top: 600, width: 150, height: 150, borderRadius: 75, background: "#f4efe0", border: "10px solid #4a3d9c" }}>
        <div style={{ position: "absolute", left: 70, top: 20, width: 10, height: 56, borderRadius: 5, background: "#1b1035", transformOrigin: "50% 100%", transform: `rotate(${frame * 18}deg)` }} />
        <div style={{ position: "absolute", left: 70, top: 40, width: 10, height: 36, borderRadius: 5, background: "#c2410c", transformOrigin: "50% 100%", transform: `rotate(${frame * 1.5}deg)` }} />
      </div>
    </AbsoluteFill>
  );
};

const Seaside: React.FC<{ bigWave?: boolean }> = ({ bigWave }) => {
  const frame = useCurrentFrame();
  const wave = (y: number, amp: number, speed: number, color: string, k: number) => {
    let d = `M 0 ${y}`;
    for (let x = 0; x <= W; x += 40) d += ` L ${x} ${y + Math.sin(x / 90 + frame / speed + k) * amp}`;
    d += ` L ${W} 1920 L 0 1920 Z`;
    return <path d={d} fill={color} />;
  };
  const rise = interpolate(frame, [0, PAN_START], [0, 1], { extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg,#0e1a45 0%,#2a2f78 55%,#6a5aa8 100%)" }}>
      <Twinkles n={18} seed={3} top={240} height={600} />
      <div style={{ position: "absolute", left: 160, top: 420, width: 120, height: 120, borderRadius: 60, background: "#f3e9c6", boxShadow: "0 0 80px #f3e9c699" }} />
      <svg width={W} height={1920} style={{ position: "absolute" }}>
        {wave(1060, 14, 14, "#1f4e9c", 0)}
        {wave(1160, 18, 11, "#2565b8", 1.3)}
        {wave(1270, 16, 9, "#2f7fd0", 2.1)}
        <path d="M 0 1480 Q 540 1420 1080 1480 L 1080 1920 L 0 1920 Z" fill="#c9a86a" />
        {bigWave && (
          <path
            d={`M ${1080 - 700 * rise} 1500 Q ${1080 - 520 * rise} ${1500 - 900 * rise} ${1080 - 160 * rise} ${1500 - 760 * rise} Q 1060 ${1500 - 560 * rise} 1080 1500 Z`}
            fill="#3a8fe0"
            opacity={0.92}
          />
        )}
      </svg>
    </AbsoluteFill>
  );
};

const Street: React.FC = () => {
  const frame = useCurrentFrame();
  const buildings = [
    { x: 0, w: 220, h: 820 },
    { x: 230, w: 170, h: 620 },
    { x: 410, w: 260, h: 900 },
    { x: 680, w: 180, h: 700 },
    { x: 870, w: 210, h: 860 },
  ];
  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg,#0b0a26 0%,#1d1650 60%,#2a1e62 100%)" }}>
      <Twinkles n={14} seed={7} top={240} height={420} />
      {buildings.map((b, i) => (
        <div key={i} style={{ position: "absolute", left: b.x, top: 1420 - b.h, width: b.w, height: b.h, background: i % 2 ? "#1b1745" : "#221c55" }}>
          {Array.from({ length: Math.floor(b.h / 110) * 3 }).map((_, j) => {
            const lit = (j * 7 + i * 3) % 5 < 2;
            return (
              <div
                key={j}
                style={{
                  position: "absolute",
                  left: 22 + (j % 3) * ((b.w - 44) / 3),
                  top: 40 + Math.floor(j / 3) * 110,
                  width: (b.w - 44) / 3 - 20,
                  height: 56,
                  background: lit ? "#f6d77a" : "#2d2766",
                  opacity: lit ? 0.75 : 1,
                }}
              />
            );
          })}
        </div>
      ))}
      {/* sokak lambası */}
      <div style={{ position: "absolute", left: 820, top: 960, width: 16, height: 470, background: "#3b3470" }} />
      <div style={{ position: "absolute", left: 770, top: 940, width: 90, height: 30, borderRadius: 15, background: "#3b3470" }} />
      <div
        style={{
          position: "absolute",
          left: 640,
          top: 970,
          width: 260,
          height: 460,
          background: "radial-gradient(ellipse at 50% 0%, #ffe9a866 0%, #ffe9a800 70%)",
          opacity: 0.8 + 0.2 * Math.sin(frame / 4),
        }}
      />
      <div style={{ position: "absolute", left: 0, right: 0, top: 1420, bottom: 0, background: "linear-gradient(180deg,#2c2552,#141030)" }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 1560, height: 14, background: "repeating-linear-gradient(90deg,#d8c98a 0 90px,transparent 90px 170px)", opacity: 0.5 }} />
    </AbsoluteFill>
  );
};

const Sky: React.FC = () => {
  const frame = useCurrentFrame();
  const clouds = [
    { y: 420, s: 1.2, v: 3.2 },
    { y: 760, s: 0.9, v: 2.1 },
    { y: 1080, s: 1.4, v: 4.0 },
    { y: 1300, s: 0.8, v: 2.7 },
  ];
  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg,#2a1c6e 0%,#7a4fc0 55%,#f0a3b8 100%)" }}>
      <Twinkles n={10} seed={11} top={240} height={300} />
      {clouds.map((c, i) => {
        const x = ((i * 380 + frame * c.v) % 1500) - 300;
        return (
          <div key={i} style={{ position: "absolute", left: x, top: c.y, transform: `scale(${c.s})` }}>
            {[0, 1, 2].map((j) => (
              <div
                key={j}
                style={{
                  position: "absolute",
                  left: j * 70,
                  top: j === 1 ? -40 : 0,
                  width: 150,
                  height: 110,
                  borderRadius: 60,
                  background: "#fff",
                  opacity: 0.85,
                }}
              />
            ))}
          </div>
        );
      })}
      {/* çok aşağıda küçük şehir */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 1500, height: 60, display: "flex", alignItems: "flex-end", gap: 8, padding: "0 40px", opacity: 0.5 }}>
        {Array.from({ length: 16 }).map((_, i) => (
          <div key={i} style={{ width: 52, height: 20 + ((i * 37) % 40), background: "#3a2a7a" }} />
        ))}
      </div>
    </AbsoluteFill>
  );
};

const SceneBackground: React.FC<{ scene: StoryScene; dream?: boolean }> = ({ scene, dream }) => {
  if (scene === "okul") return <SchoolCorridor />;
  if (scene === "deniz") return <Seaside bigWave={dream} />;
  if (scene === "sokak") return <Street />;
  if (scene === "gokyuzu") return <Sky />;
  return <Bedroom />;
};

// ─── Rüya anı (kancanın ilk saniyesi) ─────────────────────────────────────
const DreamLayer: React.FC<{ script: StoryScript }> = ({ script }) => {
  const frame = useCurrentFrame();
  const wobble = Math.sin(frame / 6) * 1.2;
  return (
    <AbsoluteFill style={{ transform: `rotate(${wobble * 0.3}deg) scale(${1.04 + 0.01 * Math.sin(frame / 8)})` }}>
      <SceneBackground scene={script.scene} dream />
      {/* rüyada süzülen nesneler */}
      {[0, 1, 2, 3, 4].map((i) => {
        const x = 120 + i * 200 + Math.sin((frame + i * 20) / 14) * 30;
        const y = 1250 - ((frame * (3 + i * 0.6) + i * 140) % 700);
        return (
          <div key={i} style={{ position: "absolute", left: x, top: y, transform: `rotate(${frame * (i % 2 ? 3 : -3)}deg) scale(1.3)`, opacity: 0.85 }}>
            <PropIcon prop={script.prop} />
          </div>
        );
      })}
      {/* rüya hissi: yumuşak mor vinyet + kenar bulanıklığı yerine halka */}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 55%, transparent 45%, #5b2a9e99 80%, #2a1452ee 100%)" }} />
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 1440,
          textAlign: "center",
          fontFamily: FONT,
          fontWeight: 900,
          fontSize: storyLabel(script).length > 12 ? 34 : 40,
          letterSpacing: storyLabel(script).length > 12 ? 5 : 10,
          color: "#e9dcff",
          opacity: 0.8,
        }}
      >
        {storyLabel(script)}
      </div>
    </AbsoluteFill>
  );
};

// ─── Maskot Pi ─────────────────────────────────────────────────────────────
const Pi: React.FC<{
  talking: boolean;
  emotion: PiEmotion;
  pointing?: boolean;
  waving?: boolean;
  enter: number; // 0..1 giriş ilerlemesi
}> = ({ talking, emotion, pointing, waving, enter }) => {
  const frame = useCurrentFrame();
  const laughing = emotion === "gulen";
  const bob = laughing ? Math.abs(Math.sin(frame / 3.5)) * -16 : Math.sin(frame / 9) * 8;
  const blink = frame % 84 > 79 ? 0.12 : 1;
  const mouthOpen = talking ? 0.35 + 0.65 * Math.abs(Math.sin(frame / 2.6)) : 0;
  const sway = Math.sin(frame / 14) * 3;
  // sol kol sola uzanır (0°); pozitif açı yukarı kaldırır
  const armAngle = waving
    ? 34 + Math.sin(frame / 3.2) * 18
    : pointing
      ? 48 + Math.sin(frame / 8) * 4
      : -20 + Math.sin(frame / 10) * 6;
  // düşünürken sağ el çeneye
  const rightArm = emotion === "dusunceli" ? -118 : 15 + Math.sin(frame / 11) * 5;
  const drop = interpolate(enter, [0, 1], [-900, 0]);
  const tilt = emotion === "dusunceli" ? -7 : emotion === "saskin" ? 3 : 0;
  return (
    <svg
      width={330}
      height={400}
      viewBox="0 0 300 360"
      style={{
        position: "absolute",
        left: 640,
        top: 1080 + bob + drop,
        overflow: "visible",
        transform: `rotate(${sway * 0.4}deg)`,
      }}
    >
      <ellipse cx={150} cy={352} rx={80} ry={12} fill="#000" opacity={0.25 * enter} />
      <ellipse cx={118} cy={338} rx={26} ry={14} fill="#2a1452" />
      <ellipse cx={182} cy={338} rx={26} ry={14} fill="#2a1452" />
      <g transform={`rotate(${armAngle} 92 222)`}>
        <rect x={20} y={210} width={78} height={26} rx={13} fill="#5b2a9e" />
        <circle cx={22} cy={223} r={17} fill="#f3e9c6" />
      </g>
      <path
        d={`M 150 170 C 95 170 70 230 62 330 Q 150 ${348 + sway} 238 330 C 230 230 205 170 150 170 Z`}
        fill="#5b2a9e"
      />
      <path d={`M 62 330 Q 150 ${348 + sway} 238 330`} stroke={GOLD} strokeWidth={8} fill="none" />
      <polygon
        points="150,232 158,252 180,254 163,267 169,288 150,276 131,288 137,267 120,254 142,252"
        fill={GOLD}
      />
      {/* baş: ifadeye göre hafif eğik */}
      <g transform={`rotate(${tilt} 150 140)`}>
        <circle cx={150} cy={112} r={96} fill="#f3e9c6" />
        <path d="M 150 16 A 96 96 0 0 1 150 208 A 70 96 0 0 0 150 16 Z" fill="#e2d39f" />
        <circle cx={92} cy={70} r={11} fill="#e6d8a8" />
        <circle cx={205} cy={160} r={8} fill="#d6c58c" />
        <line x1={150} y1={18} x2={150} y2={-14} stroke={GOLD} strokeWidth={5} />
        <polygon
          points={`150,${-40 + Math.sin(frame / 6) * 3} 156,-26 171,-25 159,-16 163,-2 150,-10 137,-2 141,-16 129,-25 144,-26`}
          fill={GOLD}
        />
        {/* kaşlar */}
        {emotion === "saskin" && (
          <>
            <path d="M 92 58 Q 115 40 138 56" stroke="#7a5b1e" strokeWidth={6} fill="none" strokeLinecap="round" />
            <path d="M 162 56 Q 185 40 208 58" stroke="#7a5b1e" strokeWidth={6} fill="none" strokeLinecap="round" />
          </>
        )}
        {emotion === "dusunceli" && (
          <>
            <path d="M 94 66 L 136 70" stroke="#7a5b1e" strokeWidth={6} fill="none" strokeLinecap="round" />
            <path d="M 162 62 Q 186 46 208 60" stroke="#7a5b1e" strokeWidth={6} fill="none" strokeLinecap="round" />
          </>
        )}
        {/* gözler */}
        {laughing ? (
          <>
            <path d="M 96 112 Q 115 88 134 112" stroke="#1b1035" strokeWidth={9} fill="none" strokeLinecap="round" />
            <path d="M 166 112 Q 185 88 204 112" stroke="#1b1035" strokeWidth={9} fill="none" strokeLinecap="round" />
          </>
        ) : (
          <g transform={`translate(0 ${112 * (1 - blink)}) scale(1 ${blink})`}>
            {emotion === "saskin" ? (
              <>
                <circle cx={115} cy={104} r={27} fill="#fff" stroke="#1b1035" strokeWidth={4} />
                <circle cx={185} cy={104} r={27} fill="#fff" stroke="#1b1035" strokeWidth={4} />
                <circle cx={115} cy={106} r={11} fill="#1b1035" />
                <circle cx={185} cy={106} r={11} fill="#1b1035" />
              </>
            ) : (
              <>
                <ellipse cx={115} cy={106} rx={20} ry={26} fill="#1b1035" />
                <ellipse cx={185} cy={106} rx={20} ry={26} fill="#1b1035" />
                {/* düşünürken bakış yukarı-yana */}
                <circle cx={emotion === "dusunceli" ? 106 : 122} cy={emotion === "dusunceli" ? 92 : 96} r={7} fill="#fff" />
                <circle cx={emotion === "dusunceli" ? 176 : 192} cy={emotion === "dusunceli" ? 92 : 96} r={7} fill="#fff" />
              </>
            )}
          </g>
        )}
        <ellipse cx={92} cy={140} rx={14} ry={8} fill="#f0a3b8" opacity={laughing ? 1 : 0.7} />
        <ellipse cx={208} cy={140} rx={14} ry={8} fill="#f0a3b8" opacity={laughing ? 1 : 0.7} />
        {/* ağız: konuşurken açılıp kapanır, susarken ifadeyi taşır */}
        {mouthOpen > 0 ? (
          laughing ? (
            <path d={`M 126 144 Q 150 ${156 + 22 * mouthOpen} 174 144 Z`} fill="#5a1f3a" />
          ) : (
            <ellipse cx={150} cy={150} rx={14} ry={4 + 12 * mouthOpen} fill="#5a1f3a" />
          )
        ) : laughing ? (
          <path d="M 122 142 Q 150 182 178 142 Z" fill="#5a1f3a" />
        ) : emotion === "saskin" ? (
          <ellipse cx={150} cy={154} rx={10} ry={13} fill="#5a1f3a" />
        ) : emotion === "dusunceli" ? (
          <path d="M 136 152 Q 146 146 156 152 T 172 150" stroke="#5a1f3a" strokeWidth={5} fill="none" strokeLinecap="round" />
        ) : (
          <path d="M 136 146 Q 150 160 164 146" stroke="#5a1f3a" strokeWidth={5} fill="none" strokeLinecap="round" />
        )}
      </g>
      {/* sağ kol en önde: düşünürken çeneye */}
      <g transform={`rotate(${rightArm} 208 222)`}>
        <rect x={202} y={210} width={72} height={26} rx={13} fill="#5b2a9e" />
        <circle cx={272} cy={223} r={17} fill="#f3e9c6" />
      </g>
      {/* gülerken küçük kahkaha işaretleri */}
      {laughing && !talking && (
        <text x={240} y={40} fontFamily={FONT} fontWeight={900} fontSize={34} fill={GOLD} opacity={0.5 + 0.5 * Math.abs(Math.sin(frame / 4))}>
          ha ha
        </text>
      )}
      {emotion === "dusunceli" && (
        <text x={226} y={20} fontFamily={FONT} fontWeight={900} fontSize={44} fill="#cbb6ff">
          ?
        </text>
      )}
    </svg>
  );
};

// ─── İnsan (yatakta uyanan) ────────────────────────────────────────────────
const Sleeper: React.FC<{
  rise: number; // 0 yatıyor … 1 doğruldu
  shouting: boolean;
  talking: boolean;
  emotion: HumanEmotion;
  prop: StoryScript["prop"];
  wakeFrame: number; // uyanıştan bu yana kare (-1: kanca dışı)
}> = ({ rise, shouting, talking, emotion, prop, wakeFrame }) => {
  const frame = useCurrentFrame();
  const scared = emotion === "korkmus";
  const surprised = emotion === "saskin";
  const relaxed = emotion === "rahat";
  const shake = shouting && scared ? Math.sin(frame * 2.1) * 6 : 0;
  const lift = interpolate(rise, [0, 1], [190, 0]);
  const blink = frame % 96 > 91 ? 0.15 : 1;
  const mouth = talking ? 0.3 + 0.6 * Math.abs(Math.sin(frame / 2.4)) : shouting && scared ? 1 : 0;
  const asleep = rise < 0.2;
  const armUp = shouting ? (scared ? 140 : surprised ? 95 : 35) : relaxed ? 35 : 25;
  const eyeR = scared ? 22 : surprised ? 20 : 16;
  const pupil = scared ? 7 : surprised ? 9 : 9;
  return (
    <div style={{ position: "absolute", left: 90, top: 980, width: 520, height: 560 }}>
      {/* uzanırken gövde battaniyenin altında kalsın: alt kenar yatağın tabanında kırpılır */}
      <div style={{ position: "absolute", left: 0, top: -400, width: 520, height: 940, overflow: "hidden" }}>
      <svg
        width={300}
        height={420}
        viewBox="0 0 300 420"
        style={{ position: "absolute", left: 110 + shake, top: 440 + lift, overflow: "visible" }}
      >
        <rect x={70} y={210} width={160} height={210} rx={60} fill="#3f6fd8" />
        {[0, 1, 2, 3].map((i) => (
          <rect key={i} x={70} y={238 + i * 42} width={160} height={12} fill="#6f97ee" />
        ))}
        <g transform={`rotate(${-armUp} 82 240)`}>
          <rect x={10} y={228} width={76} height={26} rx={13} fill="#3f6fd8" />
          <circle cx={12} cy={241} r={16} fill="#f1c27d" />
        </g>
        <g transform={`rotate(${armUp} 218 240)`}>
          <rect x={214} y={228} width={76} height={26} rx={13} fill="#3f6fd8" />
          <circle cx={288} cy={241} r={16} fill="#f1c27d" />
        </g>
        <circle cx={150} cy={130} r={92} fill="#f1c27d" />
        <path
          d="M 62 112 Q 70 30 150 34 Q 232 30 240 112 Q 222 70 196 86 Q 186 50 150 74 Q 118 46 104 88 Q 82 70 62 112 Z"
          fill="#3a2418"
        />
        {/* kaşlar */}
        {!asleep && scared && (
          <>
            <path d="M 92 96 L 132 86" stroke="#3a2418" strokeWidth={7} strokeLinecap="round" />
            <path d="M 168 86 L 208 96" stroke="#3a2418" strokeWidth={7} strokeLinecap="round" />
          </>
        )}
        {!asleep && surprised && (
          <>
            <path d="M 92 90 Q 115 72 138 88" stroke="#3a2418" strokeWidth={7} fill="none" strokeLinecap="round" />
            <path d="M 162 88 Q 185 72 208 90" stroke="#3a2418" strokeWidth={7} fill="none" strokeLinecap="round" />
          </>
        )}
        {/* gözler */}
        {asleep ? (
          <>
            <path d="M 100 130 Q 115 140 130 130" stroke="#2a1a10" strokeWidth={6} fill="none" />
            <path d="M 170 130 Q 185 140 200 130" stroke="#2a1a10" strokeWidth={6} fill="none" />
          </>
        ) : relaxed ? (
          <>
            <path d="M 100 132 Q 115 120 130 132" stroke="#2a1a10" strokeWidth={6} fill="none" strokeLinecap="round" />
            <path d="M 170 132 Q 185 120 200 132" stroke="#2a1a10" strokeWidth={6} fill="none" strokeLinecap="round" />
          </>
        ) : (
          <g transform={`translate(0 ${126 * (1 - blink)}) scale(1 ${blink})`}>
            <circle cx={115} cy={126} r={eyeR} fill="#fff" />
            <circle cx={185} cy={126} r={eyeR} fill="#fff" />
            <circle cx={115} cy={128} r={pupil} fill="#2a1a10" />
            <circle cx={185} cy={128} r={pupil} fill="#2a1a10" />
          </g>
        )}
        {relaxed && !asleep && (
          <>
            <ellipse cx={96} cy={160} rx={14} ry={8} fill="#f0a3b8" opacity={0.7} />
            <ellipse cx={204} cy={160} rx={14} ry={8} fill="#f0a3b8" opacity={0.7} />
          </>
        )}
        {/* ağız */}
        {mouth > 0 ? (
          <g>
            <ellipse cx={150} cy={182} rx={26} ry={6 + 22 * mouth} fill="#6b1f2a" />
            {prop === "tooth" && shouting ? null : (
              <rect x={132} y={176 - 10 * mouth} width={36} height={8} rx={3} fill="#fff" />
            )}
          </g>
        ) : surprised && !asleep ? (
          <ellipse cx={150} cy={184} rx={12} ry={15} fill="#6b1f2a" />
        ) : (
          <path
            d={relaxed ? "M 128 178 Q 150 198 172 178" : "M 132 180 Q 150 190 168 180"}
            stroke="#6b1f2a"
            strokeWidth={5}
            fill="none"
            strokeLinecap="round"
          />
        )}
        {/* korkunca ter damlası */}
        {scared && !asleep && (
          <path
            d={`M 236 ${86 + ((frame * 2) % 40)} Q 248 ${110 + ((frame * 2) % 40)} 236 ${118 + ((frame * 2) % 40)} Q 224 ${110 + ((frame * 2) % 40)} 236 ${86 + ((frame * 2) % 40)} Z`}
            fill="#8fd3ff"
          />
        )}
      </svg>
      </div>
      {/* yatak */}
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 330,
          width: 520,
          height: 220,
          borderRadius: 40,
          background: "linear-gradient(180deg,#8c5ad6,#6a3cb4)",
          boxShadow: "0 20px 0 #2a1452",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 40,
          top: 360,
          width: 440,
          height: 18,
          borderRadius: 9,
          background: "#a97df0",
          opacity: 0.7,
        }}
      />
      {asleep &&
        [0, 1, 2].map((i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              left: 330 + i * 34,
              top: 150 - i * 60 - ((frame * 1.5) % 30),
              fontSize: 48 + i * 14,
              fontWeight: 900,
              color: "#cbb6ff",
              fontFamily: FONT,
              opacity: 0.8,
            }}
          >
            z
          </div>
        ))}
      {shouting && wakeFrame >= 0 && !relaxed && (
        <>
          <div
            style={{
              position: "absolute",
              left: 40,
              top: -10,
              fontSize: 110,
              fontWeight: 900,
              color: GOLD,
              fontFamily: FONT,
              transform: `rotate(-14deg) scale(${1 + 0.1 * Math.sin(frame / 2)})`,
            }}
          >
            {scared ? "!!" : "?!"}
          </div>
          <FlyingProps prop={prop} t={wakeFrame} />
        </>
      )}
    </div>
  );
};

const PropIcon: React.FC<{ prop: StoryScript["prop"] }> = ({ prop }) => (
  <svg width={60} height={70} viewBox="0 0 60 70" style={{ overflow: "visible" }}>
    {prop === "tooth" && (
      <path
        d="M 8 10 Q 30 -2 52 10 Q 58 34 46 62 Q 40 50 30 48 Q 20 50 14 62 Q 2 34 8 10 Z"
        fill="#fff"
        stroke="#d8d0e8"
        strokeWidth={3}
      />
    )}
    {prop === "snake" && (
      <path d="M 6 40 Q 18 10 30 40 T 54 40" stroke="#3fae6a" strokeWidth={10} fill="none" strokeLinecap="round" />
    )}
    {prop === "feather" && <path d="M 30 4 Q 56 30 30 66 Q 4 30 30 4 Z" fill="#e8ddff" />}
    {prop === "drop" && <path d="M 30 4 Q 54 38 46 52 Q 30 72 14 52 Q 6 38 30 4 Z" fill="#6ec3ff" />}
    {prop === "coin" && (
      <>
        <circle cx={30} cy={35} r={24} fill={GOLD} stroke="#a8842c" strokeWidth={4} />
        <circle cx={30} cy={35} r={13} fill="none" stroke="#a8842c" strokeWidth={3} />
      </>
    )}
    {prop === "heart" && <path d="M 30 62 Q 4 40 8 22 Q 14 6 30 20 Q 46 6 52 22 Q 56 40 30 62 Z" fill="#ff6b9a" />}
    {prop === "paper" && (
      <>
        <rect x={10} y={6} width={40} height={56} rx={4} fill="#fff" />
        <rect x={17} y={18} width={26} height={4} fill="#c9c0dd" />
        <rect x={17} y={28} width={26} height={4} fill="#c9c0dd" />
        <rect x={17} y={38} width={18} height={4} fill="#c9c0dd" />
      </>
    )}
    {prop === "card" && (
      <>
        <rect x={8} y={2} width={44} height={66} rx={6} fill="#2a1452" stroke={GOLD} strokeWidth={4} />
        <circle cx={30} cy={30} r={10} fill="none" stroke={GOLD} strokeWidth={3} />
        <path d="M 30 44 L 33 52 L 30 60 L 27 52 Z" fill={GOLD} />
      </>
    )}
    {prop === "moon" && <path d="M 40 6 A 28 28 0 1 0 40 64 A 22 28 0 1 1 40 6 Z" fill="#f3e9c6" />}
    {prop === "star" && (
      <path d="M 30 4 L 37 24 L 58 25 L 41 38 L 47 60 L 30 47 L 13 60 L 19 38 L 2 25 L 23 24 Z" fill={GOLD} />
    )}
  </svg>
);

const FLY = [
  { dx: -300, up: 260, r: 200 },
  { dx: 280, up: 300, r: -260 },
  { dx: -180, up: 380, r: 320 },
  { dx: 360, up: 200, r: 180 },
];
/** Uçuşan nesnenin yere değdiği kare (uyanıştan itibaren) — "tink" efekti buna bağlı */
export const flyLandFrame = (i: number) => 6 + i * 2 + 30;

const FlyingProps: React.FC<{ prop: StoryScript["prop"]; t: number }> = ({ prop, t }) => (
  <>
    {FLY.map((it, i) => {
      const p = interpolate(t - 6 - i * 2, [0, 40], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
      if (p <= 0) return null;
      // diş ağızdan, öteki nesneler battaniyenin altından fırlar (yüzü kapatmasın)
      const fromMouth = prop === "tooth";
      const x = (fromMouth ? 230 : 230 + it.dx * 0.25) + it.dx * p;
      const y = (fromMouth ? 200 : 330) - it.up * p * (fromMouth ? 1 : 1.25) + 700 * p * p;
      return (
        <div key={i} style={{ position: "absolute", left: x, top: y, transform: `rotate(${it.r * p}deg)` }}>
          <PropIcon prop={prop} />
        </div>
      );
    })}
  </>
);

// ─── Geçiş: girişte kayarak gelir, çıkışta kayarak gider ──────────────────
function slide(local: number, dur: number, fps: number, from: "left" | "right") {
  const inS = spring({ frame: local, fps, config: { damping: 14, stiffness: 150 } });
  const out = interpolate(local, [dur - 7, dur], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.in(Easing.cubic),
  });
  const dir = from === "left" ? -1 : 1;
  return {
    transform: `translateX(${dir * (1 - inS) * 260 - dir * out * 220}px)`,
    opacity: Math.min(1, inS * 1.4) * (1 - out),
  };
}

// ─── Konuşma balonu (karaoke) ──────────────────────────────────────────────
const Balloon: React.FC<{ beat: Beat; local: number }> = ({ beat, local }) => {
  const { fps } = useVideoConfig();
  const speaker = beat.speaker ?? "pi";
  const pop = spring({ frame: local, fps, config: { damping: 11, stiffness: 160 } });
  const isPi = speaker === "pi";
  const motion = slide(local, beat.dur, fps, isPi ? "right" : "left");
  return (
    <div
      style={{
        position: "absolute",
        left: 80,
        right: 80,
        top: 360,
        minHeight: 300,
        display: "flex",
        alignItems: "flex-end",
        justifyContent: isPi ? "flex-end" : "flex-start",
        ...motion,
      }}
    >
      <div
        style={{
          position: "relative",
          maxWidth: 820,
          padding: "44px 52px",
          borderRadius: 48,
          background: isPi ? "#fbf3dc" : "#ffffff",
          border: `8px solid ${isPi ? GOLD : "#3f6fd8"}`,
          fontFamily: FONT,
          fontWeight: 800,
          fontSize: 66,
          lineHeight: 1.18,
          color: "#1b1035",
          transform: `scale(${pop})`,
          transformOrigin: isPi ? "85% 100%" : "15% 100%",
          boxShadow: "0 18px 0 rgba(0,0,0,0.25)",
        }}
      >
        <div
          style={{
            fontSize: 34,
            fontWeight: 900,
            letterSpacing: 3,
            color: isPi ? "#9a6b0e" : "#3f6fd8",
            marginBottom: 10,
          }}
        >
          {isPi ? "PI" : "SEN"}
        </div>
        <Karaoke
          text={beat.text}
          accent={isPi ? "#7a3fd0" : "#c2410c"}
          current={isPi ? "#b07a10" : "#2f5fd0"}
          progress={karaokeProgress(local, beat)}
        />
        <div
          style={{
            position: "absolute",
            bottom: -46,
            [isPi ? "right" : "left"]: 120,
            width: 0,
            height: 0,
            borderLeft: "34px solid transparent",
            borderRight: "34px solid transparent",
            borderTop: `46px solid ${isPi ? GOLD : "#3f6fd8"}`,
          }}
        />
      </div>
    </div>
  );
};

// ─── Yorum kartı ───────────────────────────────────────────────────────────
const MeaningPanel: React.FC<{ beat: Beat & { kind: "meaning" }; title: string; local: number }> = ({
  beat,
  title,
  local,
}) => {
  const { fps } = useVideoConfig();
  const motion = slide(local, beat.dur, fps, "left");
  // ses başlığı da okuduğu için açıklamanın karaokesi başlıktan sonra başlar
  const titleShare = title.length / (title.length + beat.text.length);
  const p = karaokeProgress(local, beat);
  const descP = interpolate(p, [titleShare, 1], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div
      style={{
        position: "absolute",
        left: 80,
        right: 80,
        top: 320,
        padding: "48px 56px",
        borderRadius: 40,
        background: "rgba(20,10,45,0.92)",
        border: `6px solid ${GOLD}`,
        fontFamily: FONT,
        color: "#fff",
        ...motion,
      }}
    >
      <div style={{ fontSize: 36, fontWeight: 800, color: "#cbb6ff", letterSpacing: 4 }}>ANLAM {beat.n}</div>
      <div style={{ fontSize: 86, fontWeight: 900, color: GOLD, margin: "8px 0 18px" }}>{title}</div>
      <div style={{ fontSize: 56, fontWeight: 600, lineHeight: 1.3 }}>
        <Karaoke text={beat.text} accent={GOLD} current="#f6d77a" progress={descP} />
      </div>
    </div>
  );
};

// ─── Ses efektleri ─────────────────────────────────────────────────────────
type Sfx = { at: number; name: "boing" | "gasp" | "pop" | "tink" | "whoosh" | "ding"; vol: number };

function sfxPlan(script: StoryScript, timeline: Beat[]): Sfx[] {
  const list: Sfx[] = [{ at: Math.max(0, PAN_START - 3), name: "whoosh", vol: 0.45 }];
  if (script.hookEmotion !== "rahat") {
    list.push({ at: WAKE_FRAME, name: "boing", vol: 0.55 });
    if (script.hookEmotion === "korkmus") list.push({ at: WAKE_FRAME + 2, name: "gasp", vol: 0.6 });
    if (script.prop === "tooth" || script.prop === "coin" || script.prop === "star" || script.prop === "drop" || script.prop === "card") {
      [0, 1, 2].forEach((i) => list.push({ at: WAKE_FRAME + flyLandFrame(i), name: "tink", vol: 0.35 }));
    }
  }
  for (const b of timeline) {
    if (b.kind === "line" || b.kind === "intro") list.push({ at: b.from + 1, name: "pop", vol: 0.5 });
    if (b.kind === "meaning") list.push({ at: b.from, name: "whoosh", vol: 0.35 });
    if (b.kind === "cta") list.push({ at: b.from + 4, name: "ding", vol: 0.5 });
  }
  return list;
}

// ─── Ana kompozisyon ───────────────────────────────────────────────────────
export const StoryVideo: React.FC<{
  script: StoryScript;
  voice?: StoryVoice;
  tiktokClean?: boolean;
}> = ({ script, voice, tiktokClean }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const timeline = buildTimeline(script, voice);
  const beat = timeline.find((b) => frame >= b.from && frame < b.from + b.dur) ?? timeline[timeline.length - 1];
  const local = frame - beat.from;
  const meanings = storyMeanings(script);
  const hookEnd = timeline[0].dur;
  const isHook = beat.kind === "hook";
  const sinceWake = frame - WAKE_FRAME;

  // Kamera: rüyadan yatak odasına kaydırma
  const pan = interpolate(frame, [PAN_START, WAKE_FRAME], [0, -W], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });
  // Uyanış: sarsıntı + yakınlaşma; kanca bitince yumuşakça geri
  const shakeAmp = sinceWake >= 0 && script.hookEmotion !== "rahat" ? 16 * Math.exp(-sinceWake / 7) : 0;
  const shakeX = Math.sin(frame * 2.7) * shakeAmp;
  const shakeY = Math.cos(frame * 3.3) * shakeAmp * 0.6;
  const zoomIn = sinceWake >= 0 ? spring({ frame: sinceWake, fps, config: { damping: 18, stiffness: 120 } }) : 0;
  const zoomBack = interpolate(frame, [hookEnd, hookEnd + 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.quad),
  });
  // konuşan karaktere doğru çok hafif itme
  const push = !isHook ? 0.025 * interpolate(local, [0, beat.dur], [0, 1]) : 0;
  const zoom = 1 + 0.12 * zoomIn * (1 - zoomBack) + push;
  const focusX = beat.speaker === "pi" && !isHook ? 800 : 350;

  const rise = sinceWake >= 0 ? spring({ frame: sinceWake, fps, config: { damping: 9, stiffness: 140 } }) : 0;
  const piEnter = spring({ frame: frame - hookEnd + 4, fps, config: { damping: 10, stiffness: 110 } });
  const talking = (who: Speaker) => beat.speaker === who && local < beat.talkFrames;

  return (
    <AbsoluteFill style={{ backgroundColor: "#120a2a", overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          transform: `translate(${shakeX}px, ${shakeY}px) scale(${zoom})`,
          transformOrigin: `${focusX}px 1250px`,
        }}
      >
        {/* dünya: [rüya | yatak odası], kamera sağa kayar */}
        {frame < WAKE_FRAME && (
          <AbsoluteFill style={{ transform: `translateX(${pan}px)` }}>
            <DreamLayer script={script} />
          </AbsoluteFill>
        )}
        <AbsoluteFill style={{ transform: `translateX(${pan + W}px)` }}>
          <Bedroom />
          <Sleeper
            rise={rise}
            shouting={isHook && sinceWake >= 0}
            talking={talking("insan") && !isHook}
            emotion={beat.humanEmotion}
            prop={script.prop}
            wakeFrame={isHook && sinceWake >= 0 ? sinceWake : -1}
          />
          {frame >= hookEnd - 4 && (
            <Pi
              enter={piEnter}
              talking={talking("pi")}
              emotion={beat.piEmotion}
              pointing={beat.kind === "meaning"}
              waving={beat.kind === "cta"}
            />
          )}
        </AbsoluteFill>
      </AbsoluteFill>

      {/* Kanca cümlesi: ilk kareden itibaren, kelime kelime */}
      {isHook && (
        <div
          style={{
            position: "absolute",
            left: 70,
            right: 70,
            top: 290,
            textAlign: "center",
            fontFamily: FONT,
            fontWeight: 900,
            fontSize: 96,
            lineHeight: 1.12,
            color: "#fff",
            textShadow: "0 8px 0 rgba(0,0,0,0.5), 0 0 36px rgba(18,10,42,0.9)",
            transform: `scale(${0.92 + 0.08 * spring({ frame: local, fps, config: { damping: 8 } })})`,
            opacity: interpolate(local, [beat.dur - 6, beat.dur], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
          }}
        >
          <Karaoke text={script.hook} accent={GOLD} current="#ffe9a8" progress={karaokeProgress(local, beat, 2)} />
        </div>
      )}

      {(beat.kind === "line" || beat.kind === "intro") && <Balloon beat={beat} local={local} />}
      {beat.kind === "meaning" && <MeaningPanel beat={beat} title={meanings[beat.index].title} local={local} />}

      {beat.kind === "cta" && (
        <div
          style={{
            position: "absolute",
            left: 70,
            right: 70,
            top: 290,
            textAlign: "center",
            fontFamily: FONT,
            color: "#fff",
            transform: `translateY(${(1 - spring({ frame: local, fps })) * 60}px)`,
            opacity: interpolate(local, [0, 8], [0, 1], { extrapolateRight: "clamp" }),
          }}
        >
          <div style={{ fontSize: 88, fontWeight: 900, lineHeight: 1.12 }}>
            <Karaoke text={script.ctaQuestion} accent={GOLD} current="#ffe9a8" progress={ctaProgress(local, beat, script.ctaQuestion)} />
          </div>
          <div style={{ fontSize: 64, fontWeight: 800, color: GOLD, marginTop: 24 }}>Yorumlara yaz 👇</div>
          {!tiktokClean && (
            <div
              style={{
                marginTop: 44,
                display: "inline-flex",
                alignItems: "center",
                gap: 22,
                padding: "20px 40px",
                borderRadius: 60,
                background: "rgba(255,255,255,0.1)",
                border: `4px solid ${GOLD}`,
                fontSize: 50,
                fontWeight: 800,
              }}
            >
              <Img src={staticFile("logo.png")} style={{ width: 74, height: 74, borderRadius: 18 }} />
              {storyAppLine(script)}
            </div>
          )}
        </div>
      )}

      {/* Seslendirme: her beat'in klibi kendi başlangıcında */}
      {voice &&
        timeline.map((b, i) =>
          b.clip ? (
            <Sequence key={`v${i}`} from={b.from + (b.kind === "hook" ? 2 : VOICE_DELAY)} durationInFrames={sec(b.clip.dur) + 6}>
              <Audio src={staticFile(b.clip.src)} volume={1} />
            </Sequence>
          ) : null,
        )}
      {/* Ses efektleri */}
      {sfxPlan(script, timeline).map((s, i) => (
        <Sequence key={`s${i}`} from={s.at} durationInFrames={sec(1.2)}>
          <Audio src={staticFile(`sfx/story-${s.name}.wav`)} volume={() => s.vol} />
        </Sequence>
      ))}

      {!tiktokClean && <BackgroundMusic maxVolume={voice ? 0.14 : 0.3} />}

      <EntertainmentNote />
    </AbsoluteFill>
  );
};
