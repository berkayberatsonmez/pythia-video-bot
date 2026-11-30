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
import { getNameById } from "./data/names";
import { LETTER_VALUES, nameNumber } from "./data/name-number";

// ═══════════════════════════════════════════════════════════════════════════
// İsim sayısı (rotation pool "name") — 23 sn, sessiz izlenebilir.
// Kanca (isim yıldızlardan toplanır) → harf tablosu → hesap → anlam →
// "Senin sayın kaç?". Hesap src/data/name-number.ts (uygulamayla aynı eşleme).
//
// Güvenli alan: IG arayüzü üstte ~%12 (230 px), altta ~%20 (384 px) kapatır;
// bütün içerik SAFE kutusunda dikeyde ortalanır.
// ═══════════════════════════════════════════════════════════════════════════

export type NameNumberProps = { nameId?: string; name?: string };

const SANS = "'Helvetica Neue', Arial, sans-serif";
const SERIF = "Georgia, serif";
const SAFE: React.CSSProperties = {
  paddingTop: 230,
  paddingBottom: 384,
  justifyContent: "center",
  alignItems: "center",
};

/** Kanca metinleri — isim başına deterministik seçilir ([..] altın). */
export const NAME_HOOKS: ((name: string) => string)[] = [
  () => "Adındaki harfler senin\nhakkında [bir şey söylüyor.]",
  () => "Bu hesabı yap,\n[sayın] kim olduğunu söylesin.",
  () => "Adının gizli bir [sayısı] var.\nSeninki kaç?",
  (n) => `Adı [${n}] olan birini\ntanıyor musun?`,
];
export function nameHookIndex(id: string): number {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h % NAME_HOOKS.length;
}

