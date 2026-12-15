import React from "react";
import { interpolate } from "remotion";
import type { DreamScene } from "./content";

// ═══════════════════════════════════════════════════════════════════════════
// new-formats/scenes.tsx — Konuya özel hareketli SVG sahneler (ucuz: birkaç düzine
// basit şekil, blur yok). Her sahne saniye cinsinden t'nin saf fonksiyonudur.
// Sahne kutusu: 1080×860 (sayfada top=170). İçerik y=100–840 arası; etiket üstte.
// ═══════════════════════════════════════════════════════════════════════════

export const SCENE_W = 1080;
export const SCENE_H = 860;
const GOLD = "#D4A843";
const STROKE = "#d9c4ff";
const DARK = "#120a2a";
const mod = (a: number, n: number) => ((a % n) + n) % n;
const rnd = (i: number, m: number) => ((i * 7919 + 13) % m) / m;
const ease = (x: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);

export const SceneBox: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <svg width={SCENE_W} height={SCENE_H} viewBox={`0 0 ${SCENE_W} ${SCENE_H}`} style={{ position: "absolute", left: 0, top: 170 }}>
    {children}
  </svg>
);

// ─── Siluet ─────────────────────────────────────────────────────────────────
export const Person: React.FC<{ x: number; y: number; s?: number; fill?: string; stroke?: string; arms?: boolean; lean?: number; stride?: number }> = ({
  x, y, s = 1, fill = DARK, stroke = STROKE, arms = false, lean = 0, stride = 0,
}) => (
  // Tek renk dolu siluet; kontur yalnız koyu dolguda (arka plandan ayırmak için) kullanılır.
  <g transform={`translate(${x} ${y}) rotate(${lean}) scale(${s})`} fill={fill === DARK ? stroke : fill} stroke={fill === DARK ? stroke : fill} strokeLinejoin="round" strokeLinecap="round">
    <circle cx={0} cy={-70} r={22} stroke="none" />
    <path d="M-19 -78 Q-26 -100 0 -97 Q28 -99 21 -72 Q12 -86 -19 -78 Z" stroke="none" />
    <rect x={-7} y={-54} width={14} height={16} stroke="none" />
    <path d="M-25 -32 Q-22 -43 0 -43 Q22 -43 25 -32 L19 4 L22 34 L-22 34 L-19 4 Z" strokeWidth={5} />
    <path d={`M-11 30 Q${-12 + stride * 0.7} 58 ${-12 + stride} 92`} strokeWidth={19} fill="none" />
    <path d={`M11 30 Q${12 - stride * 0.2} 58 ${12 - stride} 92`} strokeWidth={19} fill="none" />
    {arms ? (
      <path d="M-22 -32 Q-58 -36 -96 -60 M22 -32 Q58 -36 96 -60" strokeWidth={13} fill="none" />
    ) : (
      <path d="M-24 -32 Q-37 -4 -30 24 M24 -32 Q37 -4 30 24" strokeWidth={12} fill="none" />
    )}
  </g>
);

const Cloud: React.FC<{ x: number; y: number; s: number; o?: number }> = ({ x, y, s, o = 0.2 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} fill="#fff" opacity={o}>
    <ellipse cx={0} cy={0} rx={120} ry={34} />
    <ellipse cx={-50} cy={-22} rx={60} ry={34} />
    <ellipse cx={42} cy={-30} rx={70} ry={40} />
  </g>
);

