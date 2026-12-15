import React from "react";
import { AbsoluteFill, Audio, Easing, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { getZodiacById } from "../data/zodiac-signs";
import { BG_GRADIENT, BackgroundMusic, GOLD, ThemedBackdrop } from "../components/shared";
import { DISCLAIMER, type NewEntry } from "./content";
import { CompatChoreo, DreamStage, RelChat, RelPeople } from "./scenes";
import { endCardLines } from "./cta";
import { CAPTION, DISCLAIMER_BOX, FPS, buildTimeline, type Durations } from "./timeline";

// ═══════════════════════════════════════════════════════════════════════════
// NewFormatVideo — burç uyumu / ilişki davranışı / merak odaklı rüya.
//  • Açılış (ilk 1–2 sn) HAREKETLİ olay: warp · collide · tear   (A kolu)
//    ya da soru kartı: card · bubble                              (B kolu, A/B planı)
//  • Altyazı: ≥44 px (58/70), alt %20 ve sağ %12 boş (timeline.ts SAFE/CAPTION)
//  • Kapanış: PYTHIA + tek fayda + "App Store ve Google Play'de". QR YOK.
//  • "Eğlence amaçlı yorum" satırı sürekli görünür.
// Yalnız gerçek uygulama özellikleri anılır (rüya, tarot, burç yorumu).
// ═══════════════════════════════════════════════════════════════════════════

export type OpeningKind = "warp" | "collide" | "tear" | "card" | "bubble";
export type NewVoiceLine = { src: string; dur: number; text: string };
export type NewFormatProps = {
  entry: NewEntry;
  opening: OpeningKind;
  voiceover?: Record<keyof Durations, NewVoiceLine>;
  profileLinkVerified?: boolean;
};

const SANS = '"Nunito","DejaVu Sans","Helvetica Neue",Arial,sans-serif';
const SERIF = 'Georgia,"DejaVu Serif",serif';
const CX = (CAPTION.left + CAPTION.right) / 2; // 490: güvenli bölgenin yatay ortası
const STAGE_Y = 690;
const LEAD = 4; // ses, açılış sesinden 4 kare sonra başlar

export const defaultDurations: Durations = { hook: 2.3, b1: 2.3, b2: 2.3, b3: 2.3, q: 2.2, cta: 3 };
export const durationsFromVoice = (v?: NewFormatProps["voiceover"]): Durations =>
  v ? { hook: v.hook.dur, b1: v.b1.dur, b2: v.b2.dur, b3: v.b3.dur, q: v.q.dur, cta: v.cta.dur } : defaultDurations;

// ─── Glyph (burç sembolü, CSS mask) ─────────────────────────────────────────
const Glyph: React.FC<{ svgFile: string; size: number; glow: number; color?: string }> = ({ svgFile, size, glow, color = GOLD }) => {
  const url = staticFile(`zodiac/${svgFile}`);
  return (
    <div
      style={{
        width: size,
        height: size,
        backgroundColor: color,
        WebkitMaskImage: `url(${url})`,
        maskImage: `url(${url})`,
        WebkitMaskSize: "contain",
        maskSize: "contain",
        WebkitMaskRepeat: "no-repeat",
        maskRepeat: "no-repeat",
        WebkitMaskPosition: "center",
        maskPosition: "center",
        filter: `drop-shadow(0 0 ${20 + glow * 40}px rgba(212,168,67,${0.6 + glow * 0.4}))`,
      }}
    />
  );
};


// ─── Sahne: bölüme göre değişen konu sahnesi ─────────────────────────────────
// section: 0 hook, 1-3 gövde, 4 soru. Rüya sahnesi sürekli akar (offset = bölüm başlangıcı);
// ilişki ve uyum sahneleri her bölümde (2–3 sn) yeni bir sahneyle başlar.
const REL_CYCLE = ["chat", "people", "orbit", "chat", "people"] as const;
const Stage: React.FC<{ entry: NewEntry; section: number; offset?: number }> = ({ entry, section, offset = 0 }) => {
  const frame = useCurrentFrame();
  const t = (frame + offset) / FPS;
  const glow = (Math.sin(frame * 0.1) + 1) * 0.5;
  const float = Math.sin(frame * 0.05) * 10;
  const label = (
    <div style={{ position: "absolute", left: CAPTION.left, width: CAPTION.right - CAPTION.left, top: 170, textAlign: "center", fontFamily: SERIF, fontWeight: 700, fontSize: 78, letterSpacing: 6, color: GOLD, textShadow: `0 0 36px ${GOLD}` }}>
      {entry.label}
    </div>
  );
  if (entry.kind === "compat") {
    const [a, b] = entry.signs!.map((s) => getZodiacById(s)?.svgFile ?? "aries.svg");
    return (
      <AbsoluteFill>
        {label}
        <CompatChoreo t={t} kind={(section % 3) as 0 | 1 | 2} size={320} a={<Glyph svgFile={a} size={320} glow={glow} />} b={<Glyph svgFile={b} size={320} glow={glow} />} />
      </AbsoluteFill>
    );
  }
  if (entry.kind === "relation") {
    const f = getZodiacById(entry.signs![0])?.svgFile ?? "aries.svg";
    const which = REL_CYCLE[section % REL_CYCLE.length];
    const badge = (
      <div style={{ position: "absolute", left: 60, top: 290, width: 150, height: 150, borderRadius: "50%", background: "rgba(10,6,26,0.8)", border: `4px solid ${GOLD}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Glyph svgFile={f} size={96} glow={glow} />
      </div>
    );
    if (which === "orbit")
      return (
        <AbsoluteFill>
          {label}
          <div style={{ position: "absolute", left: CX - 250, top: STAGE_Y - 250 + float }}>
            <Glyph svgFile={f} size={500} glow={glow} />
          </div>
          <svg width={860} height={860} style={{ position: "absolute", left: CX - 430, top: STAGE_Y - 430 }}>
            <circle cx={430} cy={430} r={400} fill="none" stroke={GOLD} strokeOpacity={0.35} strokeWidth={3} strokeDasharray="6 18" />
            {[0, 1, 2].map((i) => {
              const ang = frame * 0.03 + (i * Math.PI * 2) / 3;
              return <circle key={i} cx={430 + Math.cos(ang) * 400} cy={430 + Math.sin(ang) * 400} r={13} fill={GOLD} />;
            })}
          </svg>
        </AbsoluteFill>
      );
    return (
      <AbsoluteFill>
        {label}
        <svg width={1080} height={860} viewBox="0 0 1080 860" style={{ position: "absolute", left: 0, top: 170 }}>
          {which === "chat" ? <RelChat t={t} /> : <RelPeople t={t} mood={entry.mood ?? "wait"} />}
        </svg>
        {badge}
      </AbsoluteFill>
    );
  }
  if (!entry.scene) throw new Error("Rüya kaydında sahne yok: " + entry.id);
  return (
    <AbsoluteFill>
      {label}
      <DreamStage scene={entry.scene} t={t} />
    </AbsoluteFill>
  );
};

// ─── Metin kutusu (altyazı bölgesi) ─────────────────────────────────────────
const TextBox: React.FC<{ text: string; fontPx: number; style?: React.CSSProperties; boxed?: boolean }> = ({ text, fontPx, style, boxed = true }) => (
  <div
    style={{
      position: "absolute",
      left: CAPTION.left,
      width: CAPTION.right - CAPTION.left,
      top: CAPTION.top,
      height: CAPTION.bottom - CAPTION.top,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      ...style,
    }}
  >
    <div
      style={{
        textAlign: "center",
        fontFamily: SANS,
        fontWeight: 800,
        fontSize: fontPx,
        lineHeight: 1.25,
        color: "#fff",
        background: boxed ? "rgba(10,6,26,0.74)" : "transparent",
        borderRadius: 28,
        padding: "20px 30px",
        textShadow: "0 3px 16px rgba(0,0,0,0.9)",
      }}
    >
      {text}
    </div>
  </div>
);

// ─── AÇILIŞLAR ─────────────────────────────────────────────────────────────
// Olay 0. karede BAŞLAR: sahne zaten oynuyor, açılış efekti üstüne biner. Beyaz/yarı saydam
// giriş karesi YOK (0. kare yıkanmış görünmesin). Hareket ilk 0.3–1.2 sn'de yoğundur.
const shake = (f: number, len: number, amp: number) => {
  const k = interpolate(f, [0, len], [1, 0], { extrapolateRight: "clamp" });
  return { x: Math.sin(f * 2.7) * amp * k, y: Math.cos(f * 3.3) * amp * k };
};

const HookSlam: React.FC<{ text: string; start: number }> = ({ text, start }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sp = spring({ frame: f - start, fps, config: { damping: 9, stiffness: 190 }, durationInFrames: 14 });
  const scale = Math.max(0.94, interpolate(sp, [0, 1], [2.3, 1]));
  const visible = f >= start;
  return (
    <div style={{ opacity: visible ? 1 : 0, transform: `scale(${scale})`, position: "absolute", inset: 0 }}>
      <TextBox text={text} fontPx={CAPTION.hookFontPx} />
    </div>
  );
};

// warp: kamera içeri fırlar, yıldız çizgileri merkezden akar, kare sarsılır.
const OpeningWarp: React.FC<{ entry: NewEntry; hook: string }> = ({ entry, hook }) => {
  const f = useCurrentFrame();
  const sh = shake(f, 14, 14);
  const run = interpolate(f, [0, 22], [0.25, 1], { extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  const fade = interpolate(f, [14, 34], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const zoom = interpolate(f, [0, 16], [1.9, 1], { extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  return (
    <AbsoluteFill style={{ transform: `translate(${sh.x}px, ${sh.y}px)` }}>
      <AbsoluteFill style={{ transform: `scale(${zoom})`, transformOrigin: `${CX}px ${STAGE_Y}px` }}>
        <Stage entry={entry} section={0} />
      </AbsoluteFill>
      <AbsoluteFill style={{ opacity: fade }}>
        {Array.from({ length: 48 }, (_, i) => {
          const a = (i / 48) * 360 + (i % 5);
          const r0 = 120 + ((i * 53) % 260) * run;
          const len = 70 + ((i * 37) % 340) * run;
          return <div key={i} style={{ position: "absolute", left: CX, top: STAGE_Y, width: len, height: 6, transformOrigin: "0 50%", transform: `rotate(${a}deg) translateX(${r0}px)`, background: `linear-gradient(90deg, rgba(212,168,67,0), ${i % 3 ? "#d9c4ff" : GOLD})`, opacity: 0.85 }} />;
        })}
      </AbsoluteFill>
      <HookSlam text={hook} start={2} />
    </AbsoluteFill>
  );
};

// collide: iki ışık küresi iki yandan çarpışır; altın halka patlar, kare sarsılır.
const IMPACT = 11;
const OpeningCollide: React.FC<{ entry: NewEntry; hook: string }> = ({ entry, hook }) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [0, IMPACT], [0, 1], { extrapolateRight: "clamp", easing: Easing.in(Easing.quad) });
  const x1 = interpolate(p, [0, 1], [90, CX]);
  const x2 = interpolate(p, [0, 1], [CAPTION.right, CX]);
  const sh = shake(f - IMPACT, 12, 18);
  const after = f >= IMPACT;
  const ring = interpolate(f - IMPACT, [0, 20], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ transform: after ? `translate(${sh.x}px, ${sh.y}px)` : undefined }}>
      <AbsoluteFill style={{ transform: `scale(${after ? interpolate(f - IMPACT, [0, 10], [1.25, 1], { extrapolateRight: "clamp" }) : 1})`, transformOrigin: `${CX}px ${STAGE_Y}px` }}>
        <Stage entry={entry} section={0} />
      </AbsoluteFill>
      {!after &&
        [x1, x2].map((x, i) => (
          <div key={i} style={{ position: "absolute", left: x - 70, top: STAGE_Y - 70, width: 140, height: 140, borderRadius: "50%", background: i ? "radial-gradient(circle,#e9dcff,#a855f7 62%,rgba(168,85,247,0))" : `radial-gradient(circle,#fff0c4,${GOLD} 62%,rgba(212,168,67,0))`, boxShadow: `0 0 70px ${i ? "#a855f7" : GOLD}` }} />
        ))}
      {after && (
        <>
          <div style={{ position: "absolute", left: CX - 70, top: STAGE_Y - 70, width: 140, height: 140, borderRadius: "50%", border: `10px solid ${GOLD}`, transform: `scale(${1 + ring * 7})`, opacity: 1 - ring }} />
          <HookSlam text={hook} start={IMPACT + 1} />
        </>
      )}
    </AbsoluteFill>
  );
};

// tear: sahne ortadaki ince bir yarıktan görünür; yarık iki yana açılır (sahne 0. karede oynuyor).
const OpeningTear: React.FC<{ entry: NewEntry; hook: string }> = ({ entry, hook }) => {
  const f = useCurrentFrame();
  const open = interpolate(f, [0, 20], [0.14, 1], { extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) });
  const side = ((1 - open) / 2) * 100;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ clipPath: `inset(0 ${side}% 0 ${side}%)` }}>
        <Stage entry={entry} section={0} />
      </AbsoluteFill>
      {open < 1 && (
        <>
          <div style={{ position: "absolute", left: 540 - (open * 1080) / 2 - 6, top: 0, width: 12, height: 1920, background: GOLD, boxShadow: `0 0 40px ${GOLD}` }} />
          <div style={{ position: "absolute", left: 540 + (open * 1080) / 2 - 6, top: 0, width: 12, height: 1920, background: GOLD, boxShadow: `0 0 40px ${GOLD}` }} />
        </>
      )}
      <HookSlam text={hook} start={9} />
    </AbsoluteFill>
  );
};

