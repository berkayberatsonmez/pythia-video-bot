// ═══════════════════════════════════════════════════════════════════════════
// StoryVideo — animasyonlu, senaryolu rüya hikâyesi (prototip)
//
// Maskot "Pi": ay başlı, mor pelerinli küçük kâhin. Senaryo StoryScript
// prop'u ile gelir (src/data/story-scripts.ts); sahneler ve süreler
// senaryodan hesaplanır, sabit kare sayısı yok.
// Güvenli alan: üst %12 (y < 230) ve alt %20 (y > 1536) boş bırakılır.
// ═══════════════════════════════════════════════════════════════════════════
import React from "react";
import {
  AbsoluteFill,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { BackgroundMusic, GOLD } from "./components/shared";
import {
  lineSeconds,
  storyMeanings,
  type Speaker,
  type StoryLine,
  type StoryScript,
} from "./data/story-scripts";

const FPS = 30;
const WAKE_SEC = 2.5;
const INTRO_SEC = 2.2;
const MEANING_SEC = 3.3;
const CTA_SEC = 3.8;
const FONT = "Inter, 'Helvetica Neue', Arial, sans-serif";

// ─── Zaman çizelgesi ───────────────────────────────────────────────────────
type Beat =
  | { kind: "wake"; from: number; dur: number }
  | { kind: "line"; from: number; dur: number; line: StoryLine }
  | { kind: "intro"; from: number; dur: number }
  | { kind: "meaning"; from: number; dur: number; index: number }
  | { kind: "cta"; from: number; dur: number };

export function buildTimeline(script: StoryScript): Beat[] {
  const beats: Beat[] = [];
  let t = 0;
  const push = (b: Beat) => {
    beats.push(b);
    t += b.dur;
  };
  push({ kind: "wake", from: t, dur: Math.round(WAKE_SEC * FPS) });
  for (const line of script.dialog)
    push({ kind: "line", from: t, dur: Math.round(lineSeconds(line) * FPS), line });
  push({ kind: "intro", from: t, dur: Math.round(INTRO_SEC * FPS) });
  for (const index of script.meaningIndexes)
    push({ kind: "meaning", from: t, dur: Math.round(MEANING_SEC * FPS), index });
  for (const line of script.punchline)
    push({ kind: "line", from: t, dur: Math.round(lineSeconds(line) * FPS), line });
  push({ kind: "cta", from: t, dur: Math.round(CTA_SEC * FPS) });
  return beats;
}

export function storyDurationFrames(script: StoryScript): number {
  return buildTimeline(script).reduce((s, b) => s + b.dur, 0);
}

// ─── **vurgu** ayrıştırıcı ─────────────────────────────────────────────────
const Rich: React.FC<{ text: string; accent: string }> = ({ text, accent }) => (
  <>
    {text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
      part.startsWith("**") ? (
        <span key={i} style={{ color: accent, fontWeight: 900 }}>
          {part.slice(2, -2)}
        </span>
      ) : (
        <span key={i}>{part}</span>
      ),
    )}
  </>
);

// ─── Sahne: gece odası ─────────────────────────────────────────────────────
const Room: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill
      style={{
        background:
          "linear-gradient(180deg, #120a2a 0%, #24124d 55%, #2e1760 100%)",
      }}
    >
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
      {/* zemin */}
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

