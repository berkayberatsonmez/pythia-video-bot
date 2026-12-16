// comment-policy.ts — V3 yorum politikası: saf, ağsız, saatsiz.
// Python karşılığı bbs-instagram-brands/v3/yorum.py; kurallar ve test vakaları AYNI JSON'lardır
// (comment-rules.json, comment-cases.json). Kural değişirse iki dilin testi birlikte koşulur.
// Karar: yanitla | insana_birak | yok_say. Emin değilse insana_birak.
import { readFileSync } from "node:fs";
import { join } from "node:path";

export const RULES: any = JSON.parse(readFileSync(join(__dirname, "comment-rules.json"), "utf8"));
const LIM = RULES.sinirlar;
const GUN = 86400;
const RE: { [k: string]: RegExp[] } = {};
for (const a of Object.keys(RULES.kaliplar)) RE[a] = RULES.kaliplar[a].map((p: string) => new RegExp(p));

export type Sinif = string;
export interface Siniflama { sinif: Sinif; alt: string; dil: "tr" | "en" }
export interface Karar {
  sinif: string; alt: string; karar: "yanitla" | "insana_birak" | "yok_say";
  yanit: string | null; varyant: string | null; insan: boolean; neden: string; durum: "tamam" | "yetki_yok";
}
export interface Yorum {
  id: string; user: string; text: string; ts?: number | null; post?: string;
  replies_users?: string[]; thread_own?: boolean; parent_id?: string | null;
}
export interface Gecmis { id: string; v: string; u: string; ts: number; p?: string }
export interface Durum { gecmis?: Gecmis[]; gorulen?: string[]; bulmaca?: { harf: string; cozum: string; neden: string } | null; url?: string | null }

const ASCII: { [k: string]: string } = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u", â: "a", î: "i", û: "u" };

