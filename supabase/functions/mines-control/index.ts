import { createClient } from "npm:@supabase/supabase-js@2";
import { timingSafeEqual } from "node:crypto";

const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json"
};
const enc = new TextEncoder();
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers });

async function hmac(key: Uint8Array, value: string) {
  const k = await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode(value)));
}
async function validate(data: string, token: string) {
  const p = new URLSearchParams(data);
  const hash = p.get("hash");
  if (!hash || !/^[a-f0-9]{64}$/i.test(hash)) return null;
  if (new Set(p.keys()).size !== Array.from(p.keys()).length) return null;
  p.delete("hash"); p.sort();
  const expected = await hmac(await hmac(enc.encode("WebAppData"), token), Array.from(p.entries()).map(([k,v]) => k + "=" + v).join("\n"));
  const received = new Uint8Array(hash.match(/../g)!.map(x => parseInt(x, 16)));
  if (!timingSafeEqual(expected, received)) return null;
  const date = Number(p.get("auth_date")), now = Math.floor(Date.now()/1000);
  if (!Number.isInteger(date) || date > now + 60 || now - date > 3600) return null;
  try { const u = JSON.parse(p.get("user") || "null"); return u && Number.isSafeInteger(u.id) && u.id > 0 ? u : null; } catch { return null; }
}
async function telegram(token: string, method: string, payload: Record<string, unknown> = {}) {
  const response = await fetch("https://api.telegram.org/bot" + token + "/" + method, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
    signal: AbortSignal.timeout(10000)
  });
  const result = await response.json();
  if (!response.ok || result?.ok !== true) throw new Error(String(result?.description || "Telegram API error"));
  return result.result;
}
function html(v: unknown) { return String(v ?? "").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll(String.fromCharCode(34),"&quot;"); }
function safeText(v: unknown, max = 120) {
  return typeof v === "string" ? v.normalize("NFC").trim().slice(0,max) : "";
}
async function tokenHash(value: string) {
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(value)));
  return Array.from(digest).map(x => x.toString(16).padStart(2,"0")).join("");
}
Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response(null, { headers });
  if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405);
  try {
    const botToken = Deno.env.get("TELEGRAM_BOT_TOKEN");
    const url = Deno.env.get("SUPABASE_URL");
    const key = Deno.env.get("SB_SECRET_KEY");
    if (!botToken || !url || !key) return reply({ error: "Сервер не настроен" }, 503);
    const raw = await req.text();
    if (enc.encode(raw).length > 65536) return reply({ error: "Запрос слишком большой" }, 413);
    let body: any;
    try { body = JSON.parse(raw); } catch { return reply({ error: "Некорректный JSON" }, 400); }
    if (!body || typeof body !== "object" || Array.isArray(body) || typeof body.initData !== "string" || body.initData.length > 16384)
      return reply({ error: "Требуется авторизация Telegram" }, 401);
    const user = await validate(body.initData, botToken);
    if (!user) return reply({ error: "Авторизация Telegram истекла. Перезапустите приложение." }, 401);
    const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: erased, error: eraseError } = await db.rpc("hub_erasure_gate", { p_actor: user.id });
    if (eraseError) throw eraseError;
    if (erased) return reply({ error: "Аккаунт удалён." }, 403);
    const { data: account, error: accountError } = await db.from("users")
      .select("telegram_id,server_role,hub_blocked").eq("telegram_id", user.id).maybeSingle();
    if (accountError || !account) return reply({ error: "Профиль недоступен" }, 403);
    if (account.hub_blocked && account.server_role !== "owner") return reply({ error: "Доступ заблокирован" }, 403);
    const isAdmin = ["owner","admin"].includes(account.server_role);
    const isOwner = account.server_role === "owner";
    const action = body.action;
    const payload = body.payload && typeof body.payload === "object" && !Array.isArray(body.payload) ? body.payload : {};
    const requireAdmin = () => { if (!isAdmin) throw new Error("Недостаточно прав"); };

    if (action === "mines_state") {
      const [minesR, watchR, configR, historyR] = await Promise.all([
        db.from("hub_mines_live").select("server_id,map_id,mine_id,mine_config_id,x,y,resource_amount,expires_at,owner_user_id,owner_name,owner_level,owner_power,clan_id,clan_name,gathering_started_at,gathering_speed,planned_duration_ms,status,owner_known,observed_at")
          .eq("server_id",1269).eq("status","occupied").order("mine_config_id",{ascending:true,nullsFirst:false}).order("y").order("x").limit(1500),
        db.from("hub_mines_watchlist").select("clan_id,clan_name,enabled,created_at,updated_at").order("clan_name"),
        db.from("hub_mines_config").select("telegram_chat_id,telegram_chat_title,tracking_enabled,baseline_at,last_sync_at,last_capture_owner_id").eq("id",1).maybeSingle(),
        db.from("hub_mines_history").select("id,mine_id,x,y,event_type,previous_owner_name,previous_clan_name,new_owner_name,new_clan_name,observed_at,notified_at").order("observed_at",{ascending:false}).limit(30)
      ]);
      for (const r of [minesR,watchR,configR,historyR]) if (r.error) throw r.error;
      const clans = new Map<string,{clan_id:string,clan_name:string}>();
      for (const m of minesR.data || []) if (m.clan_id) clans.set(String(m.clan_id),{clan_id:String(m.clan_id),clan_name:m.clan_name || String(m.clan_id)});
      for (const w of watchR.data || []) if (!clans.has(String(w.clan_id))) clans.set(String(w.clan_id),{clan_id:String(w.clan_id),clan_name:w.clan_name});
      const { count: total, error: countError } = await db.from("hub_mines_live").select("mine_id",{count:"exact",head:true}).eq("server_id",1269).eq("status","occupied");
      if (countError) throw countError;
      let captureTokenActive = false;
      if (isOwner) {
        const { data: activeToken, error: tokenError } = await db.from("hub_mines_capture_tokens").select("id").eq("owner_id",user.id).is("revoked_at",null).gt("expires_at",new Date().toISOString()).limit(1);
        if (tokenError) throw tokenError;
        captureTokenActive = !!activeToken?.length;
      }
      return reply({ success:true, mines:minesR.data || [], total:total || 0,
        clans:[...clans.values()].sort((a,b)=>a.clan_name.localeCompare(b.clan_name)),
        watchlist:(watchR.data || []).filter(w=>w.enabled).map(w=>({clan_id:w.clan_id,clan_name:w.clan_name})),
        config:{chat_configured:!!configR.data?.telegram_chat_id,chat_title:configR.data?.telegram_chat_title || null,
          tracking_enabled:configR.data?.tracking_enabled === true,baseline_at:configR.data?.baseline_at || null,
          last_sync_at:configR.data?.last_sync_at || null,telegram_chat_id:isAdmin?configR.data?.telegram_chat_id || null:undefined},
        history:historyR.data || [],is_admin:isAdmin,is_owner:isOwner,capture_token_active:captureTokenActive });
    }

    if (action === "mines_watchlist_save") {
      requireAdmin();
      if (!Array.isArray(payload.clans) || payload.clans.length > 100) return reply({error:"Некорректный список гильдий"},400);
      const selected = new Map<string,string>();
      for (const item of payload.clans) {
        if (!item || typeof item !== "object") continue;
        const id = safeText(item.clan_id,64), name = safeText(item.clan_name,80);
        if (!/^[0-9]{1,24}$/.test(id) || !name) continue;
        selected.set(id,name);
      }
      const { data: existing, error: existingError } = await db.from("hub_mines_watchlist").select("clan_id");
      if (existingError) throw existingError;
      const now = new Date().toISOString();
      for (const row of existing || []) {
        const name = selected.get(String(row.clan_id));
        const { error } = await db.from("hub_mines_watchlist").update({enabled:!!name, ...(name?{clan_name:name}:{}),updated_at:now}).eq("clan_id",row.clan_id);
        if (error) throw error;
      }
      const newRows = [...selected.entries()].map(([clan_id,clan_name])=>({clan_id,clan_name,enabled:true,created_by:user.id,updated_at:now}));
      if (newRows.length) { const { error } = await db.from("hub_mines_watchlist").upsert(newRows,{onConflict:"clan_id"}); if (error) throw error; }
      if (!selected.size) { const {error}=await db.from("hub_mines_config").update({tracking_enabled:false,updated_at:now}).eq("id",1); if(error)throw error; }
      return reply({success:true,selected:selected.size});
    }

    if (action === "mines_chat_test") {
      requireAdmin();
      const chatId = safeText(payload.chat_id,32);
      if (!/^-?[0-9]{5,20}$/.test(chatId)) return reply({error:"Введите корректный ID группы или супергруппы"},400);
      const me = await telegram(botToken,"getMe");
      const chat = await telegram(botToken,"getChat",{chat_id:chatId});
      if (!["group","supergroup"].includes(chat.type)) return reply({error:"Нужна группа или супергруппа Telegram"},400);
      const member = await telegram(botToken,"getChatMember",{chat_id:chatId,user_id:me.id});
      if (!["administrator","creator"].includes(member.status)) return reply({error:"Добавьте бота в группу и назначьте администратором"},400);
      await telegram(botToken,"sendMessage",{chat_id:chatId,text:"<b>Alliance Hub · Шахты LIVE</b>\nГруппа подключена. Уведомления пока выключены.",parse_mode:"HTML",disable_web_page_preview:true});
      const {error} = await db.from("hub_mines_config").upsert({id:1,telegram_chat_id:chatId,telegram_chat_title:safeText(chat.title,120),updated_at:new Date().toISOString()},{onConflict:"id"});
      if (error) throw error;
      return reply({success:true,chat_title:safeText(chat.title,120),chat_id:chatId});
    }

    if (action === "mines_tracking_set") {
      requireAdmin();
      if (typeof payload.enabled !== "boolean") return reply({error:"Некорректный статус"},400);
      const {data:config,error:configError}=await db.from("hub_mines_config").select("telegram_chat_id,tracking_enabled").eq("id",1).single();
      if(configError)throw configError;
      if(payload.enabled) {
        if(!config.telegram_chat_id) return reply({error:"Сначала подключите Telegram-группу"},400);
        const {count,error}=await db.from("hub_mines_watchlist").select("clan_id",{count:"exact",head:true}).eq("enabled",true);
        if(error)throw error;
        if(!count) return reply({error:"Сначала выберите хотя бы одну отслеживаемую гильдию"},400);
        const {count:mineCount,error:mineError}=await db.from("hub_mines_live").select("mine_id",{count:"exact",head:true}).eq("status","occupied");
        if(mineError)throw mineError;
        if(!mineCount) return reply({error:"Сначала синхронизируйте занятые шахты"},400);
      }
      const now=new Date().toISOString();
      const update={tracking_enabled:payload.enabled,updated_at:now,...(payload.enabled&&!config.tracking_enabled?{baseline_at:now}:{})};
      const {error}=await db.from("hub_mines_config").update(update).eq("id",1);
      if(error)throw error;
      return reply({success:true,enabled:payload.enabled,baseline_at:update.baseline_at||null});
    }

    if (action === "mines_send_snapshot") {
      requireAdmin();
      const {data:config,error:configError}=await db.from("hub_mines_config").select("telegram_chat_id").eq("id",1).single();
      if(configError)throw configError;
      if(!config?.telegram_chat_id)return reply({error:"Сначала подключите Telegram-группу"},400);
      const {data:watch,error:watchError}=await db.from("hub_mines_watchlist").select("clan_id,clan_name").eq("enabled",true);
      if(watchError)throw watchError;
      const ids=(watch||[]).map(x=>String(x.clan_id));
      if(!ids.length)return reply({error:"Сначала выберите отслеживаемые гильдии"},400);
      const {data:mines,error:mineError}=await db.from("hub_mines_live")
        .select("mine_config_id,x,y,owner_name,owner_user_id,clan_id,clan_name,resource_amount,expires_at")
        .eq("server_id",1269).eq("status","occupied").in("clan_id",ids)
        .order("clan_name").order("mine_config_id").order("y").order("x").limit(1500);
      if(mineError)throw mineError;
      if(!mines?.length)return reply({success:true,mines:0,messages:0});
      let messages=0;
      for(let i=0;i<mines.length;i+=22){
        const part=mines.slice(i,i+22);
        const lines=part.map(m=>"• <b>"+html(m.clan_name||m.clan_id)+"</b> · "+html(m.owner_name||m.owner_user_id||"неизвестен")+" · <code>"+(m.x??"—")+", "+(m.y??"—")+"</code> · #"+(m.mine_config_id??"—")+" · "+(m.resource_amount==null?"—":Number(m.resource_amount).toLocaleString("ru-RU"))).join("\n");
        const header="<b>⛏ Шахты LIVE · текущие занятые шахты</b>\nГильдий в фильтре: "+ids.length+" · шахт: "+mines.length+"\n\n";
        await telegram(botToken,config.telegram_chat_id,header+lines);
        messages++;
      }
      return reply({success:true,mines:mines.length,messages});
    }

    if (action === "mines_capture_token_issue") {
      if (!isOwner) return reply({error:"Только владелец сервера может подключить Capture"},403);
      const bytes=new Uint8Array(32);crypto.getRandomValues(bytes);
      const token=Array.from(bytes).map(x=>x.toString(16).padStart(2,"0")).join("");
      const hash=await tokenHash(token),now=new Date(),expires=new Date(now.getTime()+90*86400000).toISOString();
      const {error:revokeError}=await db.from("hub_mines_capture_tokens").update({revoked_at:now.toISOString()}).eq("owner_id",user.id).is("revoked_at",null);
      if(revokeError)throw revokeError;
      const {error}=await db.from("hub_mines_capture_tokens").insert({owner_id:user.id,token_hash:hash,expires_at:expires});
      if(error)throw error;
      return reply({success:true,token,expires_at:expires});
    }

    if (action === "mines_capture_token_revoke") {
      if (!isOwner) return reply({error:"Только владелец сервера может отключить Capture"},403);
      const {error}=await db.from("hub_mines_capture_tokens").update({revoked_at:new Date().toISOString()}).eq("owner_id",user.id).is("revoked_at",null);
      if(error)throw error;
      return reply({success:true});
    }

    return reply({error:"Неизвестная команда"},400);
  } catch (error) {
    console.error("mines-control error",error);
    return reply({error:error instanceof Error?error.message:"Внутренняя ошибка сервера"},500);
  }
});
