// Device-local visual preference; Telegram delivery stays server-side and opt-in.
const snowLayer=el('hubSnow'),snowToggle=el('snowSetting'),pushToggle=el('pushSettings');
let snowEnabled=true,pushEnabled=false,pushBusy=false,pushLoadTicket=0;
function refreshSnow(){
 snowEnabled=hubRead('snow-enabled',true)!==false;snowToggle.checked=snowEnabled;
 const visible=!!state&&activePage()==='home'&&!document.hidden&&snowEnabled&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 if(visible&&!snowLayer.children.length){for(let i=0;i<18;i++){const f=document.createElement('span');f.className='hub-flake';f.textContent=i%3===0?'❄':'•';f.style.left=((i*37+7)%100)+'%';f.style.fontSize=(6+i%7)+'px';f.style.setProperty('--duration',(15+i%10)+'s');f.style.setProperty('--delay',(-i*1.41)+'s');f.style.setProperty('--drift',(i%2===0?16:-19)+'px');snowLayer.append(f);}}
 snowLayer.hidden=!visible;
 if(!visible)snowLayer.replaceChildren();
}
snowToggle.onchange=()=>{hubWrite('snow-enabled',snowToggle.checked);refreshSnow();};
function drawPushSetting(message){pushToggle.checked=pushEnabled;pushToggle.disabled=pushBusy;text('pushSettingStatus',message||(pushEnabled?'Уведомления включены.':'Уведомления выключены.'));}
async function loadPushSetting(){const ticket=++pushLoadTicket;if(pushBusy)return;pushBusy=true;drawPushSetting('Загрузка настроек…');try{const d=await api('push_pref');if(ticket!==pushLoadTicket)return;pushEnabled=d.enabled===true;pushBusy=false;drawPushSetting();}catch(e){if(ticket===pushLoadTicket){pushBusy=false;drawPushSetting(e.message);}}}
pushToggle.onchange=async()=>{if(pushBusy){pushToggle.checked=pushEnabled;return;}const wanted=pushToggle.checked;pushBusy=true;drawPushSetting('Сохранение…');let message;try{if(wanted){if(!tg?.requestWriteAccess)throw Error('Эта версия Telegram не поддерживает запрос разрешения.');const allowed=await new Promise(resolve=>tg.requestWriteAccess(resolve));if(!allowed)throw Error('Разрешение на сообщения от бота не предоставлено.');}const d=await api('push_pref',{enabled:wanted});pushEnabled=d.enabled===true;}catch(e){message=e.message;}finally{pushBusy=false;drawPushSetting(message);}};
const settingsShowPage=showPage;showPage=function(id){settingsShowPage(id);if(activePage()!==id)return;refreshSnow();if(id==='settings')loadPushSetting();};
const settingsRender=render;render=function(){settingsRender();refreshSnow();};
document.addEventListener('visibilitychange',refreshSnow);refreshSnow();
