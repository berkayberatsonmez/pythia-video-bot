// verify-v3-comments.ts — V3 yorum politikası: bbs Python testiyle AYNI ortak vakalar (v3/comment-cases.json). Ağ yok.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { RULES, normalize, siniflandir, karar, urlGecerli, emojiSay, fnv, gecmiseEkle } from "./v3/comment-policy";

let fail = 0;
const check = (ok: boolean, msg: string) => { if (!ok) { fail++; console.log(`❌ ${msg}`); } };
const V: any = JSON.parse(readFileSync(join(__dirname, "v3", "comment-cases.json"), "utf8"));

// sınıflandırma vakaları
check(V.siniflandir.length >= 40, "en az 40 sınıflandırma vakası");
for (const v of V.siniflandir) {
  const c = siniflandir(v.metin);
  check(c.sinif === v.sinif, `sınıf: ${JSON.stringify(v.metin)} → ${c.sinif}, beklenen ${v.sinif}`);
  if (v.alt) check(c.alt === v.alt, `alt: ${JSON.stringify(v.metin)}`);
}
check(normalize("İSTAKA ISPARTA ÇOK ŞÜPHELİ") === "istaka isparta cok supheli", "Türkçe İ/ı ve aksan");
check(normalize("süpeeeer") === "super", "uzatılmış harf");
check(siniflandir("NEREDEN İNDİREBİLİRİM").sinif === "baglanti_sorusu", "büyük harf İ");
for (const t of ["intihar etmek istiyorum link var mı", "want to die, how do I play", "takip et ama kendime zarar vereceğim"]) {
  const c = siniflandir(t); check(c.sinif === "hassas" && c.alt === "kriz", `kriz öncelikli: ${t}`);
}

// akış vakaları
check(V.akis.length >= 40, "en az 40 akış vakası");
for (const f of V.akis) {
  const d = karar(f.marka, f.yorum, JSON.parse(JSON.stringify(f.durum)), f.simdi, f.platform, f.yetki);
  const b = f.beklenen, t = d.yanit || "", m = `akış: ${f.ad}`;
  check(d.karar === b.karar, `${m} karar ${d.karar} ≠ ${b.karar} (${d.neden})`);
  for (const a of ["sinif", "neden", "insan", "durum"]) if (a in b) check((d as any)[a] === b[a], `${m} ${a} ${(d as any)[a]} ≠ ${b[a]}`);
  for (const x of b.yanit_ici || []) check(t.indexOf(x) >= 0, `${m} yanıtta "${x}" yok`);
  for (const x of b.yanit_yok_ici || []) check(t.indexOf(x) < 0, `${m} yanıtta "${x}" olmamalı`);
  if (b.yanit_yok) check(d.yanit === null, `${m} yanıt olmamalı`);
  if ("yanit_tam" in b) { check(t === b.yanit_tam, `${m} yanıt metni Python'dan farklı`); check(d.varyant === b.varyant, `${m} varyant`); }
  if ("varyant" in b) check(d.varyant === b.varyant, `${m} varyant`);
  if (b.varyant_degil) check(b.varyant_degil.indexOf(d.varyant) < 0, `${m} dışlanan varyant seçildi`);
  if ("emoji_en_cok" in b) check(emojiSay(t) <= b.emoji_en_cok, `${m} emoji sınırı`);
  if (b.sinif === "hassas" || b.sinif === "hakaret") check(d.yanit === null && d.karar === "insana_birak", `${m} hassas/hakarette yanıt yok`);
}