// ─── Maskot Pi ─────────────────────────────────────────────────────────────
const Pi: React.FC<{
  talking: boolean;
  pointing?: boolean;
  waving?: boolean;
  enter: number; // 0..1 giriş ilerlemesi
}> = ({ talking, pointing, waving, enter }) => {
  const frame = useCurrentFrame();
  const bob = Math.sin(frame / 9) * 8;
  const blink = frame % 84 > 79 ? 0.12 : 1;
  const mouthOpen = talking ? 0.35 + 0.65 * Math.abs(Math.sin(frame / 2.6)) : 0;
  const sway = Math.sin(frame / 14) * 3;
  // sol kol sola uzanır (0°); pozitif açı yukarı kaldırır
  const armAngle = waving
    ? 34 + Math.sin(frame / 3.2) * 18
    : pointing
      ? 48 + Math.sin(frame / 8) * 4
      : -20 + Math.sin(frame / 10) * 6;
  const drop = interpolate(enter, [0, 1], [-900, 0]);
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
      {/* gölge */}
      <ellipse cx={150} cy={352} rx={80} ry={12} fill="#000" opacity={0.25 * enter} />
      {/* ayaklar */}
      <ellipse cx={118} cy={338} rx={26} ry={14} fill="#2a1452" />
      <ellipse cx={182} cy={338} rx={26} ry={14} fill="#2a1452" />
      {/* sol kol (işaret / el sallama) */}
      <g transform={`rotate(${armAngle} 92 222)`}>
        <rect x={20} y={210} width={78} height={26} rx={13} fill="#5b2a9e" />
        <circle cx={22} cy={223} r={17} fill="#f3e9c6" />
      </g>
      {/* sağ kol */}
      <g transform={`rotate(${15 + Math.sin(frame / 11) * 5} 208 222)`}>
        <rect x={202} y={210} width={72} height={26} rx={13} fill="#5b2a9e" />
        <circle cx={272} cy={223} r={17} fill="#f3e9c6" />
      </g>
      {/* pelerin */}
      <path
        d={`M 150 170 C 95 170 70 230 62 330 Q 150 ${348 + sway} 238 330 C 230 230 205 170 150 170 Z`}
        fill="#5b2a9e"
      />
      <path
        d={`M 62 330 Q 150 ${348 + sway} 238 330`}
        stroke={GOLD}
        strokeWidth={8}
        fill="none"
      />
      {/* göğüsteki yıldız */}
      <polygon
        points="150,232 158,252 180,254 163,267 169,288 150,276 131,288 137,267 120,254 142,252"
        fill={GOLD}
      />
      {/* baş: dolunay */}
      <circle cx={150} cy={112} r={96} fill="#f3e9c6" />
      <path
        d="M 150 16 A 96 96 0 0 1 150 208 A 70 96 0 0 0 150 16 Z"
        fill="#e2d39f"
      />
      {/* kraterler */}
      <circle cx={92} cy={70} r={11} fill="#e6d8a8" />
      <circle cx={205} cy={160} r={8} fill="#d6c58c" />
      {/* tepedeki yıldız anten */}
      <line x1={150} y1={18} x2={150} y2={-14} stroke={GOLD} strokeWidth={5} />
      <polygon
        points={`150,${-40 + Math.sin(frame / 6) * 3} 156,-26 171,-25 159,-16 163,-2 150,-10 137,-2 141,-16 129,-25 144,-26`}
        fill={GOLD}
      />
      {/* gözler */}
      <g transform={`translate(0 ${112 * (1 - blink)}) scale(1 ${blink})`}>
        <ellipse cx={115} cy={106} rx={20} ry={26} fill="#1b1035" />
        <ellipse cx={185} cy={106} rx={20} ry={26} fill="#1b1035" />
        <circle cx={122} cy={96} r={7} fill="#fff" />
        <circle cx={192} cy={96} r={7} fill="#fff" />
      </g>
      {/* yanaklar */}
      <ellipse cx={92} cy={140} rx={14} ry={8} fill="#f0a3b8" opacity={0.7} />
      <ellipse cx={208} cy={140} rx={14} ry={8} fill="#f0a3b8" opacity={0.7} />
      {/* ağız */}
      {mouthOpen > 0 ? (
        <ellipse cx={150} cy={150} rx={14} ry={4 + 12 * mouthOpen} fill="#5a1f3a" />
      ) : (
        <path d="M 136 146 Q 150 160 164 146" stroke="#5a1f3a" strokeWidth={5} fill="none" strokeLinecap="round" />
      )}
    </svg>
  );
};

