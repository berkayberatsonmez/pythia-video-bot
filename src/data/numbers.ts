// ═══════════════════════════════════════════════════════════════════════════
// Pythia — Numeroloji + Melek Sayıları Veritabanı
//
// İki tür:
//   • lifepath → "Yaşam yolu X isen" (numeroloji)
//   • angel    → "X görüyorsan" (melek sayıları — TikTok'ta çok trend)
// ═══════════════════════════════════════════════════════════════════════════

export type NumberKind = "lifepath" | "angel";

export type NumberContent = {
  id: string;
  kind: NumberKind;
  number: string; // "7" veya "111"
  title: string; // "BİLGE" veya "MANİFEST KAPISI"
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

export const NUMBERS: NumberContent[] = [
  // ═══ NUMEROLOJİ — YAŞAM YOLU SAYILARI (1-9) ═══════════════════════════
  {
    id: "lp1",
    kind: "lifepath",
    number: "1",
    title: "LİDER",
    meanings: [
      { title: "ÖNCÜ", desc: "Numerolojide öncülükle\nilişkilendirilir. Kimsenin\ngitmediği yolu açmak gibi okunur." },
      { title: "BAĞIMSIZ", desc: "Kimseye muhtaç olmadan\nayakta durma eğilimi denir.\nÖzgürlük çoğu zaman önemlidir." },
      { title: "GÖLGE", desc: "Bazen inatçı ve baskın\nolabilir derler. Yumuşamak\nbu yolda denge sağlayabilir." },
    ],
    questionTitle: "SEN",
    questionBody: "lider misin,\nyoksa takipçi mi?",
    questionFooter: "1, öncülükle anılır",
    hashtag: "#numeroloji",
  },
  {
    id: "lp2",
    kind: "lifepath",
    number: "2",
    title: "DİPLOMAT",
    meanings: [
      { title: "BARIŞÇIL", desc: "Numerolojide arabulucuyla\nilişkilendirilir. İnsanları\nbirleştirmek bu sayıya atfedilir." },
      { title: "SEZGİSEL", desc: "Empatiyle anılır.\nSöylenmeyeni hissetme\neğilimi denir." },
      { title: "GÖLGE", desc: "Herkesi mutlu etmeye\nçalışırken kendini kaybetmek\ngölge yan sayılır. Sınır iyi gelir." },
    ],
    questionTitle: "SEN",
    questionBody: "hep başkalarını mı\ndüşünüyorsun, kendini mi?",
    questionFooter: "2, diplomasiyle anılır",
    hashtag: "#numeroloji",
  },
  {
    id: "lp3",
    kind: "lifepath",
    number: "3",
    title: "SANATÇI",
    meanings: [
      { title: "YARATICI", desc: "Sanatçı ruhla ilişkilendirilir.\nKendini ifade etmek,\nbu sayıda önemli sayılır." },
      { title: "NEŞELİ", desc: "Girdiği ortamı\naydınlattığı söylenir.\nNeşeyle anılır." },
      { title: "GÖLGE", desc: "Dağınık ve yüzeysel\nolabilir derler. Bir şeye\nodaklanmak iyi gelebilir." },
    ],
    questionTitle: "SEN",
    questionBody: "kendini yeterince\nifade ediyor musun?",
    questionFooter: "3, yaratıcılıkla anılır",
    hashtag: "#numeroloji",
  },
  {
    id: "lp4",
    kind: "lifepath",
    number: "4",
    title: "KURUCU",
    meanings: [
      { title: "GÜVENİLİR", desc: "Güvenilirlikle ilişkilendirilir.\nSözünün eri olmak,\nbu sayının imajıdır." },
      { title: "DİSİPLİNLİ", desc: "Disiplinle anılır.\nHayalleri tuğla tuğla\ngerçeğe çevirmek gibi okunur." },
      { title: "GÖLGE", desc: "Fazla katı ve değişime\nkapalı olabilir derler.\nEsneklik iyi gelebilir." },
    ],
    questionTitle: "SEN",
    questionBody: "çok mu kontrolcüsün,\nyoksa akışta mısın?",
    questionFooter: "4, kurucu ruhla anılır",
    hashtag: "#numeroloji",
  },
  {
    id: "lp5",
    kind: "lifepath",
    number: "5",
    title: "ÖZGÜR RUH",
    meanings: [
      { title: "MACERACI", desc: "Rutin çabuk sıkabilir derler.\nDeğişim, seyahat, yenilik\nbu sayının yakıtı sayılır." },
      { title: "MERAKLI", desc: "Her şeyi denemek\nistemekle anılır. Hayat,\nkeşfedilecek bir oyun gibi." },
      { title: "GÖLGE", desc: "Bağlanmaktan kaçma ve\nyarım bırakma eğilimi denir.\nKararlılık iyi gelebilir." },
    ],
    questionTitle: "SEN",
    questionBody: "özgürlüğünden mi\nkorkuyorsun, bağlanmaktan mı?",
    questionFooter: "5, maceracı ruhla anılır",
    hashtag: "#numeroloji",
  },
  {
    id: "lp6",
    kind: "lifepath",
    number: "6",
    title: "KORUYUCU",
    meanings: [
      { title: "SEVGİ DOLU", desc: "Sevgi dolu ve\nşefkatli olmakla anılır.\nSevdikleri için çaba gösterir derler." },
      { title: "SORUMLU", desc: "Bakım verme ve\nsorumlulukla ilişkilendirilir.\nGüven veren biri imajı vardır." },
      { title: "GÖLGE", desc: "Fazla fedakârlık yorabilir.\nÖnce kendi bardağını\ndoldurmak iyi gelir." },
    ],
    questionTitle: "SEN",
    questionBody: "herkese bakarken\nkendini unutuyor musun?",
    questionFooter: "6, koruyucu ruhla anılır",
    hashtag: "#numeroloji",
  },
  {
    id: "lp7",
    kind: "lifepath",
    number: "7",
    title: "BİLGE",
    meanings: [
      { title: "DERİN", desc: "Yüzeyle yetinmemekle anılır.\nHer şeyin ardındaki gerçeği\naramak bu sayıya atfedilir." },
      { title: "MİSTİK", desc: "Sezgi ve ruhsal tarafla\nilişkilendirilir. Görünmeyeni\ngörme eğilimi denir." },
      { title: "GÖLGE", desc: "Fazla içe kapanık ve\nmesafeli olabilir derler.\nKalbi açmak iyi gelebilir." },
    ],
    questionTitle: "SEN",
    questionBody: "yalnızlığı mı seviyorsun,\nyoksa saklanıyor musun?",
    questionFooter: "7, bilgelikle anılır",
    hashtag: "#numeroloji",
  },
  {
    id: "lp8",
    kind: "lifepath",
    number: "8",
    title: "GÜÇ",
    meanings: [
      { title: "HIRSLI", desc: "Büyük hedeflerle\nilişkilendirilir. Onlara\nulaşma azmi bu sayıyla anılır." },
      { title: "OTORİTE", desc: "Liderlik ve otoriteyle\nanılır. Başarı kavramı bu\nsayıya sıkça atfedilir." },
      { title: "GÖLGE", desc: "Başarıya fazla takılıp\niç dünyayı unutmak\ngölge yan sayılır. Denge iyi gelir." },
    ],
    questionTitle: "SEN",
    questionBody: "başarı için her şeyi mi\nfeda ediyorsun?",
    questionFooter: "8, güçle anılır",
    hashtag: "#numeroloji",
  },
  {
    id: "lp9",
    kind: "lifepath",
    number: "9",
    title: "VİZYONER",
    meanings: [
      { title: "İDEALİST", desc: "İdealizmle anılır.\nDünyayı değiştirme isteği\nve geniş bir kalp atfedilir." },
      { title: "ŞEFKATLİ", desc: "Engin merhametle\nilişkilendirilir. Başkalarının\nacısına duyarlı olmak denir." },
      { title: "GÖLGE", desc: "Geçmişi bırakmakta\nzorlanabilir derler. Kapanmamış\ndefterleri kapatmak iyi gelir." },
    ],
    questionTitle: "SEN",
    questionBody: "geçmişi bırakabildin mi,\nyoksa hâlâ tutuyor mu?",
    questionFooter: "9, vizyonla anılır",
    hashtag: "#numeroloji",
  },

  // ═══ USTA SAYILAR (11, 22, 33) ════════════════════════════════════════
  {
    id: "lp11",
    kind: "lifepath",
    number: "11",
    title: "USTA SEZGİ",
    meanings: [
      { title: "AYDINLANMIŞ", desc: "Usta sayılardan biridir.\nYüksek sezgiyle\nilişkilendirilir." },
      { title: "İLHAM", desc: "İnsanlara ilham\nvermekle anılır.\nIşık gibi biri imajı vardır." },
      { title: "GÖLGE", desc: "Bu yüksek enerji gergin\nhissettirebilir derler.\nNefes almak iyi gelir." },
    ],
    questionTitle: "SEN",
    questionBody: "sezgilerine güveniyor musun,\nyoksa bastırıyor musun?",
    questionFooter: "11, usta sayılardan biridir",
    hashtag: "#numeroloji",
  },
  {
    id: "lp22",
    kind: "lifepath",
    number: "22",
    title: "USTA MİMAR",
    meanings: [
      { title: "BÜYÜK VİZYON", desc: "Büyük vizyonla anılır.\nDevasa hayalleri gerçeğe\nçevirmek bu sayıya atfedilir." },
      { title: "İNŞACI", desc: "Kalıcı eserler bırakmakla\nilişkilendirilir. İnşacı ruh\nimajı güçlüdür." },
      { title: "GÖLGE", desc: "Potansiyelin ağırlığı\nezici hissettirebilir derler.\nAdım adım ilerlemek iyi gelir." },
    ],
    questionTitle: "SEN",
    questionBody: "büyük hayallerinden\nkorkuyor musun?",
    questionFooter: "22, usta sayılardandır",
    hashtag: "#numeroloji",
  },
  {
    id: "lp33",
    kind: "lifepath",
    number: "33",
    title: "USTA ÖĞRETMEN",
    meanings: [
      { title: "ŞİFACI", desc: "Şifacı ruhla anılır.\nŞefkat, bu sayıda\nöne çıkan bir özelliktir." },
      { title: "REHBER", desc: "Rehberlikle ilişkilendirilir.\nBilgelik kalpten gelir\ndenir." },
      { title: "GÖLGE", desc: "Herkesi kurtarma yükünü\nomuzlamak yorabilir derler.\nDestek almak da iyi gelir." },
    ],
    questionTitle: "SEN",
    questionBody: "hep verici misin,\nalmayı biliyor musun?",
    questionFooter: "33, usta sayılardandır",
    hashtag: "#numeroloji",
  },

  // ═══ MELEK SAYILARI (Angel Numbers — çok trend) ══════════════════════
  {
    id: "a111",
    kind: "angel",
    number: "111",
    title: "MANİFEST KAPISI",
    meanings: [
      { title: "DİKKAT", desc: "Melek sayısı yorumlarında\ndüşüncelere dikkat çekmekle\nanılır. Niyetini fark etmek iyi gelir." },
      { title: "YENİ BAŞLANGIÇ", desc: "Yeni bir başlangıç\nfikriyle ilişkilendirilir.\nNiyeti netleştirmek iyi gelir." },
      { title: "HİZALANMA", desc: "Hizalanma hissiyle\nilişkilendirilir. Ruh ile\nhayatın uyumu gibi okunur." },
    ],
    questionTitle: "111 GÖRÜNCE",
    questionBody: "ne düşünüyordun,\nfark ettin mi?",
    questionFooter: "o düşünce bir niyet gibi okunur",
    hashtag: "#melekSayıları",
  },
  {
    id: "a222",
    kind: "angel",
    number: "222",
    title: "DENGE & UYUM",
    meanings: [
      { title: "SABRET", desc: "Sabırla ilişkilendirilir.\nHenüz zamanı olmayabilir;\nbeklemek iyi gelebilir." },
      { title: "UYUM", desc: "İlişkilerde dengeyle\nanılır. Sabırla işlerin\nyerine oturması umulur." },
      { title: "İNAN", desc: "Tohum ekmek ve beklemek\ngibi yorumlanır. Güvenmek\nve sabretmek iyi gelebilir." },
    ],
    questionTitle: "222 GÖRÜNCE",
    questionBody: "neyi bekliyorsun,\nsabredebiliyor musun?",
    questionFooter: "yorumlarda 'güven' öne çıkar",
    hashtag: "#melekSayıları",
  },
  {
    id: "a333",
    kind: "angel",
    number: "333",
    title: "USTALAR YANINDA",
    meanings: [
      { title: "KORUMA", desc: "Yorumlarda destek hissiyle\nanılır. Yalnız olmadığını\nhatırlatan bir sayı sayılır." },
      { title: "İFADE", desc: "Yaratıcılığı ortaya\nkoymakla ilişkilendirilir.\nSes çıkarmak iyi gelebilir." },
      { title: "CESARET", desc: "Cesaretle ilişkilendirilir.\nKüçük bir adım atmak\niyi gelebilir." },
    ],
    questionTitle: "333 GÖRÜNCE",
    questionBody: "hangi cesareti\ngöstermen gerekiyor?",
    questionFooter: "destek hissini anlatır",
    hashtag: "#melekSayıları",
  },
  {
    id: "a444",
    kind: "angel",
    number: "444",
    title: "MELEKLER YANINDA",
    meanings: [
      { title: "GÜVENDESİN", desc: "Koruma hissiyle\nilişkilendirilir. Güvende\nolma duygusu gibi okunur." },
      { title: "DOĞRU YOL", desc: "Doğru yolda olma hissiyle\nanılır. Devam etmek\niyi gelebilir." },
      { title: "TEMEL", desc: "Sağlam temellerle\nilişkilendirilir. Emeğin\nkarşılık bulması umut edilir." },
    ],
    questionTitle: "444 GÖRÜNCE",
    questionBody: "neye güvenmen\ngerekiyor şu an?",
    questionFooter: "koruma hissini anlatır",
    hashtag: "#melekSayıları",
  },
  {
    id: "a555",
    kind: "angel",
    number: "555",
    title: "BÜYÜK DEĞİŞİM",
    meanings: [
      { title: "DÖNÜŞÜM", desc: "Büyük değişimle\nilişkilendirilir. Esnek olmak,\ndirenmemek iyi gelebilir." },
      { title: "ÖZGÜRLÜK", desc: "Eski kalıpları bırakmakla\nanılır. Yeni bir özgürlük\ngibi okunabilir." },
      { title: "AKIŞ", desc: "Değişimden korkmamak\niyi gelebilir. Akışta olmak\nbu sayının temasıdır." },
    ],
    questionTitle: "555 GÖRÜNCE",
    questionBody: "hayatında ne\ndeğişmek üzere?",
    questionFooter: "değişim temasını anlatır",
    hashtag: "#melekSayıları",
  },
  {
    id: "a777",
    kind: "angel",
    number: "777",
    title: "ŞANS & UYANIŞ",
    meanings: [
      { title: "ŞANS", desc: "Şansla ilişkilendirilir.\nEmeğin karşılığını görme\ntemasıyla anılır." },
      { title: "UYANIŞ", desc: "Ruhsal uyanışla anılır.\nDoğru sorular sormak\nbu temanın parçasıdır." },
      { title: "ONAY", desc: "Onay hissiyle\nilişkilendirilir. 'Devam et'\ndiyen bir sayı sayılır." },
    ],
    questionTitle: "777 GÖRÜNCE",
    questionBody: "hangi emeğinin\nkarşılığını bekliyorsun?",
    questionFooter: "şans temasını anlatır",
    hashtag: "#melekSayıları",
  },
  {
    id: "a888",
    kind: "angel",
    number: "888",
    title: "BOLLUK",
    meanings: [
      { title: "BEREKET", desc: "Bolluk temasıyla\nanılır. Bereket fikri\nsık geçer; sembolik bir yorumdur." },
      { title: "ÖDÜL", desc: "Emeğin karşılığıyla\nilişkilendirilir. Çalışmaların\nmeyvesi fikri öne çıkar." },
      { title: "DENGE", desc: "Verilenin geri dönmesi\nfikriyle anılır. Denge\nteması öne çıkar." },
    ],
    questionTitle: "888 GÖRÜNCE",
    questionBody: "hangi bolluğa\nhazırsın?",
    questionFooter: "bolluk temasını anlatır",
    hashtag: "#melekSayıları",
  },
  {
    id: "a999",
    kind: "angel",
    number: "999",
    title: "DÖNGÜ KAPANIŞI",
    meanings: [
      { title: "SON", desc: "Bir dönemin bitişiyle\nilişkilendirilir. Uzun süre\ntaşınan yükü bırakmak gibi okunur." },
      { title: "TAMAMLANMA", desc: "Bir dersin tamamlanması\ngibi yorumlanır. Öğrenilenler\nüzerine düşündürür." },
      { title: "YENİ BAŞLANGIÇ", desc: "Eski bitmeden yeni\nbaşlamaz derler. Bırakmak\nyeniye yer açar." },
    ],
    questionTitle: "999 GÖRÜNCE",
    questionBody: "hangi dönemi\nkapatman gerekiyor?",
    questionFooter: "bir döngünün sonunu anlatır",
    hashtag: "#melekSayıları",
  },
  {
    id: "a1111",
    kind: "angel",
    number: "1111",
    title: "UYANIŞ KAPISI",
    meanings: [
      { title: "PORTAL", desc: "Popüler inanışta 11:11\ndilek saati sayılır.\nEğlenceli bir gelenek." },
      { title: "UYANIŞ", desc: "Ruhsal uyanışla\nilişkilendirilir. Yeni bir\nfarkındalık gibi okunur." },
      { title: "HİZALANMA", desc: "Ruh, zihin ve hayatın\naynı çizgide olması gibi\nokunur; güzel bir fikir." },
    ],
    questionTitle: "11:11 GÖRÜNCE",
    questionBody: "ne diledin,\nne niyet ettin?",
    questionFooter: "dilek temasını anlatır",
    hashtag: "#melekSayıları",
  },
  {
    id: "a000",
    kind: "angel",
    number: "000",
    title: "SONSUZ DÖNGÜ",
    meanings: [
      { title: "YENİ DÖNGÜ", desc: "Yeni bir döngüyle\nilişkilendirilir. Sıfır noktası,\nyeniden başlama hissi verir." },
      { title: "BİRLİK", desc: "Birlik hissiyle anılır.\nEvrenle bağlantı duygusu\ngibi yorumlanır." },
      { title: "SONSUZ POTANSİYEL", desc: "Önünde boş bir tuval\ngibi okunabilir. Ne çizeceğin\nsana kalmış." },
    ],
    questionTitle: "000 GÖRÜNCE",
    questionBody: "neye sıfırdan\nbaşlamak istiyorsun?",
    questionFooter: "temiz bir sayfa temasıdır",
    hashtag: "#melekSayıları",
  },
  {
    id: "a717",
    kind: "angel",
    number: "717",
    title: "RUHSAL ŞANS",
    meanings: [
      { title: "DOĞRU YOL", desc: "Ruhsal yolculukla\nilişkilendirilir. Sezgilere\nkulak vermek iyi gelebilir." },
      { title: "ŞANS", desc: "Olumlu düşünceyle\nilişkilendirilir. Pozitif\nkalmak iyi gelebilir." },
      { title: "BİLGELİK", desc: "Öğrenilenlerin meyvesi\ngibi yorumlanır. Başkalarına\nilham olmak gibi okunur." },
    ],
    questionTitle: "717 GÖRÜNCE",
    questionBody: "hangi sezgine\ngüvenmen gerekiyor?",
    questionFooter: "ruhsal yolculuk temasıdır",
    hashtag: "#melekSayıları",
  },
  {
    id: "a818",
    kind: "angel",
    number: "818",
    title: "BOLLUK & GÜÇ",
    meanings: [
      { title: "BEREKET", desc: "Bolluk temasıyla\nanılır. Sembolik bir\nyorum; bir vaat değil." },
      { title: "GÜÇ", desc: "İç güce sahip çıkmakla\nilişkilendirilir. Kendi gerçeğini\nyaratmak gibi okunur." },
      { title: "DÖNGÜ SONU", desc: "Bir zorluk döneminin\nkapanması diye yorumlanır.\nRahat bir dönem umudu verir." },
    ],
    questionTitle: "818 GÖRÜNCE",
    questionBody: "hangi bolluğa\nhazırsın?",
    questionFooter: "güç ve bolluk teması",
    hashtag: "#melekSayıları",
  },
  {
    id: "a1010",
    kind: "angel",
    number: "1010",
    title: "İLERLE",
    meanings: [
      { title: "HİZALANMA", desc: "Düşünce ve eylemin\naynı yönde olması\nfikriyle ilişkilendirilir." },
      { title: "GELİŞİM", desc: "Gelişimle ilişkilendirilir.\nKonfor alanından çıkmak\niyi gelebilir." },
      { title: "İLERLE", desc: "Tereddüdü bırakmak\niyi gelebilir. 'Devam et'\ndiyen bir sayı sayılır." },
    ],
    questionTitle: "1010 GÖRÜNCE",
    questionBody: "hangi adımı atmaktan\nçekiniyorsun?",
    questionFooter: "ilerleme temasını anlatır",
    hashtag: "#melekSayıları",
  },
  {
    id: "a1212",
    kind: "angel",
    number: "1212",
    title: "RUHSAL BÜYÜME",
    meanings: [
      { title: "DENGE", desc: "Dengeyle ilişkilendirilir.\nKaostan huzura geçiş\nfikri öne çıkar." },
      { title: "BÜYÜME", desc: "Ruhsal büyümeyle\nanılır. Eski benliğin\ngeride kalması gibi okunur." },
      { title: "GÜVEN", desc: "Akışa güvenmekle\nilişkilendirilir. Bırakmak\niyi gelebilir." },
    ],
    questionTitle: "1212 GÖRÜNCE",
    questionBody: "neyin akışına\nbırakman gerekiyor?",
    questionFooter: "ruhsal büyüme teması",
    hashtag: "#melekSayıları",
  },
];

// ─── Helpers ─────────────────────────────────────────────────────────────
export function getNumberById(id: string): NumberContent | undefined {
  return NUMBERS.find((n) => n.id === id);
}

export function getTodaysNumber(): NumberContent {
  const today = new Date();
  const dayOfYear = Math.floor(
    (today.getTime() - new Date(today.getFullYear(), 0, 0).getTime()) /
      86400000,
  );
  return NUMBERS[dayOfYear % NUMBERS.length];
}
