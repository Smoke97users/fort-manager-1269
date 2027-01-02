// Device-local visual preference; Telegram delivery stays server-side and opt-in.
const snowLayer=el('hubSnow'),snowToggle=el('snowSetting'),pushToggle=el('pushSettings');
let snowEnabled=true,pushEnabled=false,pushBusy=false,pushLoadTicket=0;
function refreshSnow(){
 snowEnabled=hubRead('snow-enabled',true)!==false;snowToggle.checked=snowEnabled;
 const visible=!!state&&!document.hidden&&snowEnabled&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 if(visible&&!snowLayer.children.length){for(let i=0;i<18;i++){const f=document.createElement('span');f.className='hub-flake';f.textContent=i%3===0?'❄':'•';f.style.left=((i*37+7)%100)+'%';f.style.fontSize=(6+i%7)+'px';f.style.setProperty('--duration',(15+i%10)+'s');f.style.setProperty('--delay',(-i*1.41)+'s');f.style.setProperty('--drift',(i%2===0?16:-19)+'px');snowLayer.append(f);}}
 snowLayer.hidden=!visible;
 if(!visible)snowLayer.replaceChildren();
}
snowToggle.onchange=()=>{hubWrite('snow-enabled',snowToggle.checked);refreshSnow();};
function drawPushSetting(message){pushToggle.checked=pushEnabled;pushToggle.disabled=pushBusy;const visible=!!message&&!['Загрузка настроек…','Сохранение…'].includes(message);const error=visible&&/^(Не удалось|Разрешение|Эта версия|Список шахт не отправлен|Уведомления о шахтах включены, но|Отслеживание запущено, но)/.test(message);el('pushSettingStatus').classList.toggle('setting-error',error);el('pushSettingStatus').classList.toggle('setting-info',visible&&!error);text('pushSettingStatus',visible?message:'');drawMineSnapshotButton();}
async function loadPushSetting(){if(pushBusy)return false;const ticket=++pushLoadTicket;pushBusy=true;drawPushSetting('Загрузка настроек…');let message;try{const d=await api('push_pref');if(ticket!==pushLoadTicket)return false;pushEnabled=d.enabled===true;return true;}catch(e){message=e.message;return false;}finally{if(ticket===pushLoadTicket){pushBusy=false;drawPushSetting(message);}}}
pushToggle.onchange=async()=>{if(pushBusy){pushToggle.checked=pushEnabled;return;}const wanted=pushToggle.checked;pushBusy=true;drawPushSetting('Сохранение…');let message;try{if(wanted){if(!tg?.requestWriteAccess)throw Error('Эта версия Telegram не поддерживает запрос разрешения.');const allowed=await new Promise(resolve=>tg.requestWriteAccess(resolve));if(!allowed)throw Error('Разрешение на сообщения от бота не предоставлено.');}const d=await api('push_pref',{enabled:wanted});pushEnabled=d.enabled===true;message=d.mines_snapshot_message||undefined;}catch(e){message=e.message;}finally{pushBusy=false;drawPushSetting(message);}};


document.addEventListener('visibilitychange',refreshSnow);refreshSnow();

const visualPrefs={animationSetting:['animations',true,'hub-animate'],compactSetting:['compact',false,'hub-compact'],largeTextSetting:['large-text',false,'hub-large-text']};
function applyVisualPrefs(){for(const [id,[key,fallback,cls]] of Object.entries(visualPrefs)){const v=hubRead(key,fallback)===true;el(id).checked=v;document.body.classList.toggle(cls,v);}}
for(const [id,[key]] of Object.entries(visualPrefs))el(id).onchange=()=>{hubWrite(key,el(id).checked);applyVisualPrefs();};
const accountPrefs={block_dm:false,hide_online:false,push_dm:true,push_news:true,push_apps:true,push_cases:true,push_forts:true,push_mines:false};
let currentPrefs={},accountBusy=false,accountLoaded=false;
function drawMineSnapshotButton(){const b=el('mineSnapshotSend');if(!b)return;b.hidden=!(accountLoaded&&currentPrefs.push_mines===true&&pushEnabled);b.disabled=accountBusy||pushBusy;}
function drawAccountPrefs(message=''){for(const [id,defaultValue] of Object.entries(accountPrefs)){el(id).checked=currentPrefs[id]??defaultValue;el(id).disabled=accountBusy||!accountLoaded;}text('personalSettingStatus',message);drawMineSnapshotButton();}
async function loadAccountPrefs(patch){if(accountBusy)return false;accountBusy=true;drawAccountPrefs('Загрузка…');try{const d=await api('social_state',{settings:true,...(patch?{patch}: {})});currentPrefs=d.prefs||{};accountLoaded=true;drawAccountPrefs(patch?(d.mines_snapshot_message||'Сохранено'):'');return true;}catch(e){drawAccountPrefs(e.message);return false;}finally{accountBusy=false;for(const id of Object.keys(accountPrefs))el(id).disabled=!accountLoaded;drawMineSnapshotButton();}}
for(const id of Object.keys(accountPrefs))el(id).onchange=()=>loadAccountPrefs({[id]:el(id).checked});
el('mineSnapshotSend').onclick=async()=>{const b=el('mineSnapshotSend');if(b.disabled)return;b.disabled=true;text('personalSettingStatus','Отправляю текущий список шахт…');try{const d=await api('mine_snapshot_send');text('personalSettingStatus',d.mines_snapshot_message||'Список отправлен.');}catch(e){text('personalSettingStatus',e.message);}finally{drawMineSnapshotButton();}};
el('settingsRefresh').onclick=async()=>{const b=el('settingsRefresh');if(b.disabled)return;b.disabled=true;try{const profile=await refreshState(),prefs=await loadAccountPrefs(),push=await loadPushSetting();if(profile&&prefs&&push)text('personalSettingStatus','Данные обновлены');else if(prefs)text('personalSettingStatus','Не удалось обновить все данные. Повторите.');}catch(e){text('personalSettingStatus',e.message);}finally{b.disabled=false;}};
el('settingsReload').onclick=()=>location.reload();
el('settingsReset').onclick=()=>{if(!confirm('Сбросить настройки внешнего вида?'))return;for(const [, [key,fallback]] of Object.entries(visualPrefs))hubWrite(key,fallback);hubWrite('snow-enabled',true);applyVisualPrefs();refreshSnow();};
function animateOnce(node,cls){if(!node||!document.body.classList.contains('hub-animate'))return;node.classList.remove(cls);void node.offsetWidth;node.classList.add(cls);node.addEventListener('animationend',()=>node.classList.remove(cls),{once:true});}
const settingsShowPage=showPage;showPage=function(id){const before=activePage();settingsShowPage(id);if(activePage()!==id)return;refreshSnow();applyVisualPrefs();if(before!==id)animateOnce(el(id),'hub-page-enter');if(id==='settings'){loadPushSetting();loadAccountPrefs();}};
const settingsRender=render;render=function(){settingsRender();refreshSnow();applyVisualPrefs();};
let lastBell=Number(el('hubBellCount').textContent)||0;
new MutationObserver(()=>{const n=Number(el('hubBellCount').textContent)||0;if(n>lastBell)animateOnce(el('hubBellCount').parentElement,'hub-bell-new');lastBell=n;}).observe(el('hubBellCount'),{childList:true,characterData:true,subtree:true});
for(const id of ['hubRegisteredPlayers','hubRegisteredGuilds']){const node=el(id);if(node)new MutationObserver(()=>animateOnce(node,'hub-count-change')).observe(node,{childList:true,characterData:true,subtree:true});}
applyVisualPrefs();

