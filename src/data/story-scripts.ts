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

export type Speaker = "insan" | "pi";

export type StoryLine = {
  speaker: Speaker;
  text: string;
  /** saniye; verilmezse metin uzunluğundan hesaplanır */
  sec?: number;
};

export type StoryScript = {
  id: string;
  /** dream-symbols.ts kimliği — yorum sahnesindeki anlamlar oradan gelir */
  symbolId: string;
  /** uyanış sahnesinde insanın bağırdığı kanca cümlesi */
  hook: string;
  /** uyanışta havada uçuşan küçük nesne */
  prop: "tooth" | "snake" | "feather";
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
];

export function getStoryById(id: string): StoryScript | undefined {
  return STORY_SCRIPTS.find((s) => s.id === id);
}

/** Metin uzunluğundan okuma süresi (saniye): taban 1,3 + kelime başı 0,3. */
export function lineSeconds(line: StoryLine): number {
  if (line.sec) return line.sec;
  const words = line.text.replace(/\*\*/g, "").split(/\s+/).length;
  return Math.max(2.0, Math.min(3.8, 1.3 + words * 0.3));
}
