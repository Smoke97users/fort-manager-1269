(()=>{'use strict';
const endpoint='https://anplyqujafmxblmmsbad.supabase.co/functions/v1/mines-control';
const $=id=>document.getElementById(id);
let cache=null,busy=false,search='';
function node(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=String(text);return e;}
function button(parent,label,fn,cls='full-button'){const b=node('button',cls,label);b.type='button';b.addEventListener('click',fn);parent.append(b);return b;}
function line(parent,label,value){const p=node('p','mines-live-line');const s=node('strong','',label+': ');p.append(s,document.createTextNode(value??'—'));parent.append(p);}
function number(v){return v==null?'—':new Intl.NumberFormat('ru-RU').format(Number(v));}
function date(v){if(!v)return '—';const d=new Date(v);return Number.isFinite(d.getTime())?d.toLocaleString('ru-RU'):'—';}
function admin(){return cache?.is_admin===true;}
async function call(action,payload={}){const initData=window.Telegram?.WebApp?.initData;if(!initData)throw new Error('Открой Alliance Hub внутри Telegram.');const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({initData,action,payload})});const d=await r.json();if(!r.ok||!d.success)throw new Error(d.error||'Ошибка сервера');return d;}
function status(textValue,error=false){const e=$('minesLiveStatus');if(!e)return;e.textContent=textValue;e.classList.toggle('setting-error',!!error);}
function mineEndTime(m){
 let raw=m.expires_at;
 if(!raw&&m.gathering_started_at&&m.planned_duration_ms!==null&&m.planned_duration_ms!==undefined){
  const started=Date.parse(m.gathering_started_at),duration=Number(m.planned_duration_ms);
  if(Number.isFinite(started)&&Number.isFinite(duration)&&duration>=0)raw=started+duration;
 }
 if(!raw)return null;
 const d=new Date(raw);if(!Number.isFinite(d.getTime()))return null;
 const now=new Date(),sameDay=d.getFullYear()===now.getFullYear()&&d.getMonth()===now.getMonth()&&d.getDate()===now.getDate();
 const clock=d.toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
 const day=d.toLocaleDateString('ru-RU',{day:'2-digit',month:'2-digit'});
 if(d.getTime()<=Date.now())return {label:'Время вышло',detail:(sameDay?'Сегодня':'')+' '+clock,expired:true};
 return {label:'До '+clock,detail:sameDay?'':day,expired:false};
}
function renderMines(){
 const box=$('minesLiveList');if(!box)return;box.replaceChildren();
 const q=search.trim().toLocaleLowerCase('ru');
 const rows=(cache?.mines||[]).filter(m=>[m.owner_name,m.clan_name,m.mine_id,m.x,m.y,m.mine_config_id].join(' ').toLocaleLowerCase('ru').includes(q));
 if(!rows.length){box.append(node('p','',q?'По запросу ничего не найдено.':'Пока нет подтверждённо занятых шахт.'));return;}
 const list=node('div','mines-live-table');
 for(const m of rows){
  const card=node('article','mines-live-card');
  const head=node('div','mines-live-card-head');
  const coords=String(m.x??'—')+', '+String(m.y??'—');
  head.append(node('span','mines-live-coords',coords));
  const coordinate=node('button','mines-live-copy','⧉');
  coordinate.type='button';coordinate.title='Скопировать координаты';coordinate.setAttribute('aria-label','Скопировать координаты '+coords);
  coordinate.addEventListener('click',async()=>{
   let copied=false;
   try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(String(m.x??'')+', '+String(m.y??''));copied=true;}}catch{}
   if(!copied){
    const field=node('textarea','',String(m.x??'')+', '+String(m.y??''));
    field.setAttribute('readonly','');field.style.cssText='position:fixed;left:0;top:0;opacity:0;pointer-events:none';
    document.body.append(field);field.select();field.setSelectionRange(0,field.value.length);
    try{copied=document.execCommand('copy');}catch{}finally{field.remove();}
   }
   if(copied){coordinate.textContent='✓';status('Координаты '+coords+' скопированы.');setTimeout(()=>{coordinate.textContent='⧉';},1300);}
   else{status('Не удалось скопировать координаты.',true);}
  });
  head.append(coordinate);
  if(m.mine_config_id!=null)head.append(node('span','mines-live-config','#'+m.mine_config_id));
  card.append(head);
  card.append(node('div','mines-live-owner',m.owner_name||m.owner_user_id||'Игрок неизвестен'));
  card.append(node('div','mines-live-guild',m.clan_name||m.clan_id||'Гильдия неизвестна'));
  const footer=node('div','mines-live-card-footer');
  const end=mineEndTime(m);
  const endBox=node('div','mines-live-end');
  endBox.append(node('span','mines-live-end-label','Копает до'));
  endBox.append(node('strong',end?.expired?'mines-live-expired':'mines-live-end-time',end?.label||'Время неизвестно'));
  if(end?.detail)endBox.append(node('small','mines-live-end-date',end.detail));
  footer.append(endBox);
  card.append(footer);
  list.append(card);
 }
 box.append(list);
 const count=$('minesLiveCount');if(count)count.textContent='Показано '+rows.length+' из '+(cache?.total??rows.length)+' занятых шахт.';
}
function renderHistory(){
 const box=$('minesLiveHistory');if(!box)return;box.replaceChildren();
 const events=cache?.history||[];
 box.append(node('h3','', 'Последние изменения'));
 if(!events.length){box.append(node('p','','История изменений пока пуста.'));return;}
 for(const e of events.slice(0,20)){
  const card=node('div','info-card mines-live-event');
  const label=e.event_type==='occupied'?'Шахта занята':e.event_type==='freed'?'Шахта освобождена':e.event_type==='owner_changed'?'Сменился владелец':'Статус уточнён';
  card.append(node('strong','',label));
  line(card,'Координаты',String(e.x??'—')+', '+String(e.y??'—'));
  line(card,'Гильдия',e.new_clan_name||'—');
  line(card,'Игрок',e.new_owner_name||'—');
  line(card,'Время',date(e.observed_at));
  box.append(card);
 }
}
function renderAdmin(){
 const panel=$('minesLiveAdmin');if(!panel)return;panel.hidden=!admin();if(!admin())return;
 const config=cache?.config||{};
 const chat=$('minesLiveChatId');if(chat&&document.activeElement!==chat)chat.value=config.telegram_chat_id||'';
 const chatStatus=$('minesLiveChatStatus');if(chatStatus)chatStatus.textContent=config.chat_title?'Подключена группа: '+config.chat_title:(config.chat_configured?'Группа подключена':'Группа не подключена (необязательно для личных уведомлений)');
 const tracking=$('minesLiveTrackingStatus');if(tracking)tracking.textContent=config.tracking_enabled?'Оповещения включены':'Оповещения выключены';
 const trackButton=$('minesLiveTrackingToggle');if(trackButton)trackButton.textContent=config.tracking_enabled?'Остановить уведомления':'Начать отслеживание';
 const tokenStatus=$('minesLiveTokenStatus');if(tokenStatus)tokenStatus.textContent=cache?.capture_token_active?'Токен Capture активен':'Токен Capture не создан';const ownerOnly=['minesLiveTokenIssue','minesLiveTokenRevoke'].map(id=>$(id));for(const b of ownerOnly)if(b)b.hidden=!cache?.is_owner;const copy=$('minesLiveTokenCopy');if(copy)copy.hidden=!cache?.is_owner||!cache?.capture_token_active||!$('minesLiveCaptureToken')?.value;
 const list=$('minesLiveGuilds');if(!list)return;list.replaceChildren();
 const selected=new Set((cache?.watchlist||[]).map(x=>String(x.clan_id)));
 const clans=cache?.clans||[];
 if(!clans.length)list.append(node('p','','Сначала синхронизируй карту через Capture — после этого здесь появятся обнаруженные гильдии.'));
 for(const clan of clans){
  const label=node('label','hub-setting mines-live-guild');
  const span=node('span','',clan.clan_name+' · '+clan.clan_id);
  const input=node('input','hub-switch');input.type='checkbox';input.dataset.clanId=clan.clan_id;input.dataset.clanName=clan.clan_name;input.checked=selected.has(String(clan.clan_id));
  label.append(span,input);list.append(label);
 }
}
async function loadMinesLive(){
 if(busy)return;busy=true;status('Загрузка шахт…');
 try{
  cache=await call('mines_state');
  const total=$('minesLiveTotal');if(total)total.textContent=number(cache.total||0);
  const guildCount=$('minesLiveGuildCount');if(guildCount)guildCount.textContent=number((cache.clans||[]).length);
  const sync=$('minesLiveLastSync');if(sync)sync.textContent='Последняя синхронизация: '+date(cache.config?.last_sync_at);
  renderMines();renderHistory();renderAdmin();
  status('Показаны только шахты с подтверждённым статусом «Занята». Свободные и неизвестные не отображаются.');
 }catch(e){status(e.message,true);}
 finally{busy=false;}
}
async function saveWatchlist(){
 const clans=[...$('minesLiveGuilds').querySelectorAll('input[type=checkbox]:checked')].map(x=>({clan_id:x.dataset.clanId,clan_name:x.dataset.clanName}));
 try{await call('mines_watchlist_save',{clans});status('Список отслеживаемых гильдий сохранён.');await loadMinesLive();}
 catch(e){status(e.message,true);}
}
async function testChat(){
 const chat_id=$('minesLiveChatId')?.value.trim()||'';
 try{const d=await call('mines_chat_test',{chat_id});status('Группа подключена: '+d.chat_title+'. Бот отправил проверочное сообщение.');await loadMinesLive();}
 catch(e){status(e.message,true);}
}
async function sendSnapshot(){
 if(!confirm('Отправить в Telegram-группу текущий список занятых шахт выбранных гильдий?'))return;
 try{const d=await call('mines_send_snapshot');status(d.mines?'В группу отправлено шахт: '+d.mines+' · сообщений: '+d.messages:'Сейчас нет занятых шахт выбранных гильдий.');}
 catch(e){status(e.message,true);}
}
async function toggleTracking(){
 const enabled=cache?.config?.tracking_enabled!==true;
 if(enabled&&!confirm('Начать отслеживание с текущего состояния карты? Старые занятые шахты не будут отправлены как новые уведомления.'))return;
 try{await call('mines_tracking_set',{enabled});status(enabled?'Уведомления включены. Подписчики получат сообщения в личный чат бота; в группу — если она подключена.':'Уведомления остановлены.');await loadMinesLive();}
 catch(e){status(e.message,true);}
}
async function issueToken(){
 try{const d=await call('mines_capture_token_issue');const out=$('minesLiveCaptureToken');out.value=d.token;out.hidden=false;status('Токен создан. Скопируй его в настройки расширения Alliance Capture. Он показывается только один раз.');await loadMinesLive();}
 catch(e){status(e.message,true);}
}
async function revokeToken(){
 if(!confirm('Отключить текущий токен Capture?'))return;
 try{await call('mines_capture_token_revoke');const out=$('minesLiveCaptureToken');if(out){out.value='';out.hidden=true;}status('Токен Capture отозван.');await loadMinesLive();}
 catch(e){status(e.message,true);}
}
function copyToken(){const out=$('minesLiveCaptureToken');if(!out?.value)return;out.select();if(navigator.clipboard?.writeText)navigator.clipboard.writeText(out.value).then(()=>status('Токен скопирован.')).catch(()=>status('Выдели токен и скопируй вручную.'));else status('Выдели токен и скопируй вручную.');}
$('minesLiveRefresh')?.addEventListener('click',loadMinesLive);
$('minesLiveSearch')?.addEventListener('input',e=>{search=e.target.value;renderMines();});
$('minesLiveSaveGuilds')?.addEventListener('click',saveWatchlist);$('minesLiveSnapshotSend')?.addEventListener('click',sendSnapshot);
$('minesLiveChatSave')?.addEventListener('click',testChat);
$('minesLiveTrackingToggle')?.addEventListener('click',toggleTracking);
$('minesLiveTokenIssue')?.addEventListener('click',issueToken);
$('minesLiveTokenRevoke')?.addEventListener('click',revokeToken);
$('minesLiveTokenCopy')?.addEventListener('click',copyToken);
const previousShowPage=window.showPage;
if(typeof previousShowPage==='function')window.showPage=function(id){previousShowPage(id);if(id==='minesLive')loadMinesLive();};
window.loadMinesLive=loadMinesLive;
})();