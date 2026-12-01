import React from "react";
import {
  AbsoluteFill,
  Audio,
  Sequence,
  staticFile,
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
import { LETTER_VALUES, NUMBER_COMPAT, nameNumber } from "./data/name-number";

// ═══════════════════════════════════════════════════════════════════════════
// İsim sayısı (rotation pool "name") — 26 sn, sessiz izlenebilir.
// Kanca (isim yıldızlardan toplanır) → tutma cümlesi → harf tablosu → hesap
// (altın izler, uçan toplam, ışık patlaması, ses efektleri) → anlam (3 özellik) →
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

// ─── 1b. Tutma cümlesi (kancadan hemen sonra) ────────────────────────────
/** Kancayla uyumlu tutma cümleleri; kanca indeksiyle aynı sırada seçilir. */
export const NAME_RETENTION: string[] = [
  "Sonuna kadar izle,\n[kendi sayını] hesaplayabileceksin.",
  "Birlikte hesaplayalım,\nsonunda [seninkini] bulacaksın.",
  "Kalemi hazırla:\n[30 saniyede] sayını bulacaksın.",
  "İzle, sonra [kendi adınla]\ndene.",
];

const Retention: React.FC<{ dur: number; text: string }> = ({ dur, text }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const opacity = useFade(dur);
  const pop = spring({ frame, fps, durationInFrames: 0.45 * fps, config: { damping: 12 } });
  return (
    <AbsoluteFill style={{ ...SAFE, opacity }}>
      <div style={{ transform: `scale(${0.85 + 0.15 * pop})` }}>
        <Caption text={text} size={80} />
      </div>
    </AbsoluteFill>
  );
};

// ─── Ortak: sayının dönen kutsal geometri deseni (arka plan) ─────────────
const SacredPattern: React.FC<{ n: number; size: number; opacity: number }> = ({ n, size, opacity }) => {
  const frame = useCurrentFrame();
  const rot = frame * 0.35;
  const c = size / 2;
  const R = size * 0.42;
  // Hayat tohumu: merkez + 6 çember
  const seed = [0, 1, 2, 3, 4, 5, 6].map((k) => {
    const a = (k / 6) * Math.PI * 2;
    const cx = k === 6 ? c : c + Math.cos(a) * R * 0.5;
    const cy = k === 6 ? c : c + Math.sin(a) * R * 0.5;
    return <circle key={k} cx={cx} cy={cy} r={R * 0.5} fill="none" stroke={GOLD} strokeWidth={2} />;
  });
  // Sayının yıldız çokgeni: n köşe (1 → yalnız daire, 2 → iki daire)
  const pts = Math.max(3, n);
  const step = pts % 2 === 1 && pts > 4 ? 2 : 1;
  const verts = Array.from({ length: pts }, (_, k) => {
    const a = (k / pts) * Math.PI * 2 - Math.PI / 2;
    return [c + Math.cos(a) * R, c + Math.sin(a) * R];
  });
  const order: number[] = [];
  for (let k = 0, i = 0; k < pts; k++, i = (i + step) % pts) order.push(i);
  const d = order.map((i, k) => `${k === 0 ? "M" : "L"}${verts[i][0]},${verts[i][1]}`).join(" ") + " Z";
  return (
    <svg
      width={size}
      height={size}
      style={{ position: "absolute", opacity, transform: `rotate(${rot}deg)` }}
    >
      <circle cx={c} cy={c} r={R} fill="none" stroke={GOLD} strokeWidth={3} />
      {seed}
      {n >= 3 ? <path d={d} fill="none" stroke={GOLD} strokeWidth={3} /> : null}
      {verts.map(([x, y], k) => (
        <circle key={`v${k}`} cx={x} cy={y} r={7} fill={GOLD} />
      ))}
    </svg>
  );
};

// ─── Ortak: ışık patlaması (sonuç sayısı belirince) ──────────────────────
const LightBurst: React.FC<{ at: number }> = ({ at }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = (frame - at) / fps;
  if (t < 0 || t > 1.4) return null;
  const p = t / 1.4;
  const rays = Array.from({ length: 16 }, (_, k) => {
    const a = (k / 16) * 360 + rnd(k) * 10;
    const len = 120 + 380 * p * (0.6 + rnd(k + 9) * 0.4);
    return (
      <div
        key={k}
        style={{
          position: "absolute",
          left: "50%",
          top: "50%",
          width: 6,
          height: len,
          marginLeft: -3,
          background: `linear-gradient(to bottom, ${GOLD}, rgba(212,168,67,0))`,
          transformOrigin: "50% 0",
          transform: `rotate(${a}deg)`,
          opacity: 1 - p,
          borderRadius: 3,
        }}
      />
    );
  });
  const ring = 80 + 700 * p;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 0, height: 0 }}>
      {rays}
      <div
        style={{
          position: "absolute",
          left: -ring / 2,
          top: -ring / 2,
          width: ring,
          height: ring,
          borderRadius: "50%",
          border: `4px solid ${GOLD}`,
          opacity: (1 - p) * 0.8,
          boxShadow: `0 0 40px ${GOLD}`,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: -300,
          top: -300,
          width: 600,
          height: 600,
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(255,236,180,0.85) 0%, rgba(212,168,67,0.25) 35%, rgba(212,168,67,0) 70%)",
          opacity: Math.max(0, 1 - p * 1.6),
        }}
      />
    </div>
  );
};

