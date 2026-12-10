// ═══════════════════════════════════════════════════════════════════════════
// analytics/hook.ts — Kanca kimliği (hookId): videonun ilk 1,5–3 sn'sini ölçülebilir yapar
//
//   name   → "name:h<indeks>"  (NAME_HOOKS varyantı; isim başına deterministik)
//   story  → "story:<hash>"    (senaryonun kanca satırı)
//   diğer  → "<format>:<hash>" (kanca/başlık metninin kısa hash'i)
//
// hookText insan okunur kanca metnidir (köşeli/yıldızlı vurgu işaretleri atılır).
// Yayın günlüğünde content.props.{hookId,hookText} olarak yazılır; İSTEĞE BAĞLI
// alan — eski satırlar ve okuyucular etkilenmez. Yayın yolunda çağrılır: ASLA fırlatmaz.
// ═══════════════════════════════════════════════════════════════════════════

import { createHash } from "node:crypto";
import { getNameById } from "../../src/data/names";
import { NAME_HOOKS, nameHookIndex } from "../../src/data/name-hooks";
import { getStoryById } from "../../src/data/story-scripts";

export type HookInfo = { hookId: string; hookText: string };

const clean = (s: string) =>
  s.replace(/[\[\]*]/g, "").replace(/\s+/g, " ").trim();

export function shortHash(text: string): string {
  return createHash("sha256")
    .update(clean(text).toLocaleLowerCase("tr"))
    .digest("hex")
    .slice(0, 8);
}

/**
 * @param format   havuz anahtarı (dream/tarot/name/story…)
 * @param fallback başlık/hook metni (IG caption'ın ilk satırı); özel kaynağı olmayan formatlar için
 */
export function hookFor(
  format: string,
  category: string,
  id: string,
  fallback?: string,
): HookInfo | undefined {
  try {
    if (category === "name") {
      const entry = getNameById(id);
      if (entry) {
        const idx = nameHookIndex(entry.id);
        return { hookId: `name:h${idx}`, hookText: clean(NAME_HOOKS[idx](entry.name)) };
      }
    }
    if (category === "story") {
      const script = getStoryById(id);
      if (script?.hook) {
        const hookText = clean(script.hook);
        return { hookId: `story:${shortHash(hookText)}`, hookText };
      }
    }
    const text = clean(fallback || "");
    if (!text) return undefined;
    return { hookId: `${format}:${shortHash(text)}`, hookText: text };
  } catch {
    return undefined;
  }
}
