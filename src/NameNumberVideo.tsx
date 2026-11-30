import React from "react";
import {
  AbsoluteFill,
  Sequence,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {
  GOLD,
  BG_GRADIENT,
  ThemedBackdrop,
  BackgroundMusic,
} from "./components/shared";
import { NUMBERS } from "./data/numbers";

// ═══════════════════════════════════════════════════════════════════════════
// İsim sayısı — "Adını annenle baban koydu sanıyorsun" formatı (prototip)
// Kanca → harf tablosu → örnek isim adım adım → anlam → "Senin sayın kaç?"
// Harf eşlemesi uygulamadakiyle AYNI (dream_app/lib/utils/numerology_calc.dart,
// Pisagor: A=1…I=9, J=1…, Türkçe: Ç3 Ğ7 İ9 Ö6 Ş1 Ü3; I=9). Master sayılar
// (11, 22, 33) uygulamada olduğu gibi indirgenmez.
// ═══════════════════════════════════════════════════════════════════════════

const LETTER_VALUES: Record<string, number> = {
  A: 1, B: 2, C: 3, D: 4, E: 5, F: 6, G: 7, H: 8, I: 9,
  J: 1, K: 2, L: 3, M: 4, N: 5, O: 6, P: 7, Q: 8, R: 9,
  S: 1, T: 2, U: 3, V: 4, W: 5, X: 6, Y: 7, Z: 8,
  Ç: 3, Ğ: 7, İ: 9, Ö: 6, Ş: 1, Ü: 3,
};
const MASTER = new Set([11, 22, 33]);

const digitSum = (n: number) =>
  String(n)
    .split("")
    .reduce((s, d) => s + Number(d), 0);

/** Toplamdan sonuca indirgeme adımları: [23, 5] gibi. */
export function reductionSteps(total: number): number[] {
  const steps = [total];
  let n = total;
  while (n > 9 && !MASTER.has(n)) {
    n = digitSum(n);
    steps.push(n);
  }
  return steps;
}

export type NameNumberProps = { name: string };

const SANS = "'Helvetica Neue', Arial, sans-serif";
const SERIF = "Georgia, serif";

// ─── Alt yazı tarzı büyük metin; [köşeli] kısımlar altın ─────────────────
const Caption: React.FC<{ text: string; size?: number }> = ({
  text,
  size = 84,
}) => {
  const parts = text.split(/(\[[^\]]+\])/g);
  return (
    <div
      style={{
        fontFamily: SANS,
        fontWeight: 800,
        fontSize: size,
        lineHeight: 1.15,
        color: "#fff",
        textAlign: "center",
        padding: "0 70px",
        whiteSpace: "pre-line",
        textShadow: "0 4px 24px rgba(0,0,0,0.7)",
      }}
    >
      {parts.map((p, i) =>
        p.startsWith("[") ? (
          <span key={i} style={{ color: GOLD }}>
            {p.slice(1, -1)}
          </span>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </div>
  );
};

const useFade = (dur: number) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return interpolate(frame, [0, 0.25 * fps, dur - 0.3 * fps, dur], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
};

// ─── 1. Kanca ────────────────────────────────────────────────────────────
const Hook: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  // Kare 0 tam görünür (kapak), yalnız hafif pop
  const pop = 0.92 + 0.08 * spring({ frame, fps, durationInFrames: 0.5 * fps });
  const out = interpolate(frame, [dur - 0.3 * fps, dur], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", opacity: out }}>
      <div style={{ transform: `scale(${pop})` }}>
        <div
          style={{
            margin: "0 auto 60px",
            width: 520,
            padding: "34px 0 24px",
            border: `3px solid ${GOLD}`,
            borderRadius: 28,
            background: "rgba(30,20,70,0.75)",
            textAlign: "center",
          }}
        >
          <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 120, color: "#fff", letterSpacing: 8 }}>
            ADIN
          </div>
          <div style={{ fontFamily: SERIF, fontSize: 40, color: GOLD, letterSpacing: 18, marginTop: 6 }}>
            = ?
          </div>
        </div>
        <Caption text={"Adını annenle baban\nkoydu [sanıyorsun.]"} />
      </div>
    </AbsoluteFill>
  );
};

