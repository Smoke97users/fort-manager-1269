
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



Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response(null,{headers});
 if(req.method!=="POST")return reply({error:"Method not allowed"},405);
 try{
  const bot=Deno.env.get("TELEGRAM_BOT_TOKEN"),url=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SB_SECRET_KEY");
  if(!bot||!url||!key)return reply({error:"Service unavailable"},503);
  const reader=req.body?.getReader();if(!reader)return reply({error:"Invalid request"},400);
  let length=0;const chunks=[];while(true){const {done,value}=await reader.read();if(done)break;length+=value.length;if(length>24000){await reader.cancel();return reply({error:"Request too large"},413);}chunks.push(value);}
  const bytes=new Uint8Array(length);let off=0;for(const value of chunks){bytes.set(value,off);off+=value.length;}
  let b;try{b=JSON.parse(new TextDecoder().decode(bytes));}catch{return reply({error:"Invalid JSON"},400);}
  if(!b||typeof b!=="object")return reply({error:"Invalid request"},400);
  const user=typeof b.initData==="string"&&b.initData.length<=16384?await validate(b.initData,bot):null;
  if(!user)return reply({error:"Open Alliance Hub via Telegram"},401);
  const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:account,error:ae}=await db.from("users").select("server_role").eq("telegram_id",user.id).maybeSingle();
  if(ae)throw ae;
  const owner=account?.server_role==="owner";
  if(b.action==="list"){
   const {data,error}=await db.from("hub_privacy_requests").select("id,kind,message,status,response,created_at,answered_at").eq("requester",user.id).order("created_at",{ascending:false}).limit(30);
   if(error)throw error;
   return reply({success:true,requests:data,owner});
  }
  if(b.action==="submit"){
   if(!["access","correction","deletion","question"].includes(b.kind)||typeof b.message!=="string"||b.message.length>500)return reply({error:"Invalid request"},400);
   const {error}=await db.from("hub_privacy_requests").insert({requester:user.id,kind:b.kind,message:b.message.trim()});
   if(error?.code==="23505")return reply({error:"Pending request already exists",code:"pending"},409);
   if(error)throw error;
   // Optional notification; the request remains available in the owner's panel even if delivery fails.
   try{
    const {data:owners}=await db.from("users").select("telegram_id").eq("server_role","owner");
    await Promise.allSettled((owners||[]).map(u=>fetch("https://api.telegram.org/bot"+bot+"/sendMessage",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({chat_id:u.telegram_id,text:"Alliance Hub: новый запрос по персональным данным. Откройте «О приложении» → «Обратиться к администратору»."}),signal:AbortSignal.timeout(6000)})));
   }catch{}
   return reply({success:true});
  }
  if(!owner)return reply({error:"Forbidden"},403);
  if(b.action==="owner_list"){
   const {data,error}=await db.from("hub_privacy_requests").select("id,requester,kind,message,status,response,created_at,answered_at").eq("status","pending").order("created_at",{ascending:true}).limit(100);
   if(error)throw error;
   return reply({success:true,requests:data});
  }
  if(b.action==="erase"){
   if(!Number.isSafeInteger(b.id)||b.id<=0||b.confirm!==true)return reply({error:"Confirmation required"},400);
   const {data,error}=await db.rpc("hub_erase_account",{p_owner:user.id,p_request:b.id});
   if(error)return reply({error:"Automatic erasure needs individual review: verify roles and shared records.",code:"manual_review"},409);
   return reply(data,200);
  }
  if(b.action==="answer"){
   if(!Number.isSafeInteger(b.id)||b.id<=0||typeof b.response!=="string"||!b.response.trim()||b.response.length>1000)return reply({error:"Invalid response"},400);
   const {data,error}=await db.from("hub_privacy_requests").update({status:"answered",response:b.response.trim(),answered_at:new Date().toISOString()}).eq("id",b.id).eq("status","pending").select("id").maybeSingle();
   if(error)throw error;
   if(!data)return reply({error:"Request not found"},404);
   return reply({success:true});
  }
  return reply({error:"Unknown action"},400);
 }catch{return reply({error:"Service unavailable"},503);}
});