// ─── RÜYA SAHNELERİ ─────────────────────────────────────────────────────────
const Fly: React.FC<{ t: number }> = ({ t }) => {
  const off = 70 * (t + 0.3 * t * t); // hızlanan kamera
  const rise = Math.min(t, 5) * 52;
  return (
    <>
      {Array.from({ length: 7 }, (_, i) => <Cloud key={i} x={mod(i * 230 - off * 0.6, 1500) - 200} y={300 + rnd(i, 11) * 360} s={0.8 + rnd(i, 7) * 0.9} />)}
      {Array.from({ length: 14 }, (_, i) => {
        const y = 120 + rnd(i, 13) * 620;
        const x = mod(i * 140 - off * 2.2, 1300) - 100;
        return <line key={i} x1={x} y1={y} x2={x + 140 + t * 20} y2={y} stroke="#fff" strokeWidth={3} opacity={0.22} />;
      })}
      <rect x={0} y={760} width={1080} height={100} fill="#0a0518" />
      {Array.from({ length: 16 }, (_, i) => <rect key={i} x={mod(i * 90 - off * 1.4, 1200) - 60} y={720 + rnd(i, 5) * 40} width={60} height={110} fill="#150c30" />)}
      {Array.from({ length: 46 }, (_, i) => <circle key={i} cx={mod(i * 41 - off * 1.4, 1200) - 60} cy={775 + rnd(i, 9) * 70} r={3 + rnd(i, 4) * 3} fill={i % 3 ? GOLD : "#ffe9a8"} />)}
      <Person x={540 + Math.sin(t * 1.6) * 40} y={720 - rise} s={2.1} arms lean={-12 + Math.sin(t * 2) * 4} stride={10} />
    </>
  );
};

const Fall: React.FC<{ t: number }> = ({ t }) => (
  <>
    {Array.from({ length: 22 }, (_, i) => {
      const x = 40 + rnd(i, 17) * 1000;
      const y = 900 - mod(t * (700 + rnd(i, 5) * 500) + i * 90, 1000);
      return <line key={i} x1={x} y1={y} x2={x} y2={y + 120 + rnd(i, 3) * 90} stroke="#fff" strokeWidth={3} opacity={0.22} />;
    })}
    {Array.from({ length: 5 }, (_, i) => <Cloud key={i} x={160 + i * 200} y={900 - mod(t * 520 + i * 260, 1100)} s={1} />)}
    <ellipse cx={540} cy={860} rx={420} ry={80} fill={GOLD} opacity={0.12 + 0.12 * Math.sin(t * 2)} />
    <Person x={540 + Math.sin(t * 2.4) * 50} y={380 + Math.sin(t * 3) * 24} s={1.5} arms lean={mod(t * 70, 40) - 20} stride={Math.sin(t * 9) * 22} />
  </>
);

const wave = (base: number, amp: number, k: number, ph: number) => {
  let d = `M 0 860 L 0 ${base}`;
  for (let x = 0; x <= 1080; x += 40) d += ` L ${x} ${base + amp * Math.sin(x / k + ph)}`;
  return d + " L 1080 860 Z";
};
const Water: React.FC<{ t: number }> = ({ t }) => (
  <>
    <circle cx={540} cy={230} r={90} fill="#f3e3a0" opacity={0.9} />
    {Array.from({ length: 6 }, (_, i) => <rect key={i} x={540 - 50 + i * 4} y={340 + i * 46} width={100 - i * 14} height={8} rx={4} fill="#f3e3a0" opacity={0.5 + 0.3 * Math.sin(t * 3 + i)} />)}
    <path d={wave(470, 26, 90, t * 1.6)} fill="#2b3a8c" opacity={0.7} />
    <g transform={`translate(540 ${450 + 26 * Math.sin(540 / 90 + t * 1.6)}) rotate(${Math.cos(540 / 90 + t * 1.6) * 8})`}>
      <path d="M-70 0 L70 0 L48 38 L-48 38 Z" fill={DARK} stroke={STROKE} strokeWidth={3} />
      <path d="M0 -4 L0 -130 L70 -14 Z" fill={DARK} stroke={STROKE} strokeWidth={3} />
    </g>
    <path d={wave(560, 34, 70, -t * 2.1 + 2)} fill="#3b2d9c" opacity={0.8} />
    <path d={wave(660, 40, 110, t * 2.6 + 4)} fill="#4b3bb8" opacity={0.9} />
    <path d={wave(760, 36, 80, -t * 3 + 1)} fill="#2a1a6e" />
  </>
);

