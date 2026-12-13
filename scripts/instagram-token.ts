// ═══════════════════════════════════════════════════════════════════════════
// instagram-token.ts — IG long-lived token YENİLE + IG_ACCESS_TOKEN'ı güncelle
//
// IG Login API token'ı 60 GÜNDE ölür ve kullanımla tazelenmez. Meta'nın refresh
// uç noktası YALNIZ token hayattayken ve en az 24 SAATLİKKEN çalışır; süresi
// dolduktan sonra kurtarma YOKTUR — panelden yeni token üretmek gerekir.
// (9 Ara 2026: token sessizce öldü, 9–12 Ara arası 7 IG paylaşımı düştü.)
//
// 3 mod — hiçbiri token'ı ekrana/loga YAZMAZ:
//   npm run ig:check     durum: token canlı mı, hesap doğru mu, kaç gün kaldı
//   npm run ig:refresh   mevcut token'ı yenile → secret + variable güncelle
//   npm run ig:token     panelden alınan YENİ token'ı kur (token ÖLDÜYSE tek yol)
//
// PYTHIA NOTU: bu depo PUBLIC, o yüzden şifreli depo (igTokenStore.ts) burada
// devre dışıdır; kalıcılaştırma yalnız `gh secret set` ile olur ve
// SECRETS_ADMIN_TOKEN PAT'inde Secrets:write ŞARTTIR. Eksikse koşu açıkça kırılır.
//
// Yazma yolu gh CLI'dır. Yerelde `gh auth login` yeter; CI'da GH_TOKEN
// secrets:write + variables:write yetkili fine-grained PAT olmalı — workflow'un
// otomatik GITHUB_TOKEN'ı secret YAZAMAZ.
//
// PAT'te Secrets:write YOKSA (403) yenilenen token çöpe gitmesin diye ikinci bir
// yazma yolu var: ŞİFRELİ release asset deposu (igTokenStore.ts). Koşu yalnız
// İKİ yazma da başarısız olursa kırılır; tüketiciler (ig-token-resolve.ts)
// koşu başında depo ile secret'tan daha geç bitenini seçer.
//
// Son kullanma anı IG_TOKEN_EXPIRES_AT repo variable'ında tutulur (gizli değil,
// yalnız tarih). Günlük koşu bunu okuyup token ölmeden UYARIR — kararı
// igTokenLife.assessIgTokenLife verir (saf, verify:guards kilitler).
// ═══════════════════════════════════════════════════════════════════════════

import { spawnSync } from "node:child_process";
import {
  assessIgTokenLife,
  IG_TOKEN_LIFETIME_DAYS,
  IG_TOKEN_MIN_REFRESH_HOURS,
} from "./igTokenLife";
import {
  clean,
  decryptStore,
  encryptStore,
  guardAccount as guardAccountRaw,
  igGet,
  msg,
  pickToken,
  readStoreRaw,
  redact,
  StoreDisabledError,
  userIdOf,
  writeStore,
} from "./igTokenStore";

/** Hesap guard'ı; IG_USER_ID env yoksa doğrulanamaz → uyarı (token /me ile canlı sınandı). */
function guardAccount(userId: string): void {
  if (guardAccountRaw(userId) === "unchecked") {
    console.warn(
      "   ⚠️  IG_USER_ID env yok — hesap eşleşmesi DOĞRULANAMADI (yalnız /me canlılığı). " +
        "Yerelde: $env:IG_USER_ID = '<hesap id>'",
    );
  }
}

const REPO =
  process.env.GITHUB_REPOSITORY ||
  process.env.GH_REPO ||
  "berkayberatsonmez/pythia-video-bot";
const SECRET_NAME = "IG_ACCESS_TOKEN";
const EXPIRES_VAR = "IG_TOKEN_EXPIRES_AT";

/**
 * Meta: GET /refresh_access_token?grant_type=ig_refresh_token → 60 gün daha.
 * Yanıt expires_in'i AÇIKÇA verir; tahmin yalnız alan gelmezse devreye girer.
 */
async function refreshLongLived(
  token: string,
): Promise<{ token: string; expiresAt: number }> {
  const r = await igGet("refresh_access_token", {
    grant_type: "ig_refresh_token",
    access_token: token,
  });
  const next = clean(String(r.access_token || ""));
  if (!next) {
    throw new Error(`refresh yanıtında access_token YOK (alanlar: ${Object.keys(r)})`);
  }
  const secs = Number(r.expires_in);
  const ms =
    Number.isFinite(secs) && secs > 0
      ? secs * 1000
      : IG_TOKEN_LIFETIME_DAYS * 86400000;
  return { token: next, expiresAt: Date.now() + ms };
}