// ─── 2. Harf tablosu ─────────────────────────────────────────────────────
const ROWS: string[][] = [
  ["A", "B", "C", "D", "E", "F", "G", "H", "I"],
  ["J", "K", "L", "M", "N", "O", "P", "Q", "R"],
  ["S", "T", "U", "V", "W", "X", "Y", "Z"],
  ["Ç", "Ğ", "İ", "Ö", "Ş", "Ü"],
];

const LetterTable: React.FC<{ dur: number; highlight: Set<string> }> = ({ dur, highlight }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const opacity = useFade(dur);
  const glowOn = frame > 2.4 * fps;
  return (
    <AbsoluteFill style={{ alignItems: "center", paddingTop: 300, opacity }}>
      <Caption text={"Ama her harfin\nbir [sayısı] var."} size={78} />
      <div style={{ marginTop: 70, display: "flex", flexDirection: "column", gap: 18 }}>
        {ROWS.map((row, r) => (
          <div key={r} style={{ display: "flex", gap: 14, justifyContent: "center" }}>
            {row.map((ch, c) => {
              const appear = spring({
                frame: frame - (0.5 + r * 0.35 + c * 0.04) * fps,
                fps,
                durationInFrames: 0.5 * fps,
              });
              const hit = glowOn && highlight.has(ch);
              return (
                <div
                  key={ch}
                  style={{
                    width: 96,
                    height: 112,
                    borderRadius: 16,
                    border: `2px solid ${hit ? GOLD : "rgba(212,168,67,0.35)"}`,
                    background: hit ? "rgba(212,168,67,0.22)" : "rgba(20,12,50,0.7)",
                    boxShadow: hit ? `0 0 30px ${GOLD}` : "none",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    opacity: appear,
                    transform: `translateY(${(1 - appear) * 30}px)`,
                  }}
                >
                  <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 46, color: "#fff" }}>{ch}</div>
                  <div style={{ fontFamily: SERIF, fontSize: 34, color: GOLD }}>{LETTER_VALUES[ch]}</div>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

// ─── 3. Örnek isim adım adım ─────────────────────────────────────────────
const Calculation: React.FC<{ dur: number; name: string }> = ({ dur, name }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const opacity = useFade(dur);
  const letters = name.split("");
  const values = letters.map((l) => LETTER_VALUES[l] ?? 0);
  const total = values.reduce((a, b) => a + b, 0);
  const steps = reductionSteps(total);
  const result = steps[steps.length - 1];

  const show = (t: number) =>
    interpolate(frame, [t * fps, (t + 0.4) * fps], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  const resultPop = spring({ frame: frame - 6.2 * fps, fps, durationInFrames: 0.7 * fps });
  const glow = (Math.sin(frame * 0.12) + 1) * 0.5;

  const reduceLine =
    steps.length > 1
      ? steps
          .slice(0, -1)
          .map((s) => String(s).split("").join(" + "))
          .join("  →  ") + `  =  ${result}`
      : `${result} bir usta sayı`;

  return (
    <AbsoluteFill style={{ alignItems: "center", paddingTop: 260, opacity }}>
      <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 46, color: "rgba(255,255,255,0.75)", letterSpacing: 4 }}>
        ÖRNEK
      </div>
      <div style={{ display: "flex", gap: 34, marginTop: 40 }}>
        {letters.map((l, i) => {
          const a = spring({ frame: frame - i * 0.18 * fps, fps, durationInFrames: 0.5 * fps });
          const v = show(1.4 + i * 0.25);
          return (
            <div key={i} style={{ textAlign: "center", width: 150 }}>
              <div
                style={{
                  fontFamily: SANS,
                  fontWeight: 800,
                  fontSize: 150,
                  color: "#fff",
                  opacity: a,
                  transform: `scale(${0.6 + 0.4 * a})`,
                }}
              >
                {l}
              </div>
              <div style={{ fontFamily: SERIF, fontWeight: 700, fontSize: 96, color: GOLD, opacity: v }}>
                {values[i]}
              </div>
            </div>
          );
        })}
      </div>
      <div style={{ marginTop: 60, fontFamily: SERIF, fontSize: 70, color: "#fff", opacity: show(3.2) }}>
        {values.join(" + ")} = <span style={{ color: GOLD, fontWeight: 700 }}>{total}</span>
      </div>
      <div style={{ marginTop: 34, fontFamily: SERIF, fontSize: 64, color: "rgba(255,255,255,0.85)", opacity: show(4.6) }}>
        {reduceLine}
      </div>
      <div
        style={{
          marginTop: 50,
          fontFamily: SERIF,
          fontWeight: 700,
          fontSize: 260,
          lineHeight: 1,
          color: GOLD,
          opacity: resultPop,
          transform: `scale(${0.4 + 0.6 * resultPop})`,
          textShadow: `0 0 ${50 + glow * 50}px ${GOLD}`,
        }}
      >
        {result}
      </div>
    </AbsoluteFill>
  );
};

// ─── 4. Anlam ────────────────────────────────────────────────────────────
const Meaning: React.FC<{ dur: number; number: number }> = ({ dur, number }) => {
  const opacity = useFade(dur);
  const content =
    NUMBERS.find((n) => n.kind === "lifepath" && n.number === String(number)) ?? NUMBERS[0];
  const line = content.meanings[0].desc.replace(/\n/g, " ");
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", opacity }}>
      <div style={{ fontFamily: SERIF, fontWeight: 700, fontSize: 200, color: GOLD, lineHeight: 1, textShadow: `0 0 50px ${GOLD}` }}>
        {number}
      </div>
      <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 80, color: "#fff", letterSpacing: 6, marginTop: 20 }}>
        {content.title}
      </div>
      <div
        style={{
          marginTop: 50,
          fontFamily: SANS,
          fontWeight: 600,
          fontSize: 58,
          lineHeight: 1.3,
          color: "rgba(255,255,255,0.92)",
          textAlign: "center",
          padding: "0 100px",
        }}
      >
        {line}
      </div>
    </AbsoluteFill>
  );
};

// ─── 5. Kapanış ──────────────────────────────────────────────────────────
const Closing: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, durationInFrames: 0.6 * fps });
  const bounce = Math.sin(frame * 0.2) * 10;
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", opacity: enter }}>
      <Caption text={"Senin sayın [kaç?]"} size={104} />
      <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 60, color: "#fff", marginTop: 40, transform: `translateY(${bounce}px)` }}>
        Yorumlara yaz 👇
      </div>
      <div
        style={{
          position: "absolute",
          bottom: 230,
          fontFamily: SERIF,
          fontSize: 38,
          color: "rgba(255,255,255,0.75)",
          letterSpacing: 2,
        }}
      >
        Hesaplamak için: <span style={{ color: GOLD, fontWeight: 700 }}>Pythia</span>
      </div>
    </AbsoluteFill>
  );
};