const Rain: React.FC<{ t: number }> = ({ t }) => (
  <>
    {Array.from({ length: 48 }, (_, i) => {
      const p = mod(t * (1.1 + rnd(i, 5) * 0.7) + rnd(i, 19), 1);
      const x = 30 + rnd(i, 23) * 1040 - p * 90;
      const y = 60 + p * 760;
      return <line key={i} x1={x} y1={y} x2={x - 22} y2={y + 70} stroke="#a9c8ff" strokeWidth={6} strokeLinecap="round" opacity={0.75} />;
    })}
    <ellipse cx={540} cy={800} rx={400} ry={36} fill="#a9c8ff" opacity={0.15} />
    {[0, 1, 2].map((i) => {
      const p = mod(t * 0.9 + i / 3, 1);
      return <ellipse key={i} cx={380 + i * 160} cy={800} rx={20 + p * 110} ry={6 + p * 24} fill="none" stroke="#a9c8ff" strokeWidth={4} opacity={1 - p} />;
    })}
    <g transform={`translate(540 560) rotate(${Math.sin(t * 1.5) * 3})`}>
      <path d="M-210 0 Q0 -230 210 0 Q150 -30 105 0 Q52 -30 0 0 Q-52 -30 -105 0 Q-150 -30 -210 0 Z" fill="#7a35d4" stroke={STROKE} strokeWidth={4} />
      <line x1={0} y1={-10} x2={0} y2={140} stroke={STROKE} strokeWidth={8} strokeLinecap="round" />
    </g>
    <Person x={540} y={690} s={1.2} />
  </>
);

const Door: React.FC<{ t: number }> = ({ t }) => {
  const open = ease(t / 1.6);
  const w = 300 * (1 - 0.9 * open);
  return (
    <>
      <polygon points={`430,640 650,640 ${540 + 500 * open},840 ${540 - 500 * open},840`} fill={GOLD} opacity={0.18 * open + 0.04} />
      <rect x={380} y={110} width={320} height={540} rx={160} fill="#fff6d6" opacity={0.25 + 0.6 * open} />
      <rect x={380} y={110} width={320} height={540} rx={160} fill="none" stroke={GOLD} strokeWidth={10} />
      <path d={`M380 650 L380 270 Q380 110 540 110 L${380 + w} 110 L${380 + w} 650 Z`} fill="#3a1d7a" stroke={GOLD} strokeWidth={5} opacity={0.96} />
      <circle cx={380 + w - 26} cy={400} r={12} fill={GOLD} />
      {Array.from({ length: 16 }, (_, i) => <circle key={i} cx={430 + rnd(i, 13) * 220} cy={660 - mod(t * (40 + rnd(i, 5) * 60) + i * 50, 520)} r={3 + rnd(i, 3) * 3} fill="#fff6d6" opacity={0.5 * open} />)}
      <Person x={540 + (1 - ease(t / 2)) * 120} y={730} s={1.1} />
    </>
  );
};

const Corridor: React.FC<{ t: number }> = ({ t }) => (
  <>
    {Array.from({ length: 7 }, (_, i) => {
      const p = mod(t * 0.5 + i / 7, 1); // ileri hareket: büyüyen çerçeveler
      const s = 0.1 + Math.pow(p, 2.2) * 2.2;
      const w = 700 * s;
      const h = 760 * s;
      return <rect key={i} x={540 - w / 2} y={470 - h / 2} width={w} height={h} fill="none" stroke={i % 2 ? STROKE : GOLD} strokeWidth={2 + 6 * p} opacity={1 - p * 0.7} />;
    })}
    <rect x={500} y={430} width={80} height={110} rx={36} fill="#fff6d6" opacity={0.7 + 0.3 * Math.sin(t * 4)} />
    <Person x={540} y={800} s={0.8} />
  </>
);

