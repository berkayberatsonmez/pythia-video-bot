// ═══════════════════════════════════════════════════════════════════════════
// sfx.ts — Animasyonlu hikâyenin ses efektlerini SENTEZLER (public/sfx/story-*.wav)
//
//   npx tsx scripts/sfx.ts
//
// Kaynak dosya yok, kayıt yok: her efekt matematikle üretilir (sinüs, gürültü,
// zarf). Gürültü sabit tohumlu xorshift'ten gelir → aynı komut bayt bayt aynı
// WAV'ları yazar. Lisans: bu depoda üretildi, telif yok (public/sfx/LICENSE.md).
// Efektler: boing (uyanış zıplaması), gasp (nefes), pop (balon), tink
// (diş/para düşmesi), whoosh (geçiş), ding (kapanış).
// ═══════════════════════════════════════════════════════════════════════════

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const RATE = 22050;
const OUT = join(process.cwd(), "public", "sfx");

// Sabit tohumlu xorshift32 → [-1, 1) gürültü
function noiseGen(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return (s / 0xffffffff) * 2 - 1;
  };
}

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
    const v = Math.max(-1, Math.min(1, samples[i]));
    buf.writeInt16LE(Math.round(v * 32767), 44 + i * 2);
  }
  return buf;
}

function render(sec: number, fn: (t: number, i: number) => number): Float32Array {
  const n = Math.round(sec * RATE);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = fn(i / RATE, i);
  // uçlarda tık olmasın: 4 ms giriş/çıkış
  const fade = Math.round(0.004 * RATE);
  for (let i = 0; i < fade; i++) {
    out[i] *= i / fade;
    out[n - 1 - i] *= i / fade;
  }
  return out;
}

// Faz biriktiren osilatör (frekans zamanla değişince kaymasın)
function osc() {
  let phase = 0;
  return (freq: number) => {
    phase += (2 * Math.PI * freq) / RATE;
    return Math.sin(phase);
  };
}

const effects: Record<string, () => Float32Array> = {
  // Yaylanma: perde 140→340 Hz'e çıkar, azalan titreşimle
  boing: () => {
    const o = osc();
    return render(0.55, (t) => {
      const f = 140 + 200 * (1 - Math.exp(-t * 9)) + 60 * Math.sin(t * 2 * Math.PI * 16) * Math.exp(-t * 5);
      return 0.75 * o(f) * Math.exp(-t * 4.5);
    });
  },
  // Nefes: alçak geçiren süzgeçten gürültü, hızlı yükselip sönen
  gasp: () => {
    const nz = noiseGen(0x9a5f);
    let lp = 0;
    let lp2 = 0;
    return render(0.42, (t) => {
      lp += 0.18 * (nz() - lp);
      lp2 += 0.35 * (lp - lp2);
      const env = Math.min(1, t / 0.05) * Math.exp(-Math.max(0, t - 0.05) * 7);
      return 2.2 * (lp - lp2 * 0.6) * env;
    });
  },
  // Balon: 900→280 Hz hızlı düşen sinüs
  pop: () => {
    const o = osc();
    return render(0.12, (t) => 0.8 * o(900 - 620 * Math.min(1, t / 0.06)) * Math.exp(-t * 38));
  },
  // Metalik çınlama: iki armonik olmayan kısmi
  tink: () => {
    const a = osc();
    const b = osc();
    return render(0.3, (t) => (0.5 * a(2350) + 0.3 * b(3710)) * Math.exp(-t * 16));
  },
  // Geçiş: süpürülen bant geçiren gürültü
  whoosh: () => {
    const nz = noiseGen(0x51c3);
    let lp = 0;
    let hp = 0;
    return render(0.45, (t) => {
      const k = 0.04 + 0.22 * Math.sin(Math.PI * Math.min(1, t / 0.45));
      lp += k * (nz() - lp);
      hp += 0.02 * (lp - hp);
      const env = Math.sin(Math.PI * Math.min(1, t / 0.45)) ** 2;
      return 2.4 * (lp - hp) * env;
    });
  },
  // Kapanış zili: temel + oktav, uzun sönüm
  ding: () => {
    const a = osc();
    const b = osc();
    const c = osc();
    return render(1.1, (t) => (0.5 * a(1320) + 0.25 * b(2640) + 0.12 * c(3960)) * Math.exp(-t * 4.2));
  },
};

mkdirSync(OUT, { recursive: true });
for (const [name, make] of Object.entries(effects)) {
  const path = join(OUT, `story-${name}.wav`);
  writeFileSync(path, wav(make()));
  console.log(`✓ ${path}`);
}
