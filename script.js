const tg=window.Telegram?.WebApp;
const endpoint='https://anplyqujafmxblmmsbad.supabase.co/functions/v1/fort-manager';
const el=id=>document.getElementById(id);
let state=null,busy=false,forts=[],applications=[],fortsLoaded=false,appsLoaded=false;
const canApply=()=>!!state?.user.guild_id&&['admin','representative'].includes(state.user.role);
tg?.ready();tg?.expand();
const unavailable=['manageGuilds','editGuild','archive'];
function showPage(id){
 if(['admin','mapSettings','fortAdmin','territories','manageGuilds','editGuild','archive'].includes(id)&&state?.user.role!=='admin')return;
 if(unavailable.includes(id)){alert('Этот раздел будет подключён в следующем обновлении.');return;}
 if(id==='application'&&!canApply())return alert('Требуется подтверждённая регистрация и гильдия.');
 const target=el(id);if(!target)return;
 document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));target.classList.add('active');window.scrollTo(0,0);
 if(id==='application'&&!el('fortRows').children.length)addFortRow();
}
function text(id,v){el(id).textContent=v;}
function line(parent,value){const p=document.createElement('p');p.textContent=value;parent.append(p);}
async function api(action='state',payload={}){
 if(!tg?.initData)throw Error('Откройте приложение через Telegram');
 const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({initData:tg.initData,action,payload})});
 const d=await r.json();if(!r.ok||!d.success)throw Error(d.error||'Ошибка сервера');return d;
}
async function loadForts(){
 fortsLoaded=false;appsLoaded=false;
 const jobs=[api('list_forts').then(d=>{if(!Array.isArray(d.forts))throw Error('Нет списка фортов');forts=d.forts;fortsLoaded=true;})];
 if(['admin','representative'].includes(state.user.role))jobs.push(api('list_applications').then(d=>{if(!Array.isArray(d.applications))throw Error('Нет списка заявок');applications=d.applications;appsLoaded=true;}));else{applications=[];appsLoaded=true;}
 const results=await Promise.allSettled(jobs);renderForts();
 if(results.some(r=>r.status==='rejected'))throw Error('Не удалось обновить данные фортов');
}
async function run(action='state',payload={}){
 if(busy)return false;busy=true;
 try{
 const result=await api(action,payload);
 if(!Array.isArray(result.guilds)||!result.user)throw Error('Некорректный ответ профиля');
 state=result;render();
 text('connection','Telegram и база данных подключены');
 try{await loadForts();}catch(e){text('connection','Профиль подключён. '+e.message);}
 return true;
 }catch(e){text('connection','Ошибка: '+e.message);if(action!=='state')alert(e.message);return false;}finally{busy=false;}
}
function refreshState(){return run('state',{});}
function render(){const u=state.user,r=state.registration,g=state.guilds.find(a=>a.id===u.guild_id);text('telegramName',u.telegram_name||'—');text('myGuild',g?.name||r?.guild_name||'Не зарегистрирована');text('myRole',u.role==='admin'?'Администратор':u.role==='representative'?'Представитель гильдии':r?.status==='pending'?'Ожидает подтверждения':'Гость');text('registrationStatus',r?.status==='pending'?'Заявка ожидает подтверждения':r?.status==='rejected'?'Заявка отклонена':u.role==='representative'?'Регистрация подтверждена':u.role==='admin'?'Администратор':'Вы не зарегистрированы');el('adminButton').hidden=u.role!=='admin';text('applicationButton',canApply()?'📋 Подать заявку на форты':'📋 Подать заявку');const details=el('profileDetails');details.replaceChildren();if(r){line(details,'Игрок: '+r.nickname);line(details,'Гильдия: '+(g?.name||r.guild_name));line(details,'Лига: '+(g?.league||r.league));line(details,'Место за предыдущую неделю: '+(g?.rank??r.guild_rank));line(details,'Должность: '+r.guild_position);}renderGuilds();renderAdmin();}
function renderGuilds(){const c=el('guildList');c.replaceChildren();if(!state.guilds.length)line(c,'Гильдий пока нет.');for(const g of state.guilds){const card=document.createElement('div');card.className='info-card';const h=document.createElement('h2');h.textContent=g.name;card.append(h);line(card,g.league+' лига · место '+(g.rank??'—'));line(card,'Представителей: '+g.representatives);c.append(card);}}
function renderAdmin(){const c=el('adminApplications');c.replaceChildren();text('pendingCount',state.pending.length);text('approvedCount',state.representative_count);if(state.user.role!=='admin')return;if(!state.pending.length)line(c,'Новых заявок нет.');for(const r of state.pending){const card=document.createElement('div');card.className='info-card';for(const v of [r.nickname,r.guild_name,r.league+' лига','Место: '+r.guild_rank,r.guild_position])line(card,v);const actions=document.createElement('div');actions.className='admin-actions';for(const [action,label,cls] of [['approve','Одобрить','approve-button'],['reject','Отклонить','reject-button']]){const b=document.createElement('button');b.textContent=label;b.className=cls;b.onclick=async()=>{if(confirm(label+' заявку?'))await run(action,{id:r.id});};actions.append(b);}card.append(actions);c.append(card);}if(!el('mapSettings').classList.contains('active'))el('mapUrl').value=state.map_url||'';}
function openApplication(){if(!state)return alert('Сначала подключитесь к Telegram');if(canApply())return showPage('application');if(state.user.role==='admin')return showPage('admin');if(state.registration?.status==='pending')return showPage('profile');showPage('registration');}
function openMap(){try{const u=new URL(state?.map_url||'');if(u.protocol!=='https:')throw Error();tg.openLink(u.href);}catch{alert('Ссылка на карту пока не настроена');}}
el('registrationForm').onsubmit=async e=>{e.preventDefault();if(await run('register',{nickname:el('nickname').value,guild:el('guildName').value,league:el('league').value,rank:Number(el('guildRank').value),position:el('guildPosition').value}))showPage('profile');};
el('mapForm').onsubmit=async e=>{e.preventDefault();const url=el('mapUrl').value.trim();try{if(new URL(url).protocol!=='https:')throw Error();}catch{return alert('Введите HTTPS-ссылку');}if(await run('map',{url}))showPage('admin');};

