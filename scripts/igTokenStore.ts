// ═══════════════════════════════════════════════════════════════════════════
// igTokenStore.ts — IG token için ŞİFRELİ depo + token seçimi
//
// Sorun: yenilenen token'ı `gh secret set` ile yazmak Secrets:write yetkili PAT
// ister (403 "Resource not accessible by personal access token"); yetki yoksa
// yeni token HER koşuda çöpe gidiyordu. Çözüm: yenilenen token, workflow'un
// kendi GITHUB_TOKEN'ıyla (contents:write) bu PRIVATE depodaki bir release
// asset'ine ŞİFRELİ yazılır; tüketiciler (günlük yayın, analitik) koşu başında
// oradan okur.
//
// Şifre: AES-256-GCM, anahtar = SHA-256(SECRETS_ADMIN_TOKEN). O secret depoda
// zaten var ve sabit; token'ın kendisi depoda DÜZ metin olarak hiçbir yerde yok.
// Anahtar (SECRETS_ADMIN_TOKEN) ve token HİÇBİR ZAMAN loglanmaz.
//
// PYTHIA FARKI (Conveyor'dan BİLİNÇLİ): bu depo PUBLIC (PostPeer release mp4'lerini
// token'sız çekiyor). Public bir release asset'i HERKES indirebilir; şifreli de
// olsa token oraya konmaz. Bu yüzden depo burada DEVRE DIŞI: readStoreRaw null
// döner, writeStore reddeder, yenileme yalnız `gh secret set` (SECRETS_ADMIN_TOKEN
// PAT'inde Secrets:write ŞART) ile çalışır. Depo private yapılırsa kod aynen devreye girer.
//
// Güvenlik ağı: depo/anahtar/çözme/doğrulama — herhangi bir şey ters giderse
// tüketici sessizce (yalnız ::warning::) eldeki IG_ACCESS_TOKEN secret'ına döner.
// Yani depo ARIZALANSA bile yayın, bugünkü davranıştan kötü olmaz.
// ═══════════════════════════════════════════════════════════════════════════

import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "node:crypto";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// upload-instagram.ts ile AYNI taban: sürümsüz graph.instagram.com.
const IG_BASE = "https://graph.instagram.com";

export const STORE_TAG = "ig-token-store";
export const STORE_ASSET = "ig-token.enc.json";
const AAD = Buffer.from("ig-token-store:v1");

/** BOM + kenar boşluğu temizliği (secret kopyala-yapıştırında sık). */
export const clean = (s: string): string => s.replace(/^﻿/, "").trim();
export const msg = (e: unknown): string =>
  e instanceof Error ? e.message : String(e);

/** Hata/log metninden verilen gizlileri siler (savunma katmanı). */
export function redact(text: string, ...secrets: (string | undefined)[]): string {
  let out = text;
  for (const s of secrets) {
    if (s && s.length >= 6) out = out.split(s).join("***");
  }
  return out;
}

// ─── IG API ───────────────────────────────────────────────────────────────
export async function igGet(
  path: string,
  params: Record<string, string>,
): Promise<any> {
  const qs = new URLSearchParams(params);
  const res = await fetch(`${IG_BASE}/${path}?${qs}`, {
    signal: AbortSignal.timeout(20_000),
  });
  const json: any = await res.json().catch(() => ({}));
  if (!res.ok || json?.error) {
    throw new Error(`IG GET ${path} → ${JSON.stringify(json?.error ?? json)}`);
  }
  return json;
}

/** Token hangi hesaba bağlı? Canlılık testi de budur (ölü token 190 verir). */
export async function userIdOf(token: string): Promise<string> {
  const me = await igGet("me", {
    fields: "user_id,username",
    access_token: token,
  });
  return String(me.user_id ?? me.id ?? "");
}

// ─── HESAP GUARD ──────────────────────────────────────────────────────────
// Yanlış hesabın token'ı ne secret'a ne depoya yazılabilir, ne de yayında
// kullanılabilir. Pythia'da beklenen hesap kodda SABİT DEĞİL: IG_USER_ID
// secret'ından (env) gelir — upload-instagram.ts ile ig-check.yml'in zaten
// kullandığı değer. Env boşsa doğrulanacak hedef yoktur: "unchecked" döner
// (token yine de /me ile canlılığı sınanmış olur) ve çağıran uyarı basar.
// Env DOLUYSA ve /me user_id'si farklıysa FIRLATIR.
export function guardAccount(
  userId: string,
  expectedRaw: string | undefined = process.env.IG_USER_ID,
): "ok" | "unchecked" {
  const expected = clean(expectedRaw || "");
  if (!expected) return "unchecked";
  if (userId !== expected) {
    throw new Error(
      `🔒 IG HESAP GUARD: token ${userId || "?"} hesabına bağlı, beklenen ` +
        `${expected} (IG_USER_ID, @pythiamystic) — YANLIŞ hesap, token KURULMADI.`,
    );
  }
  return "ok";
}

