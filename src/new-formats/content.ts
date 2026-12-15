// ═══════════════════════════════════════════════════════════════════════════
// new-formats/content.ts — Yeni formatların içerik havuzları (burç uyumu,
// ilişki davranışı, merak odaklı rüya). SAF VERİ — Remotion/Node bağımlılığı yok.
//
// Dil kuralı: hepsi "yorum / eğlence" çerçevesinde ("astrolojide … diye
// yorumlanır", "rüya yorumlarında …"). Kesinlik sözcüğü, sağlık, ölüm, hamilelik,
// para ve aldatma iddiası YOK — src/new-formats/lint.ts bunu test eder
// (scripts/verify-new-formats.ts). Her kayıtta: kendine özgü açılış (hook, "?" ile
// biter), 3 satır gövde, yorumlara bırakılan soru. Satır uzunlukları testle sınırlı
// (açılış ≤7, gövde ≤6, soru ≤5 sözcük; seslendirme toplamı 15 sn altında kalsın diye).
// ═══════════════════════════════════════════════════════════════════════════

export type FormatKind = "compat" | "relation" | "dream";
export type NewVoice = "Emel" | "Ahmet";
/** Rüya sahne türleri (scenes.tsx). Her rüya konusu AÇIKÇA birine eşlenir; eşlenmeyen kayıt testte kırılır. */
export type DreamScene = "fly" | "fall" | "water" | "rain" | "door" | "corridor" | "house" | "chase" | "clock" | "stairs" | "mirror" | "animal";
export const DREAM_SCENES: DreamScene[] = ["fly", "fall", "water", "rain", "door", "corridor", "house", "chase", "clock", "stairs", "mirror", "animal"];
export type Mood = "close" | "apart" | "wait";

export type NewEntry = {
  id: string;
  kind: FormatKind;
  /** 30 günlük tekrar yasağının anahtarı. */
  topic: string;
  voice: NewVoice;
  /** Burç kimlikleri (public/zodiac/<id>.svg): uyumda 2, davranışta 1. */
  signs?: string[];
  /** Rüya sahnesi (konuya özel hareketli sahne). */
  scene?: DreamScene;
  /** İlişki sahnesi: mesafe kapanır / açılır / bekler. */
  mood?: Mood;
  /** Sahnede görünen kısa etiket. */
  label: string;
  hook: string;
  beats: [string, string, string];
  question: string;
};

export const DISCLAIMER = "Eğlence amaçlı yorum";

const c = (
  a: string,
  b: string,
  label: string,
  voice: NewVoice,
  hook: string,
  beats: [string, string, string],
  question: string,
): NewEntry => ({ id: `uyum-${a}-${b}`, kind: "compat", topic: `compat:${a}-${b}`, voice, signs: [a, b], label, hook, beats, question });

const r = (
  sign: string,
  slug: string,
  label: string,
  voice: NewVoice,
  hook: string,
  beats: [string, string, string],
  question: string,
): NewEntry => ({ id: `iliski-${sign}-${slug}`, kind: "relation", topic: `relation:${sign}-${slug}`, voice, signs: [sign], label, hook, beats, question });

const d = (
  slug: string,
  scene: DreamScene,
  label: string,
  voice: NewVoice,
  hook: string,
  beats: [string, string, string],
  question: string,
): NewEntry => ({ id: `ruya-${slug}`, kind: "dream", topic: `dream:${slug}`, voice, scene, label, hook, beats, question });