const statusNames={pending:'Ожидает решения',approved:'Одобрена',rejected:'Отклонена',cancelled:'Отменена'};
const coords=f=>`${f.x} : ${f.y}`;
function card(parent,title){const c=document.createElement('div');c.className='info-card';const h=document.createElement('h3');h.textContent=title;c.append(h);parent.append(c);return c;}
function button(parent,label,fn,cls=''){const b=document.createElement('button');b.type='button';b.textContent=label;b.className=cls;b.onclick=fn;parent.append(b);return b;}
async function copyForts(items){const value=items.map(coords).join('\n');try{await navigator.clipboard.writeText(value);}catch{const t=document.createElement('textarea');t.value=value;t.style.position='fixed';t.style.opacity='0';document.body.append(t);t.select();const ok=document.execCommand('copy');t.remove();if(!ok)return prompt('Скопируйте координаты',value);}alert('Координаты скопированы');}
function fortList(id,items,empty){const c=el(id);c.replaceChildren();if(!fortsLoaded)return line(c,'Список фортов пока недоступен.');if(!items.length)return line(c,empty);for(const f of items){const p=document.createElement('p');p.className='fort-item';p.textContent=`Ур. ${f.level} · ${coords(f)}${f.guild_name?' · '+f.guild_name:''}`;c.append(p);}button(c,'Копировать координаты',()=>copyForts(items),'full-button');}
function renderApplications(id,items,admin=false){const c=el(id);c.replaceChildren();if(!appsLoaded)return line(c,'Список заявок пока недоступен.');if(!items.length)return line(c,'Заявок пока нет.');for(const a of items){const box=card(c,a.guild_name||'Гильдия');line(box,statusNames[a.status]||a.status);line(box,new Date(a.created_at).toLocaleString('ru-RU'));for(const f of a.forts||[])line(box,`Ур. ${f.level} · ${coords(f)}`);const actions=document.createElement('div');actions.className='admin-actions';box.append(actions);if(a.forts?.length)button(actions,'Копировать',()=>copyForts(a.forts));if(a.status==='pending'){if(admin){button(actions,'Одобрить',()=>fortAction('approve_application',{application_id:a.id},'Одобрить заявку?'),'approve-button');button(actions,'Отклонить',()=>fortAction('reject_application',{application_id:a.id},'Отклонить заявку?'),'reject-button');}else button(actions,'Отменить',()=>fortAction('cancel_application',{application_id:a.id},'Отменить заявку?'),'reject-button');}}}
function renderForts(){
 const gid=state.user.guild_id;
 const mine=gid?forts.filter(f=>f.guild_id===gid):[];
 const ownApps=gid?applications.filter(a=>a.guild_id===gid):[];
 const pending=ownApps.some(a=>a.status==='pending');
 fortList('myFortList',mine,gid?'У вашей гильдии пока нет фортов.':'Сначала зарегистрируйте гильдию.');
 fortList('freeFortsList',forts.filter(f=>!f.guild_id),'В базе пока нет свободных фортов. Полный каталог карты ещё не загружен.');
 fortList('territoriesList',forts.filter(f=>f.guild_id),'Закреплённых фортов пока нет.');
 const stats=el('fortStats');stats.replaceChildren();if(fortsLoaded){line(stats,'Фортов в базе: '+forts.length);line(stats,'Закреплено: '+forts.filter(f=>f.guild_id).length);line(stats,'Свободно в базе: '+forts.filter(f=>!f.guild_id).length);for(let n=1;n<=6;n++)line(stats,`Уровень ${n}: ${forts.filter(f=>f.level===n).length}`);line(stats,'Каталог карты пока неполный.');}else line(stats,'Данные пока недоступны.');
 const conflicts=el('conflictList');conflicts.replaceChildren();if(state.user.role!=='admin')line(conflicts,'Спорные заявки доступны администратору.');else if(!appsLoaded||!fortsLoaded)line(conflicts,'Данные пока недоступны.');else{const counts=new Map();for(const a of applications.filter(a=>a.status==='pending'))for(const f of a.forts||[]){const k=coords(f);if(!counts.has(k))counts.set(k,new Set());counts.get(k).add(a.guild_id);}const disputed=[...counts].filter(([k,v])=>v.size>1||forts.some(f=>coords(f)===k&&f.guild_id));if(!disputed.length)line(conflicts,'Спорных заявок нет.');for(const [k,v] of disputed)line(conflicts,`${k} · заявок разных гильдий: ${v.size}`);}
 renderApplications('myApplications',ownApps);renderApplications('fortAdminList',applications,true);
 el('fortForm').hidden=!canApply()||!appsLoaded||!fortsLoaded||pending;
 text('fortAccess',!canApply()?'Требуется подтверждённая регистрация.':!appsLoaded||!fortsLoaded?'Данные ещё не загружены.':pending?'У вашей гильдии уже есть заявка на рассмотрении.':'Укажите уровень и координаты. Форты закрепляются после одобрения.');
}
function addFortRow(){const parent=el('fortRows');if(parent.children.length>=400)return;const row=document.createElement('div');row.className='info-card fort-row';const label=document.createElement('label');label.textContent='Уровень форта';const select=document.createElement('select');select.required=true;select.className='fort-level';const placeholder=new Option('Нажмите для выбора','',true,true);placeholder.disabled=true;select.append(placeholder);for(let i=1;i<=6;i++)select.add(new Option('Уровень '+i,String(i)));label.append(select);row.append(label);const grid=document.createElement('div');grid.className='coordinate-grid';for(const axis of ['x','y']){const l=document.createElement('label');l.textContent=axis.toUpperCase();const input=document.createElement('input');input.type='number';input.min='0';input.max='2147483647';input.step='1';input.required=true;input.placeholder=axis.toUpperCase()+'555';input.className='fort-'+axis;l.append(input);grid.append(l);}row.append(grid);button(row,'Удалить форт',()=>{row.remove();if(!parent.children.length)addFortRow();},'full-button');parent.append(row);}
async function fortAction(action,payload,question){if(busy)return false;if(question&&!confirm(question))return false;busy=true;let done=false;try{await api(action,payload);done=true;try{await loadForts();text('connection','Telegram и база данных подключены');}catch(e){text('connection','Действие сохранено. '+e.message);}return true;}catch(e){alert(e.message);return false;}finally{busy=false;if(done&&action==='submit_application'){el('fortRows').replaceChildren();addFortRow();text('fortMessage','Заявка отправлена.');}}}
el('addFort').onclick=addFortRow;
el('fortForm').onsubmit=async e=>{e.preventDefault();if(!canApply()||!appsLoaded||!fortsLoaded)return;const items=[...el('fortRows').children].map(r=>({level:Number(r.querySelector('.fort-level').value),x:Number(r.querySelector('.fort-x').value),y:Number(r.querySelector('.fort-y').value)}));if(!items.length||items.some(f=>!Number.isInteger(f.level)||f.level<1||f.level>6||!Number.isInteger(f.x)||!Number.isInteger(f.y)||f.x<0||f.y<0))return alert('Проверьте координаты и уровни');if(new Set(items.map(coords)).size!==items.length)return alert('Координаты повторяются');if(items.some(f=>forts.some(g=>coords(g)===coords(f)&&(g.guild_id||g.level!==f.level))))return alert('Форт занят или уровень не совпадает');await fortAction('submit_application',{forts:items},'Отправить заявку на форты?');};
refreshState();
setInterval(()=>{if(!document.hidden&&!busy)refreshState();},30000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!busy)refreshState();});