// card: durağan soru kartı (B kolu) — yalnız hafif nefes; hareketli olay YOK.
const OpeningCard: React.FC<{ hook: string }> = ({ hook }) => {
  const f = useCurrentFrame();
  const breathe = 1 + Math.sin(f * 0.06) * 0.012;
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: CAPTION.left + 10, width: CAPTION.right - CAPTION.left - 20, top: 330, height: 760, borderRadius: 48, background: "rgba(20,10,48,0.9)", border: `4px solid ${GOLD}`, transform: `scale(${breathe})`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "0 40px" }}>
        <div style={{ fontFamily: SERIF, fontWeight: 700, fontSize: 280, lineHeight: 1, color: GOLD, textShadow: `0 0 40px ${GOLD}` }}>?</div>
        <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: CAPTION.hookFontPx, lineHeight: 1.25, color: "#fff", textAlign: "center", marginTop: 10 }}>{hook}</div>
      </div>
    </AbsoluteFill>
  );
};

// bubble: sohbet balonu düzeninde soru kartı (B kolunun ikinci düzeni).
const OpeningBubble: React.FC<{ hook: string }> = ({ hook }) => {
  const f = useCurrentFrame();
  const bob = Math.sin(f * 0.05) * 5;
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: CAPTION.left + 10, width: CAPTION.right - CAPTION.left - 20, top: 440 + bob, borderRadius: 56, borderBottomLeftRadius: 8, background: "#f3ecff", padding: "54px 48px" }}>
        <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: CAPTION.hookFontPx, lineHeight: 1.25, color: "#1a0a2e" }}>{hook}</div>
      </div>
      <div style={{ position: "absolute", left: CAPTION.left + 40, top: 300 + bob, fontFamily: SERIF, fontWeight: 700, fontSize: 110, lineHeight: 1, color: GOLD, letterSpacing: 4 }}>?</div>
    </AbsoluteFill>
  );
};

