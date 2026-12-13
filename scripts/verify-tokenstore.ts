// ═══════════════════════════════════════════════════════════════════════════
// verify-tokenstore.ts — şifreli IG token deposunu KİLİTLER
//
// Kilitlenenler: şifre round-trip, kurcalama tespiti, seçim kuralı (geç bitiyen
// kazanır), depo yok/bozuk/doğrulanamaz → secret'a düşüş, ve token'ın ham hâliyle
// log/stdout'a ÇIKMAMASI (mask satırı her şeyden önce). Ağ/gh çağrısı YOK.
//
//   npx tsx scripts/verify-tokenstore.ts   (veya: npm run verify:tokenstore)
// ═══════════════════════════════════════════════════════════════════════════

import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  decryptStore,
  guardAccount,
  encryptStore,
  pickToken,
  redact,
  resolveIgToken,
  type ResolveDeps,
  type StoreFile,
} from "./igTokenStore";

let failures = 0;
function check(name: string, got: unknown, want: unknown): void {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  console.log(`  ${ok ? "✅" : "❌"} ${name}`);
  if (!ok) {
    failures++;
    // Test girdileri sahte; yine de ham değer basılmaz.
    console.log(`     got : ${redact(JSON.stringify(got), STORE_TOK, SECRET_TOK)}`);
    console.log(`     want: ${redact(JSON.stringify(want), STORE_TOK, SECRET_TOK)}`);
  }
}
function throws(fn: () => unknown): boolean {
  try {
    fn();
    return false;
  } catch {
    return true;
  }
}

const DAY = 86400000;
const NOW = Date.UTC(2026, 9, 10);
const ADMIN = "github_pat_TESTADMIN_0123456789";
const STORE_TOK = "IGAA_STORE_TOKEN_abcdef123456";
const SECRET_TOK = "IGAA_SECRET_TOKEN_zyxwvu654321";
const ACCOUNT = "17841442281703919"; // test hesabı (IG_USER_ID secret'ını temsil eder)

console.log("── (1) Şifre round-trip ──");
{
  const f = encryptStore(STORE_TOK, NOW + 60 * DAY, ADMIN, NOW);
  check("alanlar: v/iv/tag/ct/expiresAt/updatedAt",
    Object.keys(f).sort(), ["ct", "expiresAt", "iv", "tag", "updatedAt", "v"]);
  check("round-trip token", decryptStore(JSON.stringify(f), ADMIN).token, STORE_TOK);
  check("round-trip bitiş", decryptStore(f, ADMIN).expiresAt, NOW + 60 * DAY);
  check("dosyada düz token YOK", JSON.stringify(f).includes(STORE_TOK), false);
  check("her şifrelemede iv farklı",
    encryptStore(STORE_TOK, NOW, ADMIN).iv !== encryptStore(STORE_TOK, NOW, ADMIN).iv, true);
  check("anahtardaki boşluk/BOM önemsiz",
    decryptStore(f, `﻿ ${ADMIN}\n`).token, STORE_TOK);
}

console.log("\n── (2) Kurcalama tespiti ──");
{
  const f = encryptStore(STORE_TOK, NOW + 60 * DAY, ADMIN, NOW);
  const flip = (b64: string): string => {
    const b = Buffer.from(b64, "base64");
    b[0] ^= 1;
    return b.toString("base64");
  };
  const bad = (patch: Partial<StoreFile>) => throws(() => decryptStore({ ...f, ...patch }, ADMIN));
  check("bozuk tag → hata", bad({ tag: flip(f.tag) }), true);
  check("bozuk ct → hata", bad({ ct: flip(f.ct) }), true);
  check("bozuk iv → hata", bad({ iv: flip(f.iv) }), true);
  check("yanlış anahtar → hata", throws(() => decryptStore(f, ADMIN + "x")), true);
  check("bilinmeyen sürüm → hata", bad({ v: 2 as 1 }), true);
  check("kısa tag → hata", bad({ tag: "AAAA" }), true);
  check("JSON çöp → hata", throws(() => decryptStore("{not json", ADMIN)), true);
  check("boş dosya → hata", throws(() => decryptStore("", ADMIN)), true);
  check("düz alandaki expiresAt oynatılsa KARAR değişmez",
    decryptStore({ ...f, expiresAt: new Date(NOW + 999 * DAY).toISOString() }, ADMIN).expiresAt,
    NOW + 60 * DAY);
  check("hata mesajı token/anahtar içermez",
    (() => {
      try { decryptStore(f, ADMIN + "x"); } catch (e) { return String((e as Error).message); }
      return "";
    })().includes(STORE_TOK), false);
}

