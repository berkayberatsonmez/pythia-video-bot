// ═══════════════════════════════════════════════════════════════════════════
// Pythia — Rüya Sembolleri Veritabanı
//
// Her sembol için 3 anlam + engagement sorusu + SVG icon tanımı.
// Otomatik render: src/scripts/render-daily.ts
// ═══════════════════════════════════════════════════════════════════════════

export type IconType =
  | "snake"
  | "tooth"
  | "water"
  | "fire"
  | "spider"
  | "falling"
  | "flying"
  | "dead"
  | "key"
  | "eye"
  | "baby"
  | "broken-heart"
  | "dog"
  | "cat"
  | "blood"
  | "money"
  | "wedding"
  | "car"
  | "house"
  | "hair"
  | "lost"
  | "crying";

export type DreamSymbol = {
  id: string;
  symbolName: string;       // "yılan" (caption için)
  symbolNameUpper: string;  // "YILAN" (display)
  iconType: IconType;
  meanings: [
    { title: string; desc: string },
    { title: string; desc: string },
    { title: string; desc: string },
  ];
  questionTitle: string;
  questionBody: string;
  questionFooter: string;
  // SEO için
  hashtag: string;          // "#yılan" veya "#diş"
  searchVolume: "high" | "medium" | "low";
};

export const DREAM_SYMBOLS: DreamSymbol[] = [
  // ─── 1. YILAN ────────────────────────────────────────────────────────
  {
    id: "snake",
    symbolName: "yılan",
    symbolNameUpper: "YILAN",
    iconType: "snake",
    meanings: [
      {
        title: "DÖNÜŞÜM",
        desc: "Eski benlikten ayrılma diye\nyorumlanır. Yılan kabuk\ndeğiştirir, sen de değişebilirsin.",
      },
      {
        title: "GİZLİ KORKU",
        desc: "Yüzleşilmemiş bir konuya\nişaret ediyor olabilir. Yorumlarda\nbilinçaltının uyarısı sayılır.",
      },
      {
        title: "YENİLENME",
        desc: "Kadim bilgelik, tıp sembolü.\nYenilenme anlamında\nyorumlanır; acele etme.",
      },
    ],
    questionTitle: "PEKİ SENİN YILANIN",
    questionBody: "saldırgan mıydı,\nyoksa sakin mi?",
    questionFooter: "cevap, yorumu değiştirebilir",
    hashtag: "#yılan",
    searchVolume: "high",
  },

  // ─── 2. DİŞ ──────────────────────────────────────────────────────────
  {
    id: "tooth",
    symbolName: "diş düşmesi",
    symbolNameUpper: "DİŞİN\nDÜŞTÜĞÜNÜ",
    iconType: "tooth",
    meanings: [
      {
        title: "KAYIP / DEĞİŞİM",
        desc: "Bir dönemin kapanışı diye\nyorumlanır. Kayıp gibi görünen,\nbırakılması gereken şey olabilir.",
      },
      {
        title: "KONTROL KAYBI",
        desc: "Rüya yorumlarında kaygıyla\nilişkilendirilir. Güç veya kontrolü\nkaybetme korkusu olarak okunur.",
      },
      {
        title: "YENİLENME",
        desc: "Süt dişi gider, yenisi gelir.\nEski benliğin kabuk değiştirmesi,\nyeni bir başlangıç gibi okunur.",
      },
    ],
    questionTitle: "PEKİ SENİN DİŞİN",
    questionBody: "kanlı mıydı,\nyoksa temiz mi düştü?",
    questionFooter: "cevap, yorumu değiştirebilir",
    hashtag: "#diş",
    searchVolume: "high",
  },

  // ─── 3. SU ───────────────────────────────────────────────────────────
  {
    id: "water",
    symbolName: "su",
    symbolNameUpper: "SU",
    iconType: "water",
    meanings: [
      {
        title: "DUYGULAR",
        desc: "Su, duyguların aynası sayılır.\nNasıl bir su gördüğün,\niç dünyanla ilişkilendirilir.",
      },
      {
        title: "ARINMA",
        desc: "Berrak su, içsel temizlik diye\nyorumlanır. Eski yüklerden\narınma hissi olarak okunur.",
      },
      {
        title: "BILINÇALTI MESAJI",
        desc: "Bulanık su, belirsizlikle\nilişkilendirilir. Kafanı karıştıran\nbir konuya işaret edebilir.",
      },
    ],
    questionTitle: "PEKİ SENİN SUYUN",
    questionBody: "berrak mıydı,\nyoksa bulanık mı?",
    questionFooter: "berraklık, yorumu etkiler",
    hashtag: "#su",
    searchVolume: "high",
  },

  // ─── 4. ÖRÜMCEK ─────────────────────────────────────────────────────
  {
    id: "spider",
    symbolName: "örümcek",
    symbolNameUpper: "ÖRÜMCEK",
    iconType: "spider",
    meanings: [
      {
        title: "YARATICILIK",
        desc: "Örümcek ağ örer; yaratıcılıkla\nilişkilendirilir. Bir proje ya da\nfikre işaret ediyor olabilir.",
      },
      {
        title: "BAĞIMSIZLIK",
        desc: "Başkalarına bağımlı olmama\nhissiyle yorumlanır. Kendi ağını\nkendin örmek gibi okunur.",
      },
      {
        title: "DİŞİL ENERJİ",
        desc: "Yorumlarda sezgiyle bağlanır.\nİç sesini dinlemek\niyi gelebilir.",
      },
    ],
    questionTitle: "PEKİ SENİN ÖRÜMCEK",
    questionBody: "büyük müydü,\nyoksa küçük müydü?",
    questionFooter: "boyut, yorumu değiştirebilir",
    hashtag: "#örümcek",
    searchVolume: "high",
  },

  // ─── 5. YANGIN ──────────────────────────────────────────────────────
  {
    id: "fire",
    symbolName: "yangın",
    symbolNameUpper: "YANGIN",
    iconType: "fire",
    meanings: [
      {
        title: "TUTKU",
        desc: "Tutkuyla ilişkilendirilir.\nUzun süre bastırılmış bir arzu\nolarak okunabilir.",
      },
      {
        title: "DÖNÜŞÜM",
        desc: "Eski yapının yıkılışı diye\nyorumlanır. Yangın temizler;\nkalıntılardan yeni şeyler doğabilir.",
      },
      {
        title: "ÖFKE / UYARI",
        desc: "Bastırılmış öfkeyle\nilişkilendirilir. Görmezden gelinen\nbir konuya işaret edebilir.",
      },
    ],
    questionTitle: "PEKİ SENİN YANGININ",
    questionBody: "evi mi yaktı,\nyoksa sadece izledin mi?",
    questionFooter: "rolün, yorumu değiştirebilir",
    hashtag: "#yangın",
    searchVolume: "medium",
  },

  // ─── 6. DÜŞMEK ──────────────────────────────────────────────────────
  {
    id: "falling",
    symbolName: "düşmek",
    symbolNameUpper: "DÜŞTÜĞÜNÜ",
    iconType: "falling",
    meanings: [
      {
        title: "KONTROL KAYBI",
        desc: "Hayatın bir alanında kontrolü\nkaybetme hissi diye yorumlanır.\nBir uyarı gibi okunabilir.",
      },
      {
        title: "BAŞARISIZLIK KORKUSU",
        desc: "Endişeyle ilişkilendirilir.\nÖnemli bir karar öncesi başarısız\nolma korkusu gibi okunabilir.",
      },
      {
        title: "BIRAKMA",
        desc: "Tutunulan şeyi bırakmak diye\nyorumlanabilir. Düşmek bazen\nözgürleşmek gibi okunur.",
      },
    ],
    questionTitle: "PEKİ SENİN DÜŞÜŞÜN",
    questionBody: "sonsuz muydu,\nyoksa bir yere mi çarptın?",
    questionFooter: "iniş, yorumu etkiler",
    hashtag: "#düşmek",
    searchVolume: "high",
  },

  // ─── 7. UÇMAK ───────────────────────────────────────────────────────
  {
    id: "flying",
    symbolName: "uçmak",
    symbolNameUpper: "UÇTUĞUNU",
    iconType: "flying",
    meanings: [
      {
        title: "ÖZGÜRLÜK",
        desc: "Bir engelden kurtulma hissi\ndiye yorumlanır. Baskı yapan bir\nşeyin gevşemesi gibi okunur.",
      },
      {
        title: "İLHAM",
        desc: "Yaratıcılıkla ilişkilendirilir.\nFikirlerin uçuşa geçmesi,\nbir vizyona yönelmek gibi okunur.",
      },
      {
        title: "GERÇEKLİKTEN KAÇIŞ",
        desc: "Bazen gerçekten kaçış diye\nyorumlanır. Uçmak güzel ama\nyere dönmek de gerekir.",
      },
    ],
    questionTitle: "PEKİ SENİN UÇUŞUN",
    questionBody: "yüksekti mi,\nyoksa alçaktan mı uçuyordun?",
    questionFooter: "yükseklik, yorumu etkiler",
    hashtag: "#uçmak",
    searchVolume: "medium",
  },

  // ─── 8. ÖLÜ İNSAN ───────────────────────────────────────────────────
  {
    id: "dead",
    symbolName: "ölü insan",
    symbolNameUpper: "ÖLÜ\nBİRİNİ",
    iconType: "dead",
    meanings: [
      {
        title: "VEDA",
        desc: "Geçmişle bağın kopması diye\nyorumlanır. Sembolik bir veda\ngibi okunur.",
      },
      {
        title: "MESAJ",
        desc: "Çözülmemiş bir bağla\nilişkilendirilir. O kişiyle\nkonuşma isteği gibi okunabilir.",
      },
      {
        title: "DÖNÜŞÜM",
        desc: "Rüya yorumlarında genelde\ngerçek değil, sembolik bir son;\nyeni bir dönemin başlangıcı sayılır.",
      },
    ],
    questionTitle: "PEKİ SENİN GÖRDÜĞÜN",
    questionBody: "konuştu mu,\nyoksa sessiz miydi?",
    questionFooter: "ses, yorumu değiştirebilir",
    hashtag: "#ölüinsan",
    searchVolume: "high",
  },

  // ─── 9. ANAHTAR ─────────────────────────────────────────────────────
  {
    id: "key",
    symbolName: "anahtar",
    symbolNameUpper: "ANAHTAR",
    iconType: "key",
    meanings: [
      {
        title: "ÇÖZÜM",
        desc: "Bir sorunun çözümüyle\nilişkilendirilir. Aradığın cevaba\nyaklaşma hissi gibi okunur.",
      },
      {
        title: "YENİ FIRSAT",
        desc: "Yeni bir fırsatla\nilişkilendirilir. Bir başlangıç,\nbir kapı, yeni bir dönem gibi okunur.",
      },
      {
        title: "GİZLİ BİLGİ",
        desc: "Saklı bir bilgiyle\nilişkilendirilir. Bir konuyu\nkeşfetme isteği gibi okunabilir.",
      },
    ],
    questionTitle: "PEKİ SENİN ANAHTARIN",
    questionBody: "yeni miydi,\nyoksa eski / paslı mı?",
    questionFooter: "durumu, yorumu değiştirebilir",
    hashtag: "#anahtar",
    searchVolume: "medium",
  },

  // ─── 10. GÖZ ─────────────────────────────────────────────────────────
  {
    id: "eye",
    symbolName: "göz",
    symbolNameUpper: "GÖZ",
    iconType: "eye",
    meanings: [
      {
        title: "FARKINDALIK",
        desc: "Farkındalıkla ilişkilendirilir.\nYeni görmeye başladığın\nbir şey gibi okunabilir.",
      },
      {
        title: "İZLENMEK",
        desc: "Yakından izlenme hissi diye\nyorumlanır. Bu olumlu da\nolabilir, rahatsız edici de.",
      },
      {
        title: "SEZGİ / ÜÇÜNCÜ GÖZ",
        desc: "Sezgiyle ilişkilendirilir.\nGörünenin ötesini görmek\ngibi yorumlanır.",
      },
    ],
    questionTitle: "PEKİ SENİN GÖZLER",
    questionBody: "tanıdık mıydı,\nyoksa yabancı mıydı?",
    questionFooter: "tanışıklık, yorumu etkiler",
    hashtag: "#göz",
    searchVolume: "medium",
  },

  // ─── 11. BEBEK ───────────────────────────────────────────────────────
  {
    id: "baby",
    symbolName: "bebek",
    symbolNameUpper: "BEBEK",
    iconType: "baby",
    meanings: [
      { title: "YENİ BAŞLANGIÇ", desc: "Yeni bir başlangıç diye\nyorumlanır. Bir proje, fikir\nya da dönem filizleniyor gibi okunur." },
      { title: "MASUMİYET", desc: "İçindeki saf, korunmasız\nyanla ilişkilendirilir.\nKendine nazik olmak iyi gelebilir." },
      { title: "SORUMLULUK", desc: "Bakım isteyen bir konuyu\nanlatıyor olabilir. Bir ilişki ya da\nhedef ilgi bekliyor gibi okunur." },
    ],
    questionTitle: "PEKİ SENİN BEBEĞİN",
    questionBody: "gülüyor muydu,\nyoksa ağlıyor mu?",
    questionFooter: "hali, yorumu değiştirebilir",
    hashtag: "#bebek",
    searchVolume: "high",
  },

  // ─── 12. ESKİ SEVGİLİ ────────────────────────────────────────────────
  {
    id: "ex",
    symbolName: "eski sevgili",
    symbolNameUpper: "ESKİ\nSEVGİLİYİ",
    iconType: "broken-heart",
    meanings: [
      { title: "ÇÖZÜLMEMİŞ", desc: "Kapanmamış bir defteri\nanlatıyor olabilir. Yorumlarda\nbağın hâlâ işlendiği söylenir." },
      { title: "DERS", desc: "Yorumlarda o kişi değil,\nöğrettiği şey öne çıkar.\nDersi alıp ileriye bakmak iyi gelir." },
      { title: "YENİ DÖNGÜ", desc: "Bir veda gibi yorumlanır.\nEski benliğin gitmesi,\nyeniye yer açmak gibi okunur." },
    ],
    questionTitle: "RÜYANDA O",
    questionBody: "sana iyi mi davrandı,\nyoksa kötü mü?",
    questionFooter: "tavrı, yorumu değiştirebilir",
    hashtag: "#eskisevgili",
    searchVolume: "high",
  },

  // ─── 13. KÖPEK ───────────────────────────────────────────────────────
  {
    id: "dog",
    symbolName: "köpek",
    symbolNameUpper: "KÖPEK",
    iconType: "dog",
    meanings: [
      { title: "SADAKAT", desc: "Sadakatle ilişkilendirilir.\nSadık bir dostluğa işaret ediyor\nya da onu arıyor olabilirsin." },
      { title: "KORUMA", desc: "Koruma içgüdüsüyle\nilişkilendirilir. İç sesini\ndinlemek iyi gelebilir." },
      { title: "DOSTLUK", desc: "Gerçek bir dostluk özlemi diye\nyorumlanabilir. Etrafına\nbakmak iyi gelebilir." },
    ],
    questionTitle: "PEKİ SENİN KÖPEĞİN",
    questionBody: "dost canlısı mıydı,\nyoksa saldırgan mı?",
    questionFooter: "tavrı, yorumu değiştirebilir",
    hashtag: "#köpek",
    searchVolume: "high",
  },

  // ─── 14. KEDİ ────────────────────────────────────────────────────────
  {
    id: "cat",
    symbolName: "kedi",
    symbolNameUpper: "KEDİ",
    iconType: "cat",
    meanings: [
      { title: "BAĞIMSIZLIK", desc: "Özgür ruhla ilişkilendirilir.\nKimseye bağımlı olmadan\nayakta durmak gibi okunur." },
      { title: "SEZGİ", desc: "Sezgi ve dişil enerjiyle\nilişkilendirilir. Görünmeyeni\nsezme anlamında yorumlanır." },
      { title: "GİZEM", desc: "Gizemle ilişkilendirilir.\nBir sır ya da gizli bir taraf\nolarak yorumlanabilir." },
    ],
    questionTitle: "PEKİ SENİN KEDİN",
    questionBody: "sana yakın mıydı,\nyoksa uzak mı durdu?",
    questionFooter: "mesafesi, yorumu değiştirebilir",
    hashtag: "#kedi",
    searchVolume: "high",
  },

  // ─── 15. KAN ─────────────────────────────────────────────────────────
  {
    id: "blood",
    symbolName: "kan",
    symbolNameUpper: "KAN",
    iconType: "blood",
    meanings: [
      { title: "YAŞAM ENERJİSİ", desc: "Kan = can derler; yorumlarda\ntutku, canlılık ya da\nkaybedilen enerjiyle bağlanır." },
      { title: "AİLE BAĞI", desc: "Kan bağı; aile konularıyla\nilişkilendirilir. Bir akraba\nya da kök meselesi olabilir." },
      { title: "KAYIP/FEDAKARLIK", desc: "Bir şeyden vazgeçişle\nilişkilendirilir. Verilen emek\nve ödenen bedel gibi okunur." },
    ],
    questionTitle: "RÜYANDAKİ KAN",
    questionBody: "senin miydi,\nyoksa başkasının mı?",
    questionFooter: "kaynağı, yorumu değiştirebilir",
    hashtag: "#kan",
    searchVolume: "high",
  },

  // ─── 16. PARA ────────────────────────────────────────────────────────
  {
    id: "money",
    symbolName: "para",
    symbolNameUpper: "PARA",
    iconType: "money",
    meanings: [
      { title: "ÖZ DEĞER", desc: "Rüyada para, öz değerle\nilişkilendirilir. Kendine biçtiğin\ndeğeri düşünmek iyi gelebilir." },
      { title: "FIRSAT", desc: "Bolluk ve fırsat duygusuyla\nilişkilendirilir. Bu sadece\nsembolik bir yorumdur." },
      { title: "GÜÇ/KONTROL", desc: "Hayatın kontrolüyle ilgili\nbir sembol gibi okunur.\nGüç dengesiyle ilişkilendirilir." },
    ],
    questionTitle: "RÜYANDA PARAYI",
    questionBody: "buldun mu,\nyoksa kaybettin mi?",
    questionFooter: "buluş/kayıp, yorumu etkiler",
    hashtag: "#para",
    searchVolume: "high",
  },

  // ─── 17. DÜĞÜN ───────────────────────────────────────────────────────
  {
    id: "wedding",
    symbolName: "düğün",
    symbolNameUpper: "DÜĞÜN",
    iconType: "wedding",
    meanings: [
      { title: "BİRLEŞME", desc: "İçindeki zıt parçaların\nbirleşmesi diye yorumlanır.\nBir bütünleşme gibi okunur." },
      { title: "YENİ DÖNEM", desc: "Büyük bir geçişle\nilişkilendirilir. Eski biter,\nyeni başlar gibi okunur." },
      { title: "TAAHHÜT", desc: "Bir karara bağlanmayla\nilişkilendirilir. Bir söz,\nbir adanma gibi okunabilir." },
    ],
    questionTitle: "RÜYANDAKİ DÜĞÜN",
    questionBody: "mutlu muydu,\nyoksa huzursuz mu?",
    questionFooter: "havası, yorumu değiştirebilir",
    hashtag: "#düğün",
    searchVolume: "medium",
  },

  // ─── 18. ARABA ───────────────────────────────────────────────────────
  {
    id: "car",
    symbolName: "araba",
    symbolNameUpper: "ARABA",
    iconType: "car",
    meanings: [
      { title: "HAYAT YÖNÜ", desc: "Araba, hayat yolculuğunu\ntemsil eder derler. Nereye gittiğin,\nne kadar kontrolde olduğun." },
      { title: "KONTROL", desc: "Direksiyon kimde? Hayatın\nkontrolünü elinde tutup\ntutmadığını düşündürür." },
      { title: "İLERLEME", desc: "Bir hedefe doğru ilerleme\ndiye yorumlanır. Hız ve yön\nbu yoruma ipucu verir." },
    ],
    questionTitle: "ARABAYI",
    questionBody: "sen mi sürüyordun,\nyoksa başkası mı?",
    questionFooter: "sürücü, yorumu değiştirebilir",
    hashtag: "#araba",
    searchVolume: "medium",
  },

  // ─── 19. EV ──────────────────────────────────────────────────────────
  {
    id: "house",
    symbolName: "ev",
    symbolNameUpper: "EV",
    iconType: "house",
    meanings: [
      { title: "BENLİK", desc: "Ev, benliği temsil eder derler.\nOdalar, benliğin farklı\nyanlarıyla ilişkilendirilir." },
      { title: "GÜVENLİK", desc: "Güvende hissetme ihtiyacıyla\nilişkilendirilir. İç huzur\narayışı gibi okunabilir." },
      { title: "İÇ DÜNYA", desc: "İç dünyaya yolculuk gibi\nyorumlanır. Keşfedilmemiş odalar\nyeni keşifleri simgeler derler." },
    ],
    questionTitle: "RÜYANDAKİ EV",
    questionBody: "tanıdık mıydı,\nyoksa yabancı mı?",
    questionFooter: "tanışıklık, yorumu etkiler",
    hashtag: "#ev",
    searchVolume: "medium",
  },

  // ─── 20. SAÇ ─────────────────────────────────────────────────────────
  {
    id: "hair",
    symbolName: "saç",
    symbolNameUpper: "SAÇ",
    iconType: "hair",
    meanings: [
      { title: "GÜÇ & ÖZGÜVEN", desc: "Saç, güç ve kimlikle\nilişkilendirilir. Özgüven ve\nenerjiyle ilgili okunabilir." },
      { title: "DEĞİŞİM", desc: "Saç kesmek ya da uzamak\ndönüşümle ilişkilendirilir.\nBir değişim gibi okunabilir." },
      { title: "KAYGI", desc: "Saç dökülmesi, yorumlarda\nkontrol ya da güç kaybı\nkorkusuyla bağlanır." },
    ],
    questionTitle: "RÜYANDA SAÇIN",
    questionBody: "uzadı mı,\nyoksa döküldü/kesildi mi?",
    questionFooter: "değişim, yorumu etkiler",
    hashtag: "#saç",
    searchVolume: "medium",
  },

  // ─── 21. KAYBOLMAK ───────────────────────────────────────────────────
  {
    id: "lost",
    symbolName: "kaybolmak",
    symbolNameUpper: "KAYBOLDUĞUNU",
    iconType: "lost",
    meanings: [
      { title: "YÖN KAYBI", desc: "Bir yol ayrımı hissiyle\nilişkilendirilir. Nereye gideceğini\nsorgulamak gibi okunabilir." },
      { title: "BELİRSİZLİK", desc: "Kafa karışıklığıyla\nilişkilendirilir. Netleşene\nkadar acele etmemek iyi gelir." },
      { title: "ARAYIŞ", desc: "Kendini arama diye\nyorumlanabilir. Kaybolmak bazen\nbulmanın ilk adımı sayılır." },
    ],
    questionTitle: "RÜYANDA",
    questionBody: "panikledin mi,\nyoksa sakin miydin?",
    questionFooter: "tepkin, yorumu etkiler",
    hashtag: "#kaybolmak",
    searchVolume: "medium",
  },

  // ─── 22. AĞLAMAK ─────────────────────────────────────────────────────
  {
    id: "crying",
    symbolName: "ağlamak",
    symbolNameUpper: "AĞLADIĞINI",
    iconType: "crying",
    meanings: [
      { title: "ARINMA", desc: "Gözyaşı temizler derler.\nBiriken duyguların boşalması\ngibi okunur." },
      { title: "BASTIRILMIŞ HİS", desc: "Gündüz bastırılan duyguların\ngeceye taşması diye yorumlanır.\nKendine izin vermek iyi gelebilir." },
      { title: "RAHATLAMA", desc: "Rüyada ağlamak, çoğu\nyorumda ferahlama gibi\nokunur; yük hafifliyor hissi." },
    ],
    questionTitle: "RÜYANDA",
    questionBody: "hüzünden mi,\nyoksa mutluluktan mı?",
    questionFooter: "sebebi, yorumu değiştirebilir",
    hashtag: "#ağlamak",
    searchVolume: "medium",
  },
];

// ─── Helper: Bugünün sembolünü deterministik seç ────────────────────────
export function getTodaysSymbol(): DreamSymbol {
  // Tarihe göre rotation — her gün farklı sembol, aynı gün hep aynı
  const today = new Date();
  const dayOfYear = Math.floor(
    (today.getTime() - new Date(today.getFullYear(), 0, 0).getTime()) /
      86400000,
  );
  const index = dayOfYear % DREAM_SYMBOLS.length;
  return DREAM_SYMBOLS[index];
}

// ─── Helper: ID ile sembol getir ─────────────────────────────────────────
export function getSymbolById(id: string): DreamSymbol | undefined {
  return DREAM_SYMBOLS.find((s) => s.id === id);
}