// ─── İnsan (yatakta uyanan) ────────────────────────────────────────────────
const Sleeper: React.FC<{
  rise: number; // 0 yatıyor … 1 doğruldu
  shouting: boolean;
  talking: boolean;
  prop: StoryScript["prop"];
  wakeFrame: number; // uyanış sahnesindeki kare (-1: sahne dışı)
}> = ({ rise, shouting, talking, prop, wakeFrame }) => {
  const frame = useCurrentFrame();
  const shake = shouting ? Math.sin(frame * 2.1) * 6 : 0;
  const lift = interpolate(rise, [0, 1], [190, 0]);
  const blink = frame % 96 > 91 ? 0.15 : 1;
  const mouth = shouting
    ? 1
    : talking
      ? 0.3 + 0.5 * Math.abs(Math.sin(frame / 2.4))
      : 0;
  const asleep = rise < 0.2;
  return (
    <div style={{ position: "absolute", left: 90, top: 980, width: 520, height: 560 }}>
      {/* karakter */}
      <svg
        width={300}
        height={420}
        viewBox="0 0 300 420"
        style={{
          position: "absolute",
          left: 110 + shake,
          top: 40 + lift,
          overflow: "visible",
        }}
      >
        {/* gövde: çizgili pijama */}
        <rect x={70} y={210} width={160} height={210} rx={60} fill="#3f6fd8" />
        {[0, 1, 2, 3].map((i) => (
          <rect key={i} x={70} y={238 + i * 42} width={160} height={12} fill="#6f97ee" />
        ))}
        {/* kollar: bağırırken havada */}
        <g transform={`rotate(${shouting ? -140 : -25} 82 240)`}>
          <rect x={10} y={228} width={76} height={26} rx={13} fill="#3f6fd8" />
          <circle cx={12} cy={241} r={16} fill="#f1c27d" />
        </g>
        <g transform={`rotate(${shouting ? 140 : 25} 218 240)`}>
          <rect x={214} y={228} width={76} height={26} rx={13} fill="#3f6fd8" />
          <circle cx={288} cy={241} r={16} fill="#f1c27d" />
        </g>
        {/* baş */}
        <circle cx={150} cy={130} r={92} fill="#f1c27d" />
        {/* dağınık saç */}
        <path
          d="M 62 112 Q 70 30 150 34 Q 232 30 240 112 Q 222 70 196 86 Q 186 50 150 74 Q 118 46 104 88 Q 82 70 62 112 Z"
          fill="#3a2418"
        />
        {/* gözler */}
        {asleep ? (
          <>
            <path d="M 100 130 Q 115 140 130 130" stroke="#2a1a10" strokeWidth={6} fill="none" />
            <path d="M 170 130 Q 185 140 200 130" stroke="#2a1a10" strokeWidth={6} fill="none" />
          </>
        ) : (
          <g transform={`translate(0 ${126 * (1 - blink)}) scale(1 ${blink})`}>
            <circle cx={115} cy={126} r={shouting ? 22 : 16} fill="#fff" />
            <circle cx={185} cy={126} r={shouting ? 22 : 16} fill="#fff" />
            <circle cx={115} cy={128} r={shouting ? 8 : 9} fill="#2a1a10" />
            <circle cx={185} cy={128} r={shouting ? 8 : 9} fill="#2a1a10" />
          </g>
        )}
        {/* ağız (diş senaryosunda bağırırken boşluk görünür) */}
        {mouth > 0 ? (
          <g>
            <ellipse cx={150} cy={182} rx={26} ry={6 + 22 * mouth} fill="#6b1f2a" />
            {prop === "tooth" && shouting ? null : (
              <rect x={132} y={176 - 10 * mouth} width={36} height={8} rx={3} fill="#fff" />
            )}
          </g>
        ) : (
          <path d="M 132 180 Q 150 190 168 180" stroke="#6b1f2a" strokeWidth={5} fill="none" />
        )}
      </svg>
      {/* yatak: battaniye karakterin önünde */}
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
      {/* uyku Z'leri */}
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
      {/* ünlemler ve uçuşan nesneler */}
      {shouting && wakeFrame >= 0 && (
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
            !!
          </div>
          <FlyingProps prop={prop} t={wakeFrame} />
        </>
      )}
    </div>
  );
};

