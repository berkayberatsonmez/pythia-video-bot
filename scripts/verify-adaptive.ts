import {getVideosForDay} from "./rotation";
import {buildMetadata} from "./metadata";
import {strict as assert} from "node:assert";
import {startDay,DAY,target,igKey,reserve,history,weightsAt,verifyAccount} from "./adaptive";
async function run(){
 process.env.ADAPTIVE="1";
 process.env.FORMAT_MODEL="{}";
 assert.equal(target(Date.parse("2026-12-14T17:41Z")).getTime(),target(Date.parse("2026-12-15T03:41Z")).getTime());
 assert.equal(igKey("evening",Date.parse("2026-12-14T21:01Z")),"instagram-2026-12-15-evening");
 assert.throws(()=>verifyAccount({username:"other",user_id:"1"},"expected"));
 assert.deepEqual(history("youtube","bad"),[]);
 const counts:Record<string,number>={};
 const count=(k:string)=>counts[k]=(counts[k]||0)+1;
 for(let i=0;i<14;i++){
   const d=startDay+i;
   assert.ok(new Date(d*DAY));
   for(const net of ["instagram","youtube","tiktok"] as const){
     if(net==="tiktok"&&i%2)continue;
     const vs=getVideosForDay(d,net);
     assert.equal(vs.length,net==="instagram"?2:1);
     for(const v of vs){
       count(net+"-"+v.poolKey);
       const title=buildMetadata(v.category,v.id).title;
       assert.ok(title && !/mak görmek|mek görmek/.test(title));
     }
   }
 }
 assert.equal(counts["youtube-dream"],7);
 assert.equal(counts["tiktok-behavior"],3);
 assert.equal(counts["tiktok-compat"],2);
 assert.equal(counts["tiktok-dream"],2);
 console.log(counts);
 process.env.FORMAT_MODEL=JSON.stringify({youtube:[{from:startDay,scores:{test:3}}]});
 assert.equal(weightsAt("youtube",startDay)("test"),1.3);
 assert.equal(weightsAt("youtube",startDay+21)("test"),1);
 Object.assign(process.env,{GH_TOKEN:"mock",GITHUB_REPOSITORY:"test/demo",GITHUB_SHA:"mock",SLOT_GUARD:"1"});
 let n=0;
 const request=async()=>new Response(null,{status:n++?422:201});
 await reserve("youtube-2026-12-15-10",request);
 await assert.rejects(()=>reserve("youtube-2026-12-15-10",request));
 for(const status of [201,422]){
   let calls=0;
   const retry=()=>reserve("youtube-2026-12-15-10",async()=>{
     if(++calls===1)throw Error("Socket closed");
     return new Response(null,{status});
   });
   if(status===201)await retry();else await assert.rejects(retry,/blocked/);
   assert.equal(calls,2);
 }
}
run().catch(e=>{console.error(e);process.exitCode=1;});
