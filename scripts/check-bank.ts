import { POOLS } from "./rotation";
import { buildNarration } from "./narration";
import { STORY_SCRIPTS, storySpeech } from "../src/data/story-scripts";
import { speechText } from "./story-voice";
import { skyEventForDay } from "./sky-events";
import { createHash } from "node:crypto";
import { ALL_ENTRIES } from "../src/new-formats/content";
import { spokenLines } from "./new-format-voice";
import { existsSync } from "node:fs";

const missing:Record<string,string[]>={};
const all = new Set<string>();
function add(text:string, pitch="Emel") {
  const key=createHash("sha256").update(text).digest("hex").slice(0,20);
  all.add(key);
  if(!existsSync("audio/bank/"+key+".mp3")) missing[key]=[pitch,text];
}
function collect(category:string,id:string) {
  const n=buildNarration(category,id);
  if(n) Object.values(n).forEach(t=>add(t));
}
for(const p of Object.values(POOLS)) for(const id of p.ids) {
  for(const theme of p.category==="dream"?["","repeat","emotion"]:[""]) {
    process.env.REEL_THEME=theme;
    collect(p.category,id);
  }
}
for(const story of STORY_SCRIPTS) for(const part of storySpeech(story))
  add(speechText(part.text),part.speaker==="pi"?"Emel":"Ahmet");
for(const e of ALL_ENTRIES) for(const t of Object.values(spokenLines(e))) add(t,e.voice);
const today=Math.floor(Date.now()/86400000);
for(let day=today;day<today+45;day++){
  const event=skyEventForDay(day);
  if(event)collect("sky",event.id);
}
console.error("Voice bank:",all.size,"missing:",Object.keys(missing).length);
console.log(JSON.stringify(missing));