// ─── gh CLI yazma yolu ────────────────────────────────────────────────────
/**
 * Token argv'ye KONMAZ (ps çıktısı + shell history sızıntısı) — stdin ile geçer.
 * Başarısızlıkta FIRLATMAZ: PAT'te Secrets:write yoksa (403) şifreli depo
 * devralır; kararı çağıran verir.
 */
function trySetSecret(value: string): boolean {
  const r = spawnSync("gh", ["secret", "set", SECRET_NAME, "--repo", REPO], {
    input: value,
    stdio: ["pipe", "ignore", "inherit"],
  });
  if (r.status !== 0) {
    console.warn(
      `   ⚠️  gh secret set ${SECRET_NAME} BAŞARISIZ — yerelde 'gh auth login' yapıldı mı, ` +
        "CI'da GH_TOKEN secrets:write yetkili fine-grained PAT mi?",
    );
    return false;
  }
  console.log(`   ✓ ${SECRET_NAME} secret'ı güncellendi`);
  return true;
}

/**
 * Şifreli depoya yaz. Anahtar (SECRETS_ADMIN_TOKEN) yoksa ATLANIR (false).
 * Başarısızlıkta fırlatmaz — iki yazma yolundan biri yeter.
 */
function trySetStore(token: string, expiresAt: number): boolean {
  const admin = clean(process.env.SECRETS_ADMIN_TOKEN || "");
  if (!admin) {
    console.warn("   ⚠️  SECRETS_ADMIN_TOKEN yok — şifreli depo ATLANDI.");
    return false;
  }
  try {
    writeStore(encryptStore(token, expiresAt, admin), admin, token);
    console.log(
      `   ✓ Şifreli depo güncellendi (ig-token-store/ig-token.enc.json, bitiş ${new Date(expiresAt).toISOString()})`,
    );
    return true;
  } catch (e) {
    if (e instanceof StoreDisabledError) {
      console.log(`   ℹ️  Şifreli depo atlandı: ${e.message}`);
      return false;
    }
    console.warn(`   ⚠️  Şifreli depo yazılamadı: ${redact(msg(e), token, admin)}`);
    return false;
  }
}

/** Son kullanma tarihi gizli değil → variable. Yazılamazsa koşuyu KIRMA. */
function setExpiresVar(expiresAt: number): void {
  const iso = new Date(expiresAt).toISOString();
  const r = spawnSync(
    "gh",
    ["variable", "set", EXPIRES_VAR, "--body", iso, "--repo", REPO],
    { stdio: ["ignore", "ignore", "inherit"] },
  );
  if (r.status !== 0) {
    console.warn(
      `   ⚠️  ${EXPIRES_VAR} yazılamadı (PAT'te variables:write var mı?) — ` +
        "token KURULDU ama erken uyarı kapalı kalır.",
    );
    return;
  }
  console.log(`   ✓ ${EXPIRES_VAR} = ${iso}`);
}

/**
 * İki yazma yolunun sonucunu değerlendirir. Yalnız İKİSİ de başarısızsa kırar.
 * Variable YALNIZ secret yazıldıysa güncellenir: secret eski kaldıysa variable'ı
 * ileri almak, tüketicinin eski token'ı "geç bitiyor" sanmasına yol açar.
 * Depo yazıldıysa bitiş zaten asset'in içindedir.
 */
function persist(token: string, expiresAt: number): void {
  const secretOk = trySetSecret(token);
  const storeOk = trySetStore(token, expiresAt);
  if (secretOk) setExpiresVar(expiresAt);
  if (!secretOk && !storeOk) {
    throw new Error(
      "token HİÇBİR yere yazılamadı (secret + şifreli depo ikisi de başarısız) — " +
        "yeni token KAYBOLDU; eldeki secret hâlâ geçerli. Bu depo PUBLIC olduğu için depo " +
        "kapalıdır: SECRETS_ADMIN_TOKEN PAT'ine bu depoda Secrets read+write ver.",
    );
  }
  if (!secretOk) {
    console.log(
      "::warning::SECRETS_ADMIN_TOKEN PAT'inde Secrets:write yok — IG_ACCESS_TOKEN secret'ı " +
        "GÜNCELLENEMEDİ. Yenilenen token şifreli depoda (release ig-token-store); " +
        "tüketiciler artık depoyu esas alır, secret yalnız yedektir.",
    );
  } else if (!storeOk) {
    console.log(
      "::warning::Şifreli depo yazılamadı (secret güncellendi) — yayın etkilenmez, " +
        "ama depo bu yenilemeyi içermiyor.",
    );
  }
}

