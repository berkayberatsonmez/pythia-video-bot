// 60 günlük çevrimdışı prova: gerçek seçim kodu (v2Pick), gerçek V2 kuyruğu, V3 planı (bbs deposunda `python3 -m v3.simulasyon --havuz-yaz`).
// Ağ, çizim ve paylaşım yok. Kullanım: npx tsx scripts/simulate-v3.ts <havuz klasörü> [--json dosya]
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { V2_BRAND, V2_PLATFORMS, V2_START_DAY, dateOfDay, loadQueue, normalizeHook, postsOn, v2Pick } from "./v2-queue";
import { buildCaptions } from "./v2-import";
import { prepare } from "./v3-queue";

const src = process.argv[2];
const days = 60;
const base = loadQueue(join(process.cwd(), "v2"));
if (!src || !base) throw new Error("Kullanım: simulate-v3.ts <havuz klasörü> (v2/queue.json gerekli)");
const ON = { V2_QUEUE: "1", V3_QUEUE: "1", V3_OTOMATIK: "1" };
type Sc = { ad: string; env: Record<string, string>; bozuk?: [number, number] };
const SC: Sc[] = [
  { ad: "her şey açık", env: ON },
  { ad: "V3 kapalı (havuz biter)", env: { V2_QUEUE: "1" } },
  { ad: "V3 açık, video onayı yok", env: { V2_QUEUE: "1", V3_QUEUE: "1" } },
  { ad: "havuz 10 gün okunamaz", env: ON, bozuk: [30, 40] },
  { ad: "geri alma (anahtarlar kapalı)", env: {} },
];
const out: Record<string, unknown> = {};
let bad = 0;
for (const s of SC) {
  const root = mkdtempSync(join(tmpdir(), "sim-"));
  prepare(src, root, V2_BRAND, s.env, (d) => buildCaptions(d as Parameters<typeof buildCaptions>[0]));
  writeFileSync(join(root, "queue.json"), JSON.stringify({ ...base, kayitlar: base.kayitlar.map((r) => ({ ...r, approved: true, approvedAt: "2026-12-28" })) }));
  const row: Record<string, unknown> = {};
  for (const p of V2_PLATFORMS) {
    const n = { V2: 0, V3: 0, eski: 0 };
    const last = new Map<string, number>();
    const hooks: [number, string, string][] = [];
    const err: string[] = [];
    const gunler: Record<string, string> = {};
    let again = 0, first = "—", posts = 0;
    for (let i = 0; i < days; i++) {
      const d = V2_START_DAY + i;
      if (!postsOn(p, d)) continue;
      posts++;
      const broken = s.bozuk && i >= s.bozuk[0] && i < s.bozuk[1];
      const env = broken ? { ...s.env, V3_QUEUE: "0" } : s.env;
      const a = v2Pick(p, d, { env, root, healthy: () => true, gundem: null, scoresFor: () => null });
      const b = v2Pick(p, d, { env, root, healthy: () => true, gundem: null, scoresFor: () => null });
      if (a?.id !== b?.id) err.push("belirlenimci değil " + dateOfDay(d));
      if (!a) { n.eski++; gunler[dateOfDay(d)] = "eski üretici"; continue; }
      const kind = a.neden.startsWith("V3") ? "V3" : "V2";
      n[kind]++;
      gunler[dateOfDay(d)] = `${kind} ${a.id}`;
      if (kind === "V3" && first === "—") first = dateOfDay(d);
      const e = last.get(a.id);
      if (e !== undefined) { again++; if (d - e < 30) err.push("30 gün dolmadan tekrar " + a.id); if (kind === "V3") err.push("V3 tekrarı " + a.id); }
      const h = normalizeHook(a.hook);
      if (hooks.some(([g, x, id]) => x === h && d - g < 30 && id !== a.id)) err.push("aynı açılış " + a.id);
      last.set(a.id, d);
      hooks.push([d, h, a.id]);
    }
    bad += err.length;
    row[p] = { yayin: posts, ...n, v2_tekrar: again, ilk_v3: first, hata: err, gunler };
    console.log(`${s.ad.padEnd(30)} ${p.padEnd(9)} yayın ${posts} · V2 ${n.V2} · V3 ${n.V3} · eski ${n.eski} · V2 ikinci kez ${again} · ilk V3 ${first} · hata ${err.length ? err.join("; ") : "yok"}`);
  }
  out[s.ad] = row;
}
const j = process.argv.indexOf("--json");
if (j > 0) writeFileSync(process.argv[j + 1], JSON.stringify(out, null, 1));
// Gerçek kuyruk dosyası değişmez; onaylar yalnız geçici kopyadadır.
if (readFileSync(join("v2", "queue.json"), "utf8").includes('"approvedAt": "2026-12-28"')) bad++;
process.exit(bad ? 1 : 0);