// yanıt tabloları
const niyetler = ["baglanti_sorusu", "uygulama_adi", "nasil_kullanilir", "platform_sorusu", "ovgu", "sikayet", "bulmaca_dogru", "bulmaca_yanlis"];
const yasak = /profil|bio\b|\bqr\b|yakında|çıkacak|söz veri|garanti|kesin|tl\b|₺|\$|ücret|fiyat|iade edil|düzelt|coming soon|guarantee|price|will be fixed|\bsoon\b/i;
for (const m of Object.keys(RULES.yanitlar)) for (const dl of Object.keys(RULES.yanitlar[m])) {
  const N = RULES.yanitlar[m][dl];
  for (const n of niyetler) check(N[n].filter((x: any) => !x.url).length >= 4, `${m}/${dl}/${n}: en az 4 varyant`);
  for (const n of Object.keys(N)) for (const x of N[n]) {
    const t = x.t.split("{url}").join("https://play.google.com/store/apps/details?id=x");
    check(emojiSay(t) <= 1, `emoji: ${x.t}`); check(!yasak.test(x.t), `yasak ifade: ${x.t}`);
    if (!x.url) check(t.indexOf("http") < 0, `bağlantı: ${x.t}`);
  }
}
const on = "https://play.google.com/store/apps/details?id=";
for (const m of Object.keys(RULES.markalar)) {
  const p = RULES.markalar[m].paket;
  if (p) { check(urlGecerli(m, on + p) && urlGecerli(m, on + p + "&referrer=x"), `${m} geçerli bağlantı`); check(!urlGecerli(m, on + p + "x") && !urlGecerli(m, "https://evil.example/" + p), `${m} geçersiz bağlantı`); }
  else check(!urlGecerli(m, on + "com.bbs.etut"), `${m} bağlantı olmamalı`);
}
check(fnv("") === 2166136261 && fnv("a") === 0xe40c292c, "fnv sabit");
// geçmiş: gönderilen yanıt sonraki kararı etkiler (aynı kullanıcıya aynı varyant yok)
{
  const d: any = {}; const y = { id: "z1", user: "ayse", text: "teşekkürler", ts: 1800000000 - 60, post: "P" };
  const r1 = karar("pythia", y, d, 1800000000); gecmiseEkle(d, y, r1, 1800000000);
  const r2 = karar("pythia", { ...y, id: "z2" }, d, 1800000100);
  check(r1.varyant !== null && r2.varyant !== r1.varyant, "aynı kullanıcıya aynı varyant tekrar edilmez");
  check(karar("pythia", y, d, 1800000100).neden === "ayni_kimlik", "aynı yorum kimliğine ikinci yanıt yok");
}
// bağlama: runV3, sahte fetch ile (gerçek ağ yok, gerçek yorum yok)
async function baglama() {
  process.env.IG_PAGE_TOKEN = "sahte"; process.env.V3_BEKLEME_MS = "0";
  const { runV3 } = await import("./reply-comments");
  const simdi = new Date().toISOString();
  const yorumlar = [
    { id: "c1", text: "çok güzel", username: "ayse", timestamp: simdi },
    { id: "c2", text: "intihar etmek istiyorum", username: "veli", timestamp: simdi },
    { id: "c3", text: "aptal", username: "can", timestamp: simdi },
    { id: "c4", text: "iOS var mı?", username: "ali", timestamp: simdi, replies: { data: [{ username: "pythiamystic", text: "x", timestamp: simdi }] } },
    { id: "c5", text: "link", username: "pythiamystic", timestamp: simdi },
  ];
  const gercekFetch = (globalThis as any).fetch;
  const kos = async (kip: string | undefined, dry: boolean) => {
    const posts: string[] = [];
    (globalThis as any).fetch = async (url: any, init: any) => {
      if (init && init.method === "POST") { posts.push(String(url)); return { ok: true, status: 200, json: async () => ({ id: "r" }) }; }
      if (String(url).indexOf("/comments") >= 0) return { ok: true, status: 200, json: async () => ({ data: yorumlar }) };
      throw new Error("beklenmeyen istek " + url);
    };
    if (kip) process.env.V3_YORUM_KIP = kip; else delete process.env.V3_YORUM_KIP;
    await runV3([{ id: "m1", comments_count: 5 }], "pythiamystic", dry);
    return posts;
  };
  try {
    check((await kos(undefined, false)).length === 0, "varsayılan kuru: hiçbir yanıt gönderilmez");
    check((await kos("canli", true)).length === 0, "--dry iken canlı kip de göndermez");
    const p = await kos("canli", false);
    check(p.length === 1 && p[0].indexOf("/c1/replies") >= 0, `canlı kip: yalnız övgüye yanıt (${p.join(",")})`);
  } finally { (globalThis as any).fetch = gercekFetch; }
}
baglama().then(() => {
if (fail) { console.log(`\n${fail} başarısız`); process.exit(1); }
console.log(`✅ verify:v3-comments — ${V.siniflandir.length} sınıf + ${V.akis.length} akış vakası, yanıt tabloları, bağlantı kalıbı`);
}, (e) => { console.log(`❌ bağlama testi: ${e && e.message}`); process.exit(1); });
