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
import { nameNumber } from "./name-number";
import { NUMBERS } from "./numbers";

export type Speaker = "insan" | "pi";

/** Pi'nin yüz ifadeleri */
export type PiEmotion = "mutlu" | "saskin" | "dusunceli" | "gulen";
/** İnsan karakterin yüz ifadeleri */
export type HumanEmotion = "korkmus" | "saskin" | "rahat";
export type Emotion = PiEmotion | HumanEmotion;

/** Rüyanın geçtiği sahne (kancadaki rüya anı bu arka planda başlar) */
export type StoryScene = "yatak-odasi" | "okul" | "deniz" | "sokak" | "gokyuzu";
export const STORY_SCENES: StoryScene[] = ["yatak-odasi", "okul", "deniz", "sokak", "gokyuzu"];

export const PI_EMOTIONS: PiEmotion[] = ["mutlu", "saskin", "dusunceli", "gulen"];
export const HUMAN_EMOTIONS: HumanEmotion[] = ["korkmus", "saskin", "rahat"];

/** Konuşanın ifadesi tipte bağlı: Pi yalnız PiEmotion, insan yalnız HumanEmotion alır. */
export type StoryLine = (
  | { speaker: "pi"; emotion: PiEmotion }
  | { speaker: "insan"; emotion: HumanEmotion }
) & {
  text: string;
  /** saniye; verilmezse metin uzunluğundan hesaplanır */
  sec?: number;
};

export type StoryProp = "tooth" | "snake" | "feather" | "drop" | "coin" | "heart" | "paper" | "star" | "card" | "moon";

/**
 * Hikâyenin Pythia konusu. "ruya" dışındakiler rüya değil, gece yaşanan bir an:
 * açılış etiketi, CTA satırı ve caption/etiketler buna göre değişir.
 */
export type StoryKind = "ruya" | "tarot" | "burc" | "numeroloji" | "gok" | "manifest";

export type StoryMeaning = { title: string; desc: string };

export type StoryScript = {
  id: string;
  /** konu türü (verilmezse "ruya") */
  kind?: StoryKind;
  /** açılış anının etiketi (verilmezse "☾ RÜYA") */
  label?: string;
  /** CTA'daki uygulama satırı (verilmezse "Rüyanı Pythia'ya anlat.") */
  appLine?: string;
  /** rüyanın / anın geçtiği sahne */
  scene: StoryScene;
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
  /** uyanış anındaki ifade */
  hookEmotion: HumanEmotion;
  dialog: StoryLine[];
  /** Pi'nin yorumdan önce söylediği geçiş cümlesi */
  meaningIntro: string;
  /** dream-symbols meanings dizisinden gösterilecek iki indeks */
  meaningIndexes: [number, number];
  punchline: StoryLine[];
  ctaQuestion: string;
};

/**
 * Numeroloji hikâyesi: Pi ismin sayısını name-number.ts'in hesabıyla (uygulamayla
 * aynı harf eşlemesi) adım adım söyler; anlamlar numbers.ts'in yaşam yolu sayısından.
 */
function numerologyStory(id: string, name: string): StoryScript {
  const nn = nameNumber(name);
  const lp = NUMBERS.find((n) => n.kind === "lifepath" && n.number === String(nn.result)) ?? NUMBERS[0];
  const letters = nn.letters.map((l, i) => `${l} ${nn.values[i]}`).join(", ");
  // "Toplam 23. 2 artı 3: 5." — birden çok indirgeme adımı da sırayla söylenir
  const reduce = [`Toplam ${nn.total}.`];
  for (let i = 1; i < nn.steps.length; i++) {
    const digits = String(nn.steps[i - 1]).split("").join(" artı ");
    reduce.push(i === nn.steps.length - 1 ? `${digits}:` : `${digits}, ${nn.steps[i]}.`);
  }
  return {
    id,
    kind: "numeroloji",
    label: "☾ GECE YARISI · NUMEROLOJİ",
    appLine: "Adının sayısını Pythia'da hesapla.",
    scene: "okul",
    topic: `${name} isminin sayısı`,
    hashtags: ["#numeroloji", "#isimanlamı"],
    symbolId: id,
    meanings: [lp.meanings[0], lp.meanings[1]],
    hook: "Adımın bir **sayısı** varmış, hiç bilmiyordum!",
    prop: "star",
    hookEmotion: "saskin",
    dialog: [
      { speaker: "pi", text: "Evet, her harfin bir sayısı var. **Adın** ne?", emotion: "mutlu" },
      { speaker: "insan", text: `${name}. Hesaplar mısın?`, emotion: "saskin" },
      {
        speaker: "pi",
        text: nn.steps.length > 1 ? `${letters}… ${reduce.join(" ")} **${nn.result}**.` : `${letters}… Toplam **${nn.result}**.`,
        emotion: "dusunceli",
      },
    ],
    meaningIntro: `${nn.result}, numerolojide **${lp.title.toLocaleLowerCase("tr-TR")}** sayısı olarak bilinir.`,
    meaningIndexes: [0, 1],
    punchline: [
      { speaker: "insan", text: "Bu beni gerçekten anlatıyor mu?", emotion: "saskin" },
      { speaker: "pi", text: "Sayı bir **ayna**, kader değil. Gerisini sen bilirsin.", emotion: "gulen" },
    ],
    ctaQuestion: "Senin adının sayısı kaç çıktı?",
  };
}