// ─── Şifreleme (SAF) ──────────────────────────────────────────────────────
export interface StoreFile {
  v: 1;
  iv: string; // base64, 12 bayt
  tag: string; // base64, 16 bayt (GCM kimlik etiketi)
  ct: string; // base64 — içinde {t: token, e: bitiş ms}
  /** Bilgi amaçlı düz kopya; KARAR şifreli içerikteki değerden alınır. */
  expiresAt: string;
  updatedAt: string;
}

export interface StoredToken {
  token: string;
  /** Son kullanma anı (ms). */
  expiresAt: number;
}

export const deriveKey = (adminToken: string): Buffer =>
  createHash("sha256").update(clean(adminToken), "utf8").digest();

export function encryptStore(
  token: string,
  expiresAtMs: number,
  adminToken: string,
  nowMs: number = Date.now(),
): StoreFile {
  if (!clean(adminToken)) throw new Error("şifre anahtarı (SECRETS_ADMIN_TOKEN) boş");
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", deriveKey(adminToken), iv, {
    authTagLength: 16,
  });
  c.setAAD(AAD);
  const plain = JSON.stringify({ t: token, e: expiresAtMs });
  const ct = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  return {
    v: 1,
    iv: iv.toString("base64"),
    tag: c.getAuthTag().toString("base64"),
    ct: ct.toString("base64"),
    expiresAt: new Date(expiresAtMs).toISOString(),
    updatedAt: new Date(nowMs).toISOString(),
  };
}

/** Çözemezse (yanlış anahtar, bozuk/kurcalanmış dosya, eski sürüm) FIRLATIR. */
export function decryptStore(raw: string | object, adminToken: string): StoredToken {
  const fail = (why: string): never => {
    throw new Error(`token deposu çözülemedi (${why})`);
  };
  let f: any;
  try {
    f = typeof raw === "string" ? JSON.parse(raw) : raw;
  } catch {
    return fail("JSON bozuk");
  }
  if (!f || f.v !== 1) return fail("desteklenmeyen sürüm");
  const iv = Buffer.from(String(f.iv ?? ""), "base64");
  const tag = Buffer.from(String(f.tag ?? ""), "base64");
  const ct = Buffer.from(String(f.ct ?? ""), "base64");
  if (iv.length !== 12 || tag.length !== 16 || ct.length === 0) {
    return fail("alan uzunlukları hatalı");
  }
  let plain: string;
  try {
    const d = createDecipheriv("aes-256-gcm", deriveKey(adminToken), iv, {
      authTagLength: 16,
    });
    d.setAAD(AAD);
    d.setAuthTag(tag);
    plain = Buffer.concat([d.update(ct), d.final()]).toString("utf8");
  } catch {
    return fail("etiket uyuşmuyor: anahtar yanlış ya da dosya kurcalanmış");
  }
  let p: any;
  try {
    p = JSON.parse(plain);
  } catch {
    return fail("içerik bozuk");
  }
  const token = clean(String(p?.t ?? ""));
  const expiresAt = Number(p?.e);
  // GITHUB_ENV satırına güvenle yazılabilmeli: boşluk/satır sonu YASAK.
  if (!/^\S{8,}$/.test(token) || !Number.isFinite(expiresAt)) {
    return fail("içerik geçersiz");
  }
  return { token, expiresAt };
}

// ─── Seçim (SAF) ──────────────────────────────────────────────────────────
export interface TokenCandidate {
  token: string;
  /** Bilinmiyorsa null. */
  expiresAt: number | null;
}

export interface Pick {
  source: "store" | "secret";
  reason: string;
}

/**
 * Hangi token kullanılsın? Kural: depodaki token GEÇERLİ (süresi dolmamış) ve
 * secret'tan KESİN DAHA GEÇ bitiyorsa depo; aksi hâlde secret. Secret'ın bitişi
 * bilinmiyorsa (variable boş) depo kazanır — depo token'ı hep secret'ın
 * soyundan (yenilemesi) gelir. Eşitlikte secret: bugünkü davranış korunur.
 */
