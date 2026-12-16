// ═════════════════════════════════════════════════════════════════════
// v3-queue.ts — V3 havuzu: otomatik üretilip denetlenmiş, GÜNE SABİTLENMİŞ videolar
//
// Haftalık üretim işi videoları "v3-havuz" release'ine koyar (havuz.json + <marka>-<gün>-<id>.mp4).
// Yayın işi önce `tsx scripts/v3-queue.ts hazirla <indirilen klasör>` ile <V2_DIR>/v3.json yazar.
// Kapı: V3_QUEUE=1 VE gün >= 29 Aralık VE (V3_OTOMATIK=1 ya da kimlik v2/v3-onay.json'da) VE sha256 + ses/format sağlam.
// V2 kuyruğu o gün boşsa devreye girer; V3 de yoksa mevcut üretici AYNEN sürer.
// DURUMSUZ: aynı (platform, gün) her zaman aynı kaydı verir; kayıt güne bağlıdır, seçim yapılmaz.
// ═════════════════════════════════════════════════════════════════════
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import type { V2Captions, V2Record } from "./v2-queue";

export type V3File = { surum: 1; gunler: Record<string, V2Record> };
type Env = Record<string, string | undefined>;
export const V3_FILE = "v3.json";
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export function loadV3(root: string): V3File | null {
  const f = join(root, V3_FILE);
  if (!existsSync(f)) return null;
  try {
    const q = JSON.parse(readFileSync(f, "utf8")) as V3File;
    return q && q.surum === 1 && q.gunler && typeof q.gunler === "object" ? q : null;
  } catch {
    return null;
  }
}
/** Günün V3 kaydı: kapı açık + onaylı + (çağıranın verdiği) sağlık denetimi. */
export function v3RecordFor(date: string, root: string, env: Env, healthy: (r: V2Record) => boolean): V2Record | null {
  if (env.V3_QUEUE !== "1" || date < "2026-12-29") return null;
  const rec = loadV3(root)?.gunler[date];
  return rec && rec.approved && healthy(rec) ? rec : null;
}
export const v3RecordById = (id: string, root: string): V2Record | null =>
  Object.values(loadV3(root)?.gunler ?? {}).find((r) => r.id === id) ?? null;

type Kunye = { id: string; marka: string; format: string; konu: string; hook?: string; hook_metni: string; dil: string; seslendirme: string; cta: string; sure: number; aciklama?: string };
type Hazir = { dosya: string; sha256: string; kunye: Kunye };
/** havuz.json + indirilen mp4'ler → v3.json. Yalnız güvenli ad/kimlik; eksik alanlı kayıt atlanır. */
export function prepare(src: string, root: string, brand: string, env: Env, captions: (d: Kunye) => V2Captions): V3File {
  const h = JSON.parse(readFileSync(join(src, "havuz.json"), "utf8")) as Record<string, unknown>;
  const b = (h[brand] ?? {}) as { hazir?: Record<string, Hazir>; gecmis?: { t: number; kunye?: Kunye; sha256?: string }[] };
  const onayYol = join(root, "v3-onay.json");
  const onay = new Set<string>(existsSync(onayYol) ? (JSON.parse(readFileSync(onayYol, "utf8")) as string[]) : []);
  const out: V3File = { surum: 1, gunler: {} };
  const put = (date: string, k: Kunye | undefined, sha: string | undefined) => {
    if (!DATE.test(date) || !k || k.marka !== brand || !/^[a-z0-9-]+$/.test(k.id) || !k.format || !k.hook_metni || !k.dil || typeof k.sure !== "number") return;
    const ok = env.V3_OTOMATIK === "1" || onay.has(k.id);
    out.gunler[date] = {
      id: k.id, file: `v2/${k.id}.mp4`, sha256: sha ?? "", format: k.format, topic: k.konu, hook: k.hook_metni.trim(), hookType: k.hook ?? null,
      lang: k.dil, voice: k.seslendirme, cta: k.cta, durationSec: k.sure, approved: ok, approvedAt: ok ? date : null, captions: captions(k),
    };
  };
  for (const g of b.gecmis ?? []) put(new Date(g.t * 1000 + 3 * 3600000).toISOString().slice(0, 10), g.kunye, g.sha256);
  mkdirSync(root, { recursive: true });
  for (const [date, x] of Object.entries(b.hazir ?? {})) {
    put(date, x.kunye, x.sha256);
    const f = join(src, basename(x.dosya));
    if (out.gunler[date] && existsSync(f)) copyFileSync(f, join(root, `${x.kunye.id}.mp4`));
  }
  writeFileSync(join(root, V3_FILE), JSON.stringify(out, null, 1) + "\n");
  return out;
}