export const COMPAT_POOL: NewEntry[] = [
  c("aries", "taurus", "KOÇ + BOĞA", "Emel", "Koç ile Boğa aynı masada?", [
    "Koç hemen atılır derler.",
    "Boğa önce düşünür diye yorumlanır.",
    "Biri gaz, öbürü fren olabilir.",
  ], "Sen hangisisin?"),
  c("gemini", "sagittarius", "İKİZLER + YAY", "Ahmet", "İkizler ile Yay buluşursa?", [
    "İkisi de merak küpü sayılır.",
    "Planı yolda yaparlar derler.",
    "Sohbetleri sabaha uzayabilir.",
  ], "Sohbet mi, plan mı?"),
  c("cancer", "scorpio", "YENGEÇ + AKREP", "Emel", "Yengeç ile Akrep neden anlaşır derler?", [
    "İkisi de su burcu sayılır.",
    "Sözsüz anlaşırlar diye yorumlanır.",
    "Kapanınca ikisi de susabilir.",
  ], "Sözsüz anlaşan var mı?"),
  c("leo", "libra", "ASLAN + TERAZİ", "Ahmet", "Aslan ile Terazi buluşursa?", [
    "Aslan ışıkta parlamayı sever derler.",
    "Terazi ortamı yumuşatabilir.",
    "Birlikte şık bir ikili sayılır.",
  ], "Sahnede kim olur?"),
  c("virgo", "scorpio", "BAŞAK + AKREP", "Emel", "Başak ile Akrep buluşursa?", [
    "Her şeyi fark ederler derler.",
    "Önce gözlem, sonra güven yorumlanır.",
    "Açılmaları zaman alabilir.",
  ], "Önce kim güvenir?"),
  c("aquarius", "gemini", "KOVA + İKİZLER", "Ahmet", "Kova ile İkizler anlaşır mı?", [
    "İkisi de hava burcu sayılır.",
    "Fikir fırtınası çıkabilir.",
    "Duygular sona kalabilir.",
  ], "Fikir mi, duygu mu?"),
  c("taurus", "cancer", "BOĞA + YENGEÇ", "Emel", "Boğa ile Yengeç evi sever mi?", [
    "İkisi de eve düşkün sayılır.",
    "Battaniye, film, çay derler.",
    "Değişim biraz zor olabilir.",
  ], "Huzur tarifin ne?"),
  c("capricorn", "aquarius", "OĞLAK + KOVA", "Ahmet", "Oğlak ile Kova buluşursa?", [
    "Oğlak planlı yorumlanır.",
    "Kova bağımsız sayılır.",
    "Kural kimde diye tartışabilirler.",
  ], "Plan mı, özgürlük mü?"),
  c("aries", "leo", "KOÇ + ASLAN", "Emel", "Koç ile Aslan aynı odada?", [
    "İkisi de ateş burcu sayılır.",
    "Tempo yüksek olur derler.",
    "Son sözü bırakmayabilirler.",
  ], "Son sözü kim söyler?"),
  c("pisces", "sagittarius", "BALIK + YAY", "Ahmet", "Balık ile Yay buluşursa?", [
    "Balık hayalci sayılır.",
    "Yay maceracı yorumlanır.",
    "Rotayı kim çizer, belli olmayabilir.",
  ], "Kim plan yapar?"),
  c("virgo", "taurus", "BAŞAK + BOĞA", "Emel", "Başak ile Boğa sakin mi?", [
    "İkisi de toprak burcu sayılır.",
    "Sakin ve güvenilir yorumlanırlar.",
    "Sürpriz için çaba gerekebilir.",
  ], "Son sürprizin neydi?"),
  c("libra", "capricorn", "TERAZİ + OĞLAK", "Ahmet", "Terazi ile Oğlak buluşursa?", [
    "Terazi uyumu sever derler.",
    "Oğlak sorumluluk alır diye yorumlanır.",
    "Dengeli bir ikili olabilirler.",
  ], "Kim daha ciddi?"),
];

