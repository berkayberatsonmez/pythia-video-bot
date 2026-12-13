// ═══════════════════════════════════════════════════════════════════════════
// igTokenLife.ts — IG long-lived token ömrü kararı (SAF: I/O yok, saat okumaz)
//
// Conveyor'daki uploadGuards.assessIgTokenLife ile AYNI karar; Pythia'da
// uploadGuards olmadığı için ayrı dosyada. verify:guards kilitler.
// ═══════════════════════════════════════════════════════════════════════════

// ─── Instagram long-lived token ömrü ──────────────────────────────────
// IG Login API token'ı 60 GÜNDE ölür ve kullanımla kendini TAZELEMEZ — ölmeden
// refresh_access_token çağrılmazsa sessizce biter. 9 Ara 2026'da tam bu oldu:
// token öldü, 9–12 Ara arası 7 IG paylaşımı düştü (OAuthException 190).
//
// Burada TAHMİN yok: Meta refresh yanıtında son kullanma süresini (expires_in)
// AÇIKÇA verir. instagram-token.ts bunu
// IG_TOKEN_EXPIRES_AT repo variable'ına yazar, günlük koşu buradan okur.

/** IG long-lived token'ın nominal ömrü (gün) — Meta sabiti. */
export const IG_TOKEN_LIFETIME_DAYS = 60;
/**
 * Kalan ömür bunun altına inince UYARI. Eşik yenileme cron'undan (ayın 1/11/21'i)
 * BÜYÜK seçildi: iki deneme arası en fazla 11 gün, yani yenileme sessizce
 * bozulsa bile uyarı en az bir kaçırılmış denemeden sonra görünür.
 */
export const IG_TOKEN_WARN_DAYS = 14;
/** Meta kuralı: token en az bu kadar eski olmadan refresh EDİLEMEZ (saat). */
export const IG_TOKEN_MIN_REFRESH_HOURS = 24;

export type IgTokenLevel = "ok" | "warn" | "expired" | "unknown";

export interface IgTokenLife {
  level: IgTokenLevel;
  /** Kalan tam gün (ölmüşse ≤ 0). Bilinmiyorsa null. */
  daysLeft: number | null;
  message: string;
}

/**
 * Token'ın kalan ömrünü değerlendirir (SAF — I/O yok, saat okumaz).
 *
 * @param expiresAtMs Son kullanma anı (ms). Bilinmiyorsa null → "unknown":
 *   IG_TOKEN_EXPIRES_AT henüz yazılmamış demektir (ilk ig:refresh / ig:token
 *   koşusuna kadar normal) — bilmediğimizi söylemek, susmaktan iyidir.
 */
export function assessIgTokenLife(
  expiresAtMs: number | null,
  nowMs: number,
): IgTokenLife {
  if (expiresAtMs === null || !Number.isFinite(expiresAtMs)) {
    return {
      level: "unknown",
      daysLeft: null,
      message:
        "IG token son kullanma tarihi bilinmiyor (IG_TOKEN_EXPIRES_AT boş) — " +
        "ilk `npm run ig:refresh` koşusunda yazılır, erken uyarı o âna dek kapalı.",
    };
  }
  const daysLeft = Math.floor((expiresAtMs - nowMs) / 86400000);
  const when = new Date(expiresAtMs).toISOString().slice(0, 10);
  if (expiresAtMs <= nowMs) {
    return {
      level: "expired",
      daysLeft,
      message:
        `IG token ${when} tarihinde ÖLDÜ — refresh penceresi KAPANDI (yenileme ` +
        "kurtarmaz). Meta panelinden yeni token üret → `npm run ig:token`.",
    };
  }
  if (daysLeft < IG_TOKEN_WARN_DAYS) {
    return {
      level: "warn",
      daysLeft,
      message:
        `IG token'ın ${daysLeft} günü kaldı (${when}) — ÖLMEDEN yenile: ` +
        "`npm run ig:refresh` ya da instagram-token-refresh workflow'unu elle tetikle.",
    };
  }
  return {
    level: "ok",
    daysLeft,
    message: `IG token ${daysLeft} gün geçerli (${when}).`,
  };
}
