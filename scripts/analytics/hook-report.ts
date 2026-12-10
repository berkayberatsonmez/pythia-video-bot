// ═══════════════════════════════════════════════════════════════════════════
// analytics/hook-report.ts — Kanca (hookId) başına performans tablosu
//
//   npm run hooks:report -- [--days 14] [--no-pull]
//
// video-observability release'indeki günlükleri (analytics pull) okur, son N günde
// kaydedilen yayınları content.props.hookId'ye göre gruplar; her yayının SON
// snapshot'ındaki sayaçları kullanır. YALNIZ OKUR: rotasyona/ağırlıklara dokunmaz.
// Atlama oranı: günlükte metrics.skipRate varsa gösterilir, yoksa "—".
// ═══════════════════════════════════════════════════════════════════════════

import { latestPublications, publicationKey, readEvents, type Event } from "./ledger";
import { pullJournals } from "./archive";
import { median } from "./report";

const DAY = 86400000;

export type HookRow = {
  hookId: string;
  hookText: string;
  videos: number;
  medianViews: number | null;
  avgWatchSec: number | null;
  skipRate: number | null;
};

const mean = (v: number[]) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : null);
const num = (x: unknown): number | null =>
  typeof x === "number" && Number.isFinite(x) ? x : null;

export function buildHookRows(events: Event[], now = Date.now(), days = 14): HookRow[] {
  const snapshots = events.filter((e) => e.kind === "snapshot");
  const groups = new Map<string, { text: string; pubs: Event[] }>();
  for (const p of latestPublications(events)) {
    if (now - Date.parse(p.at) > days * DAY) continue;
    if (["skipped", "failed"].includes(p.state)) continue;
    const props = p.content.props || {};
    const hookId = typeof props.hookId === "string" ? props.hookId : "(hookId yok)";
    const g = groups.get(hookId) || { text: String(props.hookText ?? ""), pubs: [] };
    g.pubs.push(p);
    groups.set(hookId, g);
  }
  const rows: HookRow[] = [];
  for (const [hookId, g] of groups) {
    const views: number[] = [];
    const watch: number[] = [];
    const skip: number[] = [];
    for (const p of g.pubs) {
      const key = publicationKey(p);
      const snap = snapshots.filter((s) => publicationKey(s) === key).pop();
      const m = snap?.metrics as Record<string, unknown> | undefined;
      const v = num(m?.views);
      if (v !== null) views.push(v);
      const w = num(m?.avgWatchTimeMs);
      if (w !== null) watch.push(w / 1000);
      const s = num(m?.skipRate);
      if (s !== null) skip.push(s);
    }
    rows.push({
      hookId,
      hookText: g.text,
      videos: g.pubs.length,
      medianViews: median(views),
      avgWatchSec: mean(watch),
      skipRate: mean(skip),
    });
  }
  return rows.sort((a, b) => b.videos - a.videos || a.hookId.localeCompare(b.hookId));
}

const cell = (s: unknown) => String(s ?? "—").replace(/[|\r\n]/g, " ");
const fmt = (n: number | null, digits = 1) => (n === null ? "—" : n.toFixed(digits));

export function renderHookTable(rows: HookRow[], days: number): string {
  const lines = [
    `# Kanca raporu — son ${days} gün`,
    "",
    "| hookId | kanca | video | ort. medyan izlenme | ort. izleme (sn) | atlama oranı |",
    "|---|---|---:|---:|---:|---:|",
  ];
  for (const r of rows)
    lines.push(
      `| ${cell(r.hookId)} | ${cell(r.hookText.slice(0, 60))} | ${r.videos} | ${r.medianViews === null ? "—" : Math.round(r.medianViews)} | ${fmt(r.avgWatchSec)} | ${r.skipRate === null ? "—" : fmt(r.skipRate * (r.skipRate <= 1 ? 100 : 1), 0) + "%"} |`,
    );
  if (!rows.length) lines.push("| — | veri yok | 0 | — | — | — |");
  return lines.join("\n") + "\n";
}

function main() {
  const i = process.argv.indexOf("--days");
  const days = i > 0 ? Number(process.argv[i + 1]) : 14;
  if (!Number.isInteger(days) || days < 1 || days > 90)
    throw new Error("--days must be 1..90");
  if (!process.argv.includes("--no-pull")) {
    try {
      pullJournals();
    } catch {
      console.warn("Arşiv indirilemedi; yerel günlükler kullanılıyor.");
    }
  }
  console.log(renderHookTable(buildHookRows(readEvents(), Date.now(), days), days));
}

if (process.argv[1]?.endsWith("hook-report.ts")) {
  try {
    main();
  } catch (e) {
    console.error(e instanceof Error ? e.message : "hook-report failed");
    process.exitCode = 1;
  }
}