console.log("\n── (3) Seçim kuralı ──");
{
  const sec = (exp: number | null) => ({ token: SECRET_TOK, expiresAt: exp });
  const sto = (exp: number) => ({ token: STORE_TOK, expiresAt: exp });
  check("depo daha geç → depo", pickToken(sec(NOW + 10 * DAY), sto(NOW + 60 * DAY), NOW).source, "store");
  check("secret daha geç → secret", pickToken(sec(NOW + 60 * DAY), sto(NOW + 10 * DAY), NOW).source, "secret");
  check("eşit → secret (mevcut davranış)", pickToken(sec(NOW + 30 * DAY), sto(NOW + 30 * DAY), NOW).source, "secret");
  check("depo süresi dolmuş → secret", pickToken(sec(NOW + 1 * DAY), sto(NOW - DAY), NOW).source, "secret");
  check("depo tam sınırda (0 sn) → secret", pickToken(sec(NOW - 5 * DAY), sto(NOW), NOW).source, "secret");
  check("depo yok → secret", pickToken(sec(NOW + 5 * DAY), null, NOW).source, "secret");
  check("secret bitişi bilinmiyor → geçerli depo", pickToken(sec(null), sto(NOW + 60 * DAY), NOW).source, "store");
  check("secret boş + geçerli depo → depo",
    pickToken({ token: "", expiresAt: null }, sto(NOW + 60 * DAY), NOW).source, "store");
}

console.log("\n── (4) resolve: düşüş yolları + token sızıntısı ──");
interface Run { source: string; out: string[]; env: string[]; order: string[] }
async function run(over: {
  env?: NodeJS.ProcessEnv;
  store?: () => string | null;
  verify?: (t: string) => Promise<string>;
}): Promise<Run> {
  const out: string[] = [];
  const env: string[] = [];
  const order: string[] = [];
  const deps: ResolveDeps = {
    env: {
      IG_ACCESS_TOKEN: SECRET_TOK,
      IG_TOKEN_EXPIRES_AT: new Date(NOW + 20 * DAY).toISOString(),
      SECRETS_ADMIN_TOKEN: ADMIN,
      IG_USER_ID: ACCOUNT,
      ...over.env,
    },
    now: NOW,
    readStoreRaw: over.store ?? (() => JSON.stringify(encryptStore(STORE_TOK, NOW + 60 * DAY, ADMIN, NOW))),
    verify: over.verify ?? (async () => ACCOUNT),
    emit: (l) => { out.push(l); order.push("out"); },
    appendEnv: (l) => { env.push(l); order.push("env"); },
  };
  const r = await resolveIgToken(deps);
  return { source: r.source, out, env, order };
}
/** Token yalnız ::add-mask:: ve GITHUB_ENV satırlarında geçebilir. */
const leaks = (r: Run): boolean =>
  r.out.some((l) => !l.startsWith("::add-mask::") && (l.includes(STORE_TOK) || l.includes(SECRET_TOK) || l.includes(ADMIN)));