const FlyingProps: React.FC<{ prop: StoryScript["prop"]; t: number }> = ({ prop, t }) => {
  const items = [
    { dx: -300, up: 260, r: 200 },
    { dx: 280, up: 300, r: -260 },
    { dx: -180, up: 380, r: 320 },
    { dx: 360, up: 200, r: 180 },
  ];
  return (
    <>
      {items.map((it, i) => {
        const p = interpolate(t - 6 - i * 2, [0, 40], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
        if (p <= 0) return null;
        // ağızdan çıkar, yana ve yukarı savrulur, sonra düşer
        const x = 230 + it.dx * p;
        const y = 200 - it.up * p + 700 * p * p;
        return (
          <svg
            key={i}
            width={60}
            height={70}
            viewBox="0 0 60 70"
            style={{
              position: "absolute",
              left: x,
              top: y,
              transform: `rotate(${it.r * p}deg)`,
            }}
          >
            {prop === "tooth" && (
              <path
                d="M 8 10 Q 30 -2 52 10 Q 58 34 46 62 Q 40 50 30 48 Q 20 50 14 62 Q 2 34 8 10 Z"
                fill="#fff"
                stroke="#d8d0e8"
                strokeWidth={3}
              />
            )}
            {prop === "snake" && (
              <path
                d="M 6 40 Q 18 10 30 40 T 54 40"
                stroke="#3fae6a"
                strokeWidth={10}
                fill="none"
                strokeLinecap="round"
              />
            )}
            {prop === "feather" && (
              <path d="M 30 4 Q 56 30 30 66 Q 4 30 30 4 Z" fill="#e8ddff" />
            )}
            {prop === "drop" && (
              <path d="M 30 4 Q 54 38 46 52 Q 30 72 14 52 Q 6 38 30 4 Z" fill="#6ec3ff" />
            )}
            {prop === "coin" && (
              <>
                <circle cx={30} cy={35} r={24} fill={GOLD} stroke="#a8842c" strokeWidth={4} />
                <circle cx={30} cy={35} r={13} fill="none" stroke="#a8842c" strokeWidth={3} />
              </>
            )}
            {prop === "heart" && (
              <path d="M 30 62 Q 4 40 8 22 Q 14 6 30 20 Q 46 6 52 22 Q 56 40 30 62 Z" fill="#ff6b9a" />
            )}
            {prop === "paper" && (
              <>
                <rect x={10} y={6} width={40} height={56} rx={4} fill="#fff" />
                <rect x={17} y={18} width={26} height={4} fill="#c9c0dd" />
                <rect x={17} y={28} width={26} height={4} fill="#c9c0dd" />
                <rect x={17} y={38} width={18} height={4} fill="#c9c0dd" />
              </>
            )}
            {prop === "star" && (
              <path d="M 30 4 L 37 24 L 58 25 L 41 38 L 47 60 L 30 47 L 13 60 L 19 38 L 2 25 L 23 24 Z" fill={GOLD} />
            )}
          </svg>
        );
      })}
    </>
  );
};

// ─── Konuşma balonu ────────────────────────────────────────────────────────
const Balloon: React.FC<{ speaker: Speaker; text: string; local: number }> = ({
  speaker,
  text,
  local,
}) => {
  const { fps } = useVideoConfig();
  const pop = spring({ frame: local, fps, config: { damping: 11, stiffness: 160 } });
  const isPi = speaker === "pi";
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
        <Rich text={text} accent={isPi ? "#7a3fd0" : "#c2410c"} />
        {/* kuyruk */}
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
const MeaningPanel: React.FC<{ title: string; desc: string; local: number; n: number }> = ({
  title,
  desc,
  local,
  n,
}) => {
  const { fps } = useVideoConfig();
  const s = spring({ frame: local, fps, config: { damping: 14 } });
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
        transform: `translateX(${(1 - s) * -700}px)`,
        fontFamily: FONT,
        color: "#fff",
      }}
    >
      <div style={{ fontSize: 36, fontWeight: 800, color: "#cbb6ff", letterSpacing: 4 }}>
        ANLAM {n}
      </div>
      <div style={{ fontSize: 86, fontWeight: 900, color: GOLD, margin: "8px 0 18px" }}>
        {title}
      </div>
      <div style={{ fontSize: 56, fontWeight: 600, lineHeight: 1.3, whiteSpace: "pre-line" }}>
        {desc}
      </div>
    </div>
  );
};

