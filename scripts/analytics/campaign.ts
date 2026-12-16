// ═══════════════════════════════════════════════════════════════════════════
// analytics/campaign.ts — V2 video kampanya kimliği (ölçüm katmanı olcum.py ile AYNI dil)
//
//   {marka}_v2_{video_id}_{ig|tt|yt}
//
// Kimlik video id'sini ve platformu TEK BAŞINA taşır: Play Console edinme raporundaki
// "UTM campaign" ya da GA4 first_open "ilk kullanıcı kampanyası" videoyu doğrudan gösterir.
// Pythia V2 YouTube açıklamasında daha önce hiç mağaza bağlantısı yoktu: indirme hiçbir videoya bağlanamıyordu.
// Saf işlevler; ağ ve saat yok.
// ═══════════════════════════════════════════════════════════════════════════
export const PLATFORM_CODE = { instagram: "ig", tiktok: "tt", youtube: "yt" } as const;
export type CampaignPlatform = keyof typeof PLATFORM_CODE;

export function videoCampaign(brand: string, videoId: string, platform: CampaignPlatform): string {
  if (!/^[a-z]+$/.test(brand) || !/^[a-z0-9-]+$/.test(videoId) || !(platform in PLATFORM_CODE))
    throw new Error(`Kampanya kimliği üretilemedi: ${JSON.stringify([brand, videoId, platform])}`);
  return `${brand}_v2_${videoId}_${PLATFORM_CODE[platform]}`;
}

export const PLAY_PACKAGE = "com.ruyatabircisi.ai";
/** Play bağlantısı: install referrer utm_source/medium/campaign taşır (Play edinme raporu ve GA4 first_open okur). */
export function playUrl(campaign: string, source: CampaignPlatform, medium = "shorts"): string {
  const ref = `utm_source=${source}&utm_medium=${medium}&utm_campaign=${campaign}`;
  return `https://play.google.com/store/apps/details?id=${PLAY_PACKAGE}&referrer=${encodeURIComponent(ref)}`;
}
