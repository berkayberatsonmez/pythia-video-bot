// ═══════════════════════════════════════════════════════════════════════════
// Pythia — Burç Veritabanı (12 burç)
//
// Format: "X BURCUNUN GİZLİ YÜZÜ" → glyph → 3 gizli özellik → soru
// SVG glyph'ler: public/zodiac/*.svg (CSS mask ile altın renge boyanır)
// ═══════════════════════════════════════════════════════════════════════════

export type ZodiacSign = {
  id: string;
  signName: string; // "KOÇ"
  signNameSub: string; // "Aries"
  svgFile: string; // "aries.svg"
  element: string; // "Ateş"
  dateRange: string; // "21 Mart – 19 Nisan"
  meanings: [
    { title: string; desc: string },
    { title: string; desc: string },
    { title: string; desc: string },
  ];
  questionTitle: string;
  questionBody: string;
  questionFooter: string;
  hashtag: string;
};

export const ZODIAC_SIGNS: ZodiacSign[] = [
  {
    id: "aries",
    signName: "KOÇ",
    signNameSub: "Aries",
    svgFile: "aries.svg",
    element: "Ateş",
    dateRange: "21 Mart – 19 Nisan",
    meanings: [
      { title: "GİZLİ TARAF", desc: "Cesur görünürsün ama\niçten içe onay arıyor\nolabilirsin. Duruşun bir kalkan." },
      { title: "GERÇEK SEN", desc: "Koç burçları için sabırsızlık,\nkaybetme korkusundan\ngelebilir derler." },
      { title: "SÜPER GÜCÜN", desc: "Kimsenin gitmediği yere\nilk gitme eğilimi vardır.\nÖncülük, Koç'la anılır." },
    ],
    questionTitle: "SEN KOÇ",
    questionBody: "gerçekten korkusuz musun,\nyoksa öyle mi görünüyorsun?",
    questionFooter: "Koç, öncülükle anılır",
    hashtag: "#koç",
  },
  {
    id: "taurus",
    signName: "BOĞA",
    signNameSub: "Taurus",
    svgFile: "taurus.svg",
    element: "Toprak",
    dateRange: "20 Nisan – 20 Mayıs",
    meanings: [
      { title: "GİZLİ TARAF", desc: "İnatçılık, Boğa'da bazen\ngüvensizlikten gelir derler.\nDeğişim zor gelebilir." },
      { title: "GERÇEK SEN", desc: "Boğa burçları sadakatle\nanılır. Bir kez sevince\nuzun süre bağlı kalırlar derler." },
      { title: "SÜPER GÜCÜN", desc: "Sabırla inşa etmek, Boğa'nın\nklasik özelliği sayılır.\nYavaş ama istikrarlı ilerlerler." },
    ],
    questionTitle: "SEN BOĞA",
    questionBody: "inatçı mısın,\nyoksa sadece kararlı mı?",
    questionFooter: "Boğa, sadakatle anılır",
    hashtag: "#boğa",
  },
  {
    id: "gemini",
    signName: "İKİZLER",
    signNameSub: "Gemini",
    svgFile: "gemini.svg",
    element: "Hava",
    dateRange: "21 Mayıs – 20 Haziran",
    meanings: [
      { title: "GİZLİ TARAF", desc: "İki yüzlü değil, çok\ndüşünen biri olabilirsin.\nZihin hızlı çalışabilir." },
      { title: "GERÇEK SEN", desc: "Sıkılınca kaçabilir ama\nasıl korktuğu şey yalnız\nkalmak olabilir derler." },
      { title: "SÜPER GÜCÜN", desc: "Herkesle konuşabilme,\nher ortama uyma eğilimiyle\nanılır. Zekâ ön plandadır." },
    ],
    questionTitle: "SEN İKİZLER",
    questionBody: "kararsız mısın,\nyoksa seçenekleri mi seviyorsun?",
    questionFooter: "İkizler, zekâyla anılır",
    hashtag: "#ikizler",
  },
  {
    id: "cancer",
    signName: "YENGEÇ",
    signNameSub: "Cancer",
    svgFile: "cancer.svg",
    element: "Su",
    dateRange: "21 Haziran – 22 Temmuz",
    meanings: [
      { title: "GİZLİ TARAF", desc: "Sert kabuğun altında\nyumuşak bir öz olabilir.\nKorumak için sertleşebilir." },
      { title: "GERÇEK SEN", desc: "Geçmişe takılma eğilimi\ndenir. Eski anılar ve\ninsanlar etkili olabilir." },
      { title: "SÜPER GÜCÜN", desc: "Sevdiklerini koruma\nisteğiyle anılır. Evi\nherkes için sığınak olabilir." },
    ],
    questionTitle: "SEN YENGEÇ",
    questionBody: "duygusal mısın,\nyoksa derin mi hissediyorsun?",
    questionFooter: "Yengeç, korumayla anılır",
    hashtag: "#yengeç",
  },
  {
    id: "leo",
    signName: "ASLAN",
    signNameSub: "Leo",
    svgFile: "leo.svg",
    element: "Ateş",
    dateRange: "23 Temmuz – 22 Ağustos",
    meanings: [
      { title: "GİZLİ TARAF", desc: "Gururun ardında\nkırılgan bir kalp olabilir.\nReddedilmek zor gelebilir." },
      { title: "GERÇEK SEN", desc: "Sevgiye açık olabilir.\nGörülmek ve takdir edilmek\nönemli sayılır." },
      { title: "SÜPER GÜCÜN", desc: "Girdiği yeri aydınlatmakla\nanılır. Cömertlik ve sıcaklık\nöne çıkan özelliklerdir." },
    ],
    questionTitle: "SEN ASLAN",
    questionBody: "gururlu musun,\nyoksa sevgi mi arıyorsun?",
    questionFooter: "Aslan, parlaklıkla anılır",
    hashtag: "#aslan",
  },
  {
    id: "virgo",
    signName: "BAŞAK",
    signNameSub: "Virgo",
    svgFile: "virgo.svg",
    element: "Toprak",
    dateRange: "23 Ağustos – 22 Eylül",
    meanings: [
      { title: "GİZLİ TARAF", desc: "Eleştiri, Başak'ta bazen\nsevgiden gelir derler.\nİyi olsun diye detaya takılırlar." },
      { title: "GERÇEK SEN", desc: "Mükemmeliyetçilik kaygıdan\nbeslenebilir. Hata yapmak\nzor gelebilir." },
      { title: "SÜPER GÜCÜN", desc: "Başkalarının görmediği\ndetayı fark edip yardım etme\neğilimi denir. Sessiz kahraman." },
    ],
    questionTitle: "SEN BAŞAK",
    questionBody: "eleştirel misin,\nyoksa sadece önemsiyor musun?",
    questionFooter: "Başak, yardımseverlikle anılır",
    hashtag: "#başak",
  },
  {
    id: "libra",
    signName: "TERAZİ",
    signNameSub: "Libra",
    svgFile: "libra.svg",
    element: "Hava",
    dateRange: "23 Eylül – 22 Ekim",
    meanings: [
      { title: "GİZLİ TARAF", desc: "Kararsızlık, herkesi\nmemnun etme isteğinden\ngelebilir. Kırmak istemezler." },
      { title: "GERÇEK SEN", desc: "Çatışmadan kaçabilir ama\niçinde güçlü bir adalet\nduygusu olabilir." },
      { title: "SÜPER GÜCÜN", desc: "Ortamı dengeleme,\nuyum yaratma eğilimiyle anılır.\nGüzellik ve barış temalıdır." },
    ],
    questionTitle: "SEN TERAZİ",
    questionBody: "kararsız mısın,\nyoksa adil mi olmak istiyorsun?",
    questionFooter: "Terazi, dengeyle anılır",
    hashtag: "#terazi",
  },
  {
    id: "scorpio",
    signName: "AKREP",
    signNameSub: "Scorpio",
    svgFile: "scorpio.svg",
    element: "Su",
    dateRange: "23 Ekim – 21 Kasım",
    meanings: [
      { title: "GİZLİ TARAF", desc: "Soğuk değil, derin olabilir.\nKalbini herkese açmaz;\nçünkü çok hisseder derler." },
      { title: "GERÇEK SEN", desc: "Güven zor kazanılır,\nkırılırsa zor geri gelir\nderler." },
      { title: "SÜPER GÜCÜN", desc: "Tutku ve sezgiyle anılır.\nİnsanları iyi okuma\neğilimi denir." },
    ],
    questionTitle: "SEN AKREP",
    questionBody: "gizemli misin,\nyoksa sadece korunuyor musun?",
    questionFooter: "Akrep, tutkuyla anılır",
    hashtag: "#akrep",
  },
  {
    id: "sagittarius",
    signName: "YAY",
    signNameSub: "Sagittarius",
    svgFile: "sagittarius.svg",
    element: "Ateş",
    dateRange: "22 Kasım – 21 Aralık",
    meanings: [
      { title: "GİZLİ TARAF", desc: "Özgürlük tutkusu bir\nkaçıştan çok, nefes alma\nşekli olabilir." },
      { title: "GERÇEK SEN", desc: "Dürüstlük bazen acıtabilir\nama niyet çoğu zaman\niyidir derler." },
      { title: "SÜPER GÜCÜN", desc: "İyimserlik bulaşıcı olabilir.\nZor anda bile umudu\ntaşıyan olarak anılır." },
    ],
    questionTitle: "SEN YAY",
    questionBody: "kaçıyor musun,\nyoksa keşfetmeyi mi seviyorsun?",
    questionFooter: "Yay, özgürlükle anılır",
    hashtag: "#yay",
  },
  {
    id: "capricorn",
    signName: "OĞLAK",
    signNameSub: "Capricorn",
    svgFile: "capricorn.svg",
    element: "Toprak",
    dateRange: "22 Aralık – 19 Ocak",
    meanings: [
      { title: "GİZLİ TARAF", desc: "Soğuk görünebilir ama\niçinde yumuşak bir\ntaraf saklı olabilir." },
      { title: "GERÇEK SEN", desc: "Başarı hırsı, bazen sevgi\nve güven arayışından gelir\nderler. Değerli hissetmek isterler." },
      { title: "SÜPER GÜCÜN", desc: "Disiplin ve azimle anılır.\nHedefe ulaşma kararlılığı\nöne çıkar." },
    ],
    questionTitle: "SEN OĞLAK",
    questionBody: "soğuk musun,\nyoksa sadece temkinli mi?",
    questionFooter: "Oğlak, dirayetle anılır",
    hashtag: "#oğlak",
  },
  {
    id: "aquarius",
    signName: "KOVA",
    signNameSub: "Aquarius",
    svgFile: "aquarius.svg",
    element: "Hava",
    dateRange: "20 Ocak – 18 Şubat",
    meanings: [
      { title: "GİZLİ TARAF", desc: "Mesafeli görünebilir ama\niçinde derin duygular olabilir.\nGöstermek zor gelebilir." },
      { title: "GERÇEK SEN", desc: "Farklı olmak bazen\nyalnızlık getirebilir. Yine de\nkendi olmaktan vazgeçmez derler." },
      { title: "SÜPER GÜCÜN", desc: "Fikirleri çağının önünde\nolarak anılır. Geleceğe\ndönük bir bakışı vardır." },
    ],
    questionTitle: "SEN KOVA",
    questionBody: "mesafeli misin,\nyoksa sadece farklı mı?",
    questionFooter: "Kova, özgünlükle anılır",
    hashtag: "#kova",
  },
  {
    id: "pisces",
    signName: "BALIK",
    signNameSub: "Pisces",
    svgFile: "pisces.svg",
    element: "Su",
    dateRange: "19 Şubat – 20 Mart",
    meanings: [
      { title: "GİZLİ TARAF", desc: "Hayallere kaçış, dünyanın\nsertliğine karşı bir korunma\nolabilir derler." },
      { title: "GERÇEK SEN", desc: "Empatisi çok güçlü olabilir;\nbaşkalarının acısını kendi\nacısı gibi hissedebilir." },
      { title: "SÜPER GÜCÜN", desc: "Sezgi ve hayal gücüyle\nanılır. Ruhu sanatçı,\nkalbi şifacı denir." },
    ],
    questionTitle: "SEN BALIK",
    questionBody: "hayalperest misin,\nyoksa derin mi hissediyorsun?",
    questionFooter: "Balık, sezgiyle anılır",
    hashtag: "#balık",
  },
];

// ─── Helpers ─────────────────────────────────────────────────────────────
export function getZodiacById(id: string): ZodiacSign | undefined {
  return ZODIAC_SIGNS.find((z) => z.id === id);
}

export function getTodaysZodiac(): ZodiacSign {
  const today = new Date();
  const dayOfYear = Math.floor(
    (today.getTime() - new Date(today.getFullYear(), 0, 0).getTime()) /
      86400000,
  );
  return ZODIAC_SIGNS[dayOfYear % ZODIAC_SIGNS.length];
}
