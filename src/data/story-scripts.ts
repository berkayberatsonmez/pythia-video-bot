// ═══════════════════════════════════════════════════════════════════════════
// Pythia — Animasyonlu rüya hikâyeleri (senaryo verisi)
//
// Her senaryo bir StoryScript: kanca (uyanış), kısa diyalog, maskot Pi'nin
// yorumu (dream-symbols.ts'ten anlamlar), ters köşe kapanış ve CTA.
// StoryVideo kompozisyonu senaryoyu prop olarak alır; yeni senaryo yazmak
// için bu tipe uyan bir nesne yeterli (Claude üretip bota verebilir).
//
// Metin kuralı: **kelime** altın renkle vurgulanır. Kesin kehanet vaadi yok.
// ═══════════════════════════════════════════════════════════════════════════

import { DREAM_SYMBOLS, getSymbolById } from "./dream-symbols";

export type Speaker = "insan" | "pi";

export type StoryLine = {
  speaker: Speaker;
  text: string;
  /** saniye; verilmezse metin uzunluğundan hesaplanır */
  sec?: number;
};

export type StoryProp = "tooth" | "snake" | "feather" | "drop" | "coin" | "heart" | "paper" | "star";

export type StoryMeaning = { title: string; desc: string };

export type StoryScript = {
  id: string;
  /** başlık/caption için konu: "Rüyada dişlerin dökülmesi" */
  topic: string;
  /** konuya özel etiketler (topical/metadata) */
  hashtags: string[];
  /**
   * dream-symbols.ts kimliği — yorum sahnesindeki anlamlar oradan gelir.
   * DREAM_SYMBOLS'a yeni sembol EKLENMEZ (rüya pool'u ve geçmiş plan değişirdi);
   * orada olmayan konu için `meanings` verilir ve meaningIndexes [0, 1] olur.
   */
  symbolId: string;
  /** dream-symbols'ta olmayan konular için iki anlam kartı (yoksa symbolId'den) */
  meanings?: [StoryMeaning, StoryMeaning];
  /** uyanış sahnesinde insanın bağırdığı kanca cümlesi */
  hook: string;
  /** uyanışta havada uçuşan küçük nesne */
  prop: StoryProp;
  dialog: StoryLine[];
  /** Pi'nin yorumdan önce söylediği geçiş cümlesi */
  meaningIntro: string;
  /** dream-symbols meanings dizisinden gösterilecek iki indeks */
  meaningIndexes: [number, number];
  punchline: StoryLine[];
  ctaQuestion: string;
};