// ─── 3. Hesap: altın izler, sayılar uçarak toplanır, ışık patlaması ──────
/** Hesap sahnesinin olay zamanları (sn, sahne başına göre) — ses de bunu kullanır. */
export function calcTimeline(n: number, hasReduce: boolean) {
  const valueAt = (i: number) => 0.9 + i * 0.3; // harf → sayı (tik)
  const flyStart = valueAt(n - 1) + 0.5; // sayılar toplama satırına uçar (whoosh)
  const totalAt = flyStart + 0.15 * (n - 1) + 0.55;
  const reduceAt = totalAt + 0.6;
  const resultAt = (hasReduce ? reduceAt : totalAt) + 0.8; // ding
  return { valueAt, flyStart, totalAt, reduceAt, resultAt };
}

const W = 1080;
const ROW = { letter: 500, value: 670, sum: 850, reduce: 965, result: 1250 };

const Calculation: React.FC<{ dur: number; name: string }> = ({ dur, name }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const opacity = useFade(dur);
  const nn = nameNumber(name);
  const { letters, values, total, steps, result } = nn;
  const n = letters.length;
  const hasReduce = steps.length > 1;
  const tl = calcTimeline(n, hasReduce);
  const sec = frame / fps;

  const gap = n > 5 ? 18 : 34;
  const cell = Math.min(170, Math.floor((980 - gap * (n - 1)) / n));
  const colX = (i: number) => W / 2 - (n * cell + (n - 1) * gap) / 2 + i * (cell + gap) + cell / 2;

  // Toplama satırı yerleşimi (mutlak; her sayının hedef x'i hesaplanır)
  const sumSize = Math.min(96, Math.floor(1700 / (n * 2.4 + 3)));
  const digitW = sumSize * 0.6;
  const opW = sumSize * 0.95;
  const tokens: { kind: "v" | "op" | "eq" | "t"; text: string; w: number; i?: number }[] = [];
  values.forEach((v, i) => {
    if (i > 0) tokens.push({ kind: "op", text: "+", w: opW });
    tokens.push({ kind: "v", text: String(v), w: digitW * String(v).length, i });
  });
  tokens.push({ kind: "eq", text: "=", w: opW });
  tokens.push({ kind: "t", text: String(total), w: digitW * String(total).length + 10 });
  const lineW = tokens.reduce((a, t) => a + t.w, 0);
  let cursor = W / 2 - lineW / 2;
  const placed = tokens.map((t) => {
    const x = cursor + t.w / 2;
    cursor += t.w;
    return { ...t, x };
  });

  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const fade = (t: number, d = 0.35) => interpolate(sec, [t, t + d], [0, 1], clamp);

  const resultPop = spring({ frame: frame - tl.resultAt * fps, fps, durationInFrames: 0.7 * fps, config: { damping: 10 } });
  const glow = (Math.sin(frame * 0.12) + 1) * 0.5;

  const reduceText = hasReduce
    ? steps
        .slice(0, -1)
        .map((s) => String(s).split("").join(" + "))
        .join("  →  ") + " ="
    : "bir usta sayı — indirgenmez";

  const abs = (x: number, y: number): React.CSSProperties => ({
    position: "absolute",
    left: x,
    top: y,
    transform: "translate(-50%, -50%)",
    whiteSpace: "nowrap",
  });

  return (
    <AbsoluteFill style={{ opacity }}>
      {/* Arkada dönen desen, sonuçla birlikte belirir */}
      <div style={{ position: "absolute", left: W / 2 - 290, top: ROW.result - 290, width: 580, height: 580, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <SacredPattern n={result} size={580} opacity={0.3 * fade(tl.resultAt, 0.8)} />
      </div>

      {letters.map((l, i) => {
        const a = spring({ frame: frame - i * 0.12 * fps, fps, durationInFrames: 0.5 * fps });
        const vt = tl.valueAt(i);
        const v = fade(vt, 0.3);
        // altın iz: harften sayıya akan 4 parçacık
        const trailP = interpolate(sec, [vt - 0.25, vt + 0.15], [0, 1], clamp);
        const trailOn = sec > vt - 0.25 && sec < vt + 0.35;
        // uçuş: değer kendi sütunundan toplama satırındaki yerine
        const tok = placed.find((p) => p.kind === "v" && p.i === i)!;
        const fs = tl.flyStart + i * 0.15;
        const fly = interpolate(sec, [fs, fs + 0.55], [0, 1], { ...clamp, easing: (x) => 1 - (1 - x) ** 3 });
        const fx = colX(i) + (tok.x - colX(i)) * fly;
        const fy = ROW.value + (ROW.sum - ROW.value) * fly - Math.sin(fly * Math.PI) * 120;
        const fsz = cell * 0.62 + (sumSize - cell * 0.62) * fly;
        return (
          <React.Fragment key={i}>
            <div
              style={{
                ...abs(colX(i), ROW.letter),
                fontFamily: SANS,
                fontWeight: 800,
                fontSize: cell * 0.95,
                lineHeight: 1,
                color: "#fff",
                opacity: a,
                transform: `translate(-50%, -50%) scale(${0.6 + 0.4 * a})`,
              }}
            >
              {l}
            </div>
            {trailOn
              ? [0, 1, 2, 3].map((k) => {
                  const pp = Math.max(0, Math.min(1, trailP - k * 0.12));
                  const y = ROW.letter + cell * 0.45 + (ROW.value - ROW.letter - cell * 0.45) * pp;
                  return (
                    <div
                      key={k}
                      style={{
                        position: "absolute",
                        left: colX(i) - 7 + (rnd(i * 10 + k) - 0.5) * 22,
                        top: y,
                        width: 14 - k * 2,
                        height: 14 - k * 2,
                        borderRadius: "50%",
                        background: GOLD,
                        boxShadow: `0 0 18px ${GOLD}`,
                        opacity: (1 - k * 0.2) * (pp > 0 && pp < 1 ? 1 : 0.4),
                      }}
                    />
                  );
                })
              : null}
            <div
              style={{
                ...abs(fx, fy),
                fontFamily: SERIF,
                fontWeight: 700,
                fontSize: fsz,
                lineHeight: 1,
                color: GOLD,
                opacity: v,
                textShadow: fly > 0 && fly < 1 ? `0 0 24px ${GOLD}` : "none",
              }}
            >
              {values[i]}
            </div>
          </React.Fragment>
        );
      })}

      {/* "+", "=" ve toplam, sayılar yerine oturdukça */}
      {placed
        .filter((p) => p.kind !== "v")
        .map((p, k) => {
          const t = p.kind === "t" ? tl.totalAt : tl.flyStart + 0.35 + k * 0.12;
          const o = fade(t, 0.3);
          const pop = p.kind === "t" ? spring({ frame: frame - tl.totalAt * fps, fps, durationInFrames: 0.5 * fps }) : 1;
          return (
            <div
              key={k}
              style={{
                ...abs(p.x, ROW.sum),
                fontFamily: SERIF,
                fontWeight: p.kind === "t" ? 700 : 400,
                fontSize: sumSize,
                lineHeight: 1,
                color: p.kind === "t" ? GOLD : "#fff",
                opacity: o,
                transform: `translate(-50%, -50%) scale(${0.6 + 0.4 * pop})`,
              }}
            >
              {p.text}
            </div>
          );
        })}

      <div
        style={{
          ...abs(W / 2, ROW.reduce),
          fontFamily: hasReduce ? SERIF : SANS,
          fontWeight: hasReduce ? 400 : 700,
          fontSize: hasReduce ? 76 : 58,
          color: hasReduce ? "rgba(255,255,255,0.9)" : GOLD,
          opacity: fade(tl.reduceAt),
        }}
      >
        {reduceText}
      </div>

      <div style={{ position: "absolute", left: W / 2, top: ROW.result }}>
        <LightBurst at={tl.resultAt * fps} />
      </div>
      <div
        style={{
          ...abs(W / 2, ROW.result),
          fontFamily: SERIF,
          fontWeight: 700,
          fontSize: 300,
          lineHeight: 1,
          color: GOLD,
          opacity: Math.min(1, resultPop * 1.5),
          transform: `translate(-50%, -50%) scale(${0.3 + 0.7 * resultPop})`,
          textShadow: `0 0 ${50 + glow * 50}px ${GOLD}`,
        }}
      >
        {result}
      </div>
    </AbsoluteFill>
  );
};

// ─── 4. Anlam: sayı + 3 özellik ikonlarla ────────────────────────────────
const Icon: React.FC<{ kind: "sun" | "moon" | "rings" }> = ({ kind }) => {
  const s = 96;
  return (
    <svg width={s} height={s} viewBox="0 0 96 96">
      <circle cx={48} cy={48} r={46} fill="rgba(212,168,67,0.14)" stroke={GOLD} strokeWidth={2.5} />
      {kind === "sun" ? (
        <g stroke={GOLD} strokeWidth={4} strokeLinecap="round">
          <circle cx={48} cy={48} r={14} fill={GOLD} />
          {Array.from({ length: 8 }, (_, k) => {
            const a = (k / 8) * Math.PI * 2;
            return <line key={k} x1={48 + Math.cos(a) * 22} y1={48 + Math.sin(a) * 22} x2={48 + Math.cos(a) * 32} y2={48 + Math.sin(a) * 32} />;
          })}
        </g>
      ) : kind === "moon" ? (
        <path d="M58 24a26 26 0 1 0 14 40A22 22 0 0 1 58 24z" fill={GOLD} />
      ) : (
        <g fill="none" stroke={GOLD} strokeWidth={5}>
          <circle cx={38} cy={48} r={17} />
          <circle cx={58} cy={48} r={17} />
        </g>
      )}
    </svg>
  );
};

const firstSentence = (s: string) => {
  const flat = s.replace(/\n/g, " ").trim();
  const m = flat.match(/^[^.!?]+[.!?]/);
  return m ? m[0] : flat;
};

const Meaning: React.FC<{ dur: number; number: number }> = ({ dur, number }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const opacity = useFade(dur);
  const content =
    NUMBERS.find((n) => n.kind === "lifepath" && n.number === String(number)) ?? NUMBERS[0];
  const compat = NUMBER_COMPAT[number] ?? [1, 9];
  const head = spring({ frame, fps, durationInFrames: 0.6 * fps });
  const items: { icon: "sun" | "moon" | "rings"; label: string; text: string }[] = [
    { icon: "sun", label: "GÜÇLÜ YÖNÜN", text: firstSentence(content.meanings[0].desc) },
    { icon: "moon", label: "GÖLGE YÖNÜN", text: firstSentence(content.meanings[2].desc) },
    { icon: "rings", label: "UYUMLU SAYILAR", text: `${compat[0]} ve ${compat[1]}` },
  ];
  return (
    <AbsoluteFill style={{ ...SAFE, opacity }}>
      <div style={{ position: "absolute", left: W / 2 - 330, top: 230, width: 660, height: 660, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <SacredPattern n={number} size={660} opacity={0.16} />
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 36, transform: `scale(${0.7 + 0.3 * head})`, opacity: head }}>
        <div style={{ fontFamily: SERIF, fontWeight: 700, fontSize: 210, color: GOLD, lineHeight: 1, textShadow: `0 0 50px ${GOLD}` }}>
          {number}
        </div>
        <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 84, color: "#fff", letterSpacing: 5 }}>{content.title}</div>
      </div>
      <div style={{ marginTop: 60, display: "flex", flexDirection: "column", gap: 34, width: 900 }}>
        {items.map((it, k) => {
          const a = spring({ frame: frame - (0.8 + k * 0.8) * fps, fps, durationInFrames: 0.55 * fps });
          return (
            <div
              key={k}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 30,
                padding: "22px 30px",
                borderRadius: 26,
                background: "rgba(20,12,50,0.72)",
                border: "2px solid rgba(212,168,67,0.45)",
                opacity: a,
                transform: `translateX(${(1 - a) * (k % 2 === 0 ? -120 : 120)}px)`,
              }}
            >
              <Icon kind={it.icon} />
              <div style={{ flex: 1 }}>
                <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 34, letterSpacing: 3, color: GOLD }}>{it.label}</div>
                <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 46, lineHeight: 1.22, color: "#fff", marginTop: 6 }}>{it.text}</div>
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// ─── 5. Kapanış: soru + uygulamanın şematik ekranı ───────────────────────
const PhoneMock: React.FC<{ name: string; number: number }> = ({ name, number }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  // ada harf harf yazılır, sonra sonuç dairesi belirir
  const typed = Math.min(name.length, Math.floor(Math.max(0, frame - 0.6 * fps) / (0.12 * fps)));
  const cursorOn = Math.floor(frame / 12) % 2 === 0;
  const res = spring({ frame: frame - (0.8 + name.length * 0.12) * fps, fps, durationInFrames: 0.6 * fps });
  return (
    <div
      style={{
        width: 400,
        height: 640,
        borderRadius: 56,
        border: "10px solid #2b2350",
        background: "linear-gradient(180deg, #1b1240 0%, #120a2e 100%)",
        boxShadow: `0 0 60px rgba(212,168,67,0.25)`,
        padding: "48px 34px",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        position: "relative",
      }}
    >
      <div style={{ position: "absolute", top: 16, width: 110, height: 16, borderRadius: 8, background: "#2b2350" }} />
      <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 34, color: GOLD, letterSpacing: 2 }}>Numeroloji</div>
      <div
        style={{
          marginTop: 34,
          width: "100%",
          height: 76,
          borderRadius: 18,
          border: `2px solid ${GOLD}`,
          background: "rgba(255,255,255,0.05)",
          display: "flex",
          alignItems: "center",
          padding: "0 22px",
          fontFamily: SANS,
          fontWeight: 700,
          fontSize: 38,
          color: "#fff",
        }}
      >
        {name.slice(0, typed)}
        <span style={{ opacity: cursorOn && typed < name.length ? 1 : 0, color: GOLD }}>|</span>
      </div>
      <div
        style={{
          marginTop: 44,
          width: 210,
          height: 210,
          borderRadius: "50%",
          border: `4px solid ${GOLD}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: SERIF,
          fontWeight: 700,
          fontSize: 120,
          color: GOLD,
          opacity: res,
          transform: `scale(${0.5 + 0.5 * res})`,
          boxShadow: `0 0 ${40 * res}px ${GOLD}`,
        }}
      >
        {number}
      </div>
      {/* şematik metin satırları (gerçek metin yok) */}
      {[0.9, 0.75, 0.82].map((w, k) => (
        <div key={k} style={{ marginTop: k === 0 ? 40 : 16, width: `${w * 100}%`, height: 16, borderRadius: 8, background: "rgba(255,255,255,0.18)", opacity: res }} />
      ))}
    </div>
  );
};

const Closing: React.FC<{ name: string; number: number }> = ({ name, number }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, durationInFrames: 0.6 * fps });
  const bounce = Math.sin(frame * 0.2) * 8;
  return (
    <AbsoluteFill style={{ ...SAFE, opacity: enter }}>
      <Caption text={"Senin sayın [kaç?]"} size={100} />
      <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 58, color: "#fff", marginTop: 18, transform: `translateY(${bounce}px)` }}>
        Yorumlara yaz 👇
      </div>
      <div style={{ marginTop: 40, transform: `scale(${0.85 + 0.15 * enter})` }}>
        <PhoneMock name={name} number={number} />
      </div>
      <div
        style={{
          marginTop: 30,
          padding: "16px 40px",
          borderRadius: 40,
          background: GOLD,
          fontFamily: SANS,
          fontWeight: 800,
          fontSize: 42,
          color: "#1a1036",
        }}
      >
        Adını Pythia'ya yaz
      </div>
    </AbsoluteFill>
  );
};

// ─── Ses efektleri (public/sfx, scripts/sfx-build.ts ile sentezlenir) ────
const Sfx: React.FC<{ at: number; file: string; volume: number }> = ({ at, file, volume }) => (
  <Sequence from={Math.max(0, Math.round(at))} durationInFrames={60} layout="none">
    <Audio src={staticFile(`sfx/${file}`)} volume={volume} />
  </Sequence>
);

// ═══════════════════════════════════════════════════════════════════════════
export const NAME_NUMBER_FRAMES = 26 * 30;

export const NameNumberVideo: React.FC<NameNumberProps> = ({ nameId, name }) => {
  const { fps } = useVideoConfig();
  const entry = nameId ? getNameById(nameId) : undefined;
  const display = entry?.name ?? name ?? "Elif";
  const nn = nameNumber(display);
  const hookIdx = nameHookIndex(entry?.id ?? display);
  const hook = NAME_HOOKS[hookIdx](display);
  const retention = NAME_RETENTION[hookIdx % NAME_RETENTION.length];

  const seg = {
    hook: { from: 0, dur: 3 * fps },
    keep: { from: 3 * fps, dur: 1.4 * fps },
    table: { from: 4.4 * fps, dur: 3.6 * fps },
    calc: { from: 8 * fps, dur: 8 * fps },
    meaning: { from: 16 * fps, dur: 5.5 * fps },
    close: { from: 21.5 * fps, dur: 4.5 * fps },
  };
  const tl = calcTimeline(nn.letters.length, nn.steps.length > 1);
  const c0 = seg.calc.from;

  return (
    <AbsoluteFill style={{ background: BG_GRADIENT }}>
      <ThemedBackdrop />
      <BackgroundMusic maxVolume={0.32} />
      <Sequence durationInFrames={seg.hook.dur} layout="none">
        <Hook dur={seg.hook.dur} name={nn.upper} hook={hook} />
      </Sequence>
      <Sequence from={seg.keep.from} durationInFrames={seg.keep.dur} layout="none">
        <Retention dur={seg.keep.dur} text={retention} />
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
        <Closing name={display} number={nn.result} />
      </Sequence>

      {/* Ses efektleri: harf→sayı tik, toplama whoosh, sonuç ding */}
      {nn.letters.map((_, i) => (
        <Sfx key={`t${i}`} at={c0 + tl.valueAt(i) * fps} file="tick.wav" volume={0.32} />
      ))}
      <Sfx at={c0 + tl.flyStart * fps} file="whoosh.wav" volume={0.5} />
      <Sfx at={c0 + tl.resultAt * fps} file="ding.wav" volume={0.5} />
      <Sfx at={seg.close.from + (0.8 + display.length * 0.12) * fps} file="ding.wav" volume={0.25} />
    </AbsoluteFill>
  );
};
