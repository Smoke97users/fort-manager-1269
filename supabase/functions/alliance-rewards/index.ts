// Public, read-only reward feed. Only the official Telegram channel is fetched.
const SOURCE="https://t.me/s/herowarsalliance";
const KEY="hub_daily_gifts_v1";
const TTL=12*60*1000;
const headers={"content-type":"application/json; charset=utf-8","access-control-allow-origin":"*","access-control-allow-methods":"GET, OPTIONS","cache-control":"public, max-age=60"};
const months=["января","февраля","марта","апреля","мая","июня","июля","августа","сентября","октября","ноября","декабря"];
const ms=3600000;
type Reward={kind:"mission"|"code",value:string,name?:string,expires_at:string,posted_at:string,post:number};
type Feed={updated_at:string,items:Reward[]};
function decode(s:string){return s.replace(/<br\s*\/?>/gi,"\n").replace(/<[^>]*>/g,"").replace(/&#(\d+);/g,(_,n)=>{const v=Number(n);return v<=0x10ffff?String.fromCodePoint(v):""}).replace(/&#x([0-9a-f]+);/gi,(_,n)=>{const v=parseInt(n,16);return v<=0x10ffff?String.fromCodePoint(v):""}).replace(/&nbsp;/g," ").replace(/&amp;/g,"&").replace(/&quot;/g,'"').replace(/&lt;/g,"<").replace(/&gt;/g,">");}
function atDate(post:Date,day:number,month:number,h:number,m:number){if(month<0||month>11)return null;const local=new Date(post.getTime()+3*ms);let y=local.getUTCFullYear();let t=Date.UTC(y,month,day,h-3,m);if(t<post.getTime()-30*86400000)t=Date.UTC(y+1,month,day,h-3,m);const check=new Date(t+3*ms);if(check.getUTCDate()!==day||check.getUTCMonth()!==month||h>23||m>59)return null;return t>post.getTime()&&t-post.getTime()<120*86400000?new Date(t).toISOString():null;}
function parse(html:string){
 const positions=[...html.matchAll(/data-post="herowarsalliance\/(\d+)"/g)];
 const out:Reward[]=[];
 for(let i=0;i<positions.length;i++){
  const p=positions[i],chunk=html.slice(p.index!,positions[i+1]?.index??html.length);
  const dt=chunk.match(/<time datetime="([^"]+)"/)?.[1];const postDate=new Date(dt??"");if(!Number.isFinite(postDate.getTime()))continue;
  const raw=chunk.match(/<div class="tgme_widget_message_text[^"]*"[^>]*>([\s\S]*?)<\/div>/)?.[1];if(!raw)continue;
  const t=decode(raw),posted_at=postDate.toISOString(),post=Number(p[1]);
  const mission=t.match(/Ежедневный\s+ПОДАРОК\s*[-—–:]\s*Миссия\s+(\d{1,2})\s*[-–—]\s*(\d{1,2})\s*(?:\(([^)\n]{1,120})\))?/iu);
  const expiry=t.match(/до\s+(\d{1,2}):(\d{2})\s*\(МСК\)\s*следующего дня/iu);
  if(mission&&expiry){const d=new Date(postDate.getTime()+3*ms);const expires=Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()+1,Number(expiry[1])-3,Number(expiry[2]));out.push({kind:"mission",value:mission[1]+"-"+mission[2],name:mission[3]??"",expires_at:new Date(expires).toISOString(),posted_at,post});}
  // A code must be explicitly published together with a date and time; unknown expiry is not labelled active.
  for(const match of t.matchAll(/(?:[Нн]овый\s+)?[Пп]ромокод\s*[:—–-]?\s*([A-Z0-9][A-Z0-9_-]{2,39})\b/gu)){
   const tail=t.slice(match.index!+match[0].length,match.index!+match[0].length+180);
   const date=tail.match(/до\s+(\d{1,2})\s+([а-яё]+)(?:\s*,?\s*)(?:в\s+)?(\d{1,2}):(\d{2})\s*\(МСК\)/iu);
   const inverse=tail.match(/до\s+(\d{1,2}):(\d{2})\s*\(МСК\)\s*(\d{1,2})\s+([а-яё]+)/iu);
   const valid=date?atDate(postDate,+date[1],months.indexOf(date[2].toLowerCase()),+date[3],+date[4]):inverse?atDate(postDate,+inverse[3],months.indexOf(inverse[4].toLowerCase()),+inverse[1],+inverse[2]):null;
   if(valid)out.push({kind:"code",value:match[1],expires_at:valid,posted_at,post});
  }
 }
 return {items:out,first:positions.length?Number(positions[0][1]):0};
}
const rest=()=>Deno.env.get("SUPABASE_URL")+"/rest/v1/settings";
function auth(){const k=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;return {apikey:k,authorization:"Bearer "+k,"content-type":"application/json"};}
async function read():Promise<Feed|null>{const r=await fetch(rest()+"?key=eq."+KEY+"&select=value",{headers:auth()});if(!r.ok)throw Error("cache read");return (await r.json())[0]?.value??null;}
async function write(v:Feed){const r=await fetch(rest()+"?on_conflict=key",{method:"POST",headers:{...auth(),prefer:"resolution=merge-duplicates"},body:JSON.stringify({key:KEY,value:v,updated_at:v.updated_at})});if(!r.ok)throw Error("cache write");}
function active(items:Reward[]){const d=new Map<string,Reward>();for(const i of items){if(Date.parse(i.expires_at)<=Date.now())continue;const k=i.kind==="mission"?"mission":i.value;const prev=d.get(k);if(!prev||i.post>prev.post)d.set(k,i);}return [...d.values()].sort((a,b)=>a.kind===b.kind?b.post-a.post:a.kind==="mission"?-1:1);}
let updating:Promise<Feed>|null=null;
async function refresh(c:Feed|null){const items=[...(c?.items??[])];let before=0;
 for(let i=0;i<(c?2:6);i++){const r=await fetch(SOURCE+(before?"?before="+before:""),{signal:AbortSignal.timeout(9000),headers:{"user-agent":"Mozilla/5.0 (compatible; AllianceHub/1.0)"}});if(!r.ok)throw Error("channel unavailable");const p=parse(await r.text());if(!p.first)throw Error("channel format changed");items.push(...p.items);if(p.first===before)break;before=p.first;}
 const v={updated_at:new Date().toISOString(),items:active(items)};await write(v);return v;
}
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
 if(req.method!=="GET")return new Response(JSON.stringify({success:false}),{status:405,headers});
 let cache:Feed|null=null;try{cache=await read();if(!cache||Date.now()-Date.parse(cache.updated_at)>TTL){if(!updating)updating=refresh(cache).finally(()=>{updating=null});cache=await updating;}
 return new Response(JSON.stringify({success:true,updated_at:cache.updated_at,items:active(cache.items),stale:false}),{headers});
 }catch{if(cache)return new Response(JSON.stringify({success:true,updated_at:cache.updated_at,items:active(cache.items),stale:true}),{headers});return new Response(JSON.stringify({success:false,items:[]}),{status:503,headers});}
});