const House: React.FC<{ t: number }> = ({ t }) => (
  <>
    <circle cx={850} cy={190} r={64} fill="#f3e3a0" />
    <circle cx={880} cy={175} r={58} fill="#150b30" />
    {[250, 820].map((x, i) => (
      <g key={x} transform={`translate(${x} 740) rotate(${Math.sin(t * 1.4 + i) * 3})`}>
        <rect x={-8} y={-160} width={16} height={160} fill={DARK} />
        <circle cx={0} cy={-190} r={70} fill={DARK} stroke={STROKE} strokeWidth={3} />
      </g>
    ))}
    <rect x={340} y={400} width={400} height={340} fill={DARK} stroke={STROKE} strokeWidth={4} />
    <polygon points="310,410 540,240 770,410" fill={DARK} stroke={STROKE} strokeWidth={4} />
    <rect x={640} y={270} width={44} height={90} fill={DARK} stroke={STROKE} strokeWidth={3} />
    {[[390, 450], [560, 450], [390, 590], [560, 590]].map(([x, y], i) => {
      const on = mod(t * 1.3, 5) > i + 0.4;
      return <rect key={i} x={x} y={y} width={90} height={90} fill={on ? GOLD : "#2a1a55"} opacity={on ? 0.95 : 0.6} />;
    })}
    <path d="M480 740 L520 740 L560 840 L440 840 Z" fill="#3a1d7a" />
    {Array.from({ length: 10 }, (_, i) => <circle key={i} cx={120 + rnd(i, 17) * 840 + Math.sin(t * 2 + i) * 20} cy={520 + rnd(i, 9) * 300 + Math.cos(t * 1.5 + i) * 20} r={4} fill="#ffe9a8" opacity={0.5 + 0.4 * Math.sin(t * 4 + i)} />)}
  </>
);

const Chase: React.FC<{ t: number }> = ({ t }) => {
  const near = 0.75 + 0.2 * Math.sin(t * 1.3);
  return (
    <>
      {Array.from({ length: 6 }, (_, i) => {
        const x = mod(i * 240 - t * 260, 1500) - 150;
        return <g key={i} transform={`translate(${x} 720)`}><rect x={-8} y={-220} width={16} height={220} fill={DARK} /><circle cx={0} cy={-250} r={64} fill={DARK} stroke={STROKE} strokeWidth={2} opacity={0.9} /></g>;
      })}
      {[0, 1, 2].map((i) => <ellipse key={i} cx={mod(i * 420 - t * 120, 1500) - 200} cy={640 + i * 60} rx={300} ry={34} fill="#fff" opacity={0.08} />)}
      <line x1={0} y1={780} x2={1080} y2={780} stroke={STROKE} strokeWidth={3} opacity={0.4} />
      <g transform={`translate(${210 + Math.sin(t) * 20} 640) scale(${near * 1.6})`}>
        <path d="M-50 90 L-30 -120 Q0 -170 30 -120 L50 90 Z" fill="#05020f" stroke="#7a35d4" strokeWidth={3} />
        <ellipse cx={-12} cy={-110} rx={7} ry={11} fill={GOLD} /><ellipse cx={12} cy={-110} rx={7} ry={11} fill={GOLD} />
      </g>
      <Person x={720} y={640} s={1.5} lean={14} stride={Math.sin(t * 10) * 34} arms={false} />
    </>
  );
};

