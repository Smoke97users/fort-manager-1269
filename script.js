const tg=window.Telegram?.WebApp;
const endpoint='https://anplyqujafmxblmmsbad.supabase.co/functions/v1/fort-manager';
const el=id=>document.getElementById(id);
let state=null,busy=false,forts=[],applications=[],fortsLoaded=false,appsLoaded=false;
const canApply=()=>state?.user.role==='representative'&&state.guilds.some(g=>g.id===state.user.guild_id);
tg?.ready();tg?.expand();
const unavailable=[];
function showPage(id){
 if(['admin','mapSettings','fortAdmin','territories','manageGuilds','editGuild','archive','fortEdit','bulkForts','contentAdmin'].includes(id)&&state?.user.role!=='admin')return;
 if(unavailable.includes(id)){alert('Этот раздел будет подключён в следующем обновлении.');return;}
 if(id==='application'&&!canApply())return alert('Требуется подтверждённая регистрация и гильдия.');
 if(id==='chatReps'&&!canApply()&&state?.user.role!=='admin')return alert('Нет доступа');
 const target=el(id);if(!target)return;
 document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));target.classList.add('active');window.scrollTo(0,0);
 if(id==='application'&&!el('fortRows').children.length)addFortRow();
 if(['manageGuilds','territories','archive','contentAdmin','news','rules','chatPublic','chatReps'].includes(id))loadPage(id);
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
function render(){const u=state.user,r=state.registration,g=state.guilds.find(a=>a.id===u.guild_id);text('telegramName',u.telegram_name||'—');text('myGuild',g?.name||r?.guild_name||'Не зарегистрирована');text('myRole',u.role==='admin'?'Администратор':u.role==='representative'?'Представитель гильдии':r?.status==='pending'?'Ожидает подтверждения':'Гость');text('registrationStatus',r?.status==='pending'?'Заявка ожидает подтверждения':r?.status==='rejected'?'Заявка отклонена':u.role==='representative'?'Регистрация подтверждена':u.role==='admin'?'Администратор':'Вы не зарегистрированы');el('adminButton').hidden=u.role!=='admin';el('applicationButton').hidden=false;text('applicationButton',u.role==='admin'?'⚙️ Панель администратора':canApply()?'📋 Подать заявку на форты':u.role==='representative'?'Гильдия неактивна':r?.status==='pending'?'⏳ Ожидает подтверждения':'📋 Зарегистрироваться');el('privateChatButton').hidden=!(canApply()||u.role==='admin');text('myFortsButton',u.role==='admin'?'🏰 Все форты':'🏰 Мои форты');text('myFortsTitle',u.role==='admin'?'🏰 Все форты':'🏰 Мои форты');const details=el('profileDetails');details.replaceChildren();if(r){line(details,'Игрок: '+r.nickname);line(details,'Гильдия: '+(g?.name||r.guild_name));line(details,'Лига: '+(g?.league||r.league));line(details,'Место за предыдущую неделю: '+(g?.rank??r.guild_rank));line(details,'Должность: '+r.guild_position);}renderGuilds();renderAdmin();}
function renderGuilds(){const c=el('guildList');c.replaceChildren();if(!state.guilds.length)line(c,'Гильдий пока нет.');for(const g of state.guilds){const card=document.createElement('div');card.className='info-card';const h=document.createElement('h2');h.textContent=g.name;card.append(h);line(card,g.league+' лига · место '+(g.rank??'—'));line(card,'Представителей: '+g.representatives);c.append(card);}}
function renderAdmin(){const c=el('adminApplications');c.replaceChildren();text('pendingCount',state.pending.length);text('approvedCount',state.representative_count);if(state.user.role!=='admin')return;if(!state.pending.length)line(c,'Новых заявок нет.');for(const r of state.pending){const card=document.createElement('div');card.className='info-card';for(const v of [r.nickname,r.guild_name,r.league+' лига','Место: '+r.guild_rank,r.guild_position])line(card,v);const actions=document.createElement('div');actions.className='admin-actions';for(const [action,label,cls] of [['approve','Одобрить','approve-button'],['reject','Отклонить','reject-button']]){const b=document.createElement('button');b.textContent=label;b.className=cls;b.onclick=async()=>{if(confirm(label+' заявку?'))await run(action,{id:r.id});};actions.append(b);}card.append(actions);c.append(card);}if(!el('mapSettings').classList.contains('active'))el('mapUrl').value=state.map_url||'';}
function openApplication(){if(!state)return alert('Сначала подключитесь к Telegram');if(canApply())return showPage('application');if(state.user.role==='admin')return showPage('admin');if(state.user.role==='representative')return alert('Гильдия неактивна');if(state.registration?.status==='pending')return showPage('profile');showPage('registration');}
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
 const mine=state.user.role==='admin'?forts:gid?forts.filter(f=>f.guild_id===gid):[];
 const ownApps=gid?applications.filter(a=>a.guild_id===gid):[];
 const pending=ownApps.some(a=>a.status==='pending');
 fortList('myFortList',mine,gid?'У вашей гильдии пока нет фортов.':'Сначала зарегистрируйте гильдию.');
 fortList('freeFortsList',forts.filter(f=>!f.guild_id),'В базе пока нет свободных фортов. Полный каталог карты ещё не загружен.');
 if(state.user.role==='admin'&&management)renderTerritories();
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
setInterval(()=>{if(!document.hidden&&!busy){refreshState();const page=document.querySelector('.page.active')?.id;if(['chatPublic','chatReps','news','rules'].includes(page))loadPage(page);}},30000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!busy)refreshState();});

