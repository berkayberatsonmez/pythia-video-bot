// ═══════════════════════════════════════════════════════════════════════════
// config.ts — Çevreden okunan, güvenli varsayılanlı bayraklar (ağ yok).
//
// PROFILE_LINK_VERIFIED: profildeki bağlantının gerçekten çalıştığı elle
// doğrulanmadıkça "profildeki bağlantı / link in bio" yazılmaz ya da söylenmez.
// Varsayılan KAPALI; yalnız tam olarak "true" açar.
// ═══════════════════════════════════════════════════════════════════════════

export const profileLinkVerified = (env: Record<string, string | undefined> = process.env): boolean =>
  (env.PROFILE_LINK_VERIFIED ?? "").trim().toLowerCase() === "true";