/** Türkçe küçültme (İ→i, I→ı), aksan düşürme, uzatılmış harfleri kısaltma. Emoji korunur. */
export function normalize(t: unknown): string {
  let s = String(t == null ? "" : t).replace(/’/g, "'").replace(/‘/g, "'").replace(/İ/g, "i").replace(/I/g, "ı").toLowerCase().replace(/̇/g, "");
  s = s.replace(/[çğıöşüâîû]/g, (c) => ASCII[c]);
  s = s.replace(/([a-z])\1{2,}/g, "$1");
  return s.split(/\s+/).filter(Boolean).join(" ");
}
const var_ = (ad: string, m: string) => RE[ad].some((r) => r.test(m));
const noktalamasiz = (m: string) => m.replace(/[^a-z0-9' ]/g, " ").split(/\s+/).filter(Boolean).join(" ");
function dil(m: string): "tr" | "en" {
  const tr = RE.tr_kelime.filter((r) => r.test(m)).length;
  const en = RE.en_kelime.filter((r) => r.test(m)).length;
  return en > tr ? "en" : "tr";
}

/** Öncelik: kriz > spam > hassas > hakaret > şikâyet > soru/niyet sınıfları > övgü > diğer. */
export function siniflandir(metin: unknown): Siniflama {
  const m = normalize(metin);
  const d = dil(m);
  if (var_("kriz", m)) return { sinif: "hassas", alt: "kriz", dil: d };
  if (var_("spam", m)) return { sinif: "spam", alt: "", dil: d };
  if (var_("hassas", m)) return { sinif: "hassas", alt: "konu", dil: d };
  if (var_("hakaret", m)) return { sinif: "hakaret", alt: "", dil: d };
  if (var_("sikayet", m)) return { sinif: "sikayet", alt: "", dil: d };
  const p = noktalamasiz(m);
  if (var_("platform_kelime", m) && var_("platform_soru", m)) return { sinif: "platform_sorusu", alt: "", dil: d };
  if (var_("baglanti", m)) return { sinif: "baglanti_sorusu", alt: "", dil: d };
  if (var_("ad", m)) return { sinif: "uygulama_adi", alt: "", dil: d };
  if (var_("nasil", m)) return { sinif: "nasil_kullanilir", alt: "", dil: d };
  if (var_("bulmaca_harf", p) || var_("bulmaca_sayi", p)) return { sinif: "bulmaca_cevabi", alt: "", dil: d };
  if (var_("yalniz_etiket", m)) return { sinif: "diger", alt: "etiket", dil: d };
  if (m.indexOf("?") >= 0 || var_("soru", m)) return { sinif: "soru_genel", alt: "", dil: d };
  if (var_("ovgu", m)) return { sinif: "ovgu", alt: "", dil: d };
  return { sinif: "diger", alt: "", dil: d };
}

export function fnv(s: string): number {
  let h = 2166136261;
  const b = Buffer.from(s, "utf8");
  for (let i = 0; i < b.length; i++) h = Math.imul(h ^ b[i], 16777619) >>> 0;
  return h >>> 0;
}
export function emojiSay(s: string): number {
  let n = 0;
  for (const ch of s) {
    const c = ch.codePointAt(0) as number;
    if ((c >= 0x1f000 && c <= 0x1faff) || (c >= 0x2600 && c <= 0x27bf) || [0x2b50, 0x2b06, 0x2b07, 0x2764, 0x2b55, 0x2b1b, 0x2b1c].indexOf(c) >= 0) n++;
  }
  return n;
}
/** Bağlantı yalnız mevcut koddaki Google Play kalıbı ve markanın kendi paketi. */
export function urlGecerli(marka: string, url: unknown): boolean {
  const paket = RULES.markalar[marka].paket;
  const on = "https://play.google.com/store/apps/details?id=";
  if (!paket || typeof url !== "string" || url.indexOf(on + paket) !== 0) return false;
  const son = url.slice((on + paket).length);
  return (son === "" || son[0] === "&") && !/\s/.test(url);
}
function sec(marka: string, dl: string, niyet: string, yorum: Yorum, durum: Durum, simdi: number, urlOk: boolean): [string, any] | null {
  const G = (durum.gecmis || []).slice().sort((a, b) => b.ts - a.ts);
  const used: { [k: string]: boolean } = {};
  G.slice(0, LIM.son_varyant).forEach((x) => (used[x.v] = true));
  G.forEach((x) => { if (x.u === String(yorum.user || "").toLowerCase() && simdi - x.ts <= LIM.kullanici_gun * GUN) used[x.v] = true; });
  const uygun: Array<[number, any]> = [];
  (RULES.yanitlar[marka][dl][niyet] as any[]).forEach((x, i) => {
    if ((urlOk || !x.url) && !used[`${marka}.${dl}.${niyet}.${i}`]) uygun.push([i, x]);
  });
  if (!uygun.length) return null;
  const [i, x] = uygun[fnv(String(yorum.id)) % uygun.length];
  return [`${marka}.${dl}.${niyet}.${i}`, x];
}
function yaz(x: any, d: { [k: string]: string }): string {
  let t: string = x.t;
  for (const a of Object.keys(d)) t = t.split("{" + a + "}").join(String(d[a]));
  return t;
}

/** Tek yorum için karar (bbs v3/yorum.py ile aynı sonuç). simdi: epoch saniye, dışarıdan. */
export function karar(marka: string, yorum: Yorum, durum: Durum = {}, simdi = 0, platform = "instagram", yetki: { [k: string]: boolean } = {}): Karar {
  const r = (k: Karar["karar"], neden: string, o: Partial<Karar> = {}): Karar =>
    ({ sinif: "", alt: "", karar: k, yanit: null, varyant: null, insan: false, neden, durum: "tamam", ...o });
  if (platform === "tiktok" || (platform === "youtube" && !yetki.youtube_yorum) || (platform === "instagram" && yetki.instagram === false))
    return r("yok_say", "yetki_yok", { durum: "yetki_yok" });
  const hesap: string = RULES.markalar[marka].hesap;
  const user = String(yorum.user || "").toLowerCase();
  if (!user || !yorum.id) return r("yok_say", "kimlik_eksik");
  if (user === hesap) return r("yok_say", "kendi_yorumu");
  if ((durum.gorulen || []).map(String).indexOf(String(yorum.id)) >= 0) return r("yok_say", "ayni_kimlik");
  if (yorum.thread_own || (yorum.replies_users || []).map((u) => String(u).toLowerCase()).indexOf(hesap) >= 0) return r("yok_say", "yanitlanmis");
  if (yorum.parent_id) return r("yok_say", "ic_yanit");
  if (yorum.ts == null) return r("yok_say", "tarih_yok");
  if (simdi - yorum.ts > LIM.eski_gun * GUN) return r("yok_say", "eski");
  const c = siniflandir(yorum.text);
  const s = c.sinif;
  const x = (k: Karar["karar"], neden: string, o: Partial<Karar> = {}) => r(k, neden, { sinif: s, alt: c.alt, ...o });
  if (s === "spam") return x("yok_say", "spam");
  if (s === "hassas") return x("insana_birak", "hassas_" + c.alt, { insan: true });
  if (s === "hakaret") return x("insana_birak", "hakaret", { insan: true });
  if (s === "diger") return c.alt === "etiket" ? x("yok_say", "etiket") : x("insana_birak", "emin_degil", { insan: true });
  if (s === "soru_genel") return x("insana_birak", "soru_genel", { insan: true });
  const G = durum.gecmis || [];
  const ust = G.filter((h) => h.p === yorum.post).length >= LIM.gonderi && G.some((h) => h.p === yorum.post);
  const gun = G.filter((h) => simdi - h.ts < GUN).length >= LIM.gun;
  const yanHata = (neden: string) => (s !== "ovgu" ? x("insana_birak", neden, { insan: true }) : x("yok_say", neden));
  let niyet: string;
  if (s === "sikayet") {
    if (ust || gun) return x("insana_birak", "ust_sinir", { insan: true });
    niyet = "sikayet";
  } else if (s === "bulmaca_cevabi") {
    const b = durum.bulmaca;
    if (!b) return x("yok_say", "bulmaca_baglami_yok");
    let cevap = noktalamasiz(normalize(yorum.text)).replace(/^(cevap |answer |bence |sanirim |it's |its )/, "").replace(/( bence| sanirim)$/, "");
    const dogru = cevap.toUpperCase() === String(b.harf).toUpperCase() || cevap === String(b.cozum).toLowerCase();
    niyet = dogru ? "bulmaca_dogru" : "bulmaca_yanlis";
  } else niyet = s;
  if (ust || gun) return yanHata("ust_sinir");
  const urlOk = urlGecerli(marka, durum.url);
  const sc = sec(marka, c.dil, niyet, yorum, durum, simdi, urlOk);
  if (!sc) return x(s !== "ovgu" ? "insana_birak" : "yok_say", "varyant_kalmadi", { insan: s !== "ovgu" });
  const b: any = durum.bulmaca || {};
  const t = yaz(sc[1], { url: durum.url || "", harf: b.harf || "", sonuc: b.cozum || "", neden: b.neden || "" });
  if (t.length > LIM.max_uzunluk || emojiSay(t) > LIM.max_emoji || (t.indexOf("http") >= 0 && !urlOk)) return x("insana_birak", "yanit_siniri", { insan: true });
  if (s === "sikayet") return x("insana_birak", "sikayet", { yanit: t, varyant: sc[0], insan: true });
  return x("yanitla", "tamam", { yanit: t, varyant: sc[0] });
}

/** Gönderilen yanıtı geçmişe yazar (çağıran gönderimden sonra çağırır). */
export function gecmiseEkle(durum: Durum, yorum: Yorum, sonuc: Karar, simdi: number): void {
  const G = (durum.gecmis = durum.gecmis || []);
  G.push({ id: String(yorum.id), v: sonuc.varyant as string, u: String(yorum.user || "").toLowerCase(), ts: simdi, p: yorum.post });
  G.splice(0, Math.max(0, G.length - 200));
  const g = (durum.gorulen = durum.gorulen || []);
  g.push(String(yorum.id));
  g.splice(0, Math.max(0, g.length - 500));
}