export function pickToken(
  secret: TokenCandidate,
  store: StoredToken | null,
  nowMs: number,
): Pick {
  if (!store) return { source: "secret", reason: "depo yok" };
  if (!(store.expiresAt > nowMs)) {
    return { source: "secret", reason: "depodaki token'ın süresi dolmuş" };
  }
  if (!secret.token) {
    return { source: "store", reason: "secret boş, depo geçerli" };
  }
  if (secret.expiresAt !== null && secret.expiresAt >= store.expiresAt) {
    return { source: "secret", reason: "secret depodan geç/eşit bitiyor" };
  }
  return { source: "store", reason: "depo daha geç bitiyor" };
}

// ─── Depo I/O (gh CLI) ────────────────────────────────────────────────────
export const storeRepo = (): string =>
  process.env.GITHUB_REPOSITORY ||
  process.env.GH_REPO ||
  "berkayberatsonmez/pythia-video-bot";

/**
 * Depo işlemleri otomatik GITHUB_TOKEN ile yapılır (contents:write). GH_TOKEN
 * refresh adımında Secrets PAT'idir ve release'e yazma yetkisi GEREKMEZ —
 * GITHUB_TOKEN verilmişse o öne geçer. Yerelde ikisi de yoksa `gh auth` kalır.
 */
function ghEnv(): NodeJS.ProcessEnv {
  const env = { ...process.env };
  const t = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
  if (t) env.GH_TOKEN = t;
  return env;
}

function gh(args: string[]): string {
  const r = spawnSync("gh", args, {
    encoding: "utf8",
    timeout: 90_000,
    env: ghEnv(),
    windowsHide: true,
  });
  if (r.error || r.status !== 0) {
    const why = r.error
      ? r.error.message
      : String(r.stderr || "").trim().split("\n")[0].slice(0, 200);
    throw new Error(`gh ${args[0]} ${args[1]} BAŞARISIZ — ${why || "bilinmeyen hata"}`);
  }
  return String(r.stdout || "");
}

/**
 * Depo PRIVATE mı? REST ile sorulur (GraphQL gerektirmez). Pythia deposu PUBLIC
 * (PostPeer mp4'leri token'sız çeker); public bir release'e şifreli de olsa token
 * konmaz — depo orada DEVRE DIŞIDIR ve yenileme yalnız secret yoluyla çalışır.
 * Depo bir gün private olursa kod değişmeden devreye girer.
 */
export function isStoreRepoPrivate(): boolean {
  const out = gh(["api", `repos/${storeRepo()}`, "--jq", ".private"]).trim();
  return out === "true";
}

function assertPrivateRepo(): string {
  if (!isStoreRepoPrivate()) {
    throw new StoreDisabledError(
      "token deposu yalnız PRIVATE depoda kullanılır (bu depo PUBLIC) — depo devre dışı",
    );
  }
  return storeRepo();
}

/** Depo bu repoda KAPALI (public) — hata değil, tasarım gereği. */
export class StoreDisabledError extends Error {}

/**
 * Şifreli dosyanın ham metni. Release/asset yoksa YA DA depo devre dışıysa (public
 * repo) null; diğer hatalar fırlar.
 */