// ─── Gövde satırı, soru, kapanış ───────────────────────────────────────────
const Beat: React.FC<{ n: number; text: string }> = ({ n, text }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: f, fps, config: { damping: 14, stiffness: 120 }, durationInFrames: 14 });
  return (
    <AbsoluteFill style={{ opacity: s, transform: `translateY(${interpolate(s, [0, 1], [50, 0])}px)` }}>
      <div style={{ position: "absolute", left: CAPTION.left, width: CAPTION.right - CAPTION.left, top: 1010, display: "flex", justifyContent: "center", gap: 18 }}>
        {[1, 2, 3].map((i) => (
          <div key={i} style={{ width: i === n ? 54 : 18, height: 18, borderRadius: 9, background: i === n ? GOLD : "rgba(255,255,255,0.35)" }} />
        ))}
      </div>
      <TextBox text={text} fontPx={CAPTION.fontPx} />
    </AbsoluteFill>
  );
};

const QuestionCard: React.FC<{ text: string }> = ({ text }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: f, fps, config: { damping: 12, stiffness: 110 }, durationInFrames: 16 });
  return (
    <AbsoluteFill style={{ opacity: s, transform: `scale(${interpolate(s, [0, 1], [0.9, 1])})` }}>
      <div style={{ position: "absolute", left: CAPTION.left, width: CAPTION.right - CAPTION.left, top: 1010, textAlign: "center", fontFamily: SERIF, fontWeight: 700, fontSize: 56, letterSpacing: 5, color: GOLD }}>YORUMLARA YAZ</div>
      <TextBox text={text} fontPx={CAPTION.hookFontPx - 4} style={{ top: 1080 }} />
    </AbsoluteFill>
  );
};

