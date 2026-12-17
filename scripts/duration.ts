// Yayınlanan dosyanın gerçek süresi, ölçüm defterine yazılır (izlenen oran bununla hesaplanır).
// Ölçülemezse alan hiç yazılmaz; yayını asla durdurmaz ve süre tahmin edilmez.
import { spawnSync } from "node:child_process";
export function measuredDuration(path: string): { durationSec?: number } {
  try {
    const r = spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path], { encoding: "utf8", timeout: 30000 });
    const s = Number((r.stdout ?? "").trim());
    return r.status === 0 && Number.isFinite(s) && s > 0 ? { durationSec: Math.round(s * 100) / 100 } : {};
  } catch {
    return {};
  }
}