const Clock: React.FC<{ t: number }> = ({ t }) => {
  const close = ease(mod(t, 3.2) / 3.2) * 330;
  return (
    <>
      <circle cx={540} cy={430} r={250} fill="#1a0f3d" stroke={GOLD} strokeWidth={10} />
      {Array.from({ length: 12 }, (_, i) => <line key={i} x1={540 + Math.sin((i * Math.PI) / 6) * 210} y1={430 - Math.cos((i * Math.PI) / 6) * 210} x2={540 + Math.sin((i * Math.PI) / 6) * 235} y2={430 - Math.cos((i * Math.PI) / 6) * 235} stroke="#fff" strokeWidth={i % 3 ? 5 : 10} />)}
      <line x1={540} y1={430} x2={540 + Math.sin(t * 5.2) * 200} y2={430 - Math.cos(t * 5.2) * 200} stroke="#fff" strokeWidth={9} strokeLinecap="round" />
      <line x1={540} y1={430} x2={540 + Math.sin(t * 0.45) * 130} y2={430 - Math.cos(t * 0.45) * 130} stroke={GOLD} strokeWidth={14} strokeLinecap="round" />
      <circle cx={540} cy={430} r={16} fill={GOLD} />
      <rect x={0} y={700} width={close} height={110} fill="#3a1d7a" stroke={GOLD} strokeWidth={4} />
      <rect x={1080 - close} y={700} width={close} height={110} fill="#3a1d7a" stroke={GOLD} strokeWidth={4} />
      <Person x={540} y={766} s={0.9} lean={Math.sin(t * 8) * 4} stride={Math.sin(t * 12) * 12} />
    </>
  );
};

const Stairs: React.FC<{ t: number }> = ({ t }) => {
  const n = 8;
  const k = mod(t * 1.2, n + 1);
  return (
    <>
      <circle cx={760} cy={200} r={230} fill={GOLD} opacity={0.1 + 0.05 * Math.sin(t * 2)} />
      {Array.from({ length: n }, (_, i) => {
        const lit = k > i && k < i + 2;
        return <rect key={i} x={110 + i * 105} y={760 - i * 74} width={260} height={30} rx={6} fill={lit ? GOLD : "#4b3bb8"} stroke={STROKE} strokeWidth={2} opacity={lit ? 1 : 0.75} />;
      })}
      <Person x={150 + Math.min(k, n - 1) * 105 + 60} y={700 - Math.min(k, n - 1) * 74} s={0.9} lean={6} stride={Math.sin(t * 9) * 14} />
    </>
  );
};

const Mirror: React.FC<{ t: number }> = ({ t }) => {
  const sweep = mod(t * 0.45, 1.5) - 0.25;
  return (
    <>
      <ellipse cx={540} cy={430} rx={260} ry={360} fill="#1c1245" stroke={GOLD} strokeWidth={12} />
      <ellipse cx={540} cy={430} rx={240} ry={340} fill="#24195a" />
      <g opacity={0.35 + 0.3 * Math.sin(t * 2.2)}>
        <Person x={540 + Math.sin(t * 3) * 6} y={510} s={2.1} fill="#6d4fb8" stroke="#fff" />
      </g>
      <polygon points={`${300 + sweep * 520},120 ${380 + sweep * 520},120 ${300 + sweep * 520 + 90},740 ${220 + sweep * 520 + 90},740`} fill="#fff" opacity={0.2} />
      <Person x={150} y={760} s={1.3} lean={Math.sin(t * 1.5) * 3} />
    </>
  );
};

const Animal: React.FC<{ t: number }> = ({ t }) => {
  const blink = mod(t, 3.2) < 0.16 ? 0.1 : 1;
  return (
    <>
      <circle cx={760} cy={250} r={150} fill="#f3e3a0" opacity={0.92} />
      {Array.from({ length: 14 }, (_, i) => <circle key={i} cx={80 + rnd(i, 17) * 920} cy={110 + rnd(i, 11) * 360} r={3 + rnd(i, 3) * 3} fill="#fff" opacity={0.4 + 0.5 * Math.sin(t * 3 + i)} />)}
      <rect x={0} y={680} width={1080} height={180} fill={DARK} stroke={STROKE} strokeWidth={3} />
      <g transform="translate(540 680)">
        <g transform={`rotate(${Math.sin(t * 2) * 14} 150 -20)`}><path d="M130 -30 Q330 -40 300 -250 Q290 -120 120 -90 Z" fill="#05020f" stroke={STROKE} strokeWidth={3} /></g>
        <ellipse cx={0} cy={-90} rx={150} ry={95} fill="#05020f" stroke={STROKE} strokeWidth={3} />
        <circle cx={-30} cy={-250} r={95} fill="#05020f" stroke={STROKE} strokeWidth={3} />
        <polygon points="-110,-310 -100,-410 -50,-330" fill="#05020f" stroke={STROKE} strokeWidth={3} />
        <polygon points="50,-330 100,-410 110,-300" fill="#05020f" stroke={STROKE} strokeWidth={3} />
        <ellipse cx={-62} cy={-255} rx={15} ry={22 * blink} fill={GOLD} />
        <ellipse cx={4} cy={-255} rx={15} ry={22 * blink} fill={GOLD} />
      </g>
    </>
  );
};

