// ═══════════════════════════════════════════════════════════════════════════
// narration.ts — Seslendirme metni üreteci (kategori-bilinçli)
//
// buildNarration(category, id) → { intro, m1, m2, m3, close } (konuşma metni)
//   • intro = KANCA (havuzdan id-hash ile seçilir → varyasyon, "şablon" hissi kırılır)
//   • m1-3 = 3 anlam (ilk cümle), close = soru + CTA
//   • emoji + satır sonu temizlenir (TTS düzgün okusun)
// Strateji: ilk 3 sn = #1 kaldıraç → kanca keskin yargı/merak, kurulum yok.
// ═══════════════════════════════════════════════════════════════════════════

import { getSymbolById } from "../src/data/dream-symbols";
import { getTarotById } from "../src/data/tarot-cards";
import { getNumberById } from "../src/data/numbers";
import { getZodiacById } from "../src/data/zodiac-signs";
import { getManifestById } from "../src/data/manifestation";
import { getRankingById } from "../src/data/zodiac-rankings";
import { getBehaviorById } from "../src/data/zodiac-behaviors";
import { getCompatibilityById } from "../src/data/zodiac-compatibility";
import { skyCardById, skyEventById } from "./sky-events";

export type Narration = {
  intro: string;
  m1: string;
  m2: string;
  m3: string;
  close: string;
};

// Emoji + satır sonlarını temizle → TTS düzgün okusun
function clean(s: string): string {
  return s
    .replace(
      /[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE00}-\u{FE0F}\u{2190}-\u{21FF}\u{1F1E6}-\u{1F1FF}]/gu,
      "",
    )
    .replace(/\s*\n\s*/g, " ")
    .replace(/\s{2,}/g, " ")
    .trim();
}

const ORD = ["Birincisi", "İkincisi", "Üçüncüsü"];
// NOT: "Paytia" = TTS'in "Pythia"yı doğru okuması için fonetik yazım (ekranda "Pythia").
// Profil bağlantısı doğrulanmadığı için kapanışta anılmaz.
const CLOSE_CTA = "Devamı Paytia'da."; // kısa CTA (retention: sonu uzatma)

// Konuşmayı kısa tut → ilk cümle (ekranda tam metin zaten görünüyor)
function firstSentence(s: string): string {
  const c = clean(s);
  const m = c.match(/^[^.!?]*[.!?]/);
  return (m ? m[0] : c).trim();
}

// id'den deterministik indeks (kanca havuzu rotasyonu — state'siz, tekrarlanabilir)
function pickIdx(seed: string, len: number): number {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return h % len;
}
function pick(pool: string[], seed: string): string {
  return pool[pickIdx(seed, pool.length)];
}

function fromMeanings(
  intro: string,
  meanings: { title: string; desc: string }[],
  close: string,
): Narration {
  return {
    intro: clean(intro),
    m1: clean(`${ORD[0]}. ${meanings[0].title}. ${firstSentence(meanings[0].desc)}`),
    m2: clean(`${ORD[1]}. ${meanings[1].title}. ${firstSentence(meanings[1].desc)}`),
    m3: clean(`${ORD[2]}. ${meanings[2].title}. ${firstSentence(meanings[2].desc)}`),
    close: clean(close),
  };
}

// Gök Gündemi kancası (sesli): tarih "24 EKİM" → "24 Ekim".
function skyIntro(kind: string, planet: string, sign: string, dateUp: string, night: boolean): string {
  const [d, mUp] = dateUp.split(" ");
  const date = `${d} ${mUp.charAt(0)}${mUp.slice(1).toLocaleLowerCase("tr")}`;
  const when = night ? "Bu gece" : "Bugün";
  switch (kind) {
    case "retro-pre":
      return `Yarın, ${date}, ${planet} retrosu ${sign} burcunda başlıyor. Peki bu ne demek?`;
    case "retro-start":
      return `Bugün ${planet} retrosu ${sign} burcunda başlıyor. Peki bu ne demek?`;
    case "retro-mid":
      return `${planet} retrosu hâlâ sürüyor. Bu dönemde neye dikkat etmekte fayda var?`;
    case "retro-end":
      return `${planet} retrosu bugün bitiyor ve ${sign} burcunda düz harekete geçiyor.`;
    case "full-moon":
      return `${when} Dolunay, ${sign} burcunda. Peki bu ne demek?`;
    case "new-moon":
      return `${when} Yeniay, ${sign} burcunda. Peki bu ne demek?`;
    case "lunar-eclipse":
      return `${when} Ay tutulması var, ${sign} burcunda. Peki bu ne demek?`;
    default:
      return `Bugün Güneş tutulması var, ${sign} burcunda. Peki bu ne demek?`;
  }
}