// ─── Ana kompozisyon ───────────────────────────────────────────────────────
export const StoryVideo: React.FC<{ script: StoryScript }> = ({ script }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const timeline = buildTimeline(script);
  const beat = timeline.find((b) => frame >= b.from && frame < b.from + b.dur) ?? timeline[timeline.length - 1];
  const local = frame - beat.from;
  const meanings = storyMeanings(script);

  const wakeEnd = timeline[0].dur;
  const rise = spring({ frame: frame - 6, fps, config: { damping: 9, stiffness: 140 } });
  const piEnter = spring({ frame: frame - wakeEnd + 4, fps, config: { damping: 10, stiffness: 110 } });

  const speaking: Speaker | null =
    beat.kind === "line" ? beat.line.speaker : beat.kind === "intro" || beat.kind === "meaning" || beat.kind === "cta" ? "pi" : null;
  const isWake = beat.kind === "wake";

  return (
    <AbsoluteFill style={{ backgroundColor: "#120a2a" }}>
      <Room />
      <Sleeper
        rise={rise}
        shouting={isWake && local > 6}
        talking={speaking === "insan"}
        prop={script.prop}
        wakeFrame={isWake ? local : -1}
      />
      {frame >= wakeEnd - 4 && (
        <Pi
          enter={piEnter}
          talking={speaking === "pi"}
          pointing={beat.kind === "meaning" || beat.kind === "intro"}
          waving={beat.kind === "cta"}
        />
      )}

      {isWake && local > 6 && (
        <div
          style={{
            position: "absolute",
            left: 70,
            right: 70,
            top: 300,
            textAlign: "center",
            fontFamily: FONT,
            fontWeight: 900,
            fontSize: 96,
            lineHeight: 1.12,
            color: "#fff",
            textShadow: "0 8px 0 rgba(0,0,0,0.45)",
            transform: `scale(${spring({ frame: local - 6, fps, config: { damping: 8 } })})`,
          }}
        >
          <Rich text={script.hook} accent={GOLD} />
        </div>
      )}

      {beat.kind === "line" && <Balloon speaker={beat.line.speaker} text={beat.line.text} local={local} />}
      {beat.kind === "intro" && <Balloon speaker="pi" text={script.meaningIntro} local={local} />}
      {beat.kind === "meaning" && (
        <MeaningPanel
          title={meanings[beat.index].title}
          desc={meanings[beat.index].desc}
          local={local}
          n={script.meaningIndexes.indexOf(beat.index) + 1}
        />
      )}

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
          <div style={{ fontSize: 88, fontWeight: 900, lineHeight: 1.12 }}>{script.ctaQuestion}</div>
          <div style={{ fontSize: 64, fontWeight: 800, color: GOLD, marginTop: 24 }}>Yorumlara yaz 👇</div>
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
            Rüyanı Pythia'ya anlat.
          </div>
        </div>
      )}

      <BackgroundMusic maxVolume={0.35} />
    </AbsoluteFill>
  );
};