export const SCENE_RENDERERS: Record<DreamScene, React.FC<{ t: number }>> = {
  fly: Fly, fall: Fall, water: Water, rain: Rain, door: Door, corridor: Corridor,
  house: House, chase: Chase, clock: Clock, stairs: Stairs, mirror: Mirror, animal: Animal,
};

export const DreamStage: React.FC<{ scene: DreamScene; t: number }> = ({ scene, t }) => {
  const R = SCENE_RENDERERS[scene];
  if (!R) throw new Error("Rüya sahnesi tanımsız: " + scene);
  return <SceneBox><R t={t} /></SceneBox>;
};

// ─── İLİŞKİ SAHNELERİ ──────────────────────────────────────────────────────
export type Mood = "close" | "apart" | "wait";

/** İki siluet: güven (close) → mesafe kapanır; mesafe (apart) → açılır; wait → gidip gelir. */
export const RelPeople: React.FC<{ t: number; mood: Mood }> = ({ t, mood }) => {
  const p = ease(t / 2.2);
  const d = mood === "close" ? 600 - 440 * p : mood === "apart" ? 200 + 400 * p : 380 + 70 * Math.sin(t * 2.4);
  const near = d < 260;
  return (
    <>
      <line x1={540 - d / 2} y1={640} x2={540 + d / 2} y2={640} stroke={GOLD} strokeWidth={4} strokeDasharray="4 16" opacity={0.7} />
      <Person x={540 - d / 2} y={600} s={2} stroke={GOLD} lean={mood === "wait" ? 0 : near ? 4 : 0} />
      <Person x={540 + d / 2} y={600} s={2} stroke="#c4a6ff" lean={near ? -4 : 0} />
      {near && Array.from({ length: 5 }, (_, i) => <circle key={i} cx={540 + (i - 2) * 46} cy={330 - mod(t * 90 + i * 40, 180)} r={9 + (i % 2) * 5} fill={GOLD} opacity={0.8 - mod(t * 90 + i * 40, 180) / 260} />)}
    </>
  );
};

const Bubble: React.FC<{ x: number; y: number; w: number; text: string; right?: boolean; o?: number; k?: number; strike?: boolean }> = ({ x, y, w, text, right, o = 1, k = 1, strike }) => (
  <g transform={`translate(${x} ${y}) scale(${k})`} opacity={o}>
    <rect x={0} y={0} width={w} height={110} rx={50} fill={right ? "#7a35d4" : "#f3ecff"} />
    <text x={w / 2} y={74} textAnchor="middle" fontFamily='"DejaVu Sans",Arial,sans-serif' fontWeight={800} fontSize={56} fill={right ? "#fff" : "#1a0a2e"}>{text}</text>
    {strike && <line x1={24} y1={56} x2={w - 24} y2={56} stroke="#ff7a90" strokeWidth={7} />}
  </g>
);
const Typing: React.FC<{ t: number; frozen?: boolean; y: number }> = ({ t, frozen, y }) => (
  <g transform={`translate(190 ${y})`}>
    <rect x={0} y={0} width={230} height={110} rx={55} fill="#f3ecff" />
    {[0, 1, 2].map((i) => <circle key={i} cx={64 + i * 50} cy={55 - (frozen ? 0 : Math.max(0, Math.sin(t * 9 - i * 0.9)) * 18)} r={13} fill="#6d4fb8" />)}
  </g>
);

