// ═══════════════════════════════════════════════════════════════════════════
// ig-token-resolve.ts — koşu başında en iyi IG token'ı seç, GITHUB_ENV'e yaz
//
// IG_TOKEN_RESOLVED / IG_TOKEN_EXPIRES_RESOLVED üretir; IG_ACCESS_TOKEN kullanan her adımdan ÖNCE çalışır (daily-video, video-analytics, ig-check).
// Şifreli depodaki token secret'tan daha geç bitiyorsa ve /me ile doğrulanırsa
// onu verir; aksi hâlde HİÇBİR ŞEY yazmaz ve tüketici adımlar secret'a düşer (env.IG_TOKEN_RESOLVED boş)
// kalır. Her durumda exit 0 — bu adım yayını ASLA durdurmaz.
// Ayrıntı ve güvenlik notları: igTokenStore.ts
// ═══════════════════════════════════════════════════════════════════════════

import { appendFileSync } from "node:fs";
import {
  msg,
  readStoreRaw,
  resolveIgToken,
  userIdOf,
} from "./igTokenStore";

async function main(): Promise<void> {
  const envFile = process.env.GITHUB_ENV;
  await resolveIgToken({
    env: process.env,
    now: Date.now(),
    readStoreRaw,
    verify: userIdOf,
    emit: (l) => console.log(l),
    appendEnv: (l) => {
      if (!envFile) {
        console.log("::warning::ig-token-resolve: GITHUB_ENV yok — yerel koşu, env yazılmadı.");
        return;
      }
      appendFileSync(envFile, `${l}\n`);
    },
  });
}

main().catch((e) => {
  // Beklenmeyen hata bile yayını durdurmaz; mesaj token içeremez (token yalnız
  // resolveIgToken içinde elde edilir ve orada redact edilir).
  console.log(`::warning::ig-token-resolve beklenmedik hata: ${msg(e).slice(0, 200)} — secret kullanılacak.`);
});