const EndCard: React.FC<{ verified: boolean }> = ({ verified }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: f, fps, config: { damping: 14, stiffness: 90 }, durationInFrames: 20 });
  const glow = (Math.sin(f * 0.1) + 1) * 0.5;
  const lines = endCardLines(verified);
  return (
    <AbsoluteFill style={{ opacity: s, transform: `scale(${interpolate(s, [0, 1], [0.8, 1])})` }}>
      <div style={{ position: "absolute", left: CAPTION.left, width: CAPTION.right - CAPTION.left, top: 280, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
        <Img src={staticFile("logo.png")} style={{ width: 240, height: 240, borderRadius: 60, filter: `drop-shadow(0 0 ${30 + glow * 30}px rgba(168,85,247,0.8))` }} />
        <div style={{ fontFamily: SERIF, fontWeight: 700, fontSize: 104, letterSpacing: 12, color: GOLD, marginTop: 36, textShadow: `0 0 30px ${GOLD}` }}>{lines.name}</div>
        <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 56, lineHeight: 1.25, color: "#fff", marginTop: 30, textShadow: "0 3px 16px rgba(0,0,0,0.9)" }}>{lines.benefit}</div>
        <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 56, color: "#0e0a1f", background: GOLD, borderRadius: 70, padding: "22px 44px", marginTop: 44, maxWidth: 800, boxShadow: `0 0 ${24 + glow * 24}px ${GOLD}` }}>{lines.cta}</div>
        {lines.extra && <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 56, color: "#fff", marginTop: 28 }}>{lines.extra}</div>}
      </div>
    </AbsoluteFill>
  );
};