/** Son kullanma anı: önce env (CI'da vars.* ile gelir), sonra gh variable get. */
function readExpiresAt(): number | null {
  let raw = clean(process.env.IG_TOKEN_EXPIRES_AT || "");
  if (!raw) {
    const r = spawnSync("gh", ["variable", "get", EXPIRES_VAR, "--repo", REPO], {
      stdio: ["ignore", "pipe", "ignore"],
      encoding: "utf8",
    });
    if (r.status === 0) raw = clean(String(r.stdout || ""));
  }
  if (!raw) return null;
  const ms = Date.parse(raw);
  return Number.isFinite(ms) ? ms : null;
}

// ─── Girdi ────────────────────────────────────────────────────────────────
/** Mevcut token: yalnız env. (Secret geri OKUNAMAZ — yerelde elle verilir.) */
function currentToken(): string {
  const t = clean(process.env.IG_ACCESS_TOKEN || "");
  if (!t) {
    throw new Error(
      "IG_ACCESS_TOKEN env yok — GitHub secret'ı geri OKUNAMAZ, token elde olmalı.\n\n" +
        "   Elinde token YOKSA (ya da öldüyse) yeni üret ve kur:\n" +
        "     Meta App Dashboard → Instagram → API setup with Instagram login\n" +
        "     → Generate token → sonra:  npm run ig:token\n\n" +
        "   Elinde token VARSA bu kabukta tanımla:\n" +
        "     cmd        : set IG_ACCESS_TOKEN=<token>\n" +
        "     PowerShell : $env:IG_ACCESS_TOKEN = '<token>'\n" +
        "     bash       : export IG_ACCESS_TOKEN='<token>'",
    );
  }
  return t;
}

/** Yeni token: IG_NEW_TOKEN env → stdin. argv'ye YAZILMAZ (history sızıntısı). */
async function readNewToken(): Promise<string> {
  const fromEnv = clean(process.env.IG_NEW_TOKEN || "");
  if (fromEnv) return fromEnv;
  if (process.stdin.isTTY) {
    process.stdout.write("Meta panelinden aldığın token'ı yapıştır + Enter: ");
  }
  // readline KULLANILMIYOR: youtube-reauth.ts yorumundaki Windows takılması.
  return clean(
    await new Promise<string>((resolve, reject) => {
      let buf = "";
      const done = (v: string) => {
        process.stdin.pause();
        resolve(v);
      };
      process.stdin.setEncoding("utf8");
      process.stdin.on("data", (c) => {
        buf += c;
        const i = buf.indexOf("\n");
        if (i >= 0) done(buf.slice(0, i));
      });
      process.stdin.on("end", () => done(buf));
      process.stdin.on("error", reject);
      process.stdin.resume();
    }),
  );
}

// ─── Modlar ───────────────────────────────────────────────────────────────

/** Durum raporu — hiçbir şeyi DEĞİŞTİRMEZ. Ölü/yanlış hesap → exit 1. */
async function modeCheck(): Promise<void> {
  const token = currentToken();
  console.log("🔎 IG token durumu\n");

  const userId = await userIdOf(token); // ölüyse burada 190 fırlar
  guardAccount(userId);
  console.log(`   ✓ Token CANLI ve doğru hesaba bağlı (${userId})`);

  const life = assessIgTokenLife(readExpiresAt(), Date.now());
  const icon = { ok: "✓", warn: "⚠️", expired: "⛔", unknown: "❔" }[life.level];
  console.log(`   ${icon} ${life.message}`);
  if (life.level === "warn") {
    console.log(
      "\n⚠️  Yenileme penceresi açık — şimdi `npm run ig:refresh` çalıştır.",
    );
  }
}

/**
 * Yenilemeye hangi token ile başlanır? Secret ölmüş ama şifreli depodaki token
 * hayattaysa (PAT yüzünden secret yenilenemediği için olağan senaryo) depodan.
 * Sıra: pickToken'ın seçtiği önce, diğeri yedek. Hepsi başarısızsa son hata.
 */
function startCandidates(secretTok: string): string[] {
  const admin = clean(process.env.SECRETS_ADMIN_TOKEN || "");
  if (!admin) return [secretTok];
  try {
    const raw = readStoreRaw();
    if (!raw) return [secretTok];
    const store = decryptStore(raw, admin);
    console.log(`::add-mask::${store.token}`); // token'dan ÖNCE hiçbir satır yok
    const sMs = Date.parse(clean(process.env.IG_TOKEN_EXPIRES_AT || ""));
    const pick = pickToken(
      { token: secretTok, expiresAt: Number.isFinite(sMs) ? sMs : null },
      store,
      Date.now(),
    );
    console.log(`   ℹ️  Başlangıç token'ı: ${pick.source} (${pick.reason})`);
    if (store.token === secretTok) return [secretTok];
    return pick.source === "store"
      ? [store.token, secretTok]
      : [secretTok, store.token];
  } catch (e) {
    console.warn(`   ⚠️  Şifreli depo okunamadı, secret ile devam: ${redact(msg(e), admin)}`);
    return [secretTok];
  }
}

