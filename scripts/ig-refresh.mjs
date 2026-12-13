import {
  createCipheriv,
  createDecipheriv,
  hkdfSync,
  randomBytes,
} from "node:crypto";
import {
  appendFileSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";

// Public repository: only authenticated ciphertext leaves the runner.
// Replacing IG_ACCESS_TOKEN manually invalidates all older snapshots.
function key(master, seed) {
  assert.ok(/^[a-f0-9]{64}$/.test(master) && seed);
  return hkdfSync(
    "sha256",
    Buffer.from(master, "hex"),
    seed,
    "pythiamystic/ig/v1",
    32,
  );
}
function seal(k, data) {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", k, iv);
  const body = Buffer.concat([c.update(JSON.stringify(data)), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), body]);
}
function open(k, raw) {
  const d = createDecipheriv("aes-256-gcm", k, raw.subarray(0, 12));
  d.setAuthTag(raw.subarray(12, 28));
  return JSON.parse(
    Buffer.concat([d.update(raw.subarray(28)), d.final()]).toString(),
  );
}
function gh(...args) {
  return execFileSync("gh", args, {
    encoding: "utf8",
    timeout: 15000,
    stdio: ["ignore", "pipe", "pipe"],
    env: {
      PATH: process.env.PATH,
      HOME: process.env.HOME,
      GH_TOKEN: process.env.GH_TOKEN,
    },
  }).trim();
}
function latest(k) {
  const repo = process.env.GITHUB_REPOSITORY;
  const rows = JSON.parse(
    gh(
      "api",
      "repos/" + repo + "/actions/artifacts?name=ig-renewed-v1&per_page=20",
    ),
  ).artifacts;
  for (const row of rows
    .filter((a) => !a.expired && a.workflow_run?.head_branch === "main")
    .slice(0, 3)) {
    const dir = mkdtempSync(join(tmpdir(), "ig-"));
    try {
      gh(
        "run",
        "download",
        String(row.workflow_run.id),
        "-R",
        repo,
        "-n",
        "ig-renewed-v1",
        "-D",
        dir,
      );
      const data = open(k, readFileSync(join(dir, "ig.enc")));
      if (data.expires > Date.now()) return data.token;
    } catch {
      console.log("::warning::Eski veya okunamayan şifreli kayıt atlandı.");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }
}
async function api(path, params) {
  const r = await fetch(
    "https://graph.instagram.com/" + path + "?" + new URLSearchParams(params),
    { signal: AbortSignal.timeout(20000), redirect: "error" },
  );
  if (!r.ok) throw Error();
  return r.json();
}
async function verify(token) {
  if (!token || !/^[a-zA-Z0-9._~-]+$/.test(token)) throw Error();
  const me = await api("me", {
    fields: "user_id,username",
    access_token: token,
  });
  if (
    me.username !== "pythiamystic" ||
    !me.user_id ||
    String(me.user_id) !== process.env.IG_USER_ID?.trim()
  )
    throw Error();
}
async function main(mode) {
  if (mode === "test") {
    const master = randomBytes(32).toString("hex"),
      k = key(master, "one");
    const enc = seal(k, { token: "sample" });
    assert.equal(open(k, enc).token, "sample");
    assert.throws(() => open(key(master, "two"), enc));
    enc[29] ^= 1;
    assert.throws(() => open(k, enc));
    return;
  }
  const seed = process.env.IG_ACCESS_TOKEN?.trim();
  const k = key(process.env.IG_TOKEN_STORE_KEY, seed);
  let current = latest(k);
  if (current) {
    console.log("::add-mask::" + current);
    try {
      await verify(current);
    } catch {
      console.log("::warning::Yenilenen token doğrulanamadı.");
      current = null;
    }
  }
  if (!current) {
    await verify(seed);
    current = seed;
  }
  console.log(
    "@pythiamystic doğrulandı / " +
      (current === seed ? "GitHub secret" : "yenilenen token"),
  );
  if (mode === "resolve") {
    appendFileSync(
      process.env.GITHUB_ENV,
      "IG_TOKEN_RESOLVED=" + current + "\n",
    );
    return;
  }
  if (mode === "check") {
    assert.ok(open(k, seal(k, { token: current })).token === current);
    console.log("Şifreleme kontrolü başarılı.");
    return;
  }
  if (mode !== "refresh") throw Error();
  const res = await api("refresh_access_token", {
    grant_type: "ig_refresh_token",
    access_token: current,
  });
  const token = res.access_token;
  if (
    !token ||
    !Number.isFinite(+res.expires_in) ||
    +res.expires_in < 86400 * 12
  )
    throw Error();
  console.log("::add-mask::" + token);
  await verify(token);
  const expires = Date.now() + 1000 * Number(res.expires_in);
  const file = join(process.env.RUNNER_TEMP, "ig.enc");
  writeFileSync(file, seal(k, { token, expires }), { mode: 0o600 });
  assert.ok(open(k, readFileSync(file)).token === token);
  console.log("Yenilendi. Bitiş " + new Date(expires).toISOString());
}
main(process.argv[2]).catch(() => {
  console.error(
    "::error::Instagram doğrulama, saklama veya yenileme başarısız. ig-check çalıştırın.",
  );
  process.exitCode = 1;
});