export const STORY_SCRIPTS: StoryScript[] = [
  {
    id: "dis",
    scene: "sokak",
    topic: "Rüyada dişlerin dökülmesi",
    hashtags: ["#rüyadadişdökülmesi", "#diş"],
    symbolId: "tooth",
    hook: "Rüyamda bütün **dişlerim** döküldü!",
    prop: "tooth",
    hookEmotion: "korkmus",
    dialog: [
      { speaker: "pi", text: "Sakin. Önce şunu söyle: **ağrıyor** muydu?", emotion: "dusunceli" },
      { speaker: "insan", text: "Hayır… ama hepsi avucumdaydı!", emotion: "saskin" },
      { speaker: "pi", text: "Ağrısızsa iş belki **diş hekiminde** değil, **kafandadır**.", emotion: "mutlu" },
    ],
    meaningIntro: "Diş rüyası genelde ağızla ilgili değildir.",
    meaningIndexes: [0, 2],
    punchline: [
      { speaker: "insan", text: "Yani dişçiyi iptal mi edeyim?", emotion: "saskin" },
      { speaker: "pi", text: "Yok, **randevuna git**. Ben rüya yorumcusuyum, dişçi değil.", emotion: "gulen" },
    ],
    ctaQuestion: "Senin en tuhaf rüyan neydi?",
  },
  {
    id: "yilan",
    scene: "yatak-odasi",
    topic: "Rüyada yılan görmek",
    hashtags: ["#rüyadayılangörmek", "#yılan"],
    symbolId: "snake",
    hook: "Rüyamda yatağımda bir **yılan** vardı!",
    prop: "snake",
    hookEmotion: "korkmus",
    dialog: [
      { speaker: "pi", text: "Seni **ısırdı** mı, yoksa öylece bakıştınız mı?", emotion: "saskin" },
      { speaker: "insan", text: "Bakıştık. Çok uzun bakıştık.", emotion: "korkmus" },
      { speaker: "pi", text: "Uzun bakışma güzel sayılır. Yılan genelde **değişimle** anılır.", emotion: "mutlu" },
    ],
    meaningIntro: "Yılan her rüyada kötü haber değildir.",
    meaningIndexes: [0, 2],
    punchline: [
      { speaker: "insan", text: "O zaman yatağa geri dönebilir miyim?", emotion: "rahat" },
      { speaker: "pi", text: "Dönebilirsin. Ama önce bir **çarşafı silkele**, ne olur ne olmaz.", emotion: "gulen" },
    ],
    ctaQuestion: "Sen rüyanda hangi hayvanı gördün?",
  },
  {
    id: "ucmak",
    scene: "gokyuzu",
    topic: "Rüyada uçmak",
    hashtags: ["#rüyadauçmak", "#uçmak"],
    symbolId: "flying",
    hook: "Rüyamda şehrin üstünde **uçuyordum**!",
    prop: "feather",
    hookEmotion: "saskin",
    dialog: [
      { speaker: "pi", text: "Güzel. **Yükseldin** mi, yoksa yere mi çakıldın?", emotion: "mutlu" },
      { speaker: "insan", text: "Yükseldim! Sonra alarm çaldı.", emotion: "saskin" },
      { speaker: "pi", text: "Alarm genelde en güzel yerde çalar. **Kural** bu.", emotion: "gulen" },
    ],
    meaningIntro: "Uçmak, rüyaların en sevilen kısmı.",
    meaningIndexes: [0, 1],
    punchline: [
      { speaker: "insan", text: "Bu gece devam edebilir miyim?", emotion: "rahat" },
      { speaker: "pi", text: "Deneyebilirsin. Ama **alarmı** ben kurmadım, haberin olsun.", emotion: "gulen" },
    ],
    ctaQuestion: "Sen rüyanda en son nereye uçtun?",
  },
  {
    id: "dusmek",
    scene: "gokyuzu",
    topic: "Rüyada yüksekten düşmek",
    hashtags: ["#rüyadadüşmek", "#düşmek"],
    symbolId: "falling",
    hook: "Rüyamda uçurumdan **düştüm**, yatakta zıpladım!",
    prop: "star",
    hookEmotion: "korkmus",
    dialog: [
      { speaker: "pi", text: "O zıplamanın bir adı var: **uyku sarsıntısı**. Çok yaygın.", emotion: "dusunceli" },
      { speaker: "insan", text: "Yere çarpmadan uyandım ama!", emotion: "saskin" },
      { speaker: "pi", text: "Çoğu kişi öyle uyanır. **Çarpma** kısmını rüyalar sansürler.", emotion: "mutlu" },
    ],
    meaningIntro: "Düşmek, çoğu zaman bir şeyi bırakamamakla ilgilidir.",
    meaningIndexes: [0, 2],
    punchline: [
      { speaker: "insan", text: "Peki bu gece ne yapayım?", emotion: "rahat" },
      { speaker: "pi", text: "Telefonu bırak, **erken yat**. Uçurum da dinlensin.", emotion: "gulen" },
    ],
    ctaQuestion: "Sen de rüyada düşüp zıplayanlardan mısın?",
  },
  {
    id: "kovalanmak",
    scene: "sokak",
    topic: "Rüyada kovalanmak",
    hashtags: ["#rüyadakovalanmak", "#kabus"],
    symbolId: "chased",
    meanings: [
      {
        title: "KAÇTIĞIN ŞEY",
        desc: "Ertelenen bir konuşma,\nbir karar ya da bir duygu\narkandan geliyor olabilir.",
      },
      {
        title: "YORGUNLUK",
        desc: "Gün içinde sürekli bir\nyerlere yetişiyor olabilirsin.\nBeden dinlenmek istiyor olabilir.",
      },
    ],
    hook: "Rüyamda biri beni **kovalıyordu**!",
    prop: "star",
    hookEmotion: "korkmus",
    dialog: [
      { speaker: "pi", text: "Kimdi? **Yüzünü** gördün mü?", emotion: "saskin" },
      { speaker: "insan", text: "Görmedim. Ama koşamıyordum, bacaklarım jöle gibiydi.", emotion: "korkmus" },
      { speaker: "pi", text: "Rüyada koşmak çoğu zaman **ağır çekimdir**. Rahat ol, yaygındır.", emotion: "mutlu" },
    ],
    meaningIntro: "Kovalanmak, kaçılan bir şeyin peşi bırakmadığı gibi yorumlanır.",
    meaningIndexes: [0, 1],
    punchline: [
      { speaker: "insan", text: "Yani durup yüzüne mi bakayım?", emotion: "saskin" },
      { speaker: "pi", text: "Bir dahakine dene. Belki sadece **selam** verecekti.", emotion: "gulen" },
    ],
    ctaQuestion: "Seni rüyanda en son kim kovaladı?",
  },
  {
    id: "sinav",
    scene: "okul",
    topic: "Rüyada sınava geç kalmak",
    hashtags: ["#rüyadasınav", "#sınav"],
    symbolId: "exam",
    meanings: [
      {
        title: "HAZIR HİSSETMEMEK",
        desc: "Önünde bir sınav olabilir:\nbelki iş, belki ilişki.\nYeterli miyim diye soruyor olabilirsin.",
      },
      {
        title: "ESKİ BASKI",
        desc: "Okul bitse de baskı\nhissi kalabilir. Stres,\ntanıdık sahneye taşınabilir.",
      },
    ],
    hook: "Rüyamda **sınava** geç kaldım, kalemim de yoktu!",
    prop: "paper",
    hookEmotion: "korkmus",
    dialog: [
      { speaker: "pi", text: "Okulu bitireli kaç yıl oldu?", emotion: "dusunceli" },
      { speaker: "insan", text: "Yedi yıl!", emotion: "saskin" },
      { speaker: "pi", text: "Bilinçaltının **yoklama** listesi biraz geriden geliyor.", emotion: "gulen" },
    ],
    meaningIntro: "Sınav rüyası, gerçek bir sınavdan çok bir kaygıyı anlatır.",
    meaningIndexes: [0, 1],
    punchline: [
      { speaker: "insan", text: "Peki geçtim mi?", emotion: "korkmus" },
      { speaker: "pi", text: "Rüyada notlar açıklanmaz. Ama **kalemi** yanına koy, belli olmaz.", emotion: "mutlu" },
    ],
    ctaQuestion: "Senin hâlâ gördüğün okul rüyası hangisi?",
  },
  {
    id: "eski-sevgili",
    scene: "sokak",
    topic: "Rüyada eski sevgiliyi görmek",
    hashtags: ["#rüyadaeskisevgili", "#eskisevgili"],
    symbolId: "ex",
    hook: "Rüyamda **eski sevgilimi** gördüm!",
    prop: "heart",
    hookEmotion: "saskin",
    dialog: [
      { speaker: "pi", text: "Ne yapıyordu?", emotion: "saskin" },
      { speaker: "insan", text: "Hiçbir şey olmamış gibi bana çay koyuyordu.", emotion: "saskin" },
      { speaker: "pi", text: "Rüyalar böyledir, **bağlamı** atlar. Çayı içtin mi?", emotion: "dusunceli" },
    ],
    meaningIntro: "Eski sevgili rüyası, çoğu zaman o kişiyle ilgili değildir.",
    meaningIndexes: [1, 2],
    punchline: [
      { speaker: "insan", text: "Yani ona yazmayayım mı?", emotion: "saskin" },
      { speaker: "pi", text: "Rüyanın dediği şu: **kendine** yaz. Ona değil.", emotion: "mutlu" },
    ],
    ctaQuestion: "Sen de eski sevgilini rüyanda gördün mü?",
  },
  {
    id: "olmus-yakin",
    scene: "yatak-odasi",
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
        desc: "Huzurlu bir karşılaşma\nçoğu zaman içindeki\nyasın yumuşaması gibi okunur.",
      },
    ],
    hook: "Rüyamda **babaannemi** gördüm. Gülümsüyordu.",
    prop: "star",
    hookEmotion: "rahat",
    dialog: [
      { speaker: "pi", text: "Ne güzel. Sana bir şey **söyledi** mi?", emotion: "mutlu" },
      { speaker: "insan", text: "Sadece elimi tuttu. Uyanınca ağladım.", emotion: "rahat" },
      { speaker: "pi", text: "Bu çok doğal. **Özlem** bazen rüyada kendine yer bulur.", emotion: "mutlu" },
    ],
    meaningIntro: "Kaybettiğin birini görmek, çoğu zaman bir veda ya da teselli gibidir.",
    meaningIndexes: [0, 1],
    punchline: [
      { speaker: "insan", text: "Bir anlamı var mı sence?", emotion: "rahat" },
      { speaker: "pi", text: "En azından şu: onu hâlâ **sevgiyle** hatırlıyorsun.", emotion: "mutlu" },
    ],
    ctaQuestion: "Rüyanda en çok kimi görmek istersin?",
  },
  {
    id: "hamile",
    scene: "yatak-odasi",
    topic: "Rüyada hamile olmak",
    hashtags: ["#rüyadahamilelik", "#hamile"],
    symbolId: "pregnant",
    meanings: [
      {
        title: "BÜYÜYEN FİKİR",
        desc: "İçinde olgunlaşan bir plan,\nbir proje ya da yeni bir\nyön olabilir. Zamanı yaklaşıyor olabilir.",
      },
      {
        title: "SABIR",
        desc: "Bir şey için bekliyorsun.\nAcele etme; bazı şeyler\nkendi vaktinde doğar.",
      },
    ],
    hook: "Rüyamda **hamileydim**! Ama hiç beklemiyordum!",
    prop: "star",
    hookEmotion: "saskin",
    dialog: [
      { speaker: "pi", text: "Rüyada nasıl **hissettin**? Mutlu mu, şaşkın mı?", emotion: "saskin" },
      { speaker: "insan", text: "İkisi birden. Bir de çok acıkmıştım.", emotion: "saskin" },
      { speaker: "pi", text: "Açlık kısmı rüyayla değil, **akşam yemeğiyle** ilgili olabilir.", emotion: "gulen" },
    ],
    meaningIntro: "Hamilelik rüyası, çoğu zaman içinde büyüyen bir şeyi anlatır.",
    meaningIndexes: [0, 1],
    punchline: [
      { speaker: "insan", text: "Yani yakında bir şey mi doğacak?", emotion: "saskin" },
      { speaker: "pi", text: "Belki bir **fikir**. Şimdilik bir not al, sonra konuşuruz.", emotion: "dusunceli" },
    ],
    ctaQuestion: "Rüyanda sana en çok ne sürpriz oldu?",
  },
  {
    id: "deniz",
    scene: "deniz",
    topic: "Rüyada deniz ve su görmek",
    hashtags: ["#rüyadadeniz", "#su"],
    symbolId: "water",
    hook: "Rüyamda **dev bir dalga** bana doğru geliyordu!",
    prop: "drop",
    hookEmotion: "korkmus",
    dialog: [
      { speaker: "pi", text: "Su **berrak** mıydı, bulanık mı?", emotion: "dusunceli" },
      { speaker: "insan", text: "Masmaviydi. Ama çok büyüktü!", emotion: "korkmus" },
      { speaker: "pi", text: "Berrak su güzel sayılır. **Büyüklük** ise duyguların boyutu gibi okunur.", emotion: "mutlu" },
    ],
    meaningIntro: "Su, rüyalarda çoğu zaman duyguları anlatır.",
    meaningIndexes: [0, 1],
    punchline: [
      { speaker: "insan", text: "Peki boğuldum mu?", emotion: "saskin" },
      { speaker: "pi", text: "Hayır, **uyandın**. Rüyaların en iyi can simidi bu.", emotion: "gulen" },
    ],
    ctaQuestion: "Senin rüyandaki su nasıldı?",
  },
  {
    id: "bebek",
    scene: "yatak-odasi",
    topic: "Rüyada bebek görmek",
    hashtags: ["#rüyadabebekgörmek", "#bebek"],
    symbolId: "baby",
    hook: "Rüyamda kucağımda bir **bebek** vardı!",
    prop: "star",
    hookEmotion: "saskin",
    dialog: [
      { speaker: "pi", text: "Ağlıyor muydu, gülüyor muydu?", emotion: "saskin" },
      { speaker: "insan", text: "Gülüyordu. Ama kimin bebeği bilmiyorum!", emotion: "saskin" },
      { speaker: "pi", text: "Rüyada bebek çoğu zaman **yeni bir başlangıç** demek.", emotion: "mutlu" },
    ],
    meaningIntro: "Bebek, hayatında filizlenen bir şeyin sembolü diye yorumlanır.",
    meaningIndexes: [0, 2],
    punchline: [
      { speaker: "insan", text: "Yani bebeğe bakmam mı gerekiyor?", emotion: "saskin" },
      { speaker: "pi", text: "Bir **plana** bakman gerekiyor. Mama istemez, emek ister.", emotion: "gulen" },
    ],
    ctaQuestion: "Senin hayatında şu an yeni başlayan ne var?",
  },
  {
    id: "para",
    scene: "sokak",
    topic: "Rüyada para bulmak",
    hashtags: ["#rüyadaparabulmak", "#para"],
    symbolId: "money",
    hook: "Rüyamda yerde **para** buldum!",
    prop: "coin",
    hookEmotion: "saskin",
    dialog: [
      { speaker: "pi", text: "Ne kadar? **Bozuk** mu, kâğıt mı?", emotion: "saskin" },
      { speaker: "insan", text: "Bir tomar kâğıt para! Sonra uyandım.", emotion: "saskin" },
      { speaker: "pi", text: "Rüyalar hep en **kritik** anda biter. Sistem böyle.", emotion: "gulen" },
    ],
    meaningIntro: "Para rüyası, çoğu zaman kendine verdiğin değerle ilgilidir.",
    meaningIndexes: [0, 1],
    punchline: [
      { speaker: "insan", text: "Bugün loto oynayayım mı?", emotion: "rahat" },
      { speaker: "pi", text: "Ben söz veremem. Ama **fırsatlara** gözünü açık tut.", emotion: "dusunceli" },
    ],
    ctaQuestion: "Rüyanda bulduğun en tuhaf şey neydi?",
  },
  // ─── Rüya dışı Pythia konuları (tarot, burç, numeroloji, gökyüzü, manifest) ──
  {
    id: "tarot-olum",
    kind: "tarot",
    label: "☾ GECE YARISI · TAROT",
    appLine: "Kartını Pythia'da çek.",
    scene: "yatak-odasi",
    topic: "Tarotta Ölüm kartı",
    hashtags: ["#ölümkartı", "#tarotfalı"],
    symbolId: "tarot-olum",
    meanings: [
      { title: "DÖNÜŞÜM", desc: "Bir dönem kapanıyor,\nyerine yenisi geliyor.\nKorkutucu değil, temizleyici." },
      { title: "BIRAKMAK", desc: "Artık sana iyi gelmeyen\nbir alışkanlığı, bir yükü\nbırakma zamanı olabilir." },
    ],
    hook: "Tarot açtım, **Ölüm** kartı çıktı!",
    prop: "card",
    hookEmotion: "korkmus",
    dialog: [
      { speaker: "pi", text: "Dur, panik yok. Kart **ters** miydi, düz mü?", emotion: "saskin" },
      { speaker: "insan", text: "Düz! Kocaman bir iskelet vardı!", emotion: "korkmus" },
      { speaker: "pi", text: "İskelete aldanma. Bu kart **ölüm** değil, **dönüşüm** demek.", emotion: "gulen" },
    ],
    meaningIntro: "Ölüm kartı, tarotun en yanlış anlaşılan kartıdır.",
    meaningIndexes: [0, 1],
    punchline: [
      { speaker: "insan", text: "Yani kötü bir şey olmayacak mı?", emotion: "rahat" },
      { speaker: "pi", text: "Olacak: **eski dolabını** temizleyeceksin. Kart bunu da sayar.", emotion: "gulen" },
    ],
    ctaQuestion: "Senin en çok korktuğun tarot kartı hangisi?",
  },
  {
    id: "tarot-kule",
    kind: "tarot",
    label: "☾ GECE YARISI · TAROT",
    appLine: "Kartını Pythia'da çek.",
    scene: "yatak-odasi",
    topic: "Tarotta Kule kartı",
    hashtags: ["#kulekartı", "#tarotfalı"],
    symbolId: "tarot-kule",
    meanings: [
      { title: "UYANIŞ", desc: "Görmezden geldiğin bir\ngerçek birden görünür.\nCanını sıksa da netleştirir." },
      { title: "YENİDEN KURMAK", desc: "Yıkılan şeyin yerine\ndaha sağlamını kurmak\nartık senin elinde." },
    ],
    hook: "**Kule** kartı çıktı, her şey yıkılıyor!",
    prop: "card",
    hookEmotion: "korkmus",
    dialog: [
      { speaker: "pi", text: "Kule ani değişimdir, felaket değil. Ne **sarsıldı**?", emotion: "dusunceli" },
      { speaker: "insan", text: "Planlarım! Hepsi bir anda değişti.", emotion: "korkmus" },
      { speaker: "pi", text: "Bazen sağlam olmayan duvar yıkılır ki **yenisi** kurulsun.", emotion: "mutlu" },
    ],
    meaningIntro: "Kule, en ürkütücü görünen ama en çok şey öğreten karttır.",
    meaningIndexes: [0, 1],
    punchline: [
      { speaker: "insan", text: "Şimdi ne yapayım?", emotion: "saskin" },
      { speaker: "pi", text: "Önce bir çay. Sonra **yeni plan**. Sırası önemli.", emotion: "gulen" },
    ],
    ctaQuestion: "Kule kartı sana hiç çıktı mı?",
  },
  {
    id: "burc-akrep-ikizler",
    kind: "burc",
    label: "☾ İLK BULUŞMADAN SONRA",
    appLine: "Burç uyumuna Pythia'da bak.",
    scene: "sokak",
    topic: "Akrep ve İkizler uyumu",
    hashtags: ["#akrepburcu", "#ikizlerburcu", "#burçuyumu"],
    symbolId: "burc-akrep-ikizler",
    meanings: [
      { title: "MERAK", desc: "İkizler'in sohbeti Akrep'i,\nAkrep'in derinliği İkizler'i\nkendine çeker." },
      { title: "DENGE", desc: "Akrep bağlılık ister,\nİkizler özgürlük. Konuşarak\ndengelenebilir." },
    ],
    hook: "Sevgilim **Akrep** çıktı, ben **İkizler**im!",
    prop: "heart",
    hookEmotion: "saskin",
    dialog: [
      { speaker: "pi", text: "Ooo, **su** ile **hava**. Bu ikili ya fırtına ya meltem.", emotion: "saskin" },
      { speaker: "insan", text: "Fırtına mı? Daha üçüncü buluşmamız!", emotion: "korkmus" },
      { speaker: "pi", text: "Sakin. Burç uyumu **kader** değil, sadece bir **ipucu**.", emotion: "gulen" },
    ],
    meaningIntro: "Akrep ile İkizler, birbirini en çok merak eden ikililerden.",
    meaningIndexes: [0, 1],
    punchline: [
      { speaker: "insan", text: "Yani devam mı?", emotion: "rahat" },
      { speaker: "pi", text: "Devam. Ama **mesajlarına** geç cevap verme, Akrep sayıyor.", emotion: "gulen" },
    ],
    ctaQuestion: "Senin burcunla en zor anlaşan burç hangisi?",
  },
  {
    id: "burc-oglak-patron",
    kind: "burc",
    label: "☾ PAZAR GECESİ",
    appLine: "Burç yorumunu Pythia'da oku.",
    scene: "sokak",
    topic: "Oğlak burcu patron",
    hashtags: ["#oğlakburcu", "#burçlar"],
    symbolId: "burc-oglak-patron",
    meanings: [
      { title: "DİSİPLİN", desc: "Oğlak hedef koyar ve\nadım adım ilerler. Takdiri\nde sonuçla gösterir." },
      { title: "GÜVEN", desc: "Söz verdiğin işi teslim\nettiğinde Oğlak'ın en\nsadık müttefiki olabilirsin." },
    ],
    hook: "Patronum **Oğlak** çıktı, şimdi her şey anlaşıldı!",
    prop: "paper",
    hookEmotion: "saskin",
    dialog: [
      { speaker: "pi", text: "Oğlak patron: **plan**, **liste**, bir de son tarih.", emotion: "gulen" },
      { speaker: "insan", text: "Pazar gecesi bile mesaj atıyor!", emotion: "korkmus" },
      { speaker: "pi", text: "Oğlak için iş bir **sorumluluk** hissidir, kişisel değil.", emotion: "dusunceli" },
    ],
    meaningIntro: "Oğlak, burçların en çalışkanı olarak bilinir.",
    meaningIndexes: [0, 1],
    punchline: [
      { speaker: "insan", text: "Ona nasıl yaranırım?", emotion: "saskin" },
      { speaker: "pi", text: "İşi **erken** teslim et. Oğlak için bu bir aşk mektubu.", emotion: "gulen" },
    ],
    ctaQuestion: "Senin patronunun burcu ne?",
  },
  numerologyStory("numeroloji-elif", "Elif"),
  {
    id: "dolunay",
    kind: "gok",
    label: "☾ DOLUNAY GECESİ",
    appLine: "Gökyüzü takvimine Pythia'da bak.",
    scene: "gokyuzu",
    topic: "Dolunayda uyuyamamak",
    hashtags: ["#dolunay", "#astroloji"],
    symbolId: "dolunay",
    meanings: [
      { title: "TAMAMLANMA", desc: "Başlattığın bir şeyin\nsonucunu görme, bir\ndöngüyü kapatma vakti." },
      { title: "ARINMA", desc: "Taşıdığın yükü bırakmak\niçin iyi bir gece: yaz,\nsonra kâğıdı kaldır." },
    ],
    hook: "Bu gece **dolunay** var, hiç uyuyamıyorum!",
    prop: "moon",
    hookEmotion: "saskin",
    dialog: [
      { speaker: "pi", text: "Normal. Dolunayda herkes biraz **kıpır kıpır**.", emotion: "mutlu" },
      { speaker: "insan", text: "Aklıma bütün eski mesajlarım geliyor!", emotion: "saskin" },
      { speaker: "pi", text: "Dolunay **duyguları** yüzeye çıkarır. Mesajları değil.", emotion: "gulen" },
    ],
    meaningIntro: "Dolunay, bir döngünün tamamlandığı zaman olarak görülür.",
    meaningIndexes: [0, 1],
    punchline: [
      { speaker: "insan", text: "Peki eski sevgiliye yazayım mı?", emotion: "rahat" },
      { speaker: "pi", text: "**Yazma**. Dolunay geçer, ekran görüntüsü kalır.", emotion: "gulen" },
    ],
    ctaQuestion: "Dolunayda sen nasıl hissediyorsun?",
  },
  {
    id: "merkur-retro",
    kind: "gok",
    label: "☾ MERKÜR RETROSU",
    appLine: "Retro takvimine Pythia'da bak.",
    scene: "sokak",
    topic: "Merkür retrosu",
    hashtags: ["#merkürretrosu", "#astroloji"],
    symbolId: "merkur-retro",
    meanings: [
      { title: "YAVAŞLA", desc: "Göndermeden önce bir\nkez daha oku. Önemli\nkararlarda acele etme." },
      { title: "GERİ DÖN", desc: "Yarım kalan işlere, eski\nfikirlere dönmek için\niyi bir zaman." },
    ],
    hook: "Mesajı **yanlış kişiye** attım, telefonum da dondu!",
    prop: "paper",
    hookEmotion: "korkmus",
    dialog: [
      { speaker: "pi", text: "Takvime bakayım… **Merkür retrosu** başlamış.", emotion: "dusunceli" },
      { speaker: "insan", text: "Gezegen benim mesajımı mı karıştırdı?", emotion: "saskin" },
      { speaker: "pi", text: "Gezegen değil, **acele**. Retro sadece yavaşla diyor.", emotion: "gulen" },
    ],
    meaningIntro: "Merkür retrosu, iletişimin yavaşladığı söylenen dönemdir.",
    meaningIndexes: [0, 1],
    punchline: [
      { speaker: "insan", text: "Yani suç benim değil mi?", emotion: "rahat" },
      { speaker: "pi", text: "Yarı yarıya. **Yedek** al, gerisini Merkür'e bırak.", emotion: "gulen" },
    ],
    ctaQuestion: "Merkür retrosunda başına ne geldi?",
  },
  {
    id: "manifest-dilek",
    kind: "manifest",
    label: "☾ GECE YARISI · NİYET",
    appLine: "Niyetini Pythia'ya yaz.",
    scene: "yatak-odasi",
    topic: "Yastık altına dilek yazmak",
    hashtags: ["#manifest", "#niyet"],
    symbolId: "manifest-dilek",
    meanings: [
      { title: "NETLİK", desc: "Ne istediğini açıkça\nyazmak, onu fark etmeni\nve hatırlamanı kolaylaştırır." },
      { title: "İLK ADIM", desc: "Dileğini bugün atılacak\nküçük bir adıma çevir:\nbir mesaj, bir başvuru." },
    ],
    hook: "Bir **dilek** yazdım, yastığımın altına koydum!",
    prop: "star",
    hookEmotion: "saskin",
    dialog: [
      { speaker: "pi", text: "Ne yazdın? Merak ettim.", emotion: "saskin" },
      { speaker: "insan", text: "Bir yıl içinde kendi işimi kurmak.", emotion: "rahat" },
      { speaker: "pi", text: "Güzel. Dilek **yön** verir, gerisini **adımların** yapar.", emotion: "mutlu" },
    ],
    meaningIntro: "Niyet yazmak, aklını bir hedefe odaklamanın bir yoludur.",
    meaningIndexes: [0, 1],
    punchline: [
      { speaker: "insan", text: "Yastık yetmez mi yani?", emotion: "saskin" },
      { speaker: "pi", text: "Yastık **rüya** verir. İş planını **sen** yazacaksın.", emotion: "gulen" },
    ],
    ctaQuestion: "Bu ay için senin dileğin ne?",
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

// ─── Seslendirme ───────────────────────────────────────────────────────────
// Her konuşma parçası ayrı bir klip: Pi bir sesle, "sen" başka bir sesle.
// Klipler scripts/story-voice.ts'te üretilir ve StoryVideo'ya `voice` prop'u
// olarak gelir; sahne süreleri klip sürelerine göre boyutlanır.

export type VoiceClip = { src: string; dur: number; text: string };

export type StoryVoice = {
  hook: VoiceClip;
  dialog: VoiceClip[];
  intro: VoiceClip;
  meanings: VoiceClip[];
  punchline: VoiceClip[];
  cta: VoiceClip;
};

export type StorySpeechPart = { key: string; speaker: Speaker; text: string };

export const DEFAULT_APP_LINE = "Rüyanı Pythia'ya anlat.";
export const storyKind = (s: StoryScript): StoryKind => s.kind ?? "ruya";
export const storyAppLine = (s: StoryScript): string => s.appLine ?? DEFAULT_APP_LINE;
export const storyLabel = (s: StoryScript): string => s.label ?? "☾ RÜYA";

function sentenceCase(s: string): string {
  const low = s.toLocaleLowerCase("tr-TR");
  return low.charAt(0).toLocaleUpperCase("tr-TR") + low.slice(1);
}

/** Seslendirilecek bütün parçalar, videodaki sırayla (metin ham: ** ve \n içerir). */
export function storySpeech(script: StoryScript): StorySpeechPart[] {
  const meanings = storyMeanings(script);
  return [
    { key: "hook", speaker: "insan", text: script.hook },
    ...script.dialog.map((l, i) => ({ key: `dialog-${i}`, speaker: l.speaker, text: l.text })),
    { key: "intro", speaker: "pi", text: script.meaningIntro },
    ...script.meaningIndexes.map((m, i) => ({
      key: `meaning-${i}`,
      speaker: "pi" as Speaker,
      text: `${sentenceCase(meanings[m].title)}. ${meanings[m].desc}`,
    })),
    ...script.punchline.map((l, i) => ({ key: `punchline-${i}`, speaker: l.speaker, text: l.text })),
    { key: "cta", speaker: "pi", text: `${script.ctaQuestion} Yorumlara yaz. ${storyAppLine(script)}` },
  ];
}