async function main(): Promise<void> {
{
  const r = await run({});
  check("depo geçerli + doğrulandı → store", r.source, "store");
  check("GITHUB_ENV: token + bitiş",
    r.env, [`IG_TOKEN_RESOLVED=${STORE_TOK}`, `IG_TOKEN_EXPIRES_RESOLVED=${new Date(NOW + 60 * DAY).toISOString()}`]);
  check("İLK stdout satırı ::add-mask::", r.out[0], `::add-mask::${STORE_TOK}`);
  check("mask, ilk GITHUB_ENV yazımından ÖNCE", r.order.indexOf("out") < r.order.indexOf("env"), true);
  check("token başka hiçbir stdout satırında YOK", leaks(r), false);
}
{
  const r = await run({ store: () => null });
  check("depo yok → secret, env'e dokunulmaz", [r.source, r.env.length], ["secret", 0]);
  check("depo yok → mask/uyarı yok, sızıntı yok", [r.out.some((l) => l.startsWith("::add-mask::")), leaks(r)], [false, false]);
}
{
  const f = encryptStore(STORE_TOK, NOW + 60 * DAY, ADMIN, NOW);
  const r = await run({ store: () => JSON.stringify({ ...f, tag: Buffer.alloc(16).toString("base64") }) });
  check("kurcalanmış depo → secret + ::warning::",
    [r.source, r.env.length, r.out.some((l) => l.startsWith("::warning::"))], ["secret", 0, true]);
  check("kurcalanmış depo → sızıntı yok", leaks(r), false);
}
{
  const r = await run({ store: () => "çöp{{{" });
  check("bozuk depo → secret", [r.source, r.env.length], ["secret", 0]);
}
{
  const r = await run({ store: () => { throw new Error("gh release download BAŞARISIZ — HTTP 502"); } });
  check("depo okuma hatası → secret + ::warning::",
    [r.source, r.env.length, r.out.some((l) => l.startsWith("::warning::"))], ["secret", 0, true]);
}
{
  const r = await run({ env: { SECRETS_ADMIN_TOKEN: "" }, store: () => { throw new Error("ÇAĞRILMAMALI"); } });
  check("SECRETS_ADMIN_TOKEN yok → depo atlanır, secret", [r.source, r.env.length], ["secret", 0]);
}
{
  const r = await run({ env: { SECRETS_ADMIN_TOKEN: ADMIN + "-ROTATED" } });
  check("PAT döndürüldü (anahtar değişti) → secret", [r.source, r.env.length], ["secret", 0]);
}
{
  const r = await run({ verify: async () => { throw new Error(`IG GET me → boom ${STORE_TOK}`); } });
  check("/me başarısız → secret (hata mesajındaki token silinir)",
    [r.source, r.env.length, leaks(r)], ["secret", 0, false]);
}
{
  const r = await run({ verify: async () => "999" });
  check("YANLIŞ hesap → secret, token yazılmaz", [r.source, r.env.length], ["secret", 0]);
}
{
  const r = await run({ env: { IG_USER_ID: "" } });
  check("IG_USER_ID yok → hesap doğrulanamaz ama /me canlıysa depo kullanılır (uyarı notu ile)",
    [r.source, r.env.length, r.out.some((l) => l.includes("doğrulanamadı")), leaks(r)], ["store", 2, true, false]);
}
{
  check("guardAccount: eşleşen → ok", guardAccount(ACCOUNT, ACCOUNT), "ok");
  check("guardAccount: boşluk/BOM önemsiz", guardAccount(ACCOUNT, `\uFEFF ${ACCOUNT}\n`), "ok");
  check("guardAccount: farklı → hata", throws(() => guardAccount("999", ACCOUNT)), true);
  check("guardAccount: boş userId + dolu beklenen → hata", throws(() => guardAccount("", ACCOUNT)), true);
  check("guardAccount: beklenen yok → unchecked", guardAccount("999", ""), "unchecked");
  check("guardAccount: beklenen undefined → unchecked", guardAccount("999", undefined), "unchecked");
}
{
  const r = await run({ env: { IG_TOKEN_EXPIRES_AT: new Date(NOW + 90 * DAY).toISOString() } });
  check("secret daha geç bitiyor → secret, doğrulama bile yok", [r.source, r.env.length], ["secret", 0]);
}
{
  const r = await run({ store: () => JSON.stringify(encryptStore(STORE_TOK, NOW - DAY, ADMIN, NOW)) });
  check("depodaki token süresi dolmuş → secret", [r.source, r.env.length, leaks(r)], ["secret", 0, false]);
}

console.log("\n── (5) Gerçek betik: stdout/stderr + GITHUB_ENV ──");
{
  // Gerçek giriş noktası; PATH boş → gh bulunamaz → depo okuma hatası → secret.
  const dir = mkdtempSync(join(tmpdir(), "igverify-"));
  try {
    const envFile = join(dir, "github_env");
    writeFileSync(envFile, "");
    const tsxCli = require.resolve("tsx/cli");
    const base = {
      PATH: join(dir, "bos"),
      GITHUB_ENV: envFile,
      GITHUB_REPOSITORY: "o/r",
      IG_ACCESS_TOKEN: SECRET_TOK,
    };
    for (const [name, extra] of [
      ["anahtarsız", {}],
      ["anahtarlı + gh yok", { SECRETS_ADMIN_TOKEN: ADMIN }],
    ] as const) {
      const r = spawnSync(process.execPath, [tsxCli, "scripts/ig-token-resolve.ts"], {
        env: { ...base, ...extra },
        encoding: "utf8",
        timeout: 60_000,
      });
      const all = `${r.stdout}\n${r.stderr}`;
      check(`${name}: exit 0`, r.status, 0);
      check(`${name}: çıktıda secret/anahtar YOK`,
        [all.includes(SECRET_TOK), all.includes(ADMIN)], [false, false]);
      check(`${name}: GITHUB_ENV boş kaldı`, readFileSync(envFile, "utf8"), "");
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

console.log("\n── (6) Depo yalnız PRIVATE depoda: sahte gh ile ──");
if (process.platform === "win32") {
  console.log("  ⏭️  Windows: sahte gh betiği (sh) atlandı — CI'da koşar.");
} else {
  // gh'nin yerine geçen sh betiği: çağrıları kayda geçirir, `api` için görünürlüğü söyler.
  const dir = mkdtempSync(join(tmpdir(), "igverify6-"));
  try {
    const tsxCli = require.resolve("tsx/cli");
    const bin = join(dir, "bin");
    const logFile = join(dir, "calls.log");
    const envFile = join(dir, "github_env");
    writeFileSync(envFile, "");
    mkdirSync(bin, { recursive: true });
    for (const [name, isPrivate] of [["PUBLIC depo", "false"], ["PRIVATE depo (release yok)", "true"]] as const) {
      writeFileSync(logFile, "");
      writeFileSync(
        join(bin, "gh"),
        `#!/bin/sh\necho "$1 $2" >> "${logFile}"\n` +
          `if [ "$1" = "api" ]; then echo ${isPrivate}; exit 0; fi\n` +
          `echo "release not found" >&2; exit 1\n`,
        { mode: 0o755 },
      );
      const r = spawnSync(process.execPath, [tsxCli, "scripts/ig-token-resolve.ts"], {
        env: {
          PATH: bin,
          GITHUB_ENV: envFile,
          GITHUB_REPOSITORY: "o/r",
          IG_ACCESS_TOKEN: SECRET_TOK,
          SECRETS_ADMIN_TOKEN: ADMIN,
        },
        encoding: "utf8",
        timeout: 60_000,
      });
      const calls = readFileSync(logFile, "utf8");
      const all = `${r.stdout}\n${r.stderr}`;
      check(`${name}: exit 0, secret kullanılır (GITHUB_ENV boş)`, [r.status, readFileSync(envFile, "utf8")], [0, ""]);
      check(`${name}: çıktıda secret/anahtar YOK`, [all.includes(SECRET_TOK), all.includes(ADMIN)], [false, false]);
      check(
        `${name}: release indirme ${isPrivate === "true" ? "DENENİR" : "HİÇ denenmez"}`,
        calls.includes("release download"),
        isPrivate === "true",
      );
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

console.log();
if (failures === 0) {
  console.log("🔒 TOKEN DEPOSU KİLİTLİ — şifre, seçim ve düşüş yolları doğrulandı.");
} else {
  console.error(`💥 ${failures} token deposu kontrolü BAŞARISIZ — regresyon var, düzelt.`);
  process.exit(1);
}
}

main().catch((e) => {
  console.error(`💥 ${(e as Error).message}`);
  process.exit(1);
});
