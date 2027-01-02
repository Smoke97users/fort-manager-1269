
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

// Keep transport values independent of UI language. Recognize older localized clients,
// but let the database enforce action-specific valid values and permissions.
function normalizeInterfaceEnums(action: string, payload: Record<string, unknown>) {
  if(!["register","role_request","guild_position_set","guild_edit","card_save","board_save"].includes(action))return;
  const roleMap = new Map([
    ["глава","Глава"], ["глава гильдии","Глава"], ["голова","Глава"], ["голова гільдії","Глава"], ["leader","Глава"], ["guild leader","Глава"],
    ["генерал","Генерал"], ["general","Генерал"],
    ["представитель","Представитель"], ["представник","Представитель"], ["representative","Представитель"],
    ["член гильдии","Член гильдии"], ["участник","Член гильдии"], ["участник гильдии","Член гильдии"], ["член гільдії","Член гильдии"], ["учасник","Член гильдии"], ["учасник гільдії","Член гильдии"], ["guild member","Член гильдии"], ["member","Член гильдии"]
  ]);
  const leagueMap = new Map([
    ["золотая","Золотая"], ["золотая лига","Золотая"], ["золото","Золотая"], ["золота","Золотая"], ["золота ліга","Золотая"], ["gold","Золотая"], ["gold league","Золотая"],
    ["серебряная","Серебряная"], ["серебряная лига","Серебряная"], ["серебро","Серебряная"], ["срібна","Серебряная"], ["срібна ліга","Серебряная"], ["срібло","Серебряная"], ["silver","Серебряная"], ["silver league","Серебряная"],
    ["бронзовая","Бронзовая"], ["бронзовая лига","Бронзовая"], ["бронза","Бронзовая"], ["бронзова","Бронзовая"], ["бронзова ліга","Бронзовая"], ["bronze","Бронзовая"], ["bronze league","Бронзовая"],
    ["квалификационная","Квалификационная"], ["квалификационная лига","Квалификационная"], ["кваліфікаційна","Квалификационная"], ["кваліфікаційна ліга","Квалификационная"], ["qualifying","Квалификационная"], ["qualifying league","Квалификационная"], ["qualification league","Квалификационная"],
    ["любая","Любая"], ["будь-яка","Любая"], ["any","Любая"], ["any league","Любая"]
  ]);
  const key = (v: string) => v.normalize("NFC").trim().replace(/\s+/g," ").toLowerCase();
  if (["register","role_request","guild_position_set"].includes(action) && typeof payload.position === "string") {
    const canonical=roleMap.get(key(payload.position));
    if(canonical)payload.position=action==="guild_position_set"&&canonical==="Член гильдии"?"Участник":canonical;
  }
  if (["register","guild_edit","card_save","board_save"].includes(action) && typeof payload.league === "string") {
    const canonical=leagueMap.get(key(payload.league));if(canonical)payload.league=canonical;
  }
}

