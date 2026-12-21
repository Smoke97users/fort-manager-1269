(function(){
'use strict';
const $=id=>document.getElementById(id);
if(!$('homeRewards'))return;
for(const id of ['rewardMissionLabel','rewardCodesLabel','rewardRedeem','rewardMissionValue','rewardMissionName','rewardMissionUntil','rewardCodeList','rewardStatus','rewardSource','rewardEditTitle','rewardEditHelp','rewardEditSave','rewardEditStatus'])$(id)?.setAttribute('data-no-translate','');
const endpoint='https://anplyqujafmxblmmsbad.supabase.co/functions/v1/alliance-rewards';
const labels={ru:['Секретная миссия','Промокоды','Активировать','Официальный канал ↗','Загрузка…','Нет подтверждённых кодов','До','МСК','Обновлено','Не удалось загрузить подарки','Скопировано','Скопировать','Пока нет миссии'],en:['Secret mission','Promo codes','Redeem','Official channel ↗','Loading…','No confirmed codes','Until','MSK','Updated','Feed unavailable','Copied','Copy','No mission yet'],uk:['Секретна місія','Промокоди','Активувати','Офіційний канал ↗','Завантаження…','Немає підтверджених кодів','До','МСК','Оновлено','Не вдалося завантажити подарунки','Скопійовано','Копіювати','Поки немає місії']};
let data=null,loading=false,error=false,lastFetch=0;
function unknownExpiry(){return ({ru:'срок действия не указан',en:'expiration not specified',uk:'строк дії не зазначено'})[document.documentElement.lang]||'срок действия не указан';}
function lang(){return labels[document.documentElement.lang]||labels.ru;}
function fmt(value,short=false){const d=new Date(value);if(!Number.isFinite(d.getTime()))return '';return new Intl.DateTimeFormat(document.documentElement.lang==='en'?'en-GB':document.documentElement.lang==='uk'?'uk-UA':'ru-RU',{timeZone:'Europe/Moscow',...(short?{hour:'2-digit',minute:'2-digit',hour12:false}:{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false})}).format(d);}
function link(u){if(window.Telegram?.WebApp?.openLink)window.Telegram.WebApp.openLink(u);else window.open(u,'_blank','noopener,noreferrer');}
async function copy(v,b){let ok=false;try{await navigator.clipboard.writeText(v);ok=true;}catch{}if(!ok){const t=document.createElement('textarea');t.value=v;t.style.cssText='position:fixed;left:0;top:0;opacity:0';document.body.append(t);t.select();try{ok=document.execCommand('copy');}catch{}t.remove();}if(!ok){window.prompt(lang()[11],v);return;}b.lastElementChild.textContent='✓';b.setAttribute('aria-label',lang()[10]);setTimeout(()=>{if(b.isConnected){b.lastElementChild.textContent='⧉';b.setAttribute('aria-label',lang()[11]+' '+v);}},1200);}
function render(){
 const l=lang();$('rewardMissionLabel').textContent=l[0];$('rewardCodesLabel').textContent=l[1];$('rewardRedeem').textContent=l[2];
 const items=(data?.items||[]).filter(i=>Date.parse(i.expires_at||(i.kind==='code'?i.review_until:null))>Date.now());
 const mission=items.find(i=>i.kind==='mission');
 $('rewardMissionValue').textContent=mission?.value||'—';
 $('rewardMissionName').textContent=!mission&&!loading?l[12]:'';
 $('rewardMissionUntil').textContent=mission?l[6]+' '+fmt(mission.expires_at)+' '+l[7]:'';
 const list=$('rewardCodeList');list.replaceChildren();
 const codes=items.filter(i=>i.kind==='code');
 for(const c of codes){const b=document.createElement('button');b.type='button';b.title=c.expires_at?l[6]+' '+fmt(c.expires_at)+' '+l[7]:unknownExpiry();b.setAttribute('aria-label',l[11]+' '+c.value);const v=document.createElement('span');v.textContent=c.value;const icon=document.createElement('span');icon.textContent='⧉';icon.setAttribute('aria-hidden','true');b.append(v,icon);b.onclick=()=>copy(c.value,b);list.append(b);}
 if(!codes.length){const p=document.createElement('span');p.className='reward-empty';p.textContent=loading&&!data?l[4]:l[5];list.append(p);}
 const warning=$('rewardStatus');const unknown=codes.filter(c=>!c.expires_at).map(c=>c.value);warning.hidden=!(error||data?.stale||unknown.length);warning.textContent=(error||data?.stale?l[9]:'')+(unknown.length?(error||data?.stale?' · ':'')+unknown.join(', ')+': '+unknownExpiry():'');
}
async function load(force=false){if(loading||(!force&&Date.now()-lastFetch<60000))return;loading=true;if(!data)render();try{const r=await fetch(endpoint,{signal:AbortSignal.timeout(25000)});const d=await r.json();if(!r.ok||!d.success||!Array.isArray(d.items))throw Error('offline');data=d;error=false;lastFetch=Date.now();}catch{error=true;}finally{loading=false;render();}}
$('rewardSource').addEventListener('click',event=>{const tg=window.Telegram?.WebApp;if(!tg?.openTelegramLink)return;try{tg.openTelegramLink('https://t.me/herowarsalliance');event.preventDefault();}catch{}});
$('rewardRedeem').onclick=()=>link('https://hwa.nexters.com/bonus-program');
$('hubLang')?.addEventListener('change',()=>setTimeout(()=>{render();checkEditor();if(editStatus.textContent){const index=Object.values(editCopy).some(a=>a[4]===editStatus.textContent)?4:Object.values(editCopy).some(a=>a[5]===editStatus.textContent)?5:0;if(index)editStatus.textContent=ec()[index];}},0));
document.addEventListener('visibilitychange',()=>{if(!document.hidden){render();load();}});
setInterval(()=>{if(!document.hidden){render();load();}},60000);

const edit=$('rewardEdit'),field=$('rewardEditInput'),editStatus=$('rewardEditStatus'),save=$('rewardEditSave');
const editCopy={ru:['Официальный источник ↗','Обновить подарки','По одной строке: 3-2 | 2026-12-21 10:00 или CODE | 2026-12-25 23:59. CODE | ? — срок неизвестен. Время МСК. Вводите только проверенные данные.','Сохранить','Сохранено','Проверьте строки и срок действия.'],en:['Official source ↗','Update gifts','One line each: 3-2 | 2026-12-21 10:00 or CODE | 2026-12-25 23:59. CODE | ? for unknown expiration. Moscow time. Enter verified facts only.','Save','Saved','Check the lines and expiration.'],uk:['Офіційне джерело ↗','Оновити подарунки','По одному рядку: 3-2 | 2026-12-21 10:00 або CODE | 2026-12-25 23:59. CODE | ? — строк невідомий. Час МСК. Вводьте лише перевірені дані.','Зберегти','Збережено','Перевірте рядки та строк дії.']};
const ec=()=>editCopy[document.documentElement.lang]||editCopy.ru;
function checkEditor(){const owner=typeof state!=='undefined'&&state?.user?.server_role==='owner';edit.hidden=!owner;const a=ec();$('rewardSource').textContent=a[0];$('rewardEditTitle').textContent=a[1];$('rewardEditHelp').textContent=a[2];save.textContent=a[3];}
function mskLine(d){return new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Moscow',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(d));}
edit.addEventListener('toggle',()=>{if(edit.open)field.value=(data?.items||[]).map(i=>i.value+' | '+(i.expires_at?mskLine(i.expires_at):'?')).join('\n');});
save.onclick=async()=>{if(save.disabled)return;save.disabled=true;editStatus.textContent='';try{const items=field.value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean).map(line=>{const unknown=line.match(/^([A-Z0-9][A-Z0-9_-]{2,39})\s*\|\s*\?$/);if(unknown&&!/^\d{1,2}-\d{1,2}$/.test(unknown[1]))return {kind:'code',value:unknown[1],expires_at:null};const m=line.match(/^([A-Z0-9_-]+)\s*\|\s*(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2})$/);if(!m)throw Error('format');const exp=new Date(m[2]+'T'+m[3]+':00+03:00');if(!Number.isFinite(exp.getTime())||mskLine(exp)!==m[2]+' '+m[3])throw Error('date');return {kind:/^\d{1,2}-\d{1,2}$/.test(m[1])?'mission':'code',value:m[1],expires_at:exp.toISOString()};});if(!items.length&&!confirm('Очистить все подарки?'))return;
const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({initData:window.Telegram?.WebApp?.initData||'',items})});const res=await r.json();if(!r.ok||!res.success)throw Error('save');data=res;error=false;render();editStatus.textContent=ec()[4];}catch{editStatus.textContent=ec()[5];}finally{save.disabled=false;}};
setInterval(checkEditor,1500);checkEditor();

render();load(true);
})();