/** Mevcut token'ı yenile → 60 gün daha. CI'da ayda 3 kez otomatik çalışır. */
async function modeRefresh(): Promise<void> {
  const secretTok = currentToken();
  console.log("♻️  IG long-lived token yenileniyor...\n");

  // 1) Elde ne var? (Ölü token'ı yenilemeye çalışıp kafa karıştırıcı hata almayalım.)
  let token = "";
  let lastErr: unknown;
  for (const cand of startCandidates(secretTok)) {
    try {
      const before = await userIdOf(cand);
      guardAccount(before);
      console.log(`   ✓ Mevcut token canlı, hesap doğru (${before})`);
      token = cand;
      break;
    } catch (e) {
      lastErr = e;
      console.warn(`   ⚠️  Aday token kullanılamadı: ${redact(msg(e), cand)}`);
    }
  }
  if (!token) throw lastErr;

  // 2) Yenile.
  const { token: next, expiresAt } = await refreshLongLived(token);
  console.log(`::add-mask::${next}`);

  // 3) YENİ token'ı da doğrula — kırık token'ı ÇALIŞANIN üstüne yazma.
  const after = await userIdOf(next);
  guardAccount(after);
  const life = assessIgTokenLife(expiresAt, Date.now());
  console.log(`   ✓ Yeni token doğrulandı — ${life.message}`);

  // 4) Kalıcılaştır (secret ve/veya şifreli depo).
  persist(next, expiresAt);
  console.log("\n🎉 BİTTİ — IG hattı 60 gün daha çalışır.");
}

/** Panelden alınan YEPYENİ token'ı kur. Token öldüyse TEK kurtarma yolu. */
async function modeNew(): Promise<void> {
  console.log("🆕 Yeni IG token kuruluyor\n");
  const token = await readNewToken();
  if (!token) throw new Error("Token boş geldi — kurulum yapılmadı.");

  const userId = await userIdOf(token);
  guardAccount(userId);
  console.log(`   ✓ Token canlı ve doğru hesaba bağlı (${userId})`);

  // Panel token'ının gerçek bitişini veren API YOK; nominal 60 gün varsayılır.
  // İlk ig:refresh koşusu bunu Meta'nın expires_in'iyle DEĞİŞTİRİR.
  const expiresAt = Date.now() + IG_TOKEN_LIFETIME_DAYS * 86400000;
  console.log(
    `   ℹ️  Bitiş tarihi TAHMİN (panel token'ı nominal ${IG_TOKEN_LIFETIME_DAYS} gün) — ` +
      "ilk yenilemede gerçek değerle düzelir.",
  );

  persist(token, expiresAt);
  console.log(
    "\n🎉 BİTTİ — IG hattı tekrar çalışır. NOT: Meta kuralı gereği token " +
      `${IG_TOKEN_MIN_REFRESH_HOURS} saat dolmadan yenilenemez.`,
  );
}

// ─── Giriş ────────────────────────────────────────────────────────────────
const USAGE = `
Kullanım:
  npm run ig:check     durum raporu (değişiklik yok)
  npm run ig:refresh   mevcut token'ı yenile (+60 gün) → secret + variable
  npm run ig:token     panelden alınan YENİ token'ı kur (token öldüyse)

Token girişi (ig:token): IG_NEW_TOKEN env ya da stdin. Kabuk geçmişine
düşmesin diye argv KABUL EDİLMEZ.
`;

async function main(): Promise<void> {
  const mode = process.argv.slice(2).find((a) => a.startsWith("--")) ?? "--check";
  if (mode === "--check") return modeCheck();
  if (mode === "--refresh") return modeRefresh();
  if (mode === "--new") return modeNew();
  console.error(`Bilinmeyen mod: ${mode}\n${USAGE}`);
  process.exit(2);
}

main().catch((e) => {
  console.error(`\n💥 ${msg(e)}`);
  // Ölü token'da refresh KURTARMAZ — kurtarma yolunu tek seferde söyle.
  if (/expired|"code":\s*190|Session has expired/i.test(msg(e))) {
    console.error(
      "\n   Token ÖLMÜŞ — yenileme penceresi kapandı. Kurtarma:\n" +
        "   1) Meta App Dashboard → Instagram → API setup with Instagram login\n" +
        "   2) 'Generate token' → @pythiamystic hesabıyla onayla\n" +
        "   3) npm run ig:token   (token'ı yapıştır)",
    );
  }
  process.exit(1);
});
