// Yalnız test: üç ağ için getVideosForDay seçimlerini verilen gün aralığında döker (render yok, ağ yok).
// Taban (V2 kuyruğu eklenmeden önceki) çıktıyla birebir kıyas için: verify:v2-queue.
import { getVideosForDay } from "../rotation";

const DAY = 86400000;
export function dumpPicks(from: string, to: string): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (let d = Date.parse(from) / DAY; d <= Date.parse(to) / DAY; d++) {
    out[new Date(d * DAY).toISOString().slice(0, 10)] = {
      ig: getVideosForDay(d, "instagram"),
      tt: getVideosForDay(d, "tiktok"),
      yt: getVideosForDay(d, "youtube"),
    };
  }
  return out;
}
if (process.argv[1]?.endsWith("v2-picks-dump.ts")) {
  console.log(JSON.stringify(dumpPicks(process.argv[2] ?? "2026-12-16", process.argv[3] ?? "2027-01-15")));
}
