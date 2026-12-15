// Kapanış kartı metinleri: uygulama adı + tek fayda + kısa CTA (QR YOK).
// Profil bağlantısı satırı YALNIZ PROFILE_LINK_VERIFIED=true iken (scripts/config.ts) görünür.
import { END_CARD_BENEFIT, END_CARD_CTA, END_CARD_PROFILE_SUFFIX } from "./content";

export const endCardLines = (profileLinkVerified: boolean) => ({
  name: "PYTHIA",
  benefit: END_CARD_BENEFIT,
  cta: END_CARD_CTA,
  extra: profileLinkVerified ? END_CARD_PROFILE_SUFFIX : null,
});
