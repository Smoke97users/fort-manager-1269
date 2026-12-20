(function(){
'use strict';
const $=id=>document.getElementById(id);
if(!$('homeRewards'))return;
const endpoint='https://anplyqujafmxblmmsbad.supabase.co/functions/v1/alliance-rewards';
const labels={ru:['Секретная миссия','Промокоды','Активировать','Официальный канал ↗','Загрузка…','Нет подтверждённых кодов','До','МСК','Обновлено','Нет связи с каналом','Скопировано','Скопировать','Пока нет миссии'],en:['Secret mission','Promo codes','Redeem','Official channel ↗','Loading…','No confirmed codes','Until','MSK','Updated','Channel unavailable','Copied','Copy','No mission yet'],uk:['Секретна місія','Промокоди','Активувати','Офіційний канал ↗','Завантаження…','Немає підтверджених кодів','До','МСК','Оновлено','Канал недоступний','Скопійовано','Копіювати','Поки немає місії']};
let data=null,loading=false,error=false,lastFetch=0;
function lang(){return labels[document.documentElement.lang]||labels.ru;}
function fmt(value,short=false){const d=new Date(value);if(!Number.isFinite(d.getTime()))return '';return new Intl.DateTimeFormat(document.documentElement.lang==='en'?'en-GB':document.documentElement.lang==='uk'?'uk-UA':'ru-RU',{timeZone:'Europe/Moscow',...(short?{hour:'2-digit',minute:'2-digit',hour12:false}:{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false})}).format(d);}
function link(u){if(window.Telegram?.WebApp?.openLink)window.Telegram.WebApp.openLink(u);else window.open(u,'_blank','noopener,noreferrer');}
async function copy(v,b){let ok=false;try{await navigator.clipboard.writeText(v);ok=true;}catch{}if(!ok){const t=document.createElement('textarea');t.value=v;t.style.cssText='position:fixed;left:0;top:0;opacity:0';document.body.append(t);t.select();try{ok=document.execCommand('copy');}catch{}t.remove();}if(!ok){window.prompt(lang()[11],v);return;}b.lastElementChild.textContent='✓';b.setAttribute('aria-label',lang()[10]);setTimeout(()=>{if(b.isConnected){b.lastElementChild.textContent='⧉';b.setAttribute('aria-label',lang()[11]+' '+v);}},1200);}
function render(){
 const l=lang();$('rewardMissionLabel').textContent=l[0];$('rewardCodesLabel').textContent=l[1];$('rewardRedeem').textContent=l[2];$('rewardSource').textContent=l[3];
 const items=(data?.items||[]).filter(i=>Date.parse(i.expires_at)>Date.now());
 const mission=items.find(i=>i.kind==='mission');
 $('rewardMissionValue').textContent=mission?.value||'—';
 $('rewardMissionName').textContent=mission?.name||(!loading?l[12]:'');
 $('rewardMissionUntil').textContent=mission?l[6]+' '+fmt(mission.expires_at)+' '+l[7]:'';
 const list=$('rewardCodeList');list.replaceChildren();
 const codes=items.filter(i=>i.kind==='code');
 for(const c of codes){const b=document.createElement('button');b.type='button';b.title=l[6]+' '+fmt(c.expires_at)+' '+l[7];b.setAttribute('aria-label',l[11]+' '+c.value);const v=document.createElement('span');v.textContent=c.value;const icon=document.createElement('span');icon.textContent='⧉';icon.setAttribute('aria-hidden','true');b.append(v,icon);b.onclick=()=>copy(c.value,b);list.append(b);}
 if(!codes.length){const p=document.createElement('span');p.className='reward-empty';p.textContent=loading&&!data?l[4]:l[5];list.append(p);}
 $('rewardStatus').textContent=error||data?.stale?l[9]:data?.updated_at?l[8]+' '+fmt(data.updated_at,true)+' '+l[7]:l[4];
}
async function load(force=false){if(loading||(!force&&Date.now()-lastFetch<60000))return;loading=true;if(!data)render();try{const r=await fetch(endpoint,{signal:AbortSignal.timeout(25000)});const d=await r.json();if(!r.ok||!d.success||!Array.isArray(d.items))throw Error('offline');data=d;error=false;lastFetch=Date.now();}catch{error=true;}finally{loading=false;render();}}
$('rewardRedeem').onclick=()=>link('https://hwa.nexters.com/bonus-program');
$('rewardSource').onclick=()=>link('https://t.me/herowarsalliance');
$('hubLang')?.addEventListener('change',()=>setTimeout(render,0));
document.addEventListener('visibilitychange',()=>{if(!document.hidden){render();load();}});
setInterval(()=>{if(!document.hidden){render();load();}},60000);
render();load(true);
})();