// V10 administration and communication
let management=null, editingGuild=null, editingFort=null, currentRules='', pageRequest=0;
const isAdmin=()=>state?.user.role==='admin';
const activePage=()=>document.querySelector('.page.active')?.id;
const dateLabel=v=>new Date(v).toLocaleString('ru-RU');
function fillOptions(select, options, chosen){select.replaceChildren();for(const [value,label] of options)select.add(new Option(label,value));if(options.some(([v])=>v===chosen))select.value=chosen;}
async function loadPage(id){
 if(!state)return;
 const ticket=++pageRequest;
 try{
  if(['manageGuilds','territories','archive','contentAdmin'].includes(id)){
   if(!isAdmin())return;
   const d=await api('manage_state');if(ticket!==pageRequest||activePage()!==id||!isAdmin())return;management=d;
   if(id==='manageGuilds')renderManagement();
   if(id==='territories'){renderFilters();renderTerritories();}
   if(id==='archive')renderHistory();
   if(id==='contentAdmin'){const c=await api('server_content');if(ticket!==pageRequest||activePage()!==id)return;currentRules=typeof c.rules==='string'?c.rules:'';el('rulesEdit').value=currentRules;renderAdminNews();}
  }else if(id==='news'||id==='rules'){
   const d=await api('server_content');if(ticket!==pageRequest||activePage()!==id)return;
   text('rulesText',typeof d.rules==='string'&&d.rules.trim()?d.rules:'Правила пока не опубликованы.');renderNews(d.news);
  }else if(id==='chatPublic'||id==='chatReps'){
   const room=id==='chatPublic'?'public':'representatives';const d=await api('chat_list',{room});if(ticket!==pageRequest||activePage()!==id)return;renderChat(id,d.messages);
  }
 }catch(e){if(ticket===pageRequest&&activePage()===id)text('connection','Ошибка загрузки: '+e.message);}
}
async function manageAction(action,payload,question){
 if(!isAdmin()||busy)return false;if(question&&!confirm(question))return false;
 busy=true;let done=false;
 try{await api(action,payload);done=true;}
 catch(e){alert(e.message);return false;}
 finally{busy=false;}
 if(done){await refreshState();const page=activePage();if(['manageGuilds','territories','archive','contentAdmin','chatPublic','chatReps'].includes(page))await loadPage(page);}
 return done;
}
function renderManagement(){
 const c=el('manageList');c.replaceChildren();if(!management.guilds.length)line(c,'Гильдий нет.');
 for(const g of management.guilds){const box=card(c,g.name+(g.active?'':' · Архив'));line(box,`${g.league} лига · место ${g.rank??'—'}`);line(box,'Общий лимит: '+(g.fort_limit??'Без ограничения'));line(box,'По уровням: '+(Object.entries(g.level_limits||{}).map(([k,v])=>`${k}: ${v}`).join(' · ')||'Не установлены'));const actions=document.createElement('div');actions.className='admin-actions';box.append(actions);button(actions,'Редактировать',()=>editGuild(g));button(actions,g.active?'В архив':'Восстановить',()=>manageAction(g.active?'guild_archive':'guild_restore',{guild_id:g.id},g.active?'Архивировать гильдию? Все её форты освободятся, заявки будут отменены.':'Восстановить гильдию? Форты не возвращаются автоматически.'),g.active?'reject-button':'approve-button');
 const reps=management.representatives.filter(r=>r.guild_id===g.id);for(const r of reps){const block=document.createElement('div');block.className='member-line';line(block,`${r.nickname||r.telegram_name||'Игрок'} · ${r.guild_position||'Представитель'}`);button(block,'Снять права',()=>manageAction('representative_remove',{telegram_id:r.telegram_id},'Снять права представителя?'), 'reject-button');box.append(block);}}
}
function editGuild(g){editingGuild=g.id;el('editName').value=g.name;el('editLeague').value=g.league;el('editRank').value=g.rank??'';el('editColor').value=/^#[0-9a-f]{6}$/i.test(g.color||'')?g.color:'#b89a5d';el('editTotal').value=g.fort_limit??'';const c=el('limitRows');c.replaceChildren();for(let i=1;i<=6;i++){const l=document.createElement('label');l.textContent='Уровень '+i;const n=document.createElement('input');n.id='levelLimit'+i;n.type='number';n.min='0';n.step='1';n.max='2147483647';n.value=g.level_limits?.[i]??'';n.placeholder='Без ограничения';l.append(n);c.append(l);}showPage('editGuild');}
el('editForm').onsubmit=async e=>{e.preventDefault();const limits={};for(let i=1;i<=6;i++){const v=el('levelLimit'+i).value;if(v!=='')limits[i]=Number(v);}const ok=await manageAction('guild_edit',{guild_id:editingGuild,name:el('editName').value,league:el('editLeague').value,rank:Number(el('editRank').value),color:el('editColor').value,fort_limit:el('editTotal').value===''?null:Number(el('editTotal').value),level_limits:limits});if(ok)showPage('manageGuilds');};
function renderFilters(){const s=el('filterGuild');fillOptions(s,[['','Все'],['free','Свободные'],...management.guilds.map(g=>[g.id,g.name])],s.value);}
function renderTerritories(){const c=el('territoriesList');c.replaceChildren();if(!fortsLoaded)return line(c,'Список фортов недоступен.');const level=el('filterLevel').value,owner=el('filterGuild').value;const items=forts.filter(f=>(!level||f.level===Number(level))&&(!owner||(owner==='free'?!f.guild_id:f.guild_id===owner)));if(!items.length)line(c,'Нет фортов по выбранным фильтрам.');else button(c,'Копировать координаты',()=>copyForts(items),'full-button');for(const f of items){const box=card(c,`Ур. ${f.level} · ${coords(f)}`);line(box,f.guild_name||'Свободен');const actions=document.createElement('div');actions.className='admin-actions';box.append(actions);button(actions,'Редактировать',()=>editFort(f));if(f.guild_id)button(actions,'Освободить',()=>manageAction('fort_release',{fort_id:f.id},'Освободить этот форт?'),'reject-button');const s=document.createElement('select');fillOptions(s,[['','Выберите гильдию'],...management.guilds.filter(g=>g.active&&g.id!==f.guild_id).map(g=>[g.id,g.name])],'');box.append(s);button(box,f.guild_id?'Передать':'Назначить',()=>{if(!s.value)return alert('Выберите гильдию');manageAction('fort_transfer',{fort_id:f.id,guild_id:s.value},'Закрепить форт за выбранной гильдией?');},'full-button');}}
el('filterLevel').onchange=renderTerritories;el('filterGuild').onchange=renderTerritories;
function editFort(f){editingFort=f?.id??null;el('fortEditLevel').value=String(f?.level??1);el('fortEditX').value=f?.x??'';el('fortEditY').value=f?.y??'';showPage('fortEdit');}
el('fortEditForm').onsubmit=async e=>{e.preventDefault();if(await manageAction('fort_save',{fort_id:editingFort,level:Number(el('fortEditLevel').value),x:Number(el('fortEditX').value),y:Number(el('fortEditY').value)}))showPage('territories');};
el('bulkForm').onsubmit=async e=>{e.preventDefault();const lines=el('bulkInput').value.trim().split(/\r?\n/).filter(s=>s.trim());if(lines.length>400||!lines.length)return alert('От 1 до 400 строк');const items=[];for(const l of lines){const a=l.trim().split(/[\s,:;]+/);if(a.length!==3||a.some(v=>!/^\d+$/.test(v)))return alert('Неверная строка: '+l);const [level,x,y]=a.map(Number);if(level<1||level>6||x>2147483647||y>2147483647)return alert('Неверная строка: '+l);items.push({level,x,y});}if(new Set(items.map(coords)).size!==items.length)return alert('Координаты повторяются');if(await manageAction('fort_bulk_add',{forts:items},`Добавить ${items.length} фортов?`)){el('bulkForm').reset();showPage('territories');}};
const historyLabels={guild_edit:'Изменение гильдии',guild_archive:'Архивация гильдии',guild_restore:'Восстановление гильдии',representative_remove:'Снятие прав',fort_save:'Сохранение форта',fort_release:'Освобождение форта',fort_transfer:'Передача форта',fort_bulk_add:'Добавление фортов',news_publish:'Публикация новости',news_hide:'Скрытие новости',rules_save:'Изменение правил',chat_delete:'Удаление сообщения',application_submitted:'Заявка на форты',application_approved:'Одобрение заявки',application_rejected:'Отклонение заявки',application_cancelled:'Отмена заявки',registration_approve:'Подтверждение регистрации',registration_reject:'Отклонение регистрации'};
function renderHistory(){const c=el('archiveList');c.replaceChildren();for(const g of management.guilds.filter(g=>!g.active)){const box=card(c,'Архив: '+g.name);line(box,g.archived_at?dateLabel(g.archived_at):'');button(box,'Восстановить',()=>manageAction('guild_restore',{guild_id:g.id},'Восстановить гильдию без возврата фортов?'),'full-button');}if(!management.history.length)line(c,'История пуста.');for(const h of management.history){const box=card(c,historyLabels[h.action]||h.action);line(box,dateLabel(h.created_at));if(h.guild_name)line(box,h.guild_name);const d=document.createElement('details');const s=document.createElement('summary');s.textContent='Подробности';const pre=document.createElement('pre');pre.textContent=JSON.stringify(h.details,null,2);d.append(s,pre);box.append(d);}}
function renderNews(items){const c=el('newsList');c.replaceChildren();if(!items?.length)line(c,'Новых объявлений нет.');for(const n of items||[]){const box=card(c,n.title);line(box,dateLabel(n.created_at));const p=document.createElement('p');p.className='preserve';p.textContent=n.content;box.append(p);}}
function renderAdminNews(){const c=el('adminNewsList');c.replaceChildren();for(const n of management.news){const box=card(c,n.title);line(box,n.published?'Опубликована':'Скрыта');line(box,dateLabel(n.created_at));if(n.published)button(box,'Скрыть',()=>manageAction('news_hide',{id:n.id},'Скрыть новость?'),'full-button reject-button');}}
el('newsForm').onsubmit=async e=>{e.preventDefault();if(await manageAction('news_publish',{title:el('newsTitle').value,content:el('newsBody').value}))el('newsForm').reset();};
el('rulesForm').onsubmit=async e=>{e.preventDefault();await manageAction('rules_save',{rules:el('rulesEdit').value});};
function renderChat(id,items){const c=el(id+'List');const nearBottom=c.scrollHeight-c.scrollTop-c.clientHeight<80;c.replaceChildren();if(!items?.length)line(c,'Сообщений пока нет.');for(const m of items||[]){const box=card(c,m.author+(m.guild_name?' · '+m.guild_name:''));box.classList.add('chat-message');if(m.mine)box.classList.add('mine');line(box,dateLabel(m.created_at));const p=document.createElement('p');p.className='preserve';p.textContent=m.body;box.append(p);if(isAdmin())button(box,'Удалить',()=>manageAction('chat_delete',{id:m.id},'Удалить сообщение?'),'reject-button');}if(nearBottom)c.scrollTop=c.scrollHeight;}
async function sendChat(e,room,id){e.preventDefault();if(!state||busy)return;const input=el(id+'Input'),body=input.value.trim();if(!body)return;busy=true;try{const d=await api('chat_send',{room,body});if(input.value.trim()===body)input.value='';if(activePage()===id){renderChat(id,d.messages);el(id+'List').scrollTop=el(id+'List').scrollHeight;}}catch(err){alert(err.message);}finally{busy=false;}}
refreshState();
