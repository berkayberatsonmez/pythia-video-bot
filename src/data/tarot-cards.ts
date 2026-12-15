// ═══════════════════════════════════════════════════════════════════════════
// Pythia — Tarot Major Arcana Veritabanı (22 kart)
//
// Format: "Bugün senin kartın: X" → 3 tema → soru → CTA
// Gerçek kart görselleri: public/tarot/00.webp - 21.webp
// ═══════════════════════════════════════════════════════════════════════════

export type TarotCard = {
  id: string;
  cardName: string; // "YILDIZ" (display)
  cardNameSub: string; // "The Star" (alt başlık)
  imageFile: string; // "17.webp"
  energy: string; // Hook'ta kullanılır: "umut & şifa"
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

export const TAROT_CARDS: TarotCard[] = [
  {
    id: "fool",
    cardName: "DELİ",
    cardNameSub: "The Fool",
    imageFile: "00.webp",
    energy: "yeni başlangıç",
    meanings: [
      { title: "YENİ YOL", desc: "Önünde bilinmeyen bir yol var.\nKartta bu, boşluğa atılan\nbir adım gibi yorumlanır." },
      { title: "MASUMİYET", desc: "Geçmişin yükünü bırakmak,\nçocuk gibi merak etmek\niyi gelebilir." },
      { title: "RİSK", desc: "Mantık 'dur', kalp 'git'\ndiyor olabilir. Bugün kalbini\ndinlemek ilginç olabilir." },
    ],
    questionTitle: "BUGÜN SEN",
    questionBody: "atlamaya hazır mısın,\nyoksa hâlâ tereddütte mi?",
    questionFooter: "kart cesareti hatırlatabilir",
    hashtag: "#tarot",
  },
  {
    id: "magician",
    cardName: "BÜYÜCÜ",
    cardNameSub: "The Magician",
    imageFile: "01.webp",
    energy: "yaratma gücü",
    meanings: [
      { title: "GÜÇ SENDE", desc: "Kartta büyücü, elindeki\naraçları kullanmayı simgeler.\nBelki eksik olan, harekete geçmek." },
      { title: "ODAK", desc: "Dağılan enerjini toplamak\niyi gelebilir. Niyet ve irade\nbirleşince netlik artar derler." },
      { title: "YARATIM", desc: "Hayal ettiğin şeye küçük\nadımlar atmak için güzel bir\nan olabilir. Sihir cesarettedir." },
    ],
    questionTitle: "PEKİ SEN",
    questionBody: "gücünü kullanıyor musun,\nyoksa erteliyor musun?",
    questionFooter: "kart 'şimdi' diyor olabilir",
    hashtag: "#tarot",
  },
  {
    id: "high-priestess",
    cardName: "AZİZE",
    cardNameSub: "The High Priestess",
    imageFile: "02.webp",
    energy: "sezgi & gizem",
    meanings: [
      { title: "SEZGİ", desc: "Kart sezgiyle ilişkilendirilir.\nMantığın göremediğini\nsezgilerin fark ediyor olabilir." },
      { title: "GİZLİ BİLGİ", desc: "Görünenin ardında bir şey\nolabilir. Acele etmemek,\nzamana bırakmak iyi gelir." },
      { title: "İÇE DÖNÜŞ", desc: "Cevaplar bazen dışarıda\ndeğil, içeride aranır.\nSessizliğe kulak vermek iyi gelir." },
    ],
    questionTitle: "İÇ SESİN",
    questionBody: "sana ne fısıldıyor,\ndinliyor musun?",
    questionFooter: "kart sezgiyi dinlemeyi hatırlatır",
    hashtag: "#tarot",
  },
  {
    id: "empress",
    cardName: "İMPARATORİÇE",
    cardNameSub: "The Empress",
    imageFile: "03.webp",
    energy: "bereket & bolluk",
    meanings: [
      { title: "BOLLUK", desc: "Kartta bereketi simgeler.\nEmek verilen şeyin meyvesi\nüzerine düşünmek güzel olabilir." },
      { title: "ŞEFKAT", desc: "Kendine şefkatle yaklaşmak\niyi gelebilir. Sevgiyle besle,\nsabırla büyüt derler." },
      { title: "YARATICILIK", desc: "Yaratıcı enerjiyle bağlanır.\nBir fikir, bir proje, bir yenilik\nfilizleniyor olabilir." },
    ],
    questionTitle: "SEN BUGÜN",
    questionBody: "kendine yeterince\nşefkat gösteriyor musun?",
    questionFooter: "kart bolluk fikrini çağrıştırır",
    hashtag: "#tarot",
  },
  {
    id: "emperor",
    cardName: "İMPARATOR",
    cardNameSub: "The Emperor",
    imageFile: "04.webp",
    energy: "düzen & otorite",
    meanings: [
      { title: "KONTROL", desc: "Kart yapı ve düzenle\nilişkilendirilir. Kaosta\nküçük bir düzen kurmak iyi gelir." },
      { title: "DİSİPLİN", desc: "Hayalleri gerçeğe çeviren\nçoğu zaman disiplindir derler.\nBugün söz tutmak iyi gelir." },
      { title: "GÜÇLÜ DURUŞ", desc: "Sınırlarını korumak, hayır\ndemek kartın temasıdır.\nGüç netlikte aranır." },
    ],
    questionTitle: "HAYATININ",
    questionBody: "kontrolü sende mi,\nyoksa savruluyor musun?",
    questionFooter: "kart sağlam durmayı hatırlatır",
    hashtag: "#tarot",
  },
  {
    id: "hierophant",
    cardName: "AZİZ",
    cardNameSub: "The Hierophant",
    imageFile: "05.webp",
    energy: "bilgelik & rehberlik",
    meanings: [
      { title: "REHBERLİK", desc: "Kart öğretmen ve rehberlikle\nilişkilendirilir. Bir yol\ngösterici arıyor olabilirsin." },
      { title: "GELENEK", desc: "Köklere dönmek, eski bilgelik\nve aile değerleri bu kartın\ntemasıdır. Yön gösterebilir." },
      { title: "İNANÇ", desc: "İnanma ihtiyacıyla\nilişkilendirilir. Manevi bir bağ\nkurmak güç verebilir." },
    ],
    questionTitle: "SENİN",
    questionBody: "yol göstericin kim,\nkime güveniyorsun?",
    questionFooter: "kart rehber arayışını anlatır",
    hashtag: "#tarot",
  },
  {
    id: "lovers",
    cardName: "AŞIKLAR",
    cardNameSub: "The Lovers",
    imageFile: "06.webp",
    energy: "aşk & seçim",
    meanings: [
      { title: "AŞK", desc: "Kart bağ kurma isteğiyle\nilişkilendirilir. Yeni bir aşk\nya da derinleşen bir ilişki gibi okunur." },
      { title: "SEÇİM", desc: "Kartta seçim teması öne çıkar.\nİki yol arasında kalbinin\nsesini dinlemek iyi gelebilir." },
      { title: "UYUM", desc: "Zıtlıkların birleşmesi diye\nyorumlanır. Erkek ve dişi\nenerjide denge gibi okunur." },
    ],
    questionTitle: "KALBİN",
    questionBody: "kimi seçiyor,\nneyi istiyor?",
    questionFooter: "kart kalbini dinlemeyi hatırlatır",
    hashtag: "#tarot",
  },
  {
    id: "chariot",
    cardName: "SAVAŞ ARABASI",
    cardNameSub: "The Chariot",
    imageFile: "07.webp",
    energy: "zafer & irade",
    meanings: [
      { title: "ZAFER", desc: "Kart mücadele ve zaferle\nilişkilendirilir. Pes etmemek,\nçizgiye yaklaşmak gibi okunur." },
      { title: "İRADE", desc: "Engeller olsa da irade öne\nçıkar. Zıt güçleri tek\nyöne sürmek kartın temasıdır." },
      { title: "İLERLE", desc: "Kartta durmak değil,\nkararlılıkla ilerlemek\nöne çıkar derler." },
    ],
    questionTitle: "SEN",
    questionBody: "hedefe odaklı mısın,\nyoksa dağıldın mı?",
    questionFooter: "kart azmi hatırlatır",
    hashtag: "#tarot",
  },
  {
    id: "strength",
    cardName: "GÜÇ",
    cardNameSub: "Strength",
    imageFile: "08.webp",
    energy: "cesaret & sabır",
    meanings: [
      { title: "İÇSEL GÜÇ", desc: "Gerçek güç kaba kuvvet değil,\nsabır ve şefkat sayılır.\nİçindeki aslanı sevgiyle yönet." },
      { title: "CESARET", desc: "Korkulan şeyle yüzleşmek\nkartın temasıdır. Küçük bir\nadım atmak yeterli olabilir." },
      { title: "SABIR", desc: "Zorlamak yerine akmak,\nyumuşaklıkla ilerlemek\nkartın mesajı sayılır." },
    ],
    questionTitle: "SENİN",
    questionBody: "en büyük korkun ne,\nyüzleşmeye hazır mısın?",
    questionFooter: "kart iç gücü hatırlatır",
    hashtag: "#tarot",
  },
  {
    id: "hermit",
    cardName: "ERMİŞ",
    cardNameSub: "The Hermit",
    imageFile: "09.webp",
    energy: "içe dönüş & bilgelik",
    meanings: [
      { title: "YALNIZLIK", desc: "Kalabalıktan uzaklaşmak,\nkendinle baş başa kalmak\niyi gelebilir." },
      { title: "ARAYIŞ", desc: "Bir cevap arayışıyla\nilişkilendirilir. Işığı bazen\nkendi içinde bulursun derler." },
      { title: "BİLGELİK", desc: "Yaşananların olgunlaştırması\nkartın temasıdır. Başkalarına\nyol göstermek gibi okunur." },
    ],
    questionTitle: "SEN",
    questionBody: "yalnız kalmaktan mı\nkorkuyorsun, yoksa özlüyor musun?",
    questionFooter: "kart içe dönmeyi anlatır",
    hashtag: "#tarot",
  },
  {
    id: "wheel",
    cardName: "KADER ÇARKI",
    cardNameSub: "Wheel of Fortune",
    imageFile: "10.webp",
    energy: "kader & değişim",
    meanings: [
      { title: "DÖNÜM NOKTASI", desc: "Çark döner, talih değişir\nderler. Kartta bir dönüm\nnoktası hissi öne çıkar." },
      { title: "DÖNGÜ", desc: "Her şeyin bir zamanı var.\nKartta iniş çıkışlar bir\ndöngünün parçası sayılır." },
      { title: "KADER", desc: "Kartta kader teması var.\nYaşananlara anlam aramak\nve akışa güvenmek öne çıkar." },
    ],
    questionTitle: "HAYATIN",
    questionBody: "hangi döngüde,\nçıkışta mı inişte mi?",
    questionFooter: "kart dönüşümü hatırlatır",
    hashtag: "#tarot",
  },
  {
    id: "justice",
    cardName: "ADALET",
    cardNameSub: "Justice",
    imageFile: "11.webp",
    energy: "denge & gerçek",
    meanings: [
      { title: "ADALET", desc: "Ektiğini biçmek; kartın\nklasik teması. Sebep-sonuç\nüzerine düşündürür." },
      { title: "GERÇEK", desc: "Gerçekle yüzleşmek kartın\ntemasıdır. Kendine ve başkalarına\ndürüst olmak iyi gelir." },
      { title: "DENGE", desc: "Dengeyi arama kartıdır.\nMantıkla kalbi eşit tutmak\niyi gelebilir." },
    ],
    questionTitle: "SEN",
    questionBody: "kendine karşı\ndürüst müsün?",
    questionFooter: "kart dengeyi hatırlatır",
    hashtag: "#tarot",
  },
  {
    id: "hanged-man",
    cardName: "ASILAN ADAM",
    cardNameSub: "The Hanged Man",
    imageFile: "12.webp",
    energy: "teslimiyet & bakış açısı",
    meanings: [
      { title: "TESLİMİYET", desc: "Kontrolü bırakmak kartın\ntemasıdır. Bazen akışa teslim\nolmak güç sayılır." },
      { title: "YENİ BAKIŞ", desc: "Olaylara baş aşağı bakmak,\nfarklı açıdan görmek\nyeni fikirler getirebilir." },
      { title: "BEKLEYİŞ", desc: "Kartta bekleyiş öne çıkar.\nSabırla beklemek ve doğru\nanı kollamak iyi gelebilir." },
    ],
    questionTitle: "SEN",
    questionBody: "neyi bırakamıyorsun,\nneye tutunuyorsun?",
    questionFooter: "kart bırakmayı hatırlatır",
    hashtag: "#tarot",
  },
  {
    id: "death",
    cardName: "ÖLÜM",
    cardNameSub: "Death",
    imageFile: "13.webp",
    energy: "dönüşüm & yeniden doğuş",
    meanings: [
      { title: "SON", desc: "Bir dönemin sonu diye\nyorumlanır. Kart gerçek bir ölümü\ndeğil, dönüşümü simgeler derler." },
      { title: "DÖNÜŞÜM", desc: "Eskiyi bırakmak yenilere\nyer açar derler. Kart çoğu\nyorumda korkutucu değil, özgürleştirici." },
      { title: "YENİDEN DOĞUŞ", desc: "Küllerinden doğma teması\nvardır. Yeniden başlamayı\nve umudu çağrıştırır." },
    ],
    questionTitle: "SEN",
    questionBody: "neyi bitirmen gerekiyor\nama korkuyorsun?",
    questionFooter: "kart yeni başlangıcı çağrıştırır",
    hashtag: "#tarot",
  },
  {
    id: "temperance",
    cardName: "DENGE",
    cardNameSub: "Temperance",
    imageFile: "14.webp",
    energy: "uyum & ölçü",
    meanings: [
      { title: "DENGE", desc: "Aşırılıklardan uzaklaşmak,\norta yolu bulmak kartın\ntemasıdır." },
      { title: "SABIR", desc: "Acele etmemek kartın\nmesajıdır. İyi şeyler zamanla\npişer derler." },
      { title: "UYUM", desc: "Zıt güçleri birleştirmek,\nfarklı parçaların ahengi\nkartın temasıdır." },
    ],
    questionTitle: "HAYATINDA",
    questionBody: "denge var mı,\nyoksa bir uç mu baskın?",
    questionFooter: "kart orta yolu hatırlatır",
    hashtag: "#tarot",
  },
  {
    id: "devil",
    cardName: "ŞEYTAN",
    cardNameSub: "The Devil",
    imageFile: "15.webp",
    energy: "bağ & gölge",
    meanings: [
      { title: "BAĞIMLILIK", desc: "Bir şeye ya da birine\nbağımlılık hissiyle bağlanır.\nZincir bazen gevşektir derler." },
      { title: "GÖLGE", desc: "Gölge yanla ilişkilendirilir.\nYüzleşilmeyen taraf, görmezden\ngelindikçe büyür derler." },
      { title: "ÖZGÜRLEŞ", desc: "Kendini sınırlayan şeyi fark\netmek kartın temasıdır.\nFarkındalık ilk adım sayılır." },
    ],
    questionTitle: "SENİ",
    questionBody: "ne zincirliyor,\nbırakmaya hazır mısın?",
    questionFooter: "kart özgürleşmeyi çağrıştırır",
    hashtag: "#tarot",
  },
  {
    id: "tower",
    cardName: "KULE",
    cardNameSub: "The Tower",
    imageFile: "16.webp",
    energy: "ani değişim & uyanış",
    meanings: [
      { title: "YIKILIŞ", desc: "Sağlam sanılan bir şeyin\nyıkılışı diye yorumlanır.\nKartın en dramatik teması." },
      { title: "GERÇEK", desc: "Bir illüzyonun parçalanması\ngibi okunur. Gerçeğin yüzeye\nçıkması kartın teması." },
      { title: "AYDINLANMA", desc: "Şok edici ama bazen\nözgürleştirici sayılır.\nEnkazdan yeni bir şey çıkabilir." },
    ],
    questionTitle: "HAYATINDA",
    questionBody: "neyin yıkılması\naslında kurtuluş olur?",
    questionFooter: "kart yıkımdan doğan yeniliği anlatır",
    hashtag: "#tarot",
  },
  {
    id: "star",
    cardName: "YILDIZ",
    cardNameSub: "The Star",
    imageFile: "17.webp",
    energy: "umut & ilham",
    meanings: [
      { title: "UMUT", desc: "Karanlıktan sonra ışık\nteması vardır. Umutla ve\nhuzur arayışıyla ilişkilendirilir." },
      { title: "TOPARLANMA", desc: "Kartta iyileşme sembolik\nanlamdadır. Kendine zaman\ntanımak iyi gelebilir." },
      { title: "İLHAM", desc: "Hayallere güvenmek kartın\nilham temasıdır. İlhamın\nnereden geldiğini merak et." },
    ],
    questionTitle: "SENİN",
    questionBody: "en büyük umudun ne,\nona hâlâ inanıyor musun?",
    questionFooter: "kart umudu çağrıştırır",
    hashtag: "#tarot",
  },
  {
    id: "moon",
    cardName: "AY",
    cardNameSub: "The Moon",
    imageFile: "18.webp",
    energy: "illüzyon & korku",
    meanings: [
      { title: "İLLÜZYON", desc: "Gördüğün her şey olduğu\ngibi olmayabilir. Korkular\ngözü perdeleyebilir derler." },
      { title: "BİLİNÇALTI", desc: "Rüyalar ve sezgiyle\nilişkilendirilir. Bilinçaltı\nüzerine düşündürür." },
      { title: "BELİRSİZLİK", desc: "Her şey net olmayabilir.\nAcele karar vermemek,\nsis dağılana dek beklemek iyi gelir." },
    ],
    questionTitle: "SENİ",
    questionBody: "hangi korku\ngerçekten engelliyor?",
    questionFooter: "kart belirsizliği anlatır",
    hashtag: "#tarot",
  },
  {
    id: "sun",
    cardName: "GÜNEŞ",
    cardNameSub: "The Sun",
    imageFile: "19.webp",
    energy: "mutluluk & başarı",
    meanings: [
      { title: "MUTLULUK", desc: "Kart neşe ve umutla\nilişkilendirilir. Güneşin\ndoğması gibi okunur." },
      { title: "BAŞARI", desc: "Emeğin karşılığı ve başarı\nteması vardır. Parlamak\nve kendini göstermek gibi okunur." },
      { title: "CANLILIK", desc: "İçindeki çocuğu hatırlamak\nkartın temasıdır. Hayatın\ntadını çıkarmak iyi gelir." },
    ],
    questionTitle: "SENİ",
    questionBody: "bugün ne mutlu eder,\nona izin veriyor musun?",
    questionFooter: "kart neşeyi hatırlatır",
    hashtag: "#tarot",
  },
  {
    id: "judgement",
    cardName: "MAHKEME",
    cardNameSub: "Judgement",
    imageFile: "20.webp",
    energy: "uyanış & yenilenme",
    meanings: [
      { title: "UYANIŞ", desc: "Kartta bir çağrı teması\nvardır. Gerçek yola davet\ngibi yorumlanır." },
      { title: "HESAPLAŞMA", desc: "Geçmişle yüzleşmek,\naffetmek, kapatmak kartın\ntemasıdır." },
      { title: "YENİDEN DOĞUŞ", desc: "Yeniden doğuş teması vardır.\nEski dönemin kapanması,\nyeni bir amaç gibi okunur." },
    ],
    questionTitle: "RUHUN",
    questionBody: "seni neye\nçağırıyor?",
    questionFooter: "kart uyanış fikrini çağrıştırır",
    hashtag: "#tarot",
  },
  {
    id: "world",
    cardName: "DÜNYA",
    cardNameSub: "The World",
    imageFile: "21.webp",
    energy: "tamamlanma & başarı",
    meanings: [
      { title: "TAMAMLANMA", desc: "Bir döngünün tamamlanması\ndiye yorumlanır. Uzun bir\nyolculuğun sonu gibi okunur." },
      { title: "BAŞARI", desc: "Hedefe ulaşma teması vardır.\nEmek verilen şeyin\ngerçeğe dönüşmesi gibi okunur." },
      { title: "BÜTÜNLÜK", desc: "Tamamlanmışlık hissiyle\nilişkilendirilir. Parçaların\nbir araya gelmesi gibi okunur." },
    ],
    questionTitle: "HAYATINDA",
    questionBody: "neyi tamamladın,\nsırada ne var?",
    questionFooter: "kart bir döngünün sonunu anlatır",
    hashtag: "#tarot",
  },
];

// ─── Helpers ─────────────────────────────────────────────────────────────
export function getTodaysTarot(): TarotCard {
  const today = new Date();
  const dayOfYear = Math.floor(
    (today.getTime() - new Date(today.getFullYear(), 0, 0).getTime()) /
      86400000,
  );
  return TAROT_CARDS[dayOfYear % TAROT_CARDS.length];
}

export function getTarotById(id: string): TarotCard | undefined {
  return TAROT_CARDS.find((c) => c.id === id);
}
