
import { createClient } from "npm:@supabase/supabase-js@2";
import { timingSafeEqual } from "node:crypto";

const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Content-Type": "application/json", "Cache-Control":"no-store"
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




const keyName="hub_daily_gifts_v1";
const active=(items:any[])=>items.filter(i=>i&&["mission","code"].includes(i.kind)&&typeof i.value==="string"&&Date.parse(i.expires_at??(i.kind==="code"?i.review_until:null))>Date.now()).map(i=>({kind:i.kind,value:i.value,expires_at:i.expires_at??null,review_until:i.expires_at?undefined:i.review_until,posted_at:i.posted_at}));
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response(null,{headers});
 if(!["GET","POST"].includes(req.method))return reply({error:"Method not allowed"},405);
 try{
  const url=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SB_SECRET_KEY"),bot=Deno.env.get("TELEGRAM_BOT_TOKEN");
  if(!url||!key||!bot)return reply({error:"Service unavailable"},503);
  const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
  if(req.method==="GET"){const {data,error}=await db.from("settings").select("value").eq("key",keyName).maybeSingle();if(error)throw error;
   const v=data?.value;return reply({success:true,updated_at:v?.updated_at??null,items:active(Array.isArray(v?.items)?v.items:[]),stale:false,manual:true});}
  const reader=req.body?.getReader();if(!reader)return reply({error:"Invalid request"},400);
  const chunks=[];let size=0;while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>24000){await reader.cancel();return reply({error:"Too large"},413);}chunks.push(value);}
  const bytes=new Uint8Array(size);let off=0;for(const c of chunks){bytes.set(c,off);off+=c.length;}
  let b;try{b=JSON.parse(new TextDecoder().decode(bytes));}catch{return reply({error:"Invalid request"},400);}
  const u=typeof b?.initData==="string"&&b.initData.length<=16384?await validate(b.initData,bot):null;if(!u)return reply({error:"Telegram authorization required"},401);
  const {data:account,error:ae}=await db.from("users").select("server_role").eq("telegram_id",u.id).maybeSingle();if(ae)throw ae;if(account?.server_role!=="owner")return reply({error:"Forbidden"},403);
  if(!Array.isArray(b.items)||b.items.length>30)return reply({error:"Invalid items"},400);
  const now=Date.now(),items=[];let mission=false;const seen=new Set<string>();
  let previous:any[]=[];if(b.items.some((i:any)=>i?.kind==="code"&&i.expires_at===null)){const {data:old,error:oe}=await db.from("settings").select("value").eq("key",keyName).maybeSingle();if(oe)throw oe;previous=Array.isArray(old?.value?.items)?old.value.items:[];}
  for(const i of b.items){if(!i||!["mission","code"].includes(i.kind)||typeof i.value!=="string"||(typeof i.expires_at!=="string"&&!(i.kind==="code"&&i.expires_at===null)))return reply({error:"Invalid item"},400);
    const end=i.expires_at===null?null:Date.parse(i.expires_at);if(end!==null&&(!Number.isFinite(end)||end<=now||end>now+120*86400000))return reply({error:"Invalid expiration"},400);
    if(i.kind==="mission"){if(mission||!/^\d{1,2}-\d{1,2}$/.test(i.value))return reply({error:"Invalid mission"},400);mission=true;}else if(!/^[A-Z0-9][A-Z0-9_-]{2,39}$/.test(i.value)||seen.has(i.value))return reply({error:"Invalid or duplicate code"},400);
    seen.add(i.value);const old=previous.find(p=>p?.kind==="code"&&p.value===i.value&&p.expires_at===null&&Date.parse(p.review_until)>now);items.push({kind:i.kind,value:i.value,expires_at:end===null?null:new Date(end).toISOString(),...(end===null?{review_until:old?.review_until??new Date(now+48*3600000).toISOString()}:{}),posted_at:old?.posted_at??new Date(now).toISOString()});}
  const feed={updated_at:new Date(now).toISOString(),items};const {error}=await db.from("settings").upsert({key:keyName,value:feed,updated_at:feed.updated_at},{onConflict:"key"});if(error)throw error;
  return reply({success:true,...feed,manual:true});
 }catch{return reply({error:"Service unavailable"},503);}
});
