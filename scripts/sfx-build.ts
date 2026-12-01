// ═══════════════════════════════════════════════════════════════════════════
// sfx-build.ts — İsim sayısı videosunun ses efektlerini SENTEZLER.
//
//   npx tsx scripts/sfx-build.ts   → public/sfx/{tick,whoosh,ding}.wav
//
// Kayıt/örnek yok: her dosya sinüs + sabit tohumlu gürültüden matematikle
// üretilir (Math.random yok → her koşu bayt bayt aynı). Lisans: projenin
// kendi üretimi, üçüncü taraf hakkı yok (public/sfx/LICENSE.md).
// ═══════════════════════════════════════════════════════════════════════════
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const RATE = 44100;
const OUT = join(process.cwd(), "public", "sfx");

function wav(samples: Float32Array): Buffer {
  const n = samples.length;
  const buf = Buffer.alloc(44 + n * 2);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + n * 2, 4);
  buf.write("WAVE", 8);
  buf.write("fmt ", 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(1, 22); // mono
  buf.writeUInt32LE(RATE, 24);
  buf.writeUInt32LE(RATE * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    buf.writeInt16LE(Math.round(s * 32767), 44 + i * 2);
  }
  return buf;
}

// xorshift32, sabit tohum
function noise(seed: number) {
  let x = seed >>> 0 || 1;
  return () => {
    x ^= x << 13;
    x >>>= 0;
    x ^= x >>> 17;
    x ^= x << 5;
    x >>>= 0;
    return (x / 0xffffffff) * 2 - 1;
  };
}

function normalize(s: Float32Array, peak: number) {
  let m = 0;
  for (const v of s) m = Math.max(m, Math.abs(v));
  if (m > 0) for (let i = 0; i < s.length; i++) s[i] = (s[i] / m) * peak;
  return s;
}

// Harf → sayı: kısa, yumuşak ahşap/cam "tik"
function tick(): Float32Array {
  const len = Math.round(RATE * 0.09);
  const s = new Float32Array(len);
  const nz = noise(7);
  for (let i = 0; i < len; i++) {
    const t = i / RATE;
    const env = Math.exp(-t * 60);
    s[i] = env * (0.7 * Math.sin(2 * Math.PI * 1850 * t) + 0.3 * Math.sin(2 * Math.PI * 3700 * t)) + 0.15 * nz() * Math.exp(-t * 300);
  }
  return normalize(s, 0.8);
}

// Toplam: yükselen, süzülmüş gürültü "whoosh"
function whoosh(): Float32Array {
  const dur = 0.7;
  const len = Math.round(RATE * dur);
  const s = new Float32Array(len);
  const nz = noise(42);
  let lp = 0;
  let bp = 0;
  for (let i = 0; i < len; i++) {
    const t = i / RATE;
    const p = t / dur;
    const env = Math.sin(Math.PI * Math.min(1, p * 1.15)) ** 2;
    // tek kutuplu alçak geçiren; kesim frekansı yükselir
    const cutoff = 300 + 3500 * p;
    const a = 1 - Math.exp((-2 * Math.PI * cutoff) / RATE);
    lp += a * (nz() - lp);
    bp += 0.08 * (lp - bp);
    s[i] = env * (lp - bp);
  }
  return normalize(s, 0.7);
}

// Sonuç: parlak "ding" + arkasında kısa ışıltı tınıları
function ding(): Float32Array {
  const dur = 1.8;
  const len = Math.round(RATE * dur);
  const s = new Float32Array(len);
  const partials: [number, number, number][] = [
    [1318.5, 1.0, 2.2], // E6
    [2637, 0.45, 3.5],
    [3955.5, 0.2, 5],
    [1975.5, 0.35, 2.8], // B6, beşli
  ];
  for (let i = 0; i < len; i++) {
    const t = i / RATE;
    let v = 0;
    for (const [f, a, d] of partials) v += a * Math.exp(-t * d) * Math.sin(2 * Math.PI * f * t);
    v *= Math.min(1, t * 400); // tık sesi olmasın
    s[i] = v;
  }
  // ışıltı: 6 kısa yüksek nota, sabit zaman ve perdeler
  const sparkles: [number, number][] = [
    [0.08, 3520], [0.16, 4186], [0.25, 3951], [0.36, 4699], [0.5, 5274], [0.66, 4186],
  ];
  for (const [at, f] of sparkles) {
    const start = Math.round(at * RATE);
    const n = Math.round(0.25 * RATE);
    for (let k = 0; k < n && start + k < len; k++) {
      const t = k / RATE;
      s[start + k] += 0.18 * Math.exp(-t * 18) * Math.sin(2 * Math.PI * f * t) * Math.min(1, t * 800);
    }
  }
  return normalize(s, 0.75);
}

mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, "tick.wav"), wav(tick()));
writeFileSync(join(OUT, "whoosh.wav"), wav(whoosh()));
writeFileSync(join(OUT, "ding.wav"), wav(ding()));
console.log("public/sfx: tick.wav, whoosh.wav, ding.wav");
