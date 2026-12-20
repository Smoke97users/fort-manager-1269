
import { createClient } from "npm:@supabase/supabase-js@2";
import { timingSafeEqual } from "node:crypto";

const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json"
};

const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers });

const enc = new TextEncoder();

async function hmac(key: Uint8Array, value: string) {
  const k = await crypto.subtle.importKey(
    "raw", key,
    { name: "HMAC", hash: "SHA-256" },
    false, ["sign"]
  );

  return new Uint8Array(
    await crypto.subtle.sign("HMAC", k, enc.encode(value))
  );
}

async function validate(data: string, token: string) {
  const p = new URLSearchParams(data);
  const hash = p.get("hash");

  if (!hash || !/^[a-f0-9]{64}$/i.test(hash)) return null;

  if (new Set(p.keys()).size !== Array.from(p.keys()).length) {
    return null;
  }

  p.delete("hash");
  p.sort();

  const expected = await hmac(
    await hmac(enc.encode("WebAppData"), token),
    Array.from(p.entries())
      .map(([k, v]) => `${k}=${v}`)
      .join("\n")
  );

  const received = new Uint8Array(
    hash.match(/../g)!.map(x => parseInt(x, 16))
  );

  if (!timingSafeEqual(expected, received)) return null;

  const date = Number(p.get("auth_date"));
  const now = Math.floor(Date.now() / 1000);

  if (
    !Number.isInteger(date) ||
    date > now + 60 ||
    now - date > 3600
  ) return null;

  try {
    const u = JSON.parse(p.get("user") || "null");
    return u && Number.isSafeInteger(u.id) && u.id > 0
      ? u : null;
  } catch {
    return null;
  }
}


