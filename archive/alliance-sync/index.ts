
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


const hex=(b:Uint8Array)=>Array.from(b,x=>x.toString(16).padStart(2,"0")).join("");
const hash=async(s:string)=>hex(new Uint8Array(await crypto.subtle.digest("SHA-256",enc.encode(s))));

Deno.serve(async req=>{
if(req.method==="OPTIONS")return new Response(null,{headers});
if(req.method!=="POST")return reply({error:"Method not allowed"},405);
try{
const bot=Deno.env.get("TELEGRAM_BOT_TOKEN"),url=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SB_SECRET_KEY");if(!bot||!url||!key)return reply({error:"Configuration missing"},503);
const reader=req.body?.getReader();if(!reader)return reply({error:"Empty body"},400);let size=0;const chunks=[];while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>20000){await reader.cancel();return reply({error:"Too large"},413)}chunks.push(value)}const bytes=new Uint8Array(size);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length}let b;try{b=JSON.parse(new TextDecoder().decode(bytes))}catch{return reply({error:"Invalid JSON"},400)}
if(!b||typeof b!=="object")return reply({error:"Invalid request"},400);
const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
let id;
if(b.action==="sync"){
if(typeof b.token!=="string"||!/^[a-f0-9]{64}$/.test(b.token))return reply({error:"Invalid pairing code"},401);
const {data:t,error}=await db.from("hub_sync_test_tokens").select("owner_id,expires_at").eq("token_hash",await hash(b.token)).maybeSingle();if(error)throw error;if(!t||Date.parse(t.expires_at)<=Date.now())return reply({error:"Pairing code expired or revoked"},401);id=t.owner_id;
}else{
const u=typeof b.initData==="string"&&b.initData.length<=16384?await validate(b.initData,bot):null;if(!u)return reply({error:"Open via Telegram"},401);id=u.id;
}
const {data:a,error:ae}=await db.from("users").select("server_role,hub_blocked").eq("telegram_id",id).maybeSingle();if(ae)throw ae;if(a?.server_role!=="owner"||a.hub_blocked)return reply({error:"Forbidden"},403);
if(b.action==="pair"){const token=hex(crypto.getRandomValues(new Uint8Array(32)));const expires_at=new Date(Date.now()+3600000).toISOString();const {error}=await db.from("hub_sync_test_tokens").upsert({owner_id:id,token_hash:await hash(token),expires_at});if(error)throw error;return reply({success:true,token,expires_at});}
if(b.action==="revoke"){const {error}=await db.from("hub_sync_test_tokens").delete().eq("owner_id",id);if(error)throw error;return reply({success:true});}
if(b.action==="list"){const {data,error}=await db.from("hub_sync_test_profiles").select("game_id,nickname,server_id,guild,updated_at").eq("owner_id",id).order("updated_at",{ascending:false}).limit(50);if(error)throw error;return reply({success:true,profiles:data});}
if(b.action==="sync"){
const x=b.profile;if(!x||Object.keys(x).sort().join(",")!=="game_id,guild,nickname,server_id"||x.game_id!=="12345678"||x.nickname!=="TestPlayer"||x.server_id!==1269||x.guild!=="TEST")return reply({error:"Only built-in synthetic test profile accepted"},400);
const {error}=await db.from("hub_sync_test_profiles").upsert({owner_id:id,game_id:x.game_id,nickname:x.nickname,server_id:x.server_id,guild:x.guild,updated_at:new Date().toISOString()});if(error)throw error;return reply({success:true});}
return reply({error:"Unknown action"},400);
}catch{return reply({error:"Server error"},500);}
});