export function readStoreRaw(): string | null {
  let repo: string;
  try {
    repo = assertPrivateRepo();
  } catch (e) {
    if (e instanceof StoreDisabledError) return null;
    throw e;
  }
  const dir = mkdtempSync(join(tmpdir(), "igstore-"));
  try {
    const out = join(dir, STORE_ASSET);
    // Asset değişirken kısa bir pencere olabilir → 3 deneme.
    let last: unknown;
    for (let i = 0; i < 3; i++) {
      try {
        gh([
          "release", "download", STORE_TAG,
          "--repo", repo, "--pattern", STORE_ASSET,
          "--output", out, "--clobber",
        ]);
        return readFileSync(out, "utf8");
      } catch (e) {
        last = e;
        if (/release not found|asset.*not found|no assets match/i.test(msg(e))) {
          return null;
        }
        if (i < 2) spawnSync(process.execPath, ["-e", "setTimeout(()=>{},2000)"]);
      }
    }
    throw last;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/**
 * Şifreli dosyayı release asset'i olarak yazar (release yoksa PRERELEASE olarak
 * açar, "latest" yapmaz). Yazdıktan sonra GERİ OKUYUP çözer: "yazıldı" demek,
 * tüketicinin gerçekten okuyabildiği anlamına gelsin.
 */
export function writeStore(file: StoreFile, adminToken: string, expectToken: string): void {
  const repo = assertPrivateRepo();
  try {
    gh(["release", "view", STORE_TAG, "--repo", repo]);
  } catch {
    try {
      gh([
        "release", "create", STORE_TAG, "--repo", repo,
        "--title", "IG token deposu (şifreli)",
        "--notes", "AES-256-GCM şifreli IG token. Elle DEĞİŞTİRME — instagram-token-refresh yazar.",
        "--prerelease", "--latest=false",
      ]);
    } catch {
      gh(["release", "view", STORE_TAG, "--repo", repo]); // eşzamanlı yaratıcı zararsız
    }
  }
  const dir = mkdtempSync(join(tmpdir(), "igstore-"));
  try {
    const path = join(dir, STORE_ASSET);
    writeFileSync(path, JSON.stringify(file), { mode: 0o600 });
    gh(["release", "upload", STORE_TAG, path, "--repo", repo, "--clobber"]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  const raw = readStoreRaw();
  if (!raw || decryptStore(raw, adminToken).token !== expectToken) {
    throw new Error("depo geri okuma doğrulaması BAŞARISIZ");
  }
}

// ─── Tüketici akışı ───────────────────────────────────────────────────────
export interface ResolveDeps {
  env: NodeJS.ProcessEnv;
  now: number;
  readStoreRaw: () => string | null;
  verify: (token: string) => Promise<string>;
  /** stdout satırı (workflow komutları dahil). */
  emit: (line: string) => void;
  /** $GITHUB_ENV'e eklenecek satır. */
  appendEnv: (line: string) => void;
}

export interface ResolveResult {
  source: "store" | "secret";
}

/**
 * Koşu başında en iyi token'ı seçer. ASLA fırlatmaz: her hatada secret'a döner
 * ve yalnız ::warning:: yazar.
 * SIRA ÖNEMLİ: çözülen token için ::add-mask:: ilk satırdır — ondan önce
 * token'ı içerebilecek hiçbir satır yazılmaz.
 */
export async function resolveIgToken(d: ResolveDeps): Promise<ResolveResult> {
  const secretTok = clean(d.env.IG_ACCESS_TOKEN || "");
  const expRaw = clean(d.env.IG_TOKEN_EXPIRES_AT || "");
  const expMs = expRaw ? Date.parse(expRaw) : NaN;
  const secret: TokenCandidate = {
    token: secretTok,
    expiresAt: Number.isFinite(expMs) ? expMs : null,
  };
  const admin = clean(d.env.SECRETS_ADMIN_TOKEN || "");
  const warn = (m: string, ...hide: string[]) =>
    d.emit(`::warning::ig-token-resolve: ${redact(m, secretTok, admin, ...hide)} — IG_ACCESS_TOKEN secret'ı kullanılacak.`);

  if (!admin) {
    d.emit("ig-token-resolve: SECRETS_ADMIN_TOKEN yok — depo atlandı, secret kullanılıyor.");
    return { source: "secret" };
  }

  let store: StoredToken | null = null;
  try {
    const raw = d.readStoreRaw();
    if (!raw) {
      d.emit("ig-token-resolve: depoda token yok (yenileme henüz yazmadı ya da depo devre dışı: public repo) — secret kullanılıyor.");
      return { source: "secret" };
    }
    store = decryptStore(raw, admin);
  } catch (e) {
    warn(msg(e));
    return { source: "secret" };
  }

  d.emit(`::add-mask::${store.token}`); // BAŞKA HİÇBİR ŞEYDEN ÖNCE
  const pick = pickToken(secret, store, d.now);
  if (pick.source === "secret") {
    d.emit(`ig-token-resolve: secret seçildi (${pick.reason}).`);
    return { source: "secret" };
  }
  try {
    const id = await d.verify(store.token);
    if (guardAccount(id, d.env.IG_USER_ID) === "unchecked") {
      d.emit("ig-token-resolve: IG_USER_ID yok — hesap eşleşmesi doğrulanamadı (yalnız /me canlılığı).");
    }
  } catch (e) {
    warn(`depodaki token doğrulanamadı: ${msg(e)}`, store.token);
    return { source: "secret" };
  }
  d.appendEnv(`IG_TOKEN_RESOLVED=${store.token}`);
  d.appendEnv(`IG_TOKEN_EXPIRES_RESOLVED=${new Date(store.expiresAt).toISOString()}`);
  d.emit(
    `ig-token-resolve: depodaki token seçildi (${pick.reason}), bitiş ${new Date(store.expiresAt).toISOString()}.`,
  );
  return { source: "store" };
}