function renderPersonalProfile(){
 if(!state?.user)return;
 const u=state.user,g=hubGuild(),member=!!g&&g.active!==false&&u.guild_role!=='none';
 const nick=u.nickname||u.telegram_name||'Игрок';
 text('profileNickname',nick);text('profileInitial',Array.from(nick.trim())[0]?.toUpperCase()||'?');
 const avatar=el('profileAvatar'),initial=el('profileInitial'),photo=tg?.initDataUnsafe?.user?.photo_url||'';
 if(photo&&/^https:\/\//i.test(photo)){if(avatar.getAttribute('src')!==photo){avatar.onload=()=>{avatar.hidden=false;initial.hidden=true;};avatar.onerror=()=>{avatar.hidden=true;initial.hidden=false;};avatar.src=photo;}}
 else{avatar.hidden=true;initial.hidden=false;}
 const role=el('profileOwnRole');role.hidden=u.server_role==='owner';
 role.textContent=role.hidden?'':({admin:'Администратор',moderator:'Модератор',leader:'Глава гильдии',representative:u.guild_position==='Генерал'?'Генерал':'Представитель',member:'Участник гильдии',guest:'Гость'}[el('hubUserStatus').dataset.status]||'Гость');
 el('profileGuildSummary').hidden=!member;
 if(member){text('profileGuildName',g.name);text('profileGuildPosition',[g.league?(g.league.endsWith('лига')?g.league:g.league+' лига'):'',u.guild_position||'Участник'].filter(Boolean).join(' · '));}
 el('registrationStatus').dataset.registered=String(member);
 el('profileForts').hidden=!member;el('profileGuildLink').hidden=!member;el('profileApplications').hidden=!member||!canApply();
}
el('profileApplications').onclick=()=>showPage('guildApplications');
const profilePreviousRender=render;render=function(){profilePreviousRender();renderPersonalProfile();};
const profilePreviousShow=showPage;showPage=function(id){profilePreviousShow(id);if(id==='profile'&&activePage()==='profile')renderPersonalProfile();};
if(state?.user)renderPersonalProfile();

(function(){
 const edit=el('profileEditNick'),form=el('profileNickForm'),input=el('profileNickInput'),save=el('profileNickSave'),cancel=el('profileNickCancel');
 let saving=false;
 edit.onclick=()=>{if(!state?.user)return;input.value=state.user.nickname||state.user.telegram_name||'';text('profileNickError','');form.hidden=false;edit.hidden=true;input.focus();};
 function close(){form.hidden=true;edit.hidden=false;text('profileNickError','');}
 cancel.onclick=()=>{if(!saving)close();};
 form.onsubmit=async e=>{e.preventDefault();if(saving)return;const nickname=input.value.normalize('NFC').trim();if(Array.from(nickname).length<2||Array.from(nickname).length>32||/[\p{Cc}\p{Cf}<>]/u.test(nickname)){text('profileNickError','Введите ник от 2 до 32 символов');return;}saving=true;save.disabled=cancel.disabled=input.disabled=true;text('profileNickError','');try{const d=await api('profile_nickname',{nickname});state.user.nickname=d.nickname;renderPersonalProfile();close();await refreshState();}catch(e){text('profileNickError',e.message);}finally{saving=false;save.disabled=cancel.disabled=input.disabled=false;}};
})();
