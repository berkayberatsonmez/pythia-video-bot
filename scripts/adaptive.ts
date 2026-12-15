// Aggregate scores only. No OAuth credentials or raw comments in the model.
export const DAY = 86400000;
export const startDay = Date.parse("2026-12-15") / DAY;
export type Network = "instagram" | "youtube" | "tiktok";
// counts (isteğe bağlı): biçim başına OLGUNLAŞMIŞ (≥72 sa) video sayısı. Verilmişse ve
// MIN_MATURED'ın altındaysa o biçimin skoru yok sayılır — az veriyle kazanan ilan edilmez.
export const MIN_MATURED = 10;
type Row = {topics?:string[]; from: number; scores: Record<string, number>; counts?: Record<string, number>};
export function history(network: Network, raw=process.env.FORMAT_MODEL): Row[] {
  try {
    const rows = JSON.parse(raw || "{}")[network];
    if (!Array.isArray(rows)) return [];
    return rows.filter(r=>Number.isInteger(r?.from) && r.from>=startDay && r.scores && typeof r.scores==="object")
      .sort((a,b)=>a.from-b.from);
  } catch { return []; }
}
export function factor(row:Row|undefined, key:string) {
  const n=row?.counts?.[key];
  if(row?.counts && !(typeof n==="number" && n>=MIN_MATURED)) return 1;
  const v=row?.scores[key];
  return typeof v==="number" && Number.isFinite(v) ? Math.min(1.3,Math.max(.7,v)) : 1;
}
export function weightsAt(network:Network, day:number) {
  const row=history(network).filter(x=>x.from<=day).pop();
  return (key:string)=>factor(row && day-row.from<21 ? row : undefined,key);
}
export function themeHints(day:number){
  const r=history("youtube").filter(x=>x.from<=day).pop();
  return r && day-r.from<21 && Array.isArray(r.topics)?r.topics:[];
}
export function target(now=Date.now()) {
  // 13:00 Istanbul. Evening prepares tomorrow; delayed jobs keep their intended
  // date throughout the render, even if the runner crosses midnight.
  const day=Math.floor(now/DAY);
  return new Date((day + (now>=day*DAY+580*60000?1:0))*DAY+600*60000);
}
export const dateKey=(d:Date)=>d.toISOString().slice(0,10);
export const istanbulDay=(now=Date.now())=>dateKey(new Date(now+3*3600000));

// Atomic across reruns and separate GitHub runners. Reserve just before the
// irreversible request, never retry an ambiguous network result automatically.
export async function reserve(key:string, request=fetch) {
  if(process.env.SLOT_GUARD!=="1") return;
  const {GH_TOKEN,GITHUB_REPOSITORY,GITHUB_SHA}=process.env;
  if(!GH_TOKEN || !GITHUB_REPOSITORY || !GITHUB_SHA || !/^[a-z0-9-]+$/.test(key))
    throw Error("Missing publication lock configuration");
  // Only retry atomic create-ref. A lost success produces 422, never a second publication.
  const create=()=>request("https://api.github.com/repos/"+GITHUB_REPOSITORY+"/git/refs",{
    method:"POST",headers:{Authorization:"Bearer "+GH_TOKEN,"Content-Type":"application/json",Connection:"close"},
    body:JSON.stringify({ref:"refs/tags/publication/"+key,sha:GITHUB_SHA}),signal:AbortSignal.timeout(15000)
  });
  const res=await create().catch(async()=>{
    await new Promise(resolve=>setTimeout(resolve,800));
    return create();
  });
  if(res.status!==201)throw Error("Publication blocked ("+res.status+"): check slot "+key+" before retry");
}
export async function taken(key:string) {
  if(process.env.SLOT_GUARD!=="1") return false;
  const res=await fetch("https://api.github.com/repos/"+process.env.GITHUB_REPOSITORY+"/git/ref/tags/publication/"+key,{
    headers:{Authorization:"Bearer "+process.env.GH_TOKEN,Connection:"close"},signal:AbortSignal.timeout(15000)
  });
  if(res.status===404)return false;
  if(!res.ok)throw Error("Cannot check scheduled publication");
  return true;
}
export function ytKey(when:string) {
  return "youtube-"+when.slice(0,13).replace("T","-");
}
export function igKey(slot:string,now=Date.now()) {
  return "instagram-"+istanbulDay(now)+"-"+slot;
}
export function verifyAccount(me:{username?:string;user_id?:string}, expected:string){
  if(!me.user_id || me.username?.toLowerCase()!==expected)
    throw Error("Instagram account mismatch or expired authorization");
}