export const STORY_SCRIPTS: StoryScript[] = [
  {
    id: "dis",
    topic: "Rüyada dişlerin dökülmesi",
    hashtags: ["#rüyadadişdökülmesi", "#diş"],
    symbolId: "tooth",
    hook: "Rüyamda bütün **dişlerim** döküldü!",
    prop: "tooth",
    dialog: [
      { speaker: "pi", text: "Sakin. Önce şunu söyle: **ağrıyor** muydu?" },
      { speaker: "insan", text: "Hayır… ama hepsi avucumdaydı!" },
      { speaker: "pi", text: "Ağrısızsa iş **diş hekiminde** değil, **kafanda**." },
    ],
    meaningIntro: "Diş rüyası genelde ağızla ilgili değildir.",
    meaningIndexes: [0, 2],
    punchline: [
      { speaker: "insan", text: "Yani dişçiyi iptal mi edeyim?" },
      { speaker: "pi", text: "Yok, **randevuna git**. Ben rüya yorumcusuyum, dişçi değil." },
    ],
    ctaQuestion: "Senin en tuhaf rüyan neydi?",
  },
  {
    id: "yilan",
    topic: "Rüyada yılan görmek",
    hashtags: ["#rüyadayılangörmek", "#yılan"],
    symbolId: "snake",
    hook: "Rüyamda yatağımda bir **yılan** vardı!",
    prop: "snake",
    dialog: [
      { speaker: "pi", text: "Seni **ısırdı** mı, yoksa öylece bakıştınız mı?" },
      { speaker: "insan", text: "Bakıştık. Çok uzun bakıştık." },
      { speaker: "pi", text: "Uzun bakışma iyidir. Yılan **değişimin** habercisi." },
    ],
    meaningIntro: "Yılan her rüyada kötü haber değildir.",
    meaningIndexes: [0, 2],
    punchline: [
      { speaker: "insan", text: "O zaman yatağa geri dönebilir miyim?" },
      { speaker: "pi", text: "Dönebilirsin. Ama önce bir **çarşafı silkele**, ne olur ne olmaz." },
    ],
    ctaQuestion: "Sen rüyanda hangi hayvanı gördün?",
  },
  {
    id: "ucmak",
    topic: "Rüyada uçmak",
    hashtags: ["#rüyadauçmak", "#uçmak"],
    symbolId: "flying",
    hook: "Rüyamda şehrin üstünde **uçuyordum**!",
    prop: "feather",
    dialog: [
      { speaker: "pi", text: "Güzel. **Yükseldin** mi, yoksa yere mi çakıldın?" },
      { speaker: "insan", text: "Yükseldim! Sonra alarm çaldı." },
      { speaker: "pi", text: "Alarm her zaman en güzel yerde çalar. **Kural** bu." },
    ],
    meaningIntro: "Uçmak, rüyaların en sevilen kısmı.",
    meaningIndexes: [0, 1],
    punchline: [
      { speaker: "insan", text: "Bu gece devam edebilir miyim?" },
      { speaker: "pi", text: "Deneyebilirsin. Ama **alarmı** ben kurmadım, haberin olsun." },
    ],
    ctaQuestion: "Sen rüyanda en son nereye uçtun?",
  },
  {
    id: "dusmek",
    topic: "Rüyada yüksekten düşmek",
    hashtags: ["#rüyadadüşmek", "#düşmek"],
    symbolId: "falling",
    hook: "Rüyamda uçurumdan **düştüm**, yatakta zıpladım!",
    prop: "star",
    dialog: [
      { speaker: "pi", text: "O zıplamanın bir adı var: **uyku sarsıntısı**. Çok yaygın." },
      { speaker: "insan", text: "Yere çarpmadan uyandım ama!" },
      { speaker: "pi", text: "Herkes öyle uyanır. **Çarpma** kısmını rüyalar sansürler." },
    ],
    meaningIntro: "Düşmek, çoğu zaman bir şeyi bırakamamakla ilgilidir.",
    meaningIndexes: [0, 2],
    punchline: [
      { speaker: "insan", text: "Peki bu gece ne yapayım?" },
      { speaker: "pi", text: "Telefonu bırak, **erken yat**. Uçurum da dinlensin." },
    ],
    ctaQuestion: "Sen de rüyada düşüp zıplayanlardan mısın?",
  },
  {
    id: "kovalanmak",
    topic: "Rüyada kovalanmak",
    hashtags: ["#rüyadakovalanmak", "#kabus"],
    symbolId: "chased",
    meanings: [
      {
        title: "KAÇTIĞIN ŞEY",
        desc: "Ertelediğin bir konuşma,\nbir karar ya da bir duygu\nseni arkandan izliyor.",
      },
      {
        title: "YORGUNLUK",
        desc: "Gün içinde sürekli bir\nyerlere yetişiyorsun.\nBeden dinlenmek istiyor.",
      },
    ],
    hook: "Rüyamda biri beni **kovalıyordu**!",
    prop: "star",
    dialog: [
      { speaker: "pi", text: "Kimdi? **Yüzünü** gördün mü?" },
      { speaker: "insan", text: "Görmedim. Ama koşamıyordum, bacaklarım jöle gibiydi." },
      { speaker: "pi", text: "Rüyada koşmak hep **ağır çekimdir**. Kimse kaçamaz, rahat ol." },
    ],
    meaningIntro: "Kovalanmak, kaçtığın bir şeyin peşini bırakmadığını söyler.",
    meaningIndexes: [0, 1],
    punchline: [
      { speaker: "insan", text: "Yani durup yüzüne mi bakayım?" },
      { speaker: "pi", text: "Bir dahakine dene. Belki sadece **selam** verecekti." },
    ],
    ctaQuestion: "Seni rüyanda en son kim kovaladı?",
  },
  {
    id: "sinav",
    topic: "Rüyada sınava geç kalmak",
    hashtags: ["#rüyadasınav", "#sınav"],
    symbolId: "exam",
    meanings: [
      {
        title: "HAZIR HİSSETMEMEK",
        desc: "Önünde bir sınav var:\nbelki iş, belki ilişki.\nYeterli miyim diye soruyorsun.",
      },
      {
        title: "ESKİ BASKI",
        desc: "Okul bitse de baskı\nhissi kalır. Bilinçaltın\nstresi tanıdık sahneye taşır.",
      },
    ],
    hook: "Rüyamda **sınava** geç kaldım, kalemim de yoktu!",
    prop: "paper",
    dialog: [
      { speaker: "pi", text: "Okulu bitireli kaç yıl oldu?" },
      { speaker: "insan", text: "Yedi yıl!" },
      { speaker: "pi", text: "Bilinçaltının **yoklama** listesi biraz geriden geliyor." },
    ],
    meaningIntro: "Sınav rüyası, gerçek bir sınavdan çok bir kaygıyı anlatır.",
    meaningIndexes: [0, 1],
    punchline: [
      { speaker: "insan", text: "Peki geçtim mi?" },
      { speaker: "pi", text: "Rüyada notlar açıklanmaz. Ama **kalemi** yanına koy, belli olmaz." },
    ],
    ctaQuestion: "Senin hâlâ gördüğün okul rüyası hangisi?",
  },
  {
    id: "eski-sevgili",
    topic: "Rüyada eski sevgiliyi görmek",
    hashtags: ["#rüyadaeskisevgili", "#eskisevgili"],
    symbolId: "ex",
    hook: "Rüyamda **eski sevgilimi** gördüm!",
    prop: "heart",
    dialog: [
      { speaker: "pi", text: "Ne yapıyordu?" },
      { speaker: "insan", text: "Hiçbir şey olmamış gibi bana çay koyuyordu." },
      { speaker: "pi", text: "Rüyalar böyledir, **bağlamı** atlar. Çayı içtin mi?" },
    ],
    meaningIntro: "Eski sevgili rüyası, çoğu zaman o kişiyle ilgili değildir.",
    meaningIndexes: [1, 2],
    punchline: [
      { speaker: "insan", text: "Yani ona yazmayayım mı?" },
      { speaker: "pi", text: "Rüyanın dediği şu: **kendine** yaz. Ona değil." },
    ],
    ctaQuestion: "Sen de eski sevgilini rüyanda gördün mü?",
  },
  {
    id: "olmus-yakin",
    topic: "Rüyada ölmüş bir yakını görmek",
    hashtags: ["#rüyadaölmüşgörmek", "#özlem"],
    symbolId: "dead",
    // dream-symbols "dead" kendi ölümünü/sembolik ölümü anlatıyor; yas için uygun
    // değil → şefkatli, konuya özel kartlar.
    meanings: [
      {
        title: "ÖZLEM",
        desc: "Onu düşündüğün, aklına\ngeldiği günlerde rüyada\ngörmek çok doğaldır.",
      },
      {
        title: "TESELLİ",
        desc: "Huzurlu bir karşılaşma\nçoğu zaman içindeki\nyasın yumuşadığını gösterir.",
      },
    ],
    hook: "Rüyamda **babaannemi** gördüm. Gülümsüyordu.",
    prop: "star",
    dialog: [
      { speaker: "pi", text: "Ne güzel. Sana bir şey **söyledi** mi?" },
      { speaker: "insan", text: "Sadece elimi tuttu. Uyanınca ağladım." },
      { speaker: "pi", text: "Bu çok doğal. **Özlem** bazen rüyada kendine yer bulur." },
    ],
    meaningIntro: "Kaybettiğin birini görmek, çoğu zaman bir veda ya da teselli gibidir.",
    meaningIndexes: [0, 1],
    punchline: [
      { speaker: "insan", text: "Bir anlamı var mı sence?" },
      { speaker: "pi", text: "En azından şu: onu hâlâ **sevgiyle** hatırlıyorsun." },
    ],
    ctaQuestion: "Rüyanda en çok kimi görmek istersin?",
  },
  {
    id: "hamile",
    topic: "Rüyada hamile olmak",
    hashtags: ["#rüyadahamilelik", "#hamile"],
    symbolId: "pregnant",
    meanings: [
      {
        title: "BÜYÜYEN FİKİR",
        desc: "İçinde olgunlaşan bir plan,\nbir proje ya da yeni bir\nyön var. Zamanı yaklaşıyor.",
      },
      {
        title: "SABIR",
        desc: "Bir şey için bekliyorsun.\nAcele etme; bazı şeyler\nkendi vaktinde doğar.",
      },
    ],
    hook: "Rüyamda **hamileydim**! Ama hiç beklemiyordum!",
    prop: "star",
    dialog: [
      { speaker: "pi", text: "Rüyada nasıl **hissettin**? Mutlu mu, şaşkın mı?" },
      { speaker: "insan", text: "İkisi birden. Bir de çok acıkmıştım." },
      { speaker: "pi", text: "Açlık kısmı rüyayla değil, **akşam yemeğiyle** ilgili olabilir." },
    ],
    meaningIntro: "Hamilelik rüyası, çoğu zaman içinde büyüyen bir şeyi anlatır.",
    meaningIndexes: [0, 1],
    punchline: [
      { speaker: "insan", text: "Yani yakında bir şey mi doğacak?" },
      { speaker: "pi", text: "Belki bir **fikir**. Şimdilik bir not al, sonra konuşuruz." },
    ],
    ctaQuestion: "Rüyanda sana en çok ne sürpriz oldu?",
  },
  {
    id: "deniz",
    topic: "Rüyada deniz ve su görmek",
    hashtags: ["#rüyadadeniz", "#su"],
    symbolId: "water",
    hook: "Rüyamda **dev bir dalga** bana doğru geliyordu!",
    prop: "drop",
    dialog: [
      { speaker: "pi", text: "Su **berrak** mıydı, bulanık mı?" },
      { speaker: "insan", text: "Masmaviydi. Ama çok büyüktü!" },
      { speaker: "pi", text: "Berrak su iyidir. **Büyüklük** ise duygularının boyutu." },
    ],
    meaningIntro: "Su, rüyalarda neredeyse hep duyguları anlatır.",
    meaningIndexes: [0, 1],
    punchline: [
      { speaker: "insan", text: "Peki boğuldum mu?" },
      { speaker: "pi", text: "Hayır, **uyandın**. Rüyaların en iyi can simidi bu." },
    ],
    ctaQuestion: "Senin rüyandaki su nasıldı?",
  },
  {
    id: "bebek",
    topic: "Rüyada bebek görmek",
    hashtags: ["#rüyadabebekgörmek", "#bebek"],
    symbolId: "baby",
    hook: "Rüyamda kucağımda bir **bebek** vardı!",
    prop: "star",
    dialog: [
      { speaker: "pi", text: "Ağlıyor muydu, gülüyor muydu?" },
      { speaker: "insan", text: "Gülüyordu. Ama kimin bebeği bilmiyorum!" },
      { speaker: "pi", text: "Rüyada bebek çoğu zaman **yeni bir başlangıç** demek." },
    ],
    meaningIntro: "Bebek, hayatında filizlenen bir şeyin sembolüdür.",
    meaningIndexes: [0, 2],
    punchline: [
      { speaker: "insan", text: "Yani bebeğe bakmam mı gerekiyor?" },
      { speaker: "pi", text: "Bir **plana** bakman gerekiyor. Mama istemez, emek ister." },
    ],
    ctaQuestion: "Senin hayatında şu an yeni başlayan ne var?",
  },
  {
    id: "para",
    topic: "Rüyada para bulmak",
    hashtags: ["#rüyadaparabulmak", "#para"],
    symbolId: "money",
    hook: "Rüyamda yerde **para** buldum!",
    prop: "coin",
    dialog: [
      { speaker: "pi", text: "Ne kadar? **Bozuk** mu, kâğıt mı?" },
      { speaker: "insan", text: "Bir tomar kâğıt para! Sonra uyandım." },
      { speaker: "pi", text: "Rüyalar hep en **kritik** anda biter. Sistem böyle." },
    ],
    meaningIntro: "Para rüyası, çoğu zaman kendine verdiğin değerle ilgilidir.",
    meaningIndexes: [0, 1],
    punchline: [
      { speaker: "insan", text: "Bugün loto oynayayım mı?" },
      { speaker: "pi", text: "Ben söz veremem. Ama **fırsatlara** gözünü açık tut." },
    ],
    ctaQuestion: "Rüyanda bulduğun en tuhaf şey neydi?",
  },
];

/** Yorum kartlarının kaynağı: senaryodaki `meanings` ya da dream-symbols. */
export function storyMeanings(script: StoryScript): StoryMeaning[] {
  if (script.meanings) return script.meanings;
  return (getSymbolById(script.symbolId) ?? DREAM_SYMBOLS[0]).meanings;
}

export function getStoryById(id: string): StoryScript | undefined {
  return STORY_SCRIPTS.find((s) => s.id === id);
}

/** Metin uzunluğundan okuma süresi (saniye): taban 1,3 + kelime başı 0,3. */
export function lineSeconds(line: StoryLine): number {
  if (line.sec) return line.sec;
  const words = line.text.replace(/\*\*/g, "").split(/\s+/).length;
  return Math.max(2.0, Math.min(3.8, 1.3 + words * 0.3));
}