export function buildNarration(category: string, id: string): Narration | null {
  switch (category) {
    case "dream": {
      const s = getSymbolById(id);
      if (!s) return null;
      const intro = pick(
        [
          `Rüyanda ${s.symbolName} gördün. Peki ne hissettin?`,
          `Rüyanda ${s.symbolName} görmek aslında ne anlatıyor? Üç farklı yorumu var.`,
          `Dün gece rüyanda ${s.symbolName} gördüysen, bu üç yorumdan hangisi sana yakın?`,
        ],
        id,
      );
      const focus=process.env.REEL_THEME;
      const lead=focus==="repeat" ? `Rüyanda yine ${s.symbolName} mi gördün? Bu kez ne değişti?` :
        focus==="emotion" ? `Rüyanda ${s.symbolName} gördüğünde korktun mu, rahatladın mı?` : intro;
      return fromMeanings(lead, s.meanings, `Seninki nasıldı? ${CLOSE_CTA}`);
    }
    case "tarot": {
      const c = getTarotById(id);
      if (!c) return null;
      const intro = pick(
        [
          `Bugün kartın ${c.cardName} çıktı. Söyleyeceği şey hoşuna gitmeyebilir.`,
          `${c.cardName} kartını çektiysen, bugün ona bir kulak ver.`,
          `Bugün bu kart sana ne düşündürüyor? ${c.cardName}.`,
        ],
        id,
      );
      return fromMeanings(intro, c.meanings, `Sen bugün hangi kartı çekiyorsun? ${CLOSE_CTA}`);
    }
    case "zodiac": {
      const z = getZodiacById(id);
      if (!z) return null;
      const intro = pick(
        [
          `${z.signName} burcuysan, pek fark edilmeyen üç yönün olabilir.`,
          `${z.signName} burcu hakkında çoğu kişinin yanıldığı üç şey.`,
          `Bu video karşına çıktıysa bir bak: ${z.signName} burcusan, bu üç şey seni anlatıyor olabilir.`,
        ],
        id,
      );
      return fromMeanings(intro, z.meanings, `${z.questionBody}? ${CLOSE_CTA}`);
    }
    case "ranking": {
      const r = getRankingById(id);
      if (!r) return null;
      const nm = (sid: string) => getZodiacById(sid)?.signName ?? sid;
      return {
        intro: clean(`${r.trait} üç burç. Seninki var mı?`),
        m1: clean(`Üçüncü sırada: ${nm(r.ranks[0].signId)}. ${r.ranks[0].blurb}`),
        m2: clean(`İkinci: ${nm(r.ranks[1].signId)}. ${r.ranks[1].blurb}`),
        m3: clean(`Ve birinci: ${nm(r.ranks[2].signId)}. ${r.ranks[2].blurb}`),
        close: clean(`${r.question} ${CLOSE_CTA}`),
      };
    }
    case "behavior": {
      const b = getBehaviorById(id);
      if (!b) return null;
      const nm = getZodiacById(b.signId)?.signName ?? "";
      return {
        intro: clean(`Bir ${nm} ${b.scenario} aslında ne yapar? Üç şey.`),
        m1: clean(b.beats[0]),
        m2: clean(b.beats[1]),
        m3: clean(b.beats[2]),
        close: clean(`${b.question} ${CLOSE_CTA}`),
      };
    }
    case "compat": {
      const c = getCompatibilityById(id);
      if (!c) return null;
      const n1 = getZodiacById(c.sign1Id)?.signName ?? "";
      const n2 = getZodiacById(c.sign2Id)?.signName ?? "";
      return {
        intro: clean(`${n1} ve ${n2} bir araya gelince ne olur? ${c.verdict}.`),
        m1: clean(c.beats[0]),
        m2: clean(c.beats[1]),
        m3: clean(c.beats[2]),
        close: clean(`${c.question} ${CLOSE_CTA}`),
      };
    }
    case "sky": {
      const c = skyCardById(id);
      const e = skyEventById(id);
      if (!c || !e) return null;
      const intro = skyIntro(c.kind, c.planetName, c.signName, c.dateLabel, e.hour >= 12);
      return {
        intro: clean(intro),
        m1: clean(c.theme.desc),
        m2: clean(
          `En çok hissedebilecek üç burç. ${c.affected.map((a) => `${a.signName}: ${a.line}`).join(" ")}`,
        ),
        m3: clean(`Sakin bir ipucu. ${c.tip}`),
        close: clean(`${c.question} Günlük burç yorumunu Paytia'da oku.`),
      };
    }
    case "number": {
      const n = getNumberById(id);
      if (!n) return null;
      const intro =
        n.kind === "lifepath"
          ? pick(
              [
                `Yaşam yolu sayın ${n.number} ise, numerolojide seni şöyle anlatırlar.`,
                `Doğum tarihindeki bu sayı hakkında neler söylenir? ${n.number}.`,
              ],
              id,
            )
          : pick(
              [
                `Sürekli ${n.number} görüyorsan, melek sayısı yorumlarında anlamı şöyle okunur.`,
                `${n.number} sayısı karşına çıkıyorsa, bunu bir mesaj gibi okuyanlar var.`,
                `Her yerde ${n.number} görüyorsan, videoyu kapatma.`,
              ],
              id,
            );
      return fromMeanings(intro, n.meanings, CLOSE_CTA);
    }
    case "manifest": {
      const m = getManifestById(id);
      if (!m) return null;
      const lines = m.lines;
      const intro = pick(
        [
          `${m.theme} istiyorsan bu üç cümleyi yüksek sesle tekrarla.`,
          `Bunu yüksek sesle söyle, ${m.theme} niyetini tazele.`,
          `Bu video karşına çıktıysa, ${m.theme} niyetine bir an ayır.`,
        ],
        id,
      );
      return {
        intro: clean(intro),
        m1: clean(lines[0] ?? ""),
        m2: clean(lines[1] ?? lines[0] ?? ""),
        m3: clean(lines[2] ?? lines[lines.length - 1] ?? ""),
        close: clean(`Niyetini bugün bir kez söyle. ${CLOSE_CTA}`),
      };
    }
  }
  return null;
}
