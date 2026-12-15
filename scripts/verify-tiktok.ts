// Legacy follows IG mornings. Adaptive TikTok has its own morning plan.
// caption'da IG'ye özgü satır yok, eğlence uyarısı var.
import assert from "node:assert/strict";
import { getVideosForDay } from "./rotation";
import { dateToDay, dayToDate } from "./sky-events";
import { buildPick } from "./tiktok-rotation";

const start = dateToDay("2026-10-13");
for (let d = start; d < start + 400; d++) {
  const date = dayToDate(d);
  const expected = getVideosForDay(d,process.env.ADAPTIVE==="1" ? "tiktok" : "instagram")[0];
  const p = buildPick(date);
  assert.equal(`${p.v.comp}|${p.v.category}|${p.v.id}`, `${expected.comp}|${expected.category}|${expected.id}`, date);
  assert.equal(p.v.slot, "morning", date);
  assert.ok(!/bio'da|Pythia —|🎁/.test(p.caption), `IG satırı kaldı: ${date}`);
  assert.ok(p.caption.includes("* Yalnızca eğlence amaçlıdır."), `uyarı yok: ${date}`);
  assert.ok(p.caption.length > 0 && p.caption.length <= 2150, date);
}
console.log("✓ verify:tiktok — 400 gün: TikTok sabah planı, caption temiz");
