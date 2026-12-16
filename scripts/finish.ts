import {execFileSync} from "node:child_process";
import {parse,join} from "node:path";
import {requireAudible} from "./speech-gate";
export function finish(path:string,net:"youtube"|"instagram"|"tiktok",fmt:string,slot:string,day:string,spoken=false){
  const date=day.slice(0,10).replace(/-/g,"");
  execFileSync(process.platform==="win32"?"python":"python3",["scripts/finish.py",path,net,fmt,slot,date,spoken?"1":"0"],{stdio:"inherit",timeout:390000});
  if(net==="youtube"){
    const params={utm_source:net,utm_campaign:["pythia",date,slot,fmt].join("_")};
    const referrer=new URLSearchParams(params).toString();
    process.env.REEL_PLAY_URL="https://play.google.com/store/apps/details?"+new URLSearchParams({id:"com.ruyatabircisi.ai",...params,referrer});
  }
  const file=parse(path);
  const done=join(file.dir,file.name+"-"+net+".mp4");
  requireAudible(done); // sessiz dosya yayına gitmez
  return done;
}
