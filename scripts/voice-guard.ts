// ═══════════════════════════════════════════════════════════════════════════
// voice-guard.ts — Konuşmalı bir biçim ASLA sessizce (seslendirmesiz) yayına
// çıkmaz: seslendirme yoksa açık hatayla durur. Tek istisna bilinçli bir bayrak
// (ALLOW_SILENT_RENDER=1, yalnız yerel deneme için; CI iş akışlarında YOK).
// ═══════════════════════════════════════════════════════════════════════════

export class SilentRenderError extends Error {}

export function assertVoiced(
  label: string,
  expectsSpeech: boolean,
  hasVoiceover: boolean,
  env: Record<string, string | undefined> = process.env,
): void {
  if (!expectsSpeech || hasVoiceover) return;
  if (env.ALLOW_SILENT_RENDER === "1") return;
  throw new SilentRenderError(
    `Seslendirme yok: ${label}. Sessiz yayın engellendi — ses bankasını güncelle (npx tsx scripts/check-bank.ts) ya da yerelde ALLOW_SILENT_RENDER=1 ile bilerek geç.`,
  );
}
