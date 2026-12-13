// ═══════════════════════════════════════════════════════════════════════════
// verify-guards.ts — IG token ömrü kararını (igTokenLife.assessIgTokenLife) KİLİTLER
//
// 9 Ara 2026 kazası: token 60 günde sessizce öldü, 9–12 Ara arası 7 IG paylaşımı
// düştü ve kimse ölmeden UYARMADI. Bu betik uyarı eşiklerini sabitler; regresyon
// olursa nonzero exit.
//
//   npx tsx scripts/verify-guards.ts   (veya: npm run verify:guards)
// ═══════════════════════════════════════════════════════════════════════════

import {
  assessIgTokenLife,
  IG_TOKEN_WARN_DAYS,
  IG_TOKEN_LIFETIME_DAYS,
  IG_TOKEN_MIN_REFRESH_HOURS,
} from "./igTokenLife";

let failures = 0;
function check(name: string, got: unknown, want: unknown): void {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  console.log(`  ${ok ? "✅" : "❌"} ${name}`);
  if (!ok) {
    failures++;
    console.log(`     got : ${JSON.stringify(got)}`);
    console.log(`     want: ${JSON.stringify(want)}`);
  }
}

console.log("── Meta sabitleri ──");
check("nominal ömür 60 gün", IG_TOKEN_LIFETIME_DAYS, 60);
check("refresh için en az 24 saat", IG_TOKEN_MIN_REFRESH_HOURS, 24);

console.log("── IG long-lived token ömrü (60 gün, sessiz ölüm) ──");
{
  // 9 Ara 2026 kazası: token öldü, 7 IG paylaşımı düştü ve kimse
  // ölmeden UYARMADI. Aşağısı o uyarının eşiklerini kilitler.
  const DAY = 86400000;
  const now = Date.parse("2026-12-14T12:00:00Z");
  check(
    "60 günlük taze token → ok",
    assessIgTokenLife(now + IG_TOKEN_LIFETIME_DAYS * DAY, now).level,
    "ok",
  );
  check(
    `tam ${IG_TOKEN_WARN_DAYS} gün → henüz uyarı yok`,
    assessIgTokenLife(now + IG_TOKEN_WARN_DAYS * DAY, now).level,
    "ok",
  );
  check(
    "eşiğin 1 gün altı → UYARI",
    assessIgTokenLife(now + (IG_TOKEN_WARN_DAYS - 1) * DAY, now).level,
    "warn",
  );
  // Yenileme cron'u 1/11/21 → iki deneme arası en fazla 11 gün. Eşik bundan
  // BÜYÜK olmazsa kaçırılan bir deneme sessiz kalır; bu satır onu kilitler.
  check("eşik, cron aralığından (11 gün) büyük", IG_TOKEN_WARN_DAYS > 11, true);
  check(
    "süresi dolmuş token → expired",
    assessIgTokenLife(now - DAY, now).level,
    "expired",
  );
  check(
    "tam sınırda (0 sn kaldı) → expired",
    assessIgTokenLife(now, now).level,
    "expired",
  );
  check(
    "tarih bilinmiyor (variable yok) → unknown, çökmez",
    assessIgTokenLife(null, now).level,
    "unknown",
  );
  check(
    "bozuk tarih (NaN) → unknown, çökmez",
    assessIgTokenLife(NaN, now).level,
    "unknown",
  );
  check("kalan gün doğru sayılıyor", assessIgTokenLife(now + 30 * DAY, now).daysLeft, 30);
}

console.log();
if (failures === 0) {
  console.log("🔒 TOKEN ÖMRÜ GUARD'I KİLİTLİ — sessiz ölüm uyarısı eşikleri doğrulandı.");
} else {
  console.error(`💥 ${failures} guard kontrolü BAŞARISIZ — regresyon var, düzelt.`);
  process.exit(1);
}
