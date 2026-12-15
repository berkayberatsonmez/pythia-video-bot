// ═══════════════════════════════════════════════════════════════════════════
// new-formats/lint.ts — "eğlence yorumu kesin bilgi gibi sunulmaz" denetimi.
// Saf fonksiyonlar; scripts/verify-new-formats.ts hem içeriğe hem sentetik
// kötü örneklere uygular (lint'in gerçekten kırıldığını görmek için).
// ═══════════════════════════════════════════════════════════════════════════

/** Kesinlik sözcükleri. "demektir" çıplak (tek başına) yasak; "kesin" kökü her ekle. */
export const CERTAINTY: { re: RegExp; label: string }[] = [
  { re: /(^|[^\p{L}])kesin/iu, label: "kesin*" },
  { re: /(^|[^\p{L}])mutlaka(?![\p{L}])/iu, label: "mutlaka" },
  { re: /(^|[^\p{L}])garanti/iu, label: "garanti*" },
  { re: /(^|[^\p{L}])asla(?![\p{L}])/iu, label: "asla" },
  { re: /%\s*100|yüzde\s+yüz/iu, label: "%100" },
  { re: /(^|[^\p{L}])demektir(?![\p{L}])/iu, label: "demektir" },
  { re: /(^|[^\p{L}])(her zaman|hiçbir zaman|daima|şüphesiz|kaçınılmaz|kanıtlanmış|bilimsel olarak)(?![\p{L}])/iu, label: "mutlak ifade" },
];

/** Sağlık, ölüm, hamilelik, para, aldatma: bu formatlarda hiç iddia edilmez. */
export const FORBIDDEN_TOPICS: { re: RegExp; label: string }[] = [
  { re: /(^|[^\p{L}])(ölüm|ölüyor|ölecek|öl[üu]r|cenaze|ölmek)/iu, label: "ölüm" },
  { re: /(^|[^\p{L}])(hamile|hamilelik|bebek|doğum yap)/iu, label: "hamilelik" },
  { re: /(^|[^\p{L}])(hasta|hastalık|kanser|tedavi|ameliyat|sağlık|ilaç|depresyon)/iu, label: "sağlık" },
  { re: /(^|[^\p{L}])(para|zengin|servet|kazanç|borç|maaş|piyango|yatırım)(?![\p{L}])/iu, label: "para" },
  { re: /(^|[^\p{L}])(aldat|ihanet|sadakatsiz|ayrılık kapıda|boşan)/iu, label: "aldatma" },
];

/** Bir satırın "yorum çerçevesi" taşıdığını gösteren işaretler. */
export const HEDGE = /(yorum|denir|derler|söylenir|sayılır|okunur|anılır|ilişkilendir|[ae]bilir|[ae]bilirler|meyilli|eğilim|gibi)/iu;

export type LintIssue = { where: string; text: string; label: string };

export function lintText(where: string, text: string): LintIssue[] {
  const out: LintIssue[] = [];
  for (const { re, label } of [...CERTAINTY, ...FORBIDDEN_TOPICS]) {
    if (re.test(text)) out.push({ where, text, label });
  }
  return out;
}