export const RELATION_POOL: NewEntry[] = [
  r("aries", "kirilinca", "KOÇ", "Emel", "Koç kırılınca ne yapar derler?", [
    "Önce sessizleşir derler.",
    "Sonra net konuşmak isteyebilir.",
    "Sakinleşince gülüp geçebilir.",
  ], "Koç arkadaşın var mı?"),
  r("taurus", "mesaj", "BOĞA", "Ahmet", "Boğa mesaj beklerken ne yapar?", [
    "Rahat görünmeye çalışır derler.",
    "Telefonu çaktırmadan kontrol edebilir.",
    "Cevap gelince rahatlayabilir.",
  ], "Sen de bakıyor musun?"),
  r("gemini", "ilgi", "İKİZLER", "Emel", "İkizler ilgilenince neden çok konuşur?", [
    "Şakayla kalkan kurar derler.",
    "Sorularla seni tanımaya çalışabilir.",
    "Birden susarsa yorulmuş olabilir.",
  ], "Çevrende İkizler var mı?"),
  r("cancer", "uzuntu", "YENGEÇ", "Ahmet", "Yengeç üzülünce ne yapar derler?", [
    "Önce ima eder diye yorumlanır.",
    "Anlaşılmak isteyebilir.",
    "Samimi bir sohbet iyi gelebilir.",
  ], "Seni kim anlar?"),
  r("leo", "takdir", "ASLAN", "Emel", "Aslan takdir bekleyince ne olur?", [
    "Görülmek ister denir.",
    "Küçük bir iltifat yetebilir.",
    "Fark edilmezse kırılabilir.",
  ], "Son iltifatın neydi?"),
  r("virgo", "sinir", "BAŞAK", "Ahmet", "Başak sinirlenince ne yapar derler?", [
    "Önce listeyi toparlar derler.",
    "Sonra net konuşabilir.",
    "Çözüm masaya gelebilir.",
  ], "Sen ne yaparsın?"),
  r("libra", "karar", "TERAZİ", "Emel", "Terazi neden uzun düşünür?", [
    "Herkes mutlu olsun ister derler.",
    "Seçenekleri tek tek tartabilir.",
    "Karar verince arkasında durabilir.",
  ], "Kime danışırsın?"),
  r("scorpio", "guven", "AKREP", "Ahmet", "Akrep güvenince ne değişir?", [
    "Önce seni izler, sonra açılır derler.",
    "Güvenince mesafe kapanabilir.",
    "Derin sohbetleri sever diye yorumlanır.",
  ], "Akrep tanıyor musun?"),
  r("sagittarius", "ozgurluk", "YAY", "Emel", "Yay özgürlüğü neden sever?", [
    "Özgürlük ona çok önemli sayılır.",
    "Baskıda geri çekilebilir.",
    "Alan tanınınca yaklaşabilir.",
  ], "Alan mı, yakınlık mı?"),
  r("capricorn", "duygu", "OĞLAK", "Ahmet", "Oğlak duygusunu nasıl gösterir?", [
    "Sevgisini davranışla gösterir derler.",
    "Yardım etmek sevgi dili olabilir.",
    "Açılması zaman alabilir.",
  ], "Sevgini nasıl gösterirsin?"),
  r("aquarius", "mesafe", "KOVA", "Emel", "Kova neden mesafe koyar?", [
    "Kendi alanını sever derler.",
    "Fikir paylaşmak yakınlaştırabilir.",
    "Zorlanınca geri çekilebilir.",
  ], "Mesafe nedir sence?"),
  r("pisces", "hayal", "BALIK", "Ahmet", "Balık hayal kurarken ne düşünür?", [
    "Romantik bir burç sayılır.",
    "Küçük detaylarda anlam arayabilir.",
    "Hayalle gerçek arasında gidip gelebilir.",
  ], "Son hayalin neydi?"),
];