/** Sohbet ekranı: yazıyor… → durur → mesaj → silinir → yeniden yazar → yeni mesaj. 4,8 sn'lik döngü. */
export const RelChat: React.FC<{ t: number }> = ({ t: t0 }) => {
  const t = mod(t0, 4.8);
  return (
    <>
      <rect x={150} y={100} width={780} height={700} rx={60} fill="#0e0824" stroke={STROKE} strokeWidth={4} opacity={0.96} />
      {t < 0.9 && <Typing t={t} y={150} />}
      {t >= 0.9 && t < 1.3 && <Typing t={t} y={150} frozen />}
      {t >= 1.3 && t < 2.5 && <Bubble x={190} y={150} w={400} text="Naber?" o={t > 2.2 ? interpolate(t, [2.2, 2.5], [1, 0]) : 1} k={t > 2.2 ? interpolate(t, [2.2, 2.5], [1, 0.6]) : interpolate(t, [1.3, 1.45], [0.6, 1], { extrapolateRight: "clamp" })} strike={t > 1.9} />}
      {t >= 2.5 && t < 3.5 && <Typing t={t} y={150} />}
      {t >= 3.5 && <Bubble x={190} y={150} w={560} text="Müsait misin?" k={interpolate(t, [3.5, 3.65], [0.6, 1], { extrapolateRight: "clamp" })} />}
      {t >= 4.1 && <Bubble x={560} y={300} w={330} text="Evet" right k={interpolate(t, [4.1, 4.25], [0.6, 1], { extrapolateRight: "clamp" })} />}
    </>
  );
};

/** Uyum: iki simge yaklaşır ve tepki verir (çarpma-halka / dönme / kıvılcım). */
export const CompatChoreo: React.FC<{ t: number; kind: 0 | 1 | 2; a: React.ReactNode; b: React.ReactNode; size: number }> = ({ t, kind, a, b, size }) => {
  const p = ease(t / 1.1);
  const gap = 520 * (1 - p) + 70; // sol-sağ merkez uzaklığı
  const hit = t > 1.1;
  const pulse = hit ? Math.max(0, 1 - (t - 1.1) * 1.6) : 0;
  const ang = hit && kind === 1 ? (t - 1.1) * 3.2 : 0;
  const R = hit && kind === 1 ? gap / 2 + 40 : gap / 2;
  const lx = kind === 1 && hit ? 490 - Math.cos(ang) * R : 490 - gap / 2;
  const ly = 540 + (kind === 1 && hit ? -Math.sin(ang) * R : 0) + (kind === 2 ? Math.sin(t * 6) * 12 * p : 0);
  const rx = kind === 1 && hit ? 490 + Math.cos(ang) * R : 490 + gap / 2;
  const ry = 540 + (kind === 1 && hit ? Math.sin(ang) * R : 0) - (kind === 2 ? Math.sin(t * 6) * 12 * p : 0);
  const sc = 1 + 0.25 * pulse;
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      {hit && <div style={{ position: "absolute", left: 490 - 60, top: 540 - 60 + 170, width: 120, height: 120, borderRadius: "50%", border: `8px solid ${GOLD}`, transform: `scale(${1 + (t - 1.1) * 5})`, opacity: pulse }} />}
      {kind === 2 && hit && Array.from({ length: 8 }, (_, i) => <div key={i} style={{ position: "absolute", left: 490 + Math.cos(i) * (40 + (t - 1.1) * 150) - 8, top: 710 + Math.sin(i) * (40 + (t - 1.1) * 150) - 8, width: 16, height: 16, borderRadius: "50%", background: GOLD, opacity: Math.max(0, 1 - (t - 1.1) * 0.8) }} />)}
      <div style={{ position: "absolute", left: lx - size / 2, top: ly - size / 2 + 170, transform: `scale(${sc})` }}>{a}</div>
      <div style={{ position: "absolute", left: rx - size / 2, top: ry - size / 2 + 170, transform: `scale(${sc})` }}>{b}</div>
    </div>
  );
};
