import { createClient } from "npm:@supabase/supabase-js@2";

const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type, x-capture-token",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json"
};
const enc = new TextEncoder();
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body),{status,headers});
const txt = (v: unknown, max = 160) => typeof v === "string" && v.trim() ? v.normalize("NFC").trim().slice(0,max) : null;
const finite = (v: unknown) => typeof v === "number" && Number.isFinite(v) ? v : null;
function asIso(v: unknown): string | null {
  if (typeof v === "number" && Number.isFinite(v)) {
    const d = new Date(v); return Number.isFinite(d.getTime()) ? d.toISOString() : null;
  }
  if (typeof v === "string" && Number.isFinite(Date.parse(v))) return new Date(v).toISOString();
  return null;
}
async function sha256(value: string) {
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256",enc.encode(value)));
  return Array.from(digest).map(x=>x.toString(16).padStart(2,"0")).join("");
}
function escapeHtml(value: unknown) {
  return String(value ?? "").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
}
async function telegram(token: string, chatId: string, text: string) {
  const response=await fetch("https://api.telegram.org/bot"+token+"/sendMessage",{
    method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({chat_id:chatId,text,parse_mode:"HTML",disable_web_page_preview:true}),
    signal:AbortSignal.timeout(10000)
  });
  const result=await response.json();
  if(!response.ok||result?.ok!==true)throw new Error(String(result?.description||"Telegram send failed"));
  return result.result;
}
function eventType(old: any, next: any) {
  if (!old || !old.owner_known) return next.status === "occupied" ? "occupied" : "status_confirmed";
  if (old.status === "occupied" && next.status === "free") return "freed";
  if (old.status !== "occupied" && next.status === "occupied") return "occupied";
  if (String(old.owner_user_id??"") !== String(next.owner_user_id??"")) return "owner_changed";
  return "status_confirmed";
}
function mineAlert(event: any): string {
  const changed=event.event_type==="owner_changed";
  const guild=escapeHtml(event.new_clan_name||event.new_clan_id||"неизвестна");
  const player=escapeHtml(event.new_owner_name||event.new_owner_user_id||"неизвестен");
  const previous=escapeHtml(event.previous_owner_name||event.previous_owner_user_id||"неизвестен");
  const previousGuild=escapeHtml(event.previous_clan_name||event.previous_clan_id||"неизвестна");
  const lines=[
    changed?"<b>⚔️ Шахты LIVE · Смена владельца</b>":"<b>⛏ Шахты LIVE · Новая занятая шахта</b>",
    ...(changed?["Прежний владелец: "+previous,"Прежняя гильдия: "+previousGuild]:[]),
    "Новый владелец: <b>"+player+"</b>",
    "Гильдия нового владельца: <b>"+guild+"</b>",
    "Координаты: <code>"+escapeHtml(event.x??"—")+", "+escapeHtml(event.y??"—")+"</code>",
    "Шахта: #"+escapeHtml(event.mine_config_id??"—"),
    "Ресурсы: "+escapeHtml(event.resource_amount==null?"—":String(event.resource_amount).replace(/\B(?=(\d{3})+(?!\d))/g," "))
  ];
  return lines.join("\n");
}
Deno.serve(async req => {
  if(req.method==="OPTIONS")return new Response(null,{headers});
  if(req.method!=="POST")return reply({error:"Method not allowed"},405);
  try {
    const url=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SB_SECRET_KEY"),botToken=Deno.env.get("TELEGRAM_BOT_TOKEN");
    if(!url||!key||!botToken)return reply({error:"Сервер не настроен"},503);
    const captureToken=req.headers.get("x-capture-token")||"";
    if(!/^[a-f0-9]{64}$/i.test(captureToken))return reply({error:"Capture token отсутствует"},401);
    const raw=await req.text();
    if(enc.encode(raw).length>2_000_000)return reply({error:"Пакет слишком большой"},413);
    let body:any;try{body=JSON.parse(raw);}catch{return reply({error:"Некорректный JSON"},400);}
    if(!body||typeof body!=="object"||Array.isArray(body)||body.serverId!==1269||!Array.isArray(body.mines)||body.mines.length>1500)
      return reply({error:"Некорректный пакет шахт"},400);
    const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
    const hash=await sha256(captureToken),now=new Date().toISOString();
    const {data:tokenRow,error:tokenError}=await db.from("hub_mines_capture_tokens").select("id,owner_id")
      .eq("token_hash",hash).is("revoked_at",null).gt("expires_at",now).maybeSingle();
    if(tokenError||!tokenRow)return reply({error:"Capture token недействителен или истёк"},401);
    const fallbackMap=txt(body.mapId,120)||"1269-default";
    const normalized:any[]=[];
    for(const m of body.mines){
      if(!m||typeof m!=="object"||Array.isArray(m))continue;
      const mineId=txt(m.mineId,64);
      if(!mineId||!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(mineId))continue;
      const mapId=txt(m.mapId,120)||fallbackMap;
      const ownerKnown=m.ownerKnown===true;
      const ownerId=ownerKnown&&m.ownerId!==null&&m.ownerId!==undefined?String(m.ownerId).slice(0,32):null;
      const status=ownerKnown?(ownerId?"occupied":"free"):"unknown";
      const observedAt=asIso(m.observedAt)||asIso(body.observedAt)||now;
      const resource=finite(m.resourceAmount);
      normalized.push({
        server_id:1269,map_id:mapId,mine_id:mineId,mine_config_id:Number.isSafeInteger(m.mineConfigId)?m.mineConfigId:null,
        x:Number.isSafeInteger(m.x)?m.x:null,y:Number.isSafeInteger(m.y)?m.y:null,
        resource_amount:resource===null?null:String(Math.max(0,Math.trunc(resource))),
        expires_at:asIso(m.expiresAt),owner_user_id:ownerId,owner_name:ownerKnown?txt(m.ownerName,80):null,
        owner_level:Number.isSafeInteger(m.ownerLevel)?m.ownerLevel:null,
        owner_power:finite(m.ownerPower)===null?null:String(Math.max(0,Math.trunc(Number(m.ownerPower)))),
        clan_id:ownerKnown?txt(m.guildId,32):null,clan_name:ownerKnown?txt(m.guildName,80):null,
        gathering_started_at:asIso(m.startedAt),gathering_speed:finite(m.speed),
        planned_duration_ms:finite(m.plannedDuration)===null?null:String(Math.max(0,Math.trunc(Number(m.plannedDuration)))),
        owner_known:ownerKnown,status,observed_at:observedAt,capture_owner_id:tokenRow.owner_id,
        raw:{ownerKnown,status,mineConfigId:m.mineConfigId??null,x:m.x??null,y:m.y??null,resourceAmount:m.resourceAmount??null,ownerId,ownerName:m.ownerName??null,guildId:m.guildId??null,guildName:m.guildName??null,observedAt}
      });
    }
    if(!normalized.length)return reply({success:true,received:body.mines.length,stored:0,events:0,notified:0,warning:"Нет валидных ID шахт"});
    const mapGroups=new Map<string,any[]>();
    for(const row of normalized){const a=mapGroups.get(row.map_id)||[];a.push(row);mapGroups.set(row.map_id,a);}
    let stored=0,stale=0;const history:any[]=[];
    for(const [mapId,rows] of mapGroups){
      const ids=rows.map(r=>r.mine_id);
      const oldRows:any[]=[];
      for(let i=0;i<ids.length;i+=120){
        const {data,error}=await db.from("hub_mines_live").select("mine_id,owner_user_id,owner_name,owner_level,owner_power,clan_id,clan_name,owner_known,status,observed_at,gathering_started_at,gathering_speed,planned_duration_ms")
          .eq("server_id",1269).eq("map_id",mapId).in("mine_id",ids.slice(i,i+120));
        if(error)throw error;oldRows.push(...(data||[]));
      }
      const oldMap=new Map(oldRows.map(r=>[String(r.mine_id),r]));
      const fresh:any[]=[];
      for(const inputRow of rows){
        let row={...inputRow};
        const old=oldMap.get(row.mine_id);
        if(old&&Date.parse(row.observed_at)<=Date.parse(old.observed_at)){stale++;continue;}
        if(old?.owner_known&&!row.owner_known){
          row={...row,owner_known:true,status:old.status,owner_user_id:old.owner_user_id,owner_name:old.owner_name,owner_level:old.owner_level,owner_power:old.owner_power,clan_id:old.clan_id,clan_name:old.clan_name,gathering_started_at:old.gathering_started_at,gathering_speed:old.gathering_speed,planned_duration_ms:old.planned_duration_ms};
        }
        if(row.owner_known){
          const changed=!old?row.status==="occupied":(!old.owner_known||old.status!==row.status||String(old.owner_user_id??"")!==String(row.owner_user_id??"")||String(old.clan_id??"")!==String(row.clan_id??""));
          if(changed){
            const type=eventType(old,row);
            const eventKey=await sha256([row.map_id,row.mine_id,row.observed_at,type,row.owner_user_id||"",row.clan_id||""].join("|"));
            history.push({
              event_key:eventKey,server_id:1269,map_id:row.map_id,mine_id:row.mine_id,mine_config_id:row.mine_config_id,x:row.x,y:row.y,
              event_type:type,previous_owner_user_id:old?.owner_user_id??null,previous_owner_name:old?.owner_name??null,previous_clan_id:old?.clan_id??null,previous_clan_name:old?.clan_name??null,
              new_owner_user_id:row.owner_user_id,new_owner_name:row.owner_name,new_clan_id:row.clan_id,new_clan_name:row.clan_name,
              resource_amount:row.resource_amount,observed_at:row.observed_at,capture_owner_id:tokenRow.owner_id
            });
          }
        }
        fresh.push(row);
      }
      if(fresh.length){
        const {error}=await db.from("hub_mines_live").upsert(fresh,{onConflict:"map_id,mine_id"});
        if(error)throw error;stored+=fresh.length;
      }
    }
    if(history.length){
      const {error}=await db.from("hub_mines_history").upsert(history,{onConflict:"event_key",ignoreDuplicates:true});
      if(error)throw error;
    }
    await db.from("hub_mines_capture_tokens").update({last_used_at:now}).eq("id",tokenRow.id);
    await db.from("hub_mines_config").update({last_sync_at:now,last_capture_owner_id:tokenRow.owner_id,updated_at:now}).eq("id",1);

    let notified=0;
    const {data:config,error:configError}=await db.from("hub_mines_config").select("telegram_chat_id,tracking_enabled,baseline_at").eq("id",1).single();
    if(configError)throw configError;
    if(config?.tracking_enabled && config.baseline_at){
      const {data:watch,error:watchError}=await db.from("hub_mines_watchlist").select("clan_id").eq("enabled",true);
      if(watchError)throw watchError;
      const watchIds=new Set((watch||[]).map(x=>String(x.clan_id)).filter(x=>/^\d{1,24}$/.test(x)));
      if(watchIds.size){
        const {data:personalPrefs,error:personalPrefsError}=await db.from("hub_user_settings")
          .select("recipient").filter("prefs->>push_mines","eq","true");
        if(personalPrefsError)throw personalPrefsError;
        const ids=(personalPrefs||[]).map(x=>String(x.recipient)).filter(x=>/^\d{1,20}$/.test(x));
        const recipients=new Set<string>();
        if(config.telegram_chat_id)recipients.add(String(config.telegram_chat_id));
        if(ids.length){
          const {data:enabledPush,error:enabledPushError}=await db.from("hub_push_prefs")
            .select("recipient").eq("enabled",true).in("recipient",ids);
          if(enabledPushError)throw enabledPushError;
          for(const row of enabledPush||[])recipients.add(String(row.recipient));
        }
        // No group chat is required for personal Telegram subscriptions.
        // Match both the incoming guild and, on transfers, the former guild.
        if(recipients.size){
          const watched=[...watchIds].join(",");
          const {data:pending,error:pendingError}=await db.from("hub_mines_history").select("*").eq("server_id",1269)
            .or("new_clan_id.in.("+watched+"),and(event_type.eq.owner_changed,previous_clan_id.in.("+watched+"))")
            .in("event_type",["occupied","owner_changed"]).not("new_owner_user_id","is",null)
            .is("notified_at",null).is("notification_claimed_at",null).gt("observed_at",config.baseline_at)
            .order("observed_at",{ascending:true}).limit(40);
          if(pendingError)throw pendingError;
          for(const event of pending||[]){
            const changed=event.event_type==="owner_changed";
            const relevant=watchIds.has(String(event.new_clan_id))||(changed&&watchIds.has(String(event.previous_clan_id)));
            if(!relevant||!event.new_owner_user_id)continue;
            const claimedAt=new Date().toISOString();
            const {data:claimed,error:claimError}=await db.from("hub_mines_history").update({notification_claimed_at:claimedAt,notification_error:null})
              .eq("id",event.id).is("notified_at",null).is("notification_claimed_at",null).select("id").maybeSingle();
            if(claimError)throw claimError;
            if(!claimed)continue;
            if(changed&&String(event.previous_owner_user_id??"")===String(event.new_owner_user_id)){
              await db.from("hub_mines_history").update({notification_error:"Skipped: owner unchanged"}).eq("id",event.id);
              continue;
            }
            const message=mineAlert(event);
            let delivered=0,failed=0;
            const targets=[...recipients];
            // Isolate group and personal delivery; one failed chat must not prevent others.
            for(let offset=0;offset<targets.length;offset+=5){
              const results=await Promise.allSettled(targets.slice(offset,offset+5).map(recipient=>telegram(botToken,recipient,message)));
              for(const result of results){if(result.status==="fulfilled")delivered++;else failed++;}
            }
            const errorText=failed?"Telegram delivery failed for "+failed+" of "+targets.length+" chats":null;
            // Keep the claim on a wholly failed delivery: retrying an ambiguous Telegram
            // timeout may duplicate the message. Partial successes are never replayed.
            const {error}=await db.from("hub_mines_history").update({
              notified_at:delivered?new Date().toISOString():null,
              notification_claimed_at:delivered?null:claimedAt,notification_error:errorText
            }).eq("id",event.id);
            if(error)throw error;
            if(delivered)notified++;
          }
        }
      }
    }
    return reply({success:true,received:body.mines.length,valid:normalized.length,stored,stale,events:history.length,notified,mapIds:[...mapGroups.keys()]});
  }catch(error){
    console.error("mines-ingest error",error);
    return reply({error:error instanceof Error?error.message:"Внутренняя ошибка сервера"},500);
  }
});
