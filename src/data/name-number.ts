// ═══════════════════════════════════════════════════════════════════════════
// name-number.ts — İsim sayısı hesabı (saf; React yok → hem video hem metadata)
// Harf eşlemesi uygulamadakiyle AYNI (dream_app/lib/utils/numerology_calc.dart,
// Pisagor: A=1…I=9, J=1…, Türkçe: Ç3 Ğ7 İ9 Ö6 Ş1 Ü3; I=9). Usta sayılar
// (11, 22, 33) uygulamada olduğu gibi indirgenmez. Uygulamada aynı adı yazan
// izleyici videodakiyle aynı sonucu görür.
// ═══════════════════════════════════════════════════════════════════════════

export const LETTER_VALUES: Record<string, number> = {
  A: 1, B: 2, C: 3, D: 4, E: 5, F: 6, G: 7, H: 8, I: 9,
  J: 1, K: 2, L: 3, M: 4, N: 5, O: 6, P: 7, Q: 8, R: 9,
  S: 1, T: 2, U: 3, V: 4, W: 5, X: 6, Y: 7, Z: 8,
  Ç: 3, Ğ: 7, İ: 9, Ö: 6, Ş: 1, Ü: 3,
};

export const MASTER_NUMBERS = new Set([11, 22, 33]);

const digitSum = (n: number) =>
  String(n)
    .split("")
    .reduce((s, d) => s + Number(d), 0);

/** Toplamdan sonuca indirgeme adımları: [23, 5] gibi (usta sayıda durur). */
export function reductionSteps(total: number): number[] {
  const steps = [total];
  let n = total;
  while (n > 9 && !MASTER_NUMBERS.has(n)) {
    n = digitSum(n);
    steps.push(n);
  }
  return steps;
}

export type NameNumber = {
  /** Türkçe büyük harf (İ/I ayrımı korunur). */
  upper: string;
  letters: string[];
  values: number[];
  total: number;
  steps: number[];
  result: number;
};

export function nameNumber(name: string): NameNumber {
  const upper = name.toLocaleUpperCase("tr-TR");
  const letters = upper.split("").filter((l) => LETTER_VALUES[l] !== undefined);
  const values = letters.map((l) => LETTER_VALUES[l]);
  const total = values.reduce((a, b) => a + b, 0);
  const steps = reductionSteps(total);
  return { upper, letters, values, total, steps, result: steps[steps.length - 1] };
}

/** "5 + 3 + 9 + 6 = 23 → 2 + 3 = 5" biçiminde tek satır (caption için). */
export function nameNumberLine(n: NameNumber): string {
  const parts = [`${n.values.join(" + ")} = ${n.total}`];
  for (let i = 1; i < n.steps.length; i++) {
    parts.push(`${String(n.steps[i - 1]).split("").join(" + ")} = ${n.steps[i]}`);
  }
  return parts.join(" → ");
}

/**
 * Uyumlu sayılar (anlam sahnesi). Numerolojide yaygın eşleşmeler; usta
 * sayılar kendi kök sayısı ve eş ustayla. Kehanet değil, eğlence içeriği.
 */
export const NUMBER_COMPAT: Record<number, [number, number]> = {
  1: [3, 5],
  2: [4, 8],
  3: [1, 6],
  4: [2, 7],
  5: [1, 7],
  6: [2, 9],
  7: [4, 5],
  8: [2, 4],
  9: [3, 6],
  11: [2, 22],
  22: [4, 11],
  33: [6, 9],
};
