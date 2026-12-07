// ═══════════════════════════════════════════════════════════════════════════
// ig-reach-check.ts — Hesap düzeyi erişim kırılımı: takipçi / takipçi dışı
//
//   npm run analytics:reach        (IG_ACCESS_TOKEN gerekir; yalnız OKUR)
//
// Soru: Reels'ler neden ~150 izlenmede kalıyor — içerik mi, hesap mı?
// Videoların erişimi takipçi sayısına yapışmışsa (takipçi dışı pay çok düşükse)
// Instagram hesabı keşfete/Reels akışına önermiyor demektir; o zaman içerik
// değişikliği değil hesap durumu (önerilebilirlik) incelenir.
//
// Son 7 gün ve ondan önceki 7 gün için hesabın `reach` metriğini follow_type
// kırılımıyla okur, ::notice:: annotation'ı + adım özeti yazar.
// FAIL-SOFT: hata kodu dışında hiçbir şey yazılmaz (ham yanıt/jeton asla),
// çıkış kodu her zaman 0 — rapor ve yayın akışını etkilemez.
// ═══════════════════════════════════════════════════════════════════════════

import { appendFileSync } from "node:fs";
import { getJson, issueCode } from "./analytics/providers";

export type ReachSplit = { total: number | null; follower: number | null; nonFollower: number | null };

/** /insights?metric=reach&metric_type=total_value&breakdown=follow_type yanıtını ayrıştırır. */
export function parseFollowTypeReach(body: any): ReachSplit {
  const item = (body?.data ?? []).find((d: any) => d?.name === "reach");
  const tv = item?.total_value;
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
  const out: ReachSplit = { total: num(tv?.value), follower: null, nonFollower: null };
  for (const b of tv?.breakdowns ?? []) {
    if (!(b?.dimension_keys ?? []).includes("follow_type")) continue;
    for (const r of b?.results ?? []) {
      const key = String(r?.dimension_values?.[0] ?? "").toUpperCase();
      if (key === "FOLLOWER") out.follower = num(r?.value);
      if (key === "NON_FOLLOWER") out.nonFollower = num(r?.value);
    }
  }
  return out;
}

/** Takipçi dışı pay (0..1); hesaplanamıyorsa null. */
export function nonFollowerShare(s: ReachSplit): number | null {
  if (s.follower === null || s.nonFollower === null) return null;
  const sum = s.follower + s.nonFollower;
  return sum > 0 ? s.nonFollower / sum : null;
}

export function formatLine(label: string, s: ReachSplit, followers: number | null): string {
  const share = nonFollowerShare(s);
  const pct = share === null ? "?" : `%${Math.round(share * 100)}`;
  const f = followers === null ? "?" : String(followers);
  return `${label}: erişim ${s.total ?? "?"} · takipçi ${s.follower ?? "?"} · takipçi dışı ${s.nonFollower ?? "?"} (${pct}) · takipçi sayısı ${f}`;
}

async function main() {
  const token = (process.env.IG_ACCESS_TOKEN || "").trim();
  if (!token) {
    console.log("::notice title=IG erişim kırılımı::atlandı (IG_ACCESS_TOKEN yok)");
    return;
  }
  const headers = { Authorization: `Bearer ${token}` };
  const ig = (path: string, params: Record<string, string>) =>
    getJson(`https://graph.instagram.com/${path}?${new URLSearchParams(params)}`, headers);

  const me = await ig("me", { fields: "user_id,followers_count" });
  const id = String(me?.user_id ?? "");
  if (!id) throw new Error("no_user_id");
  const followers = typeof me?.followers_count === "number" ? me.followers_count : null;

  const day = 86400;
  const now = Math.floor(Date.now() / 1000);
  const windows = [
    { label: "Son 7 gün", since: now - 7 * day, until: now },
    { label: "Önceki 7 gün", since: now - 14 * day, until: now - 7 * day },
  ];
  const lines: string[] = [];
  for (const w of windows) {
    const body = await ig(`${id}/insights`, {
      metric: "reach",
      period: "day",
      metric_type: "total_value",
      breakdown: "follow_type",
      since: String(w.since),
      until: String(w.until),
    });
    lines.push(formatLine(w.label, parseFollowTypeReach(body), followers));
  }
  for (const l of lines) console.log(`::notice title=IG erişim kırılımı::${l}`);
  if (process.env.GITHUB_STEP_SUMMARY)
    appendFileSync(
      process.env.GITHUB_STEP_SUMMARY,
      `\n### IG erişim kırılımı (hesap düzeyi)\n${lines.map((l) => `- ${l}`).join("\n")}\n`,
    );
}

if (process.argv[1]?.endsWith("ig-reach-check.ts")) {
  main().catch((error) => {
    // Yalnız normalize hata kodu; ham yanıt ve jeton asla yazılmaz.
    console.log(`::warning title=IG erişim kırılımı::okunamadı (${issueCode(error)})`);
  });
}
