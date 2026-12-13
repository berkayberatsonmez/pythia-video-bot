// İsim sayısı videosunun kanca metinleri (NameNumberVideo + yayın analitiği hookId).
// Sıra ve indeks kuralı DEĞİŞMEZ: hookId indekse bağlıdır.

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
