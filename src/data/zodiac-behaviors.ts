// ═══════════════════════════════════════════════════════════════════════════
// Pythia — Burç Davranış Senaryoları (en paylaşılan viral format)
//
// Format: "BİR [BURÇ] [senaryo]" → ne yapar? → 3 beat → "yaşadın mı?"
// Amaç: ilişkilenebilirlik + paylaşım ("aynen ex'im 😭" → arkadaşa gönderir).
// İnanç gerektirmez = soğuk kitleyi de çeker. signId → zodiac-signs.ts glyph.
// ═══════════════════════════════════════════════════════════════════════════

export type Behavior = {
  id: string;
  signId: string;
  scenario: string; // "seni sildiğinde" → hook: "BİR AKREP seni sildiğinde"
  beats: [string, string, string]; // 3 davranış (sonuncu = vurucu/twist)
  question: string;
};

export const ZODIAC_BEHAVIORS: Behavior[] = [
  {
    id: "akrep-silince",
    signId: "scorpio",
    scenario: "seni sildiğinde",
    beats: [
      "Sessizce profilini izlemeye devam edebilir.",
      "Hiçbir şey olmamış gibi davranabilir.",
      "Ama o silme, genelde kolay geri dönülmeyen cinstendir.",
    ],
    question: "Bir Akrep'le yaşadın mı?",
  },
  {
    id: "ikizler-cevapsiz",
    signId: "gemini",
    scenario: "3 gün cevap yazmadığında",
    beats: [
      "Kafası bambaşka bir şeye takılmış olabilir.",
      "Seni unutmamıştır belki, sadece dağılmıştır.",
      "Bir anda 'naber' diye geri dönebilir.",
    ],
    question: "Seni en çok hangi burç yaktı?",
  },
  {
    id: "boga-iyiyim",
    signId: "taurus",
    scenario: "'iyiyim' dediğinde",
    beats: [
      "Genelde pek iyi değildir.",
      "İçine atar, belli etmemeye çalışır.",
      "Bir patladı mı kolay toparlanmaz derler.",
    ],
    question: "Sen 'iyiyim' deyince iyi misin?",
  },
  {
    id: "koc-asik",
    signId: "aries",
    scenario: "sana aşık olduğunda",
    beats: [
      "Dünyayı ayağına getirmeye çalışır.",
      "Ama çok kolay olursan sıkılabilir.",
      "Hafif bir mesafe onu meraklandırabilir.",
    ],
    question: "Bir Koç'a aşık oldun mu?",
  },
  {
    id: "aslan-kirilinca",
    signId: "leo",
    scenario: "kalbi kırıldığında",
    beats: [
      "Gururu yüzünden sezdirmek istemez.",
      "İçten içe yıkılmış olabilir.",
      "Samimi bir özür çoğu şeyi yumuşatabilir.",
    ],
    question: "Bir Aslan'ı kırdın mı?",
  },
  {
    id: "yengec-kusunce",
    signId: "cancer",
    scenario: "sana küstüğünde",
    beats: [
      "Kabuğuna çekilip sessizleşebilir.",
      "Eski güzel günleri düşünebilir.",
      "Aslında barışmak için bahane arıyor olabilir.",
    ],
    question: "Yengeç burcu tanıyor musun?",
  },
  {
    id: "basak-sevince",
    signId: "virgo",
    scenario: "seni sevdiğinde",
    beats: [
      "En küçük detayını bile hatırlayabilir.",
      "Hayatını düzene sokmaya çalışabilir.",
      "O eleştiri, ilgisinin bir işareti olabilir.",
    ],
    question: "Bir Başak seni sevdi mi?",
  },
  {
    id: "yay-sikilinca",
    signId: "sagittarius",
    scenario: "sıkıldığında",
    beats: [
      "Bir anda ortadan kaybolabilir.",
      "Yeni bir maceranın peşine düşebilir.",
      "Özgürlüğüne saygı duyarsan kalma ihtimali artar.",
    ],
    question: "Bir Yay seni ekti mi?",
  },
  {
    id: "oglak-sevince",
    signId: "capricorn",
    scenario: "birini sevdiğinde",
    beats: [
      "Duygularını göstermez, mesafeli durur.",
      "Ama sessizce sizin geleceğinizi kuruyor olabilir.",
      "Sözünden dönmemeye özen gösterir.",
    ],
    question: "Oğlak soğuk mu, temkinli mi?",
  },
  {
    id: "kova-uzaklasinca",
    signId: "aquarius",
    scenario: "uzaklaştığında",
    beats: [
      "Alan ister, boğulmaktan kaçınır.",
      "Soğuk değil, sadece özgür olabilir.",
      "Zihnen bağlandıysa kolay gitmez derler.",
    ],
    question: "Bir Kova'yı çözebildin mi?",
  },
  {
    id: "balik-asik",
    signId: "pisces",
    scenario: "aşık olduğunda",
    beats: [
      "Seni olduğundan güzel hayal edebilir.",
      "Tüm dünyası sen olabilirsin.",
      "Ama hayal kırıklığı onu çok yorabilir.",
    ],
    question: "Bir Balık'a aşık oldun mu?",
  },
  {
    id: "akrep-asik",
    signId: "scorpio",
    scenario: "sana aşık olduğunda",
    beats: [
      "Seni baştan aşağı okumaya çalışır.",
      "Ya hep ya hiç sever derler.",
      "Güvenini bir kez kırarsan o defter zor açılır.",
    ],
    question: "Akrep aşkı yaşadın mı?",
  },
  {
    id: "terazi-kararsiz",
    signId: "libra",
    scenario: "karar veremediğinde",
    beats: [
      "Herkese tek tek danışabilir.",
      "Yine de kararsız kalabilir.",
      "Sonunda içgüdüsünün dediğini yapabilir.",
    ],
    question: "Sen de mi kararsızsın?",
  },
  {
    id: "ikizler-asik",
    signId: "gemini",
    scenario: "sana aşık olduğunda",
    beats: [
      "Saatlerce konuşabilir, zihnini sever.",
      "Seni güldürmek en büyük dili olabilir.",
      "Ama sıkıcı gelirsen ilgisi dağılabilir.",
    ],
    question: "Bir İkizler'i elinde tutabildin mi?",
  },
];

// ─── Helpers ─────────────────────────────────────────────────────────────
export function getBehaviorById(id: string): Behavior | undefined {
  return ZODIAC_BEHAVIORS.find((b) => b.id === id);
}