function calendar(){const p=new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Berlin",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());const g=(k:string)=>Number(p.find(x=>x.type===k)?.value);const d=new Date(Date.UTC(g("year"),g("month")-1,g("day")));const sunday=d.getUTCDay()===0;d.setUTCDate(d.getUTCDate()+(sunday?1:1-d.getUTCDay()));return{week:d.toISOString().slice(0,10),sunday};}
async function schedule(db:any,names:string[],league:string){
 const n=league==="silver"?10:league==="bronze"?30:0;
 const {data:rule,error}=await db.from("hub_war_pairing_rules").select("rank_count,pairs,revision").eq("league",league).single();
 if(error||!rule||rule.rank_count!==n||names.length!==n||!Array.isArray(rule.pairs)||rule.pairs.length!==5)throw Error("Invalid pairing rules");
 const result=[];const all=new Set<string>();
 for(let i=0;i<5;i++){const day=rule.pairs[i];const seen=new Set<number>();if(!Array.isArray(day)||day.length!==n/2)throw Error("Invalid pairing day");
 for(const pair of day){if(!Array.isArray(pair)||pair.length!==2)throw Error("Invalid pair");const [a,b]=pair;if(!Number.isInteger(a)||!Number.isInteger(b)||a<1||b<1||a>n||b>n||a===b||seen.has(a)||seen.has(b))throw Error("Invalid rank pair");const k=[Math.min(a,b),Math.max(a,b)].join("-");if(all.has(k))throw Error("Repeated opponents");all.add(k);seen.add(a);seen.add(b);result.push({day:i+1,a:names[a-1],b:names[b-1]});}
 if(seen.size!==n)throw Error("Incomplete day");}
 return result;
}
function validRanks(v:unknown,n:number):v is string[]{return Array.isArray(v)&&v.length===n&&v.every(s=>typeof s==="string"&&s.trim().length>0&&s.length<=100&&!/[\p{Cc}<>]/u.test(s))&&new Set(v.map(s=>s.normalize("NFKC").trim().toLowerCase())).size===n;}
Deno.serve(async req=>{
if(req.method==="OPTIONS")return new Response(null,{headers});
if(req.method!=="POST")return reply({error:"Method not allowed"},405);
try{
const bot=Deno.env.get("TELEGRAM_BOT_TOKEN"),url=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SB_SECRET_KEY");if(!bot||!url||!key)return reply({error:"Server configuration missing"},503);
const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
const reader=req.body?.getReader();if(!reader)return reply({error:"Empty request"},400);
const chunks=[];let size=0;while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>24000){await reader.cancel();return reply({error:"Слишком большой запрос"},413);}chunks.push(value);}
const bytes=new Uint8Array(size);let off=0;for(const c of chunks){bytes.set(c,off);off+=c.length;}
let b:any;try{b=JSON.parse(new TextDecoder().decode(bytes));}catch{return reply({error:"Invalid JSON"},400);}
if(!b||typeof b!=="object")return reply({error:"Invalid request"},400);
const cal=calendar(),league=b.league,n=league==="silver"?10:league==="bronze"?30:0;
if(["upload","mobile_upload","pair","recognize","publish","revoke"].includes(b.action))return reply({error:"Доступен только ручной ввод списка гильдий"},410);
const u=typeof b.initData==="string"&&b.initData.length<=16384?await validate(b.initData,bot):null;if(!u)return reply({error:"Откройте Alliance Hub через Telegram"},401);
const {data:account}=await db.from("users").select("server_role,hub_blocked").eq("telegram_id",u.id).maybeSingle();if(!account||account.hub_blocked&&account.server_role!=="owner")return reply({error:"Доступ запрещён"},403);
if(b.action==="schedule"){const {data,error}=await db.from("hub_war_capture_batches").select("week,league,matches").eq("status","published").eq("week",cal.week);if(error)throw error;return reply({success:true,week:cal.week,rows:data??[]});}
if(account.server_role!=="owner")return reply({error:"Недостаточно прав"},403);
if(!n)return reply({error:"Некорректная лига"},400);
if(b.action==="publish_ranking"){
 if(!validRanks(b.ranks,n))return reply({error:"Заполните все "+n+" уникальных мест"},400);
 if(b.week!==cal.week)return reply({error:"Неделя изменилась. Обновите страницу и проверьте рейтинг."},409);
 const ranks=b.ranks.map((s:string)=>s.trim()),matches=await schedule(db,ranks,league);
 const {data:existing,error:readError}=await db.from("hub_war_capture_batches").select("owner_id,status").eq("week",cal.week).eq("league",league).maybeSingle();
 if(readError)throw readError;
 if(existing&&String(existing.owner_id)!==String(u.id))return reply({error:"Комплект принадлежит другому владельцу"},403);
 if(existing?.status==="published"&&b.replace!==true)return reply({error:"Расписание уже опубликовано. Подтвердите замену."},409);
 const record={week:cal.week,league,owner_id:u.id,images:[],ranks,matches,status:"published",published_at:new Date().toISOString()};
 const result=existing?await db.from("hub_war_capture_batches").update(record).eq("week",cal.week).eq("league",league).eq("owner_id",u.id).eq("status",existing.status).select("week").maybeSingle():await db.from("hub_war_capture_batches").insert(record).select("week").single();
 if(result.error)throw result.error;if(!result.data)return reply({error:"Расписание изменилось. Обновите страницу."},409);
 return reply({success:true,week:cal.week,count:matches.length});
}
if(b.action==="preview"){
 if(!validRanks(b.ranks,n))return reply({error:"Заполните все "+n+" уникальных мест"},400);
 return reply({success:true,week:cal.week,matches:await schedule(db,b.ranks.map((s:string)=>s.trim()),league)});
}

if(b.action==="review"){const {data:row,error}=await db.from("hub_war_capture_batches").select("week,league,ranks,status").eq("week",cal.week).eq("league",league).eq("owner_id",u.id).maybeSingle();if(error)throw error;return reply({success:true,week:cal.week,batch:row,sunday:cal.sunday,ocrAvailable:false});}
return reply({error:"Unknown action"},400);
}catch(e){console.error("war-capture",e instanceof Error?e.message:"operation failed");return reply({error:"Ошибка обработки запроса"},500);}
});