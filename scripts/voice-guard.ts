// ═══════════════════════════════════════════════════════════════════════════
// voice-guard.ts — Konuşmalı bir biçim ASLA sessizce (seslendirmesiz) yayına
// çıkmaz: seslendirme yoksa açık hatayla durur. Kapatma bayrağı yoktur.
// ═══════════════════════════════════════════════════════════════════════════

export class SilentRenderError extends Error {}

export function assertVoiced(
  label: string,
  expectsSpeech: boolean,
  hasVoiceover: boolean,
): void {
  if (!expectsSpeech || hasVoiceover) return;
  throw new SilentRenderError(
    `Seslendirme yok: ${label}. Sessiz yayın engellendi — ses bankasını güncelle (npx tsx scripts/check-bank.ts).`,
  );
}