async function sendMineSnapshot(db:any, token:string, recipient:string|number):Promise<string|null>{
  const {data:userPrefs,error:userPrefsError}=await db.from("hub_user_settings")
    .select("prefs").eq("recipient",recipient).maybeSingle();
  if(userPrefsError)throw userPrefsError;
  if(userPrefs?.prefs?.push_mines!==true)return null;

  const {data:pushPref,error:pushPrefError}=await db.from("hub_push_prefs")
    .select("enabled").eq("recipient",recipient).maybeSingle();
  if(pushPrefError)throw pushPrefError;
  if(pushPref?.enabled!==true)return "Список шахт не отправлен: сначала включите общие уведомления в Telegram.";

  const {data:config,error:configError}=await db.from("hub_mines_config")
    .select("tracking_enabled,last_sync_at").eq("id",1).maybeSingle();
  if(configError)throw configError;
  const trackingActive=config?.tracking_enabled===true;

  const {data:watch,error:watchError}=await db.from("hub_mines_watchlist")
    .select("clan_id,clan_name").eq("enabled",true).order("clan_name");
  if(watchError)throw watchError;
  if(!watch?.length)return "Отслеживание запущено, но администратор ещё не выбрал гильдии для наблюдения.";

  const ids=watch.map((g:any)=>String(g.clan_id));
  const {data:mines,error:minesError}=await db.from("hub_mines_live")
    .select("x,y,mine_config_id,resource_amount,owner_name,clan_id,clan_name,observed_at")
    .eq("server_id",1269).eq("status","occupied").eq("owner_known",true)
    .in("clan_id",ids).order("clan_name").order("x").order("y").limit(300);
  if(minesError)throw minesError;

  const clean=(v:any,max=90)=>String(v??"").replace(/[\u0000-\u001f\u007f]/g," ").replace(/\s+/g," ").trim().slice(0,max);
  const lastSync=config?.last_sync_at?Date.parse(config.last_sync_at):NaN;
  const updated=Number.isFinite(lastSync)?new Date(lastSync).toLocaleString("ru-RU",{timeZone:"Europe/Berlin"}):"время неизвестно";
  const stale=!Number.isFinite(lastSync)||Date.now()-lastSync>5*60*1000;
  const lines=["⛏ Текущие занятые шахты выбранных гильдий · сервер 1269","Последнее обновление: "+updated,...(!trackingActive?["ℹ️ Автоматические уведомления о новых захватах пока выключены."]:[]),...(stale?["⚠️ Данные не обновлялись более 5 минут или время обновления неизвестно."]:[]),""];
  if(!mines?.length){
    lines.push("На последнем снимке занятых шахт выбранных гильдий не обнаружено.");
  }else{
    let currentGuild="";
    for(const mine of mines){
      const guild=clean(mine.clan_name||watch.find((g:any)=>String(g.clan_id)===String(mine.clan_id))?.clan_name||"Гильдия");
      if(guild!==currentGuild){currentGuild=guild;lines.push("【"+guild+"】");}
      const coords=(mine.x??"—")+", "+(mine.y??"—");
      const level=mine.mine_config_id!=null?" · шахта "+mine.mine_config_id:"";
      const owner=mine.owner_name?" · "+clean(mine.owner_name,60):"";
      const resources=mine.resource_amount!=null?" · ресурсы "+Number(mine.resource_amount).toLocaleString("ru-RU"):"";
      lines.push("• "+coords+level+owner+resources);
    }
    if(mines.length===300)lines.push("Показаны первые 300 шахт.");
  }

  const chunks:string[]=[];
  let chunk=lines[0]+"\n"+lines[1]+"\n";
  for(const line of lines.slice(2)){
    if(chunk.length+line.length+1>3500){chunks.push(chunk.trim());chunk=lines[0]+" (продолжение)\n";}
    chunk+=line+"\n";
  }
  if(chunk.trim())chunks.push(chunk.trim());
  for(const message of chunks){
    const response=await fetch("https://api.telegram.org/bot"+token+"/sendMessage",{
      method:"POST",headers:{"Content-Type":"application/json"},
      signal:AbortSignal.timeout(10000),
      body:JSON.stringify({chat_id:String(recipient),text:message,disable_web_page_preview:true})
    });
    const result=await response.json();
    if(!response.ok||result?.ok!==true)throw new Error(String(result?.description||"Telegram send failed"));
  }
  return mines?.length
    ? "Список занятых шахт отправлен в Telegram."
    : "Отправила сообщение: сейчас занятых шахт выбранных гильдий нет.";
}

