// ═══════════════════════════════════════════════════════════════════════════
// Pythia — Burç Sıralamaları (viral "Top-3" formatı)
//
// Format: "EN ÇOK X YAPAN 3 BURÇ — Seninki var mı?" → geri sayım 3→2→1
// Amaç: merak + paylaşım (soğuk kitleyi bile çeker). ranks = [3., 2., 1.]
// (1. en sona saklanır = max merak). signId → zodiac-signs.ts glyph/isim.
// ═══════════════════════════════════════════════════════════════════════════

import { SEASON_RANKINGS } from "./zodiac-season-rankings";

export type RankItem = { signId: string; blurb: string };

export type Ranking = {
  id: string;
  trait: string; // "En çok yalan söyleyen" — hook/caption bundan üretilir
  ranks: [RankItem, RankItem, RankItem]; // [3. sıra, 2. sıra, 1. sıra]
  question: string; // kapanış etkileşim sorusu
};

export const ZODIAC_RANKINGS: Ranking[] = [
  {
    id: "yalanci",
    trait: "En çok yalan söyleyen",
    ranks: [
      { signId: "libra", blurb: "Kırmamak için söylediği olur, ona göre bu kibarlık." },
      { signId: "gemini", blurb: "O kadar hızlı uydurur derler ki yakalaması zor." },
      { signId: "pisces", blurb: "Kendi hikâyesine kendi de inanabilir, olay burada." },
    ],
    question: "Seninki listede mi?",
  },
  {
    id: "affetmeyen",
    trait: "En zor affeden",
    ranks: [
      { signId: "taurus", blurb: "Affetmiş gibi görünür ama unutması zor derler." },
      { signId: "capricorn", blurb: "Seni sessizce hayatından silebilir, geri dönüşü zor." },
      { signId: "scorpio", blurb: "Affetmesi zor, unutması zor, derler." },
    ],
    question: "Sen affeder misin?",
  },
  {
    id: "kiskanc",
    trait: "En kıskanç",
    ranks: [
      { signId: "leo", blurb: "İlgi başkasına gidince yıkılsa da belli etmemeye çalışır." },
      { signId: "taurus", blurb: "Sahiplenir, 'benim' dediğine dokunulmasını sevmez." },
      { signId: "scorpio", blurb: "Seni çok iyi gözlemler, fark etmemen zor." },
    ],
    question: "Sen kıskanç mısın?",
  },
  {
    id: "sadik",
    trait: "En sadık",
    ranks: [
      { signId: "leo", blurb: "Sevdiyse arkanda dağ gibi durmak ister." },
      { signId: "cancer", blurb: "Bir kez bağlanınca uzun süre yanında olmak ister." },
      { signId: "taurus", blurb: "Sadakat onun için çok önemlidir derler." },
    ],
    question: "En sadık burç sence kim?",
  },
  {
    id: "kalp-kiran",
    trait: "En çok kalp kıran",
    ranks: [
      { signId: "sagittarius", blurb: "Özgürlüğü seçip arkasına bakmadan gidebilir." },
      { signId: "gemini", blurb: "Bugün aşık, yarın belki değil — kafası çabuk değişebilir." },
      { signId: "aries", blurb: "İster, alır, sıkılırsa gidebilir. Hızlı çalışır." },
    ],
    question: "Kim senin kalbini kırdı?",
  },
  {
    id: "inatci",
    trait: "En inatçı",
    ranks: [
      { signId: "aries", blurb: "Haksız olsa bile geri adım atması zor olabilir." },
      { signId: "scorpio", blurb: "Bir kez karar verdi mi değiştirmesi zordur derler." },
      { signId: "taurus", blurb: "İnatta rekor onda derler, ikna etmek zor." },
    ],
    question: "Seninki ne kadar inatçı?",
  },
  {
    id: "romantik",
    trait: "En romantik",
    ranks: [
      { signId: "cancer", blurb: "Sevgisini küçük dokunuşlarla gösterir derler." },
      { signId: "libra", blurb: "İlişkiyi masal gibi yaşamak ister, detaycıdır." },
      { signId: "pisces", blurb: "Filmlerdeki aşkı gerçekten yaşamak ister gibi." },
    ],
    question: "En romantik burç kim sence?",
  },
  {
    id: "zeki",
    trait: "En zeki",
    ranks: [
      { signId: "aquarius", blurb: "Kimsenin görmediği çözümü bulmasıyla anılır." },
      { signId: "scorpio", blurb: "Sezgi ve zekâ bir arada; insanı hızlı okur denir." },
      { signId: "gemini", blurb: "Zihni o kadar hızlı ki konuşurken seni geçebilir." },
    ],
    question: "Sence en zeki burç hangisi?",
  },
  {
    id: "karizma",
    trait: "En karizmatik",
    ranks: [
      { signId: "libra", blurb: "Zarafetiyle girdiği yeri büyüleyebilir." },
      { signId: "scorpio", blurb: "Gizemi insanı kendine çekebilir." },
      { signId: "leo", blurb: "İçeri girdiği an gözler ona dönebilir." },
    ],
    question: "Kim odaya girince herkes susar?",
  },
  {
    id: "tehlikeli-eski",
    trait: "Eski sevgili olarak en dramatik",
    ranks: [
      { signId: "aries", blurb: "Bitince sert çıkabilir, ortada bırakmaz." },
      { signId: "capricorn", blurb: "Soğukkanlıdır, sessizce kenara çekilebilir." },
      { signId: "scorpio", blurb: "Affetmesi zordur, derler; sessizce bekler." },
    ],
    question: "En tehlikeli ex hangi burç?",
  },
  {
    id: "para",
    trait: "Parayı en iyi yöneten",
    ranks: [
      { signId: "virgo", blurb: "Her kuruşun hesabını yapmayı sever." },
      { signId: "taurus", blurb: "Hem kazanmayı hem biriktirmeyi sever derler." },
      { signId: "capricorn", blurb: "Bugünü değil, uzun vadeyi planlamayı sever." },
    ],
    question: "Senin paran elinde durur mu?",
  },
  {
    id: "cesur",
    trait: "En cesur",
    ranks: [
      { signId: "leo", blurb: "Sahne kimin umrunda, o genelde hazırdır." },
      { signId: "scorpio", blurb: "Korksa da üstüne gidebilir." },
      { signId: "aries", blurb: "Düşünmeden atlayabilir, korku sözlüğünde az geçer." },
    ],
    question: "Sen ne kadar cesursun?",
  },
];

// ─── Helpers ─────────────────────────────────────────────────────────────
export function getRankingById(id: string): Ranking | undefined {
  // Sezon sıralamaları (gündem içeriği) normal havuzda değil ama aynı biçimde render edilir.
  return ZODIAC_RANKINGS.find((r) => r.id === id) ?? SEASON_RANKINGS.find((r) => r.id === id);
}
