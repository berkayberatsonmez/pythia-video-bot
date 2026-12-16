// V3: indirilen havuzu kuyruğa hazırlar. Kullanım: tsx scripts/v3-prepare.ts <klasör>. Yayın yapmaz; havuz yoksa sessizce çıkar.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { V2_BRAND, v2Root } from "./v2-queue";
import { buildCaptions } from "./v2-import";
import { prepare } from "./v3-queue";
const src = process.argv[2];
if (!src || !existsSync(join(src, "havuz.json"))) console.log("V3 havuzu yok: mevcut seçim sürer.");
else {
  const r = prepare(src, v2Root(), V2_BRAND, process.env, (d) => buildCaptions(d as Parameters<typeof buildCaptions>[0]));
  console.log(`V3 havuzu: ${Object.keys(r.gunler).length} günlük kayıt.`);
}
