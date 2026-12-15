// Yeni biçimlerin (category "newformat") başlık/açıklama/yorum metinleri.
// Kurallar: eğlence çerçevesi, kesinlik dili yok (lint.ts), mağaza adları;
// "profildeki bağlantı" yalnız PROFILE_LINK_VERIFIED=true iken.
import { getEntry, DISCLAIMER, type NewEntry } from "../src/new-formats/content";
import { profileLinkVerified } from "./config";

export const entryOf = (id: string): NewEntry | undefined => getEntry(id);

const KIND_TAGS: Record<string, string[]> = {
  compat: ["#burçuyumu", "#burçlar", "#astroloji"],
  relation: ["#burçlar", "#ilişki", "#astroloji"],
  dream: ["#rüyatabiri", "#rüyayorumu", "#bilinçaltı"],
};
export const tagsOf = (e: NewEntry): string[] => KIND_TAGS[e.kind] ?? ["#pythia"];

export const storeLine = (): string =>
  profileLinkVerified() ? "📱 Pythia — App Store ve Google Play'de, bağlantı profilde" : "📱 Pythia — App Store ve Google Play'de";

export const beatLines = (e: NewEntry): string[] => e.beats.map((b, i) => `${i + 1}️⃣ ${b}`);

export function ytTitle(e: NewEntry): string {
  const t = `${e.hook} ${DISCLAIMER} #shorts`;
  return t.length > 100 ? t.slice(0, 97) + "..." : t;
}

export function ytDescription(e: NewEntry): string {
  return [e.hook, "", ...beatLines(e), "", `${e.question} 👇`, "", storeLine(), "", tagsOf(e).join(" ") + " #Shorts", "", `* ${DISCLAIMER}.`].join("\n");
}

export const firstComment = (e: NewEntry): string => `${e.question} 👇 Yorumlara yaz, hepsini okuyorum 🤍`;