Deno.serve(async req => {

  if (req.method === "OPTIONS") {
    return new Response(null, { headers });
  }

  if (req.method !== "POST") {
    return reply({ error: "Method not allowed" }, 405);
  }

  try {

    const token = Deno.env.get("TELEGRAM_BOT_TOKEN");
    const url = Deno.env.get("SUPABASE_URL");
    const key = Deno.env.get("SB_SECRET_KEY");

    if (!token || !url || !key) {
      return reply({ error: "Сервер не настроен" }, 503);
    }

    const raw = await req.text();

    if (enc.encode(raw).length > 131072) {
      return reply({ error: "Запрос слишком большой" }, 413);
    }

    let body;

    try {
      body = JSON.parse(raw);
    } catch {
      return reply({ error: "Некорректный JSON" }, 400);
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return reply({ error: "Некорректный запрос" }, 400);
    }

    const db = createClient(url, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false
      }
    });

    if (body.action === "deliver_notifications") {
      const secret = req.headers.get("x-hub-delivery");
      if (!secret || secret.length !== 72) return reply({error:"Доступ запрещён"},403);
      const {data: tasks,error} = await db.rpc("fm_delivery_claim",{p_secret:secret});
      if (error) return reply({error:"Доступ запрещён"},403);
      const done = await Promise.all((tasks ?? []).map(async (task: {id:string,recipient:string,title:string}) => {
        try {
          const sent = await fetch("https://api.telegram.org/bot" + token + "/sendMessage",{
            method:"POST",headers:{"Content-Type":"application/json"},signal:AbortSignal.timeout(8000),
            body:JSON.stringify({chat_id:task.recipient,text:"Alliance Hub · " + task.title})
          });
          return sent.ok || sent.status === 403 ? task.id : null;
        } catch { return null; }
      }));
      const {error: ackError} = await db.rpc("fm_delivery_done",{p_ids:done.filter(Boolean)});
      if (ackError) throw ackError;
      return reply({success:true});
    }

    if (
      typeof body.initData !== "string" ||
      body.initData.length > 16384
    ) {
      return reply({ error: "Требуется авторизация Telegram" }, 401);
    }

    const user = await validate(body.initData, token);

    if (!user) {
      return reply({
        error: "Авторизация истекла. Перезапустите приложение."
      }, 401);
    }

    // Do not recreate an erased account from an old Telegram session.
    const {data:erased,error:eraseError}=await db.rpc("hub_erasure_gate",{p_actor:user.id});
    if(eraseError)throw eraseError;
    if(erased)return reply({error:"Аккаунт удалён. Закройте приложение. Для повторной регистрации откройте его позже."},403);

    // Legacy installed clients may continue only for existing accounts during rollout.
    const acknowledged=body.notice_ack==="2026-12-20";
    if(!acknowledged){const {data:existing,error:existingError}=await db.from("users").select("telegram_id").eq("telegram_id",user.id).maybeSingle();if(existingError)throw existingError;if(!existing)return reply({error:"Откройте свежую версию Alliance Hub и прочитайте политику конфиденциальности"},428);}
    // Обновляем профиль Telegram, не изменяя полномочия.

    const { error: save } = await db.from("users").upsert({
      telegram_id: user.id,
      telegram_name: [
        user.first_name,
        user.last_name
      ].filter(Boolean).join(" ")
    }, {
      onConflict: "telegram_id"
    });

    if (save) throw save;
    if(acknowledged){const {error:ackError}=await db.rpc('hub_ack_notice',{p_actor:user.id});if(ackError)throw ackError;}

    const action = body.action ?? "state";
    const payload = body.payload ?? {};



    if (
      typeof action !== "string" ||
      !payload ||
      typeof payload !== "object" ||
      Array.isArray(payload)
    ) {
      return reply({ error: "Некорректный запрос" }, 400);
    }

    normalizeInterfaceEnums(action, payload);

    // Получаем реальные полномочия из базы данных.

    const { data: account, error: accountError } = await db
      .from("users")
      .select("telegram_id,server_role,guild_role,guild_id,role,hub_blocked")
      .eq("telegram_id", user.id)
      .single();

    if (accountError || !account) {
      return reply({ error: "Профиль недоступен" }, 503);
    }

    if (account.hub_blocked && account.server_role !== "owner") return reply({error: "Доступ заблокирован администрацией"}, 403);

    const isAdmin = ["owner", "admin"].includes(
      account.server_role
    );

    let hasGuild = false;

    if (account.guild_id && account.guild_role !== "none") {

      const { data: guild, error: guildError } = await db
        .from("guilds")
        .select("active")
        .eq("id", account.guild_id)
        .maybeSingle();

      if (guildError) throw guildError;

      hasGuild = guild?.active === true;
    }

    const canRepresent = hasGuild && [
      "leader",
      "representative"
    ].includes(account.guild_role);

    // Техническое обслуживание.

    const { data: maintenance, error: maintenanceError } =
      await db
        .from("settings")
        .select("value")
        .eq("key", "maintenance_mode")
        .maybeSingle();

    if (maintenanceError) throw maintenanceError;

    const maintenanceConfig = maintenance?.value ?? {
      enabled: false,
      message: ""
    };

    if (
      maintenanceConfig.enabled === true &&
      !isAdmin &&
      action !== "maintenance_state"
    ) {
      return reply({
        error: maintenanceConfig.message ||
          "Выполняется обновление Alliance Hub.",
        maintenance: maintenanceConfig
      }, 503);
    }

    if(action==="mine_snapshot_send"){
      try{
        const message=await sendMineSnapshot(db,token,user.id);
        return reply({success:true,mines_snapshot_message:message});
      }catch(snapshotError){
        console.error("Mine snapshot delivery failed",snapshotError);
        return reply({error:"Не удалось отправить список шахт. Проверьте разрешение Telegram на сообщения от бота."},502);
      }
    }

    // Ограничения для пользователей без гильдии.

    const restrictedActions = [
      "list_forts",
      "list_applications"
    ];

    if (
      !isAdmin &&
      !hasGuild &&
      restrictedActions.includes(action)
    ) {
      return reply({
        error: "Раздел доступен участникам гильдий"
      }, 403);
    }

    // Owner-only aggregate of existing, non-hidden presence records.
    // One anonymous aggregate number per Berlin calendar day, no visit identities kept.
    if (action === "record_app_opening") {
      if (account.server_role === "owner") return reply({success:true});
      const parts=Object.fromEntries(new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Berlin",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date()).map(p=>[p.type,p.value]));
      const day=parts.year+"-"+parts.month+"-"+parts.day;
      const key="owner_daily_openings";
      for(let attempt=0;attempt<6;attempt++){
        const {data:row,error:readError}=await db.from("settings").select("value").eq("key",key).maybeSingle();
        if(readError)throw readError;
        if(!row){
          const {error:insertError}=await db.from("settings").insert({key,value:{day,total:1}});
          if(!insertError)return reply({success:true});
          if(insertError.code!=="23505")throw insertError;
        }else{
          const previous=row.value;
          if(!previous||typeof previous.day!=="string"||!Number.isSafeInteger(previous.total)||previous.total<0)throw new Error("Invalid opening aggregate");
          if(previous.day>day)return reply({success:true});
          const total=previous.day===day?previous.total+1:1;
          const {data:updated,error:updateError}=await db.from("settings").update({value:{day,total},updated_at:new Date().toISOString()}).eq("key",key).eq("value",JSON.stringify(previous)).select("key");
          if(updateError)throw updateError;
          if(updated?.length===1)return reply({success:true});
        }
        await new Promise(resolve=>setTimeout(resolve,20+Math.random()*40));
      }
      return reply({error:"Не удалось записать открытие"},503);
    }
    if (action === "owner_visit_stats") {
      if (account.server_role !== "owner") return reply({error:"Недостаточно прав"},403);
      const timezone="Europe/Berlin";
      const now=new Date();
      const parts=Object.fromEntries(new Intl.DateTimeFormat("en-CA",{timeZone:timezone,year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(now).map(p=>[p.type,p.value]));
      const localMidnight=Date.UTC(Number(parts.year),Number(parts.month)-1,Number(parts.day));
      const offsetName=new Intl.DateTimeFormat("en-US",{timeZone:timezone,timeZoneName:"longOffset"}).formatToParts(new Date(localMidnight)).find(p=>p.type==="timeZoneName")?.value;
      const offset=offsetName?.match(/^GMT([+-])(\d{2}):(\d{2})$/);
      if(!offset)throw new Error("Cannot determine Berlin midnight");
      const minutes=(Number(offset[2])*60+Number(offset[3]))*(offset[1]==="-"?-1:1);
      const since=new Date(localMidnight-minutes*60000).toISOString();
      const {count,error}=await db.from("hub_presence").select("recipient",{count:"exact",head:true}).gte("last_seen",since).lte("last_seen",now.toISOString()).neq("recipient",user.id);
      if(error)throw error;
      const day=parts.year+"-"+parts.month+"-"+parts.day;
      const {data:openingRow,error:openingError}=await db.from("settings").select("value").eq("key","owner_daily_openings").maybeSingle();
      if(openingError)throw openingError;
      const openings=openingRow?.value?.day===day?openingRow.value.total:0;
      return new Response(JSON.stringify({success:true,visitors_today:count??0,openings_today:openings,day,timezone}),{status:200,headers:{...headers,"Cache-Control":"no-store"}});
    }
    if (action === "profile_nickname") {
      if (typeof payload.nickname !== "string") return reply({error:"Введите игровой ник"},400);
      const nickname=payload.nickname.normalize("NFC").trim();
      if (Array.from(nickname).length < 2 || Array.from(nickname).length > 32 || /[\p{Cc}\p{Cf}<>]/u.test(nickname)) return reply({error:"Ник должен содержать от 2 до 32 символов без управляющих символов"},400);
      const {data,error}=await db.from("users").update({nickname}).eq("telegram_id",user.id).select("nickname").single();
      if(error)throw error;
      return reply({success:true,nickname:data.nickname});
    }
    if (action === "push_pref") {
      if (typeof payload.enabled === "boolean") {
        const {error} = await db.from("hub_push_prefs").upsert({recipient:user.id,enabled:payload.enabled});
        if(error)throw error;
      }
      const {data,error} = await db.from("hub_push_prefs").select("enabled").eq("recipient",user.id).maybeSingle();
      if(error)throw error;
      let mines_snapshot_message:string|null=null;
      if(payload.enabled===true&&data?.enabled===true){
        try{mines_snapshot_message=await sendMineSnapshot(db,token,user.id);}
        catch(snapshotError){console.error("Mine snapshot delivery failed",snapshotError);mines_snapshot_message="Не удалось отправить список шахт. Проверьте, что бот может написать вам в Telegram.";}
      }
      return reply({success:true,enabled:data?.enabled === true,mines_snapshot_message});
    }
    const ruleKeys = {
      mines_ru: "rules_mines_ru", mines_en: "rules_mines_en",
      forts_ru: "rules", forts_en: "rules_forts_en"
    } as const;

    if (action === "rules_list") {
      const { data: rows, error } = await db.from("settings")
        .select("key,value").in("key", [...Object.values(ruleKeys), ...Object.keys(ruleKeys).map(field => "rule_image_" + field)]);
      if (error) throw error;
      const saved = new Map((rows ?? []).map(row => [row.key, row.value]));
      const defaults = {
        mines_ru: "Запрещено атаковать занятые шахты, кроме шахт 10-го уровня. В субботу разрешено атаковать любые шахты.",
        mines_en: "Attacking occupied mines is prohibited, except for level 10 mines. On Saturdays, any mine may be attacked.",
        forts_ru: "", forts_en: ""
      };
      const rules = Object.fromEntries(Object.entries(ruleKeys).map(([field, key]) =>
        [field, saved.get(key) ?? defaults[field as keyof typeof defaults]]));
      const images = Object.fromEntries(Object.keys(ruleKeys).map(field => [field, saved.get("rule_image_" + field) ?? ""]));
      return reply({success: true, rules, images});
    }
    if (action === "rule_update") {
      if (!isAdmin) return reply({error: "Недостаточно прав"}, 403);
      if (typeof payload.field !== "string" || !Object.hasOwn(ruleKeys, payload.field) ||
          typeof payload.text !== "string" || payload.text.length > 12000)
        return reply({error: "Проверьте раздел и текст правил"}, 400);
      const values = [{key: String(ruleKeys[payload.field as keyof typeof ruleKeys]), value: payload.text.trim()}];
      if (payload.image !== undefined) {
        if (typeof payload.image !== "string" || payload.image.length > 78000 ||
            (payload.image && !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(payload.image)))
          return reply({error: "Недопустимое изображение"}, 400);
        values.push({key: "rule_image_" + payload.field, value: payload.image});
      }
      const { error } = await db.from("settings").upsert(values, {onConflict: "key"});
      if (error) throw error;
      return reply({success: true});
    }

    // Карта сервера 1269. Только чтение.

    if (action === "map_edit") {
      const {data,error} = await db.rpc("hub_map_edit",{p_actor:user.id,p_payload:payload});
      if(error) return reply({error:error.message},400);
      return reply(data);
    }
    if (action === "map_journal") {
      const result = await db.from("map_events").select("id,event,fort_id,occurred_at,payload").gt("id",49).in("event",["fort.assigned","fort.released","fort.owner_changed","fort.contested"]).order("occurred_at",{ascending:false}).order("id",{ascending:false}).limit(100);
      if(result.error) throw result.error;
      const events=result.data??[];
      const actors=[...new Set(events.map(e=>String(e.payload?.actor??"")).filter(v=>/^\d+$/.test(v)))];
      const [fr,gr,ur]=await Promise.all([db.from("map_forts").select("id,x,y,lvl"),db.from("map_guilds").select("id,name"),actors.length?db.from("users").select("telegram_id,nickname,server_role").in("telegram_id",actors):Promise.resolve({data:[],error:null})]);
      if(fr.error||gr.error||ur.error)throw Error("Журнал временно недоступен");
      const forts=new Map((fr.data??[]).map(f=>[String(f.id),f]));
      const guilds=new Map((gr.data??[]).map(g=>[String(g.id),g.name]));
      const users=new Map((ur.data??[]).map(u=>[String(u.telegram_id),u]));
      const name=(v:any)=>v==null?"Свободно":typeof v==="object"?(v.name||guilds.get(String(v.guild_id))||"Неизвестная гильдия"):(guilds.get(String(v))||"Неизвестная гильдия");
      return reply({success:true,events:events.filter(e=>users.get(String(e.payload?.actor??""))?.server_role!=="owner").map(e=>{const p=e.payload??{},f=p.fort??forts.get(String(e.fort_id)),u=users.get(String(p.actor??""));const actor=u?(u.server_role==="owner"?"Разработчик":u.nickname||"Пользователь"):(p.actor?"Неизвестный пользователь":"Не зафиксирован");return {id:String(e.id),event:e.event,occurred_at:e.occurred_at,fort_id:e.fort_id,x:f?.x??null,y:f?.y??null,lvl:f?.lvl??null,actor,previous_owner:name(p.previous_owner),owner:name(p.owner)};})});
    }
    if (action === "map_data") {

      const [fortsResult, guildsResult, syncResult] =
        await Promise.all([

          db.from("map_forts")
            .select(
              "id,lvl,x,y,type_ru,type_en,bonus," +
              "owner_guild_id,owner_guild_name," +
              "owner_guild_color,contested,claims,updated_at"
            )
            .order("id"),

          db.from("map_guilds")
            .select("id,name,color,rank")
            .order("rank", { nullsFirst: false })
            .order("id"),

          db.from("map_sync_state")
            .select(
              "last_full_sync,last_webhook_at,forts_count,status"
            )
            .eq("id", 1)
            .maybeSingle()

        ]);

      if (
        fortsResult.error ||
        guildsResult.error ||
        syncResult.error
      ) {
        console.error(
          "map_data",
          fortsResult.error?.code,
          guildsResult.error?.code,
          syncResult.error?.code
        );

        return reply({
          error: "Данные карты временно недоступны"
        }, 503);
      }

      const mapForts = (fortsResult.data ?? []).map(f => ({
        ...f,

        claims: Array.isArray(f.claims)
          ? f.claims.map((c: any) => ({
              guild_id: c.guild_id,
              guild_name: c.guild_name ?? c.name ?? null,
              claimed_at: c.claimed_at ?? null
            }))
          : []
      }));

      const occupied = mapForts.filter(
        f => !f.contested && f.owner_guild_id !== null
      ).length;

      const contested = mapForts.filter(
        f => f.contested
      ).length;

      return reply({
        success: true,
        server: 1269,
        forts: mapForts,
        guilds: guildsResult.data ?? [],
        sync: syncResult.data,

        statistics: {
          total: mapForts.length,
          occupied,
          contested,
          free: mapForts.length - occupied - contested
        }
      });
    }

    // Старое изменение фортов отключено.
    // Владельцы меняются через оригинальную карту.

    const legacyFortWrites = [
      "submit_application",
      "approve_application",
      "reject_application",
      "cancel_application",
      "fort_save",
      "fort_release",
      "fort_transfer",
      "fort_bulk_add"
    ];

    if (legacyFortWrites.includes(action)) {
      return reply({
        error: "Управление территориями доступно на оригинальной карте"
      }, 403);
    }

    // Серверная проверка доступа к чатам.
    // Telegram authentication is not completed Alliance Hub registration.
    // Reading stays public; only active, confirmed guild members and administrators can send.
    if (action === "chat_send" && !isAdmin && !hasGuild) {
      return reply({ error: "Для отправки сообщений необходимо зарегистрироваться." }, 403);
    }

    const chatActions = [
      "chat_list",
      "chat_send",
      "chat_read",
      "chat_react",
      "chat_delete"
    ];

    if (chatActions.includes(action)) {

      const room = payload.room;

      if (![
        "public",
        "representatives",
        "guild",
        "direct"
      ].includes(room)) {
        return reply({ error: "Неизвестный чат" }, 400);
      }

      if (
        room === "representatives" &&
        !isAdmin &&
        !canRepresent
      ) {
        return reply({ error: "Нет доступа к чату" }, 403);
      }

      if (room === "guild" && !hasGuild) {
        return reply({
          error: "Нет доступа к чату гильдии"
        }, 403);
      }
    }

    // Маршрутизация серверных функций.

    const registration = [
      "state",
      "register",
      "approve",
      "reject",
      "map"
    ];

    const forts = [
      "list_forts",
      "list_applications"
    ];

    const management = [
      "server_content",
      "manage_state",
      "guild_edit",
      "guild_archive",
      "guild_restore",
      "representative_remove",
      "news_publish",
      "news_edit",
      "news_delete",
      "news_hide",
      "rules_save"
    ];

    const social = [
      "player_profile",
      "player_search",
      "social_state",
      "news_read",
      "dm_threads",
      "chat_list",
      "chat_send",
      "chat_read",
      "chat_react",
      "chat_delete",
      "board_list",
      "board_save",
      "board_close",
      "board_delete",
      "board_renew"
    ];

    const guildActions = [
      "guild_state",
      "guild_member_remove",
      "guild_leave"
    ];

    const adminActions = [
      "admin_users",
      "admin_role_set"
    ];

    const bulkActions = [
      "bulk_approve",
      "bulk_reject"
    ];

    const notificationActions = [
      "notifications_list",
      "notification_read",
      "notifications_read_all"
    ];

    const maintenanceActions = [
      "maintenance_state",
      "maintenance_set"
    ];

    let rpc: string | null = null;

    if (["poll_list", "poll_create", "poll_vote"].includes(action)) {
      rpc = "fm_council";
    } else if (["server_grant_set","server_grant_list"].includes(action)) {
      rpc = "fm_server_grants";
    } else if (["block_player","unblock_player","chat_pin","chat_unpin","chat_pinned"].includes(action)) {
      rpc = "fm_moderation";
    } else if (["card_read","card_save"].includes(action)) {
      rpc = "fm_card";
    } else if (["desk_list","case_create","case_decide","event_create","agreement_create","agreement_decide"].includes(action)) {
      rpc = "fm_server_desk";
    } else if (["role_list","role_request","role_decide","guild_position_set"].includes(action)) {
      rpc = "fm_roles";
    } else if (registration.includes(action)) {
      rpc = "fm_registration";
    } else if (forts.includes(action)) {
      rpc = "fm_forts_v10";
    } else if (management.includes(action)) {
      rpc = "fm_manage";
    } else if (social.includes(action)) {
      rpc = "fm_social";
    } else if (guildActions.includes(action)) {
      rpc = "fm_guild_v106";
    } else if (adminActions.includes(action)) {
      rpc = "fm_admin_v106";
    } else if (bulkActions.includes(action)) {
      rpc = "fm_bulk_v106";
    } else if (notificationActions.includes(action)) {
      rpc = "fm_notifications_v106";
    } else if (maintenanceActions.includes(action)) {
      rpc = "fm_maintenance_v106";
    }

    if (action === "admin_role_set") {
      return reply({error:"Обновите приложение для раздельного управления полномочиями"},409);
    }
    if (!rpc) {
      return reply({ error: "Неизвестная команда" }, 400);
    }

    const { data, error } = await db.rpc(rpc, {
      p_actor: user.id,
      p_action: action,
      p_payload: payload
    });

    if (error) {

      if (error.code === "P0001") {
        return reply({ error: error.message }, 400);
      }

      if (error.code === "23505") {
        return reply({
          error: "Такая запись уже существует"
        }, 409);
      }

      if ([
        "22P02",
        "22003",
        "23502",
        "23514"
      ].includes(error.code)) {
        return reply({
          error: "Проверьте введённые данные"
        }, 400);
      }

      console.error(rpc, action, error.code);

      return reply({
        error: "Ошибка выполнения операции"
      }, 500);
    }

    // Public responses do not disclose server roles.
    if (action === "player_profile" && data?.profile) {
      delete data.profile.role;
      delete data.profile.server_role;
    }
    if (chatActions.includes(action) && Array.isArray(data?.messages)) {
      for (const m of data.messages) {
        if (m.role === "admin") m.role = m.guild_name ? "representative" : "user";
        delete m.server_role;
      }
    }

    // Public homepage shows only the total number of openings, never visitor records.
    if(action==="social_state"&&payload.presence===true){
      const parts=Object.fromEntries(new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Berlin",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date()).map(p=>[p.type,p.value]));
      const day=parts.year+"-"+parts.month+"-"+parts.day;
      const {data:openingRow,error:openingError}=await db.from("settings").select("value").eq("key","owner_daily_openings").maybeSingle();
      if(!openingError){
        const total=openingRow?.value?.day===day?openingRow.value.total:0;
        if(Number.isSafeInteger(total)&&total>=0)return reply({success:true,...data,public_openings_today:total});
      }
    }

    let mines_snapshot_message:string|null=null;
    if(action==="social_state"&&payload.settings===true&&payload.patch?.push_mines===true){
      try{mines_snapshot_message=await sendMineSnapshot(db,token,user.id);}
      catch(snapshotError){console.error("Mine snapshot delivery failed",snapshotError);mines_snapshot_message="Не удалось отправить список шахт. Проверьте, что бот может написать вам в Telegram.";}
    }

    return reply({
      success: true,
      ...data,
      ...(mines_snapshot_message?{mines_snapshot_message}:{})
    });

  } catch (error) {

    console.error("fort-manager error", error);

    return reply({
      error: "Внутренняя ошибка сервера"
    }, 500);
  }
});