// ─── Alt yazı tarzı büyük metin; [köşeli] kısımlar altın ─────────────────
const Caption: React.FC<{ text: string; size?: number }> = ({ text, size = 84 }) => {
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
        padding: "0 60px",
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

// Deterministik sözde-rastgele (Math.random yok → her render aynı)
const rnd = (seed: number) => {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};

// ─── 1. Kanca: harfler yıldız tozundan toplanıp isme dönüşür ─────────────
const StarLetter: React.FC<{ ch: string; i: number; size: number }> = ({ ch, i, size }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const delay = i * 0.12 * fps;
  const form = spring({ frame: frame - delay, fps, durationInFrames: 0.9 * fps, config: { damping: 14 } });
  const shimmer = 0.75 + 0.25 * Math.sin((frame + i * 9) * 0.15);
  // Toz parçacıkları: harfin etrafından merkeze akar
  const dots = Array.from({ length: 14 }, (_, k) => {
    const a = rnd(i * 100 + k) * Math.PI * 2;
    const r = (1 - form) * (260 + rnd(i * 100 + k + 50) * 320);
    return (
      <div
        key={k}
        style={{
          position: "absolute",
          left: "50%",
          top: "50%",
          width: 6 + rnd(k + i) * 6,
          height: 6 + rnd(k + i) * 6,
          borderRadius: "50%",
          background: GOLD,
          boxShadow: `0 0 12px ${GOLD}`,
          opacity: (1 - form) * 0.9,
          transform: `translate(${Math.cos(a) * r}px, ${Math.sin(a) * r}px)`,
        }}
      />
    );
  });
  return (
    <div style={{ position: "relative", padding: `0 ${Math.round(size * 0.05)}px`, textAlign: "center" }}>
      {dots}
      <div
        style={{
          fontFamily: SERIF,
          fontWeight: 700,
          fontSize: size,
          lineHeight: 1,
          color: GOLD,
          opacity: form,
          filter: `blur(${(1 - form) * 14}px)`,
          transform: `scale(${0.6 + 0.4 * form})`,
          textShadow: `0 0 ${30 * shimmer}px rgba(212,168,67,0.85)`,
        }}
      >
        {ch}
      </div>
    </div>
  );
};

const Hook: React.FC<{ dur: number; name: string; hook: string }> = ({ dur, name, hook }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const out = interpolate(frame, [dur - 0.3 * fps, dur], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const letters = name.split("");
  const size = Math.min(230, Math.floor(900 / (letters.length * 0.85)));
  // Kanca metni 0. karede TAM görünür (kapak/ilk izlenim); yalnız hafif nefes
  const breathe = 1 + 0.015 * Math.sin(frame * 0.12);
  return (
    <AbsoluteFill style={{ ...SAFE, opacity: out }}>
      <div style={{ display: "flex", justifyContent: "center", marginBottom: 90 }}>
        {letters.map((ch, i) => (
          <StarLetter key={i} ch={ch} i={i} size={size} />
        ))}
      </div>
      <div style={{ transform: `scale(${breathe})` }}>
        <Caption text={hook} size={78} />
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
  const glowOn = frame > 2.2 * fps;
  return (
    <AbsoluteFill style={{ ...SAFE, opacity }}>
      <Caption text={"Her harfin\nbir [sayısı] var."} size={88} />
      <div style={{ marginTop: 70, display: "flex", flexDirection: "column", gap: 16 }}>
        {ROWS.map((row, r) => (
          <div key={r} style={{ display: "flex", gap: 12, justifyContent: "center" }}>
            {row.map((ch, c) => {
              const appear = spring({
                frame: frame - (0.4 + r * 0.3 + c * 0.04) * fps,
                fps,
                durationInFrames: 0.5 * fps,
              });
              const hit = glowOn && highlight.has(ch);
              return (
                <div
                  key={ch}
                  style={{
                    width: 104,
                    height: 128,
                    borderRadius: 18,
                    border: `2px solid ${hit ? GOLD : "rgba(212,168,67,0.35)"}`,
                    background: hit ? "rgba(212,168,67,0.25)" : "rgba(20,12,50,0.72)",
                    boxShadow: hit ? `0 0 34px ${GOLD}` : "none",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    opacity: appear,
                    transform: `translateY(${(1 - appear) * 30}px) scale(${hit ? 1.08 : 1})`,
                  }}
                >
                  <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 54, color: "#fff" }}>{ch}</div>
                  <div style={{ fontFamily: SERIF, fontSize: 40, color: GOLD }}>{LETTER_VALUES[ch]}</div>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

// ─── 3. Hesap adım adım ──────────────────────────────────────────────────
const Calculation: React.FC<{ dur: number; name: string }> = ({ dur, name }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const opacity = useFade(dur);
  const nn = nameNumber(name);
  const { letters, values, total, steps, result } = nn;
  const n = letters.length;
  const gap = n > 5 ? 18 : 34;
  const cell = Math.min(170, Math.floor((980 - gap * (n - 1)) / n));

  const show = (t: number) =>
    interpolate(frame, [t * fps, (t + 0.4) * fps], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  const resultPop = spring({ frame: frame - 5.6 * fps, fps, durationInFrames: 0.7 * fps });
  const glow = (Math.sin(frame * 0.12) + 1) * 0.5;

  const sumLine = `${values.join(" + ")} = `;
  const sumSize = Math.min(88, Math.floor(1900 / (sumLine.length + String(total).length)));
  const reduce =
    steps.length > 1
      ? steps
          .slice(0, -1)
          .map((s) => String(s).split("").join(" + "))
          .join("  →  ")
      : null;

  return (
    <AbsoluteFill style={{ ...SAFE, opacity }}>
      <div style={{ display: "flex", gap, justifyContent: "center" }}>
        {letters.map((l, i) => {
          const a = spring({ frame: frame - i * 0.15 * fps, fps, durationInFrames: 0.5 * fps });
          const v = show(1.2 + i * 0.22);
          return (
            <div key={i} style={{ textAlign: "center", width: cell }}>
              <div
                style={{
                  fontFamily: SANS,
                  fontWeight: 800,
                  fontSize: cell * 0.95,
                  lineHeight: 1.05,
                  color: "#fff",
                  opacity: a,
                  transform: `scale(${0.6 + 0.4 * a})`,
                }}
              >
                {l}
              </div>
              <div style={{ fontFamily: SERIF, fontWeight: 700, fontSize: cell * 0.62, color: GOLD, opacity: v }}>
                {values[i]}
              </div>
            </div>
          );
        })}
      </div>
      <div style={{ marginTop: 70, fontFamily: SERIF, fontSize: sumSize, color: "#fff", opacity: show(1.4 + n * 0.22) }}>
        {sumLine}
        <span style={{ color: GOLD, fontWeight: 700 }}>{total}</span>
      </div>
      {reduce ? (
        <div style={{ marginTop: 36, fontFamily: SERIF, fontSize: 76, color: "rgba(255,255,255,0.88)", opacity: show(4.4) }}>
          {reduce} =
        </div>
      ) : (
        <div style={{ marginTop: 36, fontFamily: SANS, fontWeight: 700, fontSize: 60, color: GOLD, opacity: show(4.4) }}>
          bir usta sayı — indirgenmez
        </div>
      )}
      <div
        style={{
          marginTop: 30,
          fontFamily: SERIF,
          fontWeight: 700,
          fontSize: 300,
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
    <AbsoluteFill style={{ ...SAFE, opacity }}>
      <div style={{ fontFamily: SERIF, fontWeight: 700, fontSize: 240, color: GOLD, lineHeight: 1, textShadow: `0 0 50px ${GOLD}` }}>
        {number}
      </div>
      <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 88, color: "#fff", letterSpacing: 6, marginTop: 24, textAlign: "center" }}>
        {content.title}
      </div>
      <div
        style={{
          marginTop: 50,
          fontFamily: SANS,
          fontWeight: 600,
          fontSize: 62,
          lineHeight: 1.3,
          color: "rgba(255,255,255,0.92)",
          textAlign: "center",
          padding: "0 90px",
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
    <AbsoluteFill style={{ ...SAFE, opacity: enter }}>
      <Caption text={"Senin sayın [kaç?]"} size={112} />
      <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 66, color: "#fff", marginTop: 40, transform: `translateY(${bounce}px)` }}>
        Yorumlara yaz 👇
      </div>
      <div
        style={{
          marginTop: 90,
          padding: "22px 44px",
          border: `2px solid ${GOLD}`,
          borderRadius: 24,
          fontFamily: SANS,
          fontWeight: 600,
          fontSize: 44,
          color: "rgba(255,255,255,0.9)",
          textAlign: "center",
          background: "rgba(20,12,50,0.6)",
        }}
      >
        Adını <span style={{ color: GOLD, fontWeight: 800 }}>Pythia</span>'ya yaz,
        <br />
        sayını ve anlamını hesaplasın
      </div>
    </AbsoluteFill>
  );
};

// ═══════════════════════════════════════════════════════════════════════════
export const NAME_NUMBER_FRAMES = 23 * 30;

export const NameNumberVideo: React.FC<NameNumberProps> = ({ nameId, name }) => {
  const { fps } = useVideoConfig();
  const entry = nameId ? getNameById(nameId) : undefined;
  const display = entry?.name ?? name ?? "Elif";
  const nn = nameNumber(display);
  const hook = NAME_HOOKS[nameHookIndex(entry?.id ?? display)](display);

  const seg = {
    hook: { from: 0, dur: 3 * fps },
    table: { from: 3 * fps, dur: 4 * fps },
    calc: { from: 7 * fps, dur: 7.5 * fps },
    meaning: { from: 14.5 * fps, dur: 4.5 * fps },
    close: { from: 19 * fps, dur: 4 * fps },
  };

  return (
    <AbsoluteFill style={{ background: BG_GRADIENT }}>
      <ThemedBackdrop />
      <BackgroundMusic maxVolume={0.4} />
      <Sequence durationInFrames={seg.hook.dur} layout="none">
        <Hook dur={seg.hook.dur} name={nn.upper} hook={hook} />
      </Sequence>
      <Sequence from={seg.table.from} durationInFrames={seg.table.dur} layout="none">
        <LetterTable dur={seg.table.dur} highlight={new Set(nn.letters)} />
      </Sequence>
      <Sequence from={seg.calc.from} durationInFrames={seg.calc.dur} layout="none">
        <Calculation dur={seg.calc.dur} name={display} />
      </Sequence>
      <Sequence from={seg.meaning.from} durationInFrames={seg.meaning.dur} layout="none">
        <Meaning dur={seg.meaning.dur} number={nn.result} />
      </Sequence>
      <Sequence from={seg.close.from} durationInFrames={seg.close.dur} layout="none">
        <Closing />
      </Sequence>
    </AbsoluteFill>
  );
};