// ═══════════════════════════════════════════════════════════════════════════
export const NAME_NUMBER_FRAMES = 23 * 30;

export const NameNumberVideo: React.FC<NameNumberProps> = ({ name }) => {
  const { fps } = useVideoConfig();
  const upper = name.toLocaleUpperCase("tr-TR");
  const total = upper.split("").reduce((s, l) => s + (LETTER_VALUES[l] ?? 0), 0);
  const steps = reductionSteps(total);
  const result = steps[steps.length - 1];

  const seg = {
    hook: { from: 0, dur: 2.5 * fps },
    table: { from: 2.5 * fps, dur: 4 * fps },
    calc: { from: 6.5 * fps, dur: 8 * fps },
    meaning: { from: 14.5 * fps, dur: 4 * fps },
    close: { from: 18.5 * fps, dur: 4.5 * fps },
  };

  return (
    <AbsoluteFill style={{ background: BG_GRADIENT }}>
      <ThemedBackdrop />
      <BackgroundMusic maxVolume={0.4} />
      <Sequence durationInFrames={seg.hook.dur} layout="none">
        <Hook dur={seg.hook.dur} />
      </Sequence>
      <Sequence from={seg.table.from} durationInFrames={seg.table.dur} layout="none">
        <LetterTable dur={seg.table.dur} highlight={new Set(upper.split(""))} />
      </Sequence>
      <Sequence from={seg.calc.from} durationInFrames={seg.calc.dur} layout="none">
        <Calculation dur={seg.calc.dur} name={upper} />
      </Sequence>
      <Sequence from={seg.meaning.from} durationInFrames={seg.meaning.dur} layout="none">
        <Meaning dur={seg.meaning.dur} number={result} />
      </Sequence>
      <Sequence from={seg.close.from} durationInFrames={seg.close.dur} layout="none">
        <Closing />
      </Sequence>
    </AbsoluteFill>
  );
};