export const DREAM_POOL: NewEntry[] = [
  d("ucmak", "fly", "UÇMAK", "Emel", "Rüyada uçmak neden bu kadar sık?", [
    "Rüya yorumlarında özgürlük arzusu sayılır.",
    "Korkuyla uçmak yük hissi olabilir.",
    "Asıl ipucu hissettiğin duygu denir.",
  ], "En son nerede uçtun?"),
  d("dusmek", "fall", "DÜŞMEK", "Ahmet", "Rüyada düşerken neden uyanırız?", [
    "Rüya yorumlarında kontrol hissi sayılır.",
    "Yoğun dönemlerde sık görülür denir.",
    "Uyanınca rahatlama önemli sayılır.",
  ], "Sen de uyandın mı?"),
  d("sinav", "clock", "SINAV", "Emel", "Sınava geç kaldığın rüyayı gördün mü?", [
    "Rüya yorumlarında hazırlık endişesi sayılır.",
    "Yıllar sonra bile görülebilir.",
    "Bazen sadece yük hissi olabilir.",
  ], "Sende hangi sınav çıkıyor?"),
  d("gizli-oda", "corridor", "GİZLİ ODA", "Ahmet", "Evinde bilmediğin bir oda buldun mu?", [
    "Rüya yorumlarında keşfedilmemiş yönler sayılır.",
    "Aydınlık oda merak olarak okunur.",
    "Yorumlar kişiye göre değişir.",
  ], "O odada ne vardı?"),
  d("dalga", "water", "DALGA", "Emel", "Rüyada dalga görürsen ne anlatır?", [
    "Rüya yorumlarında dalga duygu sayılır.",
    "Sakin deniz huzur sayılır.",
    "Hangisini gördüğün önemli olabilir.",
  ], "Denizin rengi neydi?"),
  d("eski-ev", "house", "ESKİ EV", "Ahmet", "Çocukluk evini rüyanda gördün mü?", [
    "Rüya yorumlarında eski ev anılarla ilişkilendirilir.",
    "Özlem olarak okunabilir.",
    "Işık bile yoruma katılır.",
  ], "Hangi odadaydın?"),
  d("kaybolmak", "chase", "KAYBOLMAK", "Emel", "Rüyada yolunu kaybettin mi?", [
    "Rüya yorumlarında yön arayışı sayılır.",
    "Haritan varsa hazırlık sayılabilir.",
    "Kalabalık destek ihtiyacı olabilir.",
  ], "Yolunu buldun mu?"),
  d("kapi", "door", "KAPI", "Ahmet", "Rüyada kapı açmak ne anlatır?", [
    "Rüya yorumlarında kapı başlangıç sayılır.",
    "Kilitli kapı bekleyen karar olabilir.",
    "Arkası merakı büyütebilir.",
  ], "Ardında ne vardı?"),
  d("merdiven", "stairs", "MERDİVEN", "Emel", "Merdiven çıktığın rüyayı gördün mü?", [
    "Rüya yorumlarında merdiven ilerleme sayılır.",
    "Çıkmak çaba, inmek dinlenme okunur.",
    "Basamak saymak eğlenceli olabilir.",
  ], "Kaç basamaktı?"),
  d("ayna", "mirror", "AYNA", "Ahmet", "Rüyada aynada kimi gördün?", [
    "Rüya yorumlarında ayna özsorgulama sayılır.",
    "Net görüntü özgüven olarak okunur.",
    "Bulanık görüntü kararsızlık sayılır.",
  ], "Aynada ne gördün?"),
  d("kedi", "animal", "KEDİ", "Emel", "Rüyada kedi görmek ne anlatır?", [
    "Rüya yorumlarında kedi bağımsızlık sayılır.",
    "Yaklaşan kedi sezgi olarak okunur.",
    "Uzaklaşan kedi mesafe sayılır.",
  ], "Kedinin rengi neydi?"),
  d("yagmur", "rain", "YAĞMUR", "Ahmet", "Rüyada yağmur yağınca ne hissettin?", [
    "Rüya yorumlarında yağmur arınma sayılır.",
    "Hafif yağmur ferahlık sayılır.",
    "Fırtına yoğun duygu sayılır.",
  ], "Islandın mı, sığındın mı?"),
];

/** İlişki sahnesi eğilimi (mesafe kapanır / açılır / bekler). Her ilişki kaydı AÇIKÇA eşlenir (testte denetlenir). */
export const RELATION_MOOD: Record<string, Mood> = {
  "iliski-aries-kirilinca": "wait",
  "iliski-taurus-mesaj": "wait",
  "iliski-gemini-ilgi": "close",
  "iliski-cancer-uzuntu": "wait",
  "iliski-leo-takdir": "close",
  "iliski-virgo-sinir": "wait",
  "iliski-libra-karar": "wait",
  "iliski-scorpio-guven": "close",
  "iliski-sagittarius-ozgurluk": "apart",
  "iliski-capricorn-duygu": "close",
  "iliski-aquarius-mesafe": "apart",
  "iliski-pisces-hayal": "close",
};
for (const e of RELATION_POOL) e.mood = RELATION_MOOD[e.id];

export const ALL_ENTRIES: NewEntry[] = [...COMPAT_POOL, ...RELATION_POOL, ...DREAM_POOL];

export const getEntry = (id: string): NewEntry | undefined => ALL_ENTRIES.find((e) => e.id === id);

// ─── Kapanış kartı (QR yok): uygulama adı + tek fayda + kısa CTA ─────────────
export const END_CARD_BENEFIT = "Rüya, tarot ve burç yorumları cebinde";
export const END_CARD_CTA = "App Store ve Google Play'de";
/** Yalnız PROFILE_LINK_VERIFIED=true iken eklenir (scripts/config.ts). */
export const END_CARD_PROFILE_SUFFIX = "Profildeki bağlantıdan ulaş";

/** Seslendirilen kapanış cümlesi — ses başına AYRI metin (banka anahtarı yalnız metinden). */
export const CTA_SPOKEN: Record<NewVoice, string> = {
  Emel: "Paytia, App Store ve Google Play'de.",
  Ahmet: "Paytia'yı App Store ve Google Play'de bul.",
};
