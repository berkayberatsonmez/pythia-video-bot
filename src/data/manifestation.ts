// ═══════════════════════════════════════════════════════════════════════════
// Pythia — Manifesto Veritabanı
//
// App özelliğiyle birebir: "Niyetini yaz → Pythia güçlü bir manifestoya
// dönüştürür → her gün OKUYARAK gerçeğe çağır."
//
// Bu videolar okunacak/söylenecek temalı manifestolardır (teknik değil).
// Format: "HER SABAH BUNU OKU" → satır satır beliren manifesto → CTA
// ═══════════════════════════════════════════════════════════════════════════

export type Manifesto = {
  id: string;
  theme: string; // "ÖZGÜVEN"
  themeSub: string; // "kendine inan"
  prompt: string; // Hook üst yazısı: "HER SABAH BUNU OKU" vb.
  lines: string[]; // Okunacak güçlü olumlama satırları (4)
  hashtag: string;
};

export const MANIFESTATIONS: Manifesto[] = [
  {
    id: "confidence",
    theme: "ÖZGÜVEN",
    themeSub: "kendine inan",
    prompt: "HER SABAH BUNU OKU",
    lines: [
      "Ben yeterliyim.",
      "Olduğum gibi değerliyim.",
      "Kendime güveniyorum.",
      "Hak ettiğim hayatı yaşıyorum.",
    ],
    hashtag: "#manifesto",
  },
  {
    id: "abundance",
    theme: "BOLLUK",
    themeSub: "bereketi çağır",
    prompt: "BU MANİFESTOYU SÖYLE",
    lines: [
      "Bolluk benim doğal halim.",
      "Bolluğa kapımı açıyorum.",
      "Fırsatları fark etmeye açığım.",
      "Refaha sonuna kadar açığım.",
    ],
    hashtag: "#manifesto",
  },
  {
    id: "love",
    theme: "AŞK",
    themeSub: "sevgiye açıl",
    prompt: "BUNU YÜKSEK SESLE OKU",
    lines: [
      "Sevgiye layığım.",
      "Kalbim doğru kişiye açık.",
      "Sevgiyi hem verir hem alırım.",
      "Aşka açık bir kalple bakıyorum.",
    ],
    hashtag: "#manifesto",
  },
  {
    id: "peace",
    theme: "HUZUR",
    themeSub: "içine dön",
    prompt: "BU GECE BUNU OKU",
    lines: [
      "İçimde derin bir huzur var.",
      "Acele etmeden ilerliyorum.",
      "Kontrol edemediğimi bırakıyorum.",
      "Bu an bana yeter.",
    ],
    hashtag: "#manifesto",
  },
  {
    id: "success",
    theme: "BAŞARI",
    themeSub: "hedefine yürü",
    prompt: "HER SABAH KENDİNE SÖYLE",
    lines: [
      "Hedeflerime adım adım yürüyorum.",
      "Her gün biraz daha güçleniyorum.",
      "Engellerle başa çıkmayı öğreniyorum.",
      "Emeğimin karşılığını görmeyi hak ediyorum.",
    ],
    hashtag: "#manifesto",
  },
  {
    id: "healing",
    theme: "ŞİFA",
    themeSub: "kendinle barış",
    prompt: "BU MANİFESTOYU TEKRARLA",
    lines: [
      "Kendime iyi gelen şeyleri seçiyorum.",
      "Her nefeste biraz yavaşlıyorum.",
      "Geçmişin yükünü bırakıyorum.",
      "Kendimle barışığım.",
    ],
    hashtag: "#manifesto",
  },
  {
    id: "selflove",
    theme: "ÖZ-SEVGİ",
    themeSub: "kendini sev",
    prompt: "AYNAYA BAKIP OKU",
    lines: [
      "Kendimi koşulsuz seviyorum.",
      "Kusurlarımla bir bütünüm.",
      "Kendime nazik davranıyorum.",
      "Ben kendi evimim.",
    ],
    hashtag: "#manifesto",
  },
  {
    id: "release-fear",
    theme: "KORKUYU BIRAK",
    themeSub: "cesareti seç",
    prompt: "ZOR ANINDA BUNU OKU",
    lines: [
      "Korkularımı serbest bırakıyorum.",
      "Cesaret zaten içimde.",
      "Bilinmeyene güveniyorum.",
      "Korkuyu değil, sevgiyi seçiyorum.",
    ],
    hashtag: "#manifesto",
  },
  {
    id: "morning",
    theme: "SABAH NİYETİ",
    themeSub: "güne güçlü başla",
    prompt: "UYANINCA İLK BUNU OKU",
    lines: [
      "Bugünü güzel yaşamayı seçiyorum.",
      "Enerjim yüksek, niyetim net.",
      "Bugün küçük iyiliklere dikkat ediyorum.",
      "Güne hazırım.",
    ],
    hashtag: "#manifesto",
  },
  {
    id: "gratitude",
    theme: "ŞÜKÜR",
    themeSub: "minnetle uyu",
    prompt: "UYUMADAN ÖNCE OKU",
    lines: [
      "Bugün için minnettarım.",
      "Yaşadıklarım beni büyüttü.",
      "Huzurla uykuya dalıyorum.",
      "Yarına umutla bakıyorum.",
    ],
    hashtag: "#manifesto",
  },
  {
    id: "protection",
    theme: "KORUNMA",
    themeSub: "güvende hisset",
    prompt: "ZOR GÜNDE BUNU OKU",
    lines: [
      "Kendimi güvende hissetmeyi seçiyorum.",
      "İyi gelmeyen şeylere mesafe koyuyorum.",
      "Etrafımı ışık sarıyor.",
      "Huzurumu korumayı seçiyorum.",
    ],
    hashtag: "#manifesto",
  },
  {
    id: "newbeginning",
    theme: "YENİ BAŞLANGIÇ",
    themeSub: "sayfayı çevir",
    prompt: "YENİ BİR DÖNEMDE OKU",
    lines: [
      "Geçmişi geride bırakıyorum.",
      "Yeni bir sayfa açılıyor.",
      "Her gün taze bir başlangıç.",
      "En güzelini hayal etmeye devam ediyorum.",
    ],
    hashtag: "#manifesto",
  },
  {
    id: "courage",
    theme: "CESARET",
    themeSub: "korkunu yen",
    prompt: "KARAR ÖNCESİ OKU",
    lines: [
      "Korkularımı yanıma alıp ilerliyorum.",
      "Cesaret zaten içimde.",
      "Risk almaya hazırım.",
      "Adımı atıyorum, ilerliyorum.",
    ],
    hashtag: "#manifesto",
  },
  {
    id: "attraction",
    theme: "ÇEKİM",
    themeSub: "istediğini çek",
    prompt: "HER SABAH SÖYLE",
    lines: [
      "İstediklerime doğru adım atıyorum.",
      "Niyetimi netleştiriyorum.",
      "Fırsatlara gözümü açık tutuyorum.",
      "İstemeye cesaretim var.",
    ],
    hashtag: "#manifesto",
  },
  {
    id: "forgiveness",
    theme: "AFFETME",
    themeSub: "yükünü bırak",
    prompt: "İÇİN AĞIRSA OKU",
    lines: [
      "Kendimi affediyorum.",
      "Geçmişin yükünü bırakıyorum.",
      "Kin tutmak beni yorabilir.",
      "Hafiflemeyi seçiyorum.",
    ],
    hashtag: "#manifesto",
  },
];

// ─── Helpers ─────────────────────────────────────────────────────────────
export function getManifestById(id: string): Manifesto | undefined {
  return MANIFESTATIONS.find((m) => m.id === id);
}

export function getTodaysManifest(): Manifesto {
  const today = new Date();
  const dayOfYear = Math.floor(
    (today.getTime() - new Date(today.getFullYear(), 0, 0).getTime()) /
      86400000,
  );
  return MANIFESTATIONS[dayOfYear % MANIFESTATIONS.length];
}