const Disclaimer: React.FC = () => (
  <div style={{ position: "absolute", left: DISCLAIMER_BOX.left, width: DISCLAIMER_BOX.right - DISCLAIMER_BOX.left, top: DISCLAIMER_BOX.top, textAlign: "center", fontFamily: SANS, fontWeight: 700, fontSize: DISCLAIMER_BOX.fontPx, color: "rgba(255,255,255,0.78)", textShadow: "0 2px 10px rgba(0,0,0,0.9)" }}>{DISCLAIMER}</div>
);

const SFX: React.FC<{ file: string; from: number; volume: number }> = ({ file, from, volume }) => (
  <Sequence from={from} layout="none">
    <Audio src={staticFile(`sfx/${file}`)} volume={volume} />
  </Sequence>
);

// ═══════════════════════════════════════════════════════════════════════════
export const NewFormatVideo: React.FC<NewFormatProps> = ({ entry, opening, voiceover, profileLinkVerified = false }) => {
  const tl = buildTimeline(durationsFromVoice(voiceover));
  const lines = voiceover;
  const continuous = entry.kind === "dream"; // rüya sahnesi bölümler boyunca kesintisiz akar
  const secs = ["hook", "b1", "b2", "b3", "q"] as const;
  return (
    <AbsoluteFill style={{ background: BG_GRADIENT }}>
      <ThemedBackdrop />
      <BackgroundMusic maxVolume={voiceover ? 0.1 : 0.4} />

      <Sequence durationInFrames={tl.hook.dur} layout="none">
        {opening === "warp" && <OpeningWarp entry={entry} hook={entry.hook} />}
        {opening === "collide" && <OpeningCollide entry={entry} hook={entry.hook} />}
        {opening === "tear" && <OpeningTear entry={entry} hook={entry.hook} />}
        {opening === "card" && <OpeningCard hook={entry.hook} />}
        {opening === "bubble" && <OpeningBubble hook={entry.hook} />}
      </Sequence>

      {/* Gövde ve soru bölümlerinde sahne her bölümde değişir (≈2–3 sn) */}
      {secs.slice(1).map((k, i) => (
        <Sequence key={k} from={tl[k].from} durationInFrames={tl[k].dur} layout="none">
          <Stage entry={entry} section={i + 1} offset={continuous ? tl[k].from : 0} />
        </Sequence>
      ))}

      <Sequence from={tl.b1.from} durationInFrames={tl.b1.dur} layout="none"><Beat n={1} text={entry.beats[0]} /></Sequence>
      <Sequence from={tl.b2.from} durationInFrames={tl.b2.dur} layout="none"><Beat n={2} text={entry.beats[1]} /></Sequence>
      <Sequence from={tl.b3.from} durationInFrames={tl.b3.dur} layout="none"><Beat n={3} text={entry.beats[2]} /></Sequence>
      <Sequence from={tl.q.from} durationInFrames={tl.q.dur} layout="none"><QuestionCard text={entry.question} /></Sequence>
      <Sequence from={tl.cta.from} durationInFrames={tl.cta.dur} layout="none"><EndCard verified={profileLinkVerified} /></Sequence>

      <Disclaimer />

      {/* Ses efektleri: açılış, gövde, soru, kapanış */}
      <SFX file="whoosh.wav" from={0} volume={opening === "card" || opening === "bubble" ? 0.0 : 0.7} />
      {opening === "collide" && <SFX file="story-boing.wav" from={IMPACT} volume={0.8} />}
      {opening === "tear" && <SFX file="story-whoosh.wav" from={4} volume={0.7} />}
      {(opening === "card" || opening === "bubble") && <SFX file="story-pop.wav" from={0} volume={0.7} />}
      <SFX file="story-pop.wav" from={tl.b1.from} volume={0.55} />
      <SFX file="story-pop.wav" from={tl.b2.from} volume={0.55} />
      <SFX file="story-pop.wav" from={tl.b3.from} volume={0.55} />
      <SFX file="story-tink.wav" from={tl.q.from} volume={0.6} />
      <SFX file="story-ding.wav" from={tl.cta.from} volume={0.6} />

      {/* Konuşma */}
      {lines &&
        (["hook", "b1", "b2", "b3", "q", "cta"] as const).map((k) => (
          <Sequence key={k} from={tl[k].from + LEAD} durationInFrames={Math.round(lines[k].dur * FPS) + 30} layout="none">
            <Audio src={staticFile(lines[k].src)} />
          </Sequence>
        ))}
    </AbsoluteFill>
  );
};
