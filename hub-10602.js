/* V10.6.1 UI stage, legacy backend compatibility. */
const hubPublic=new Set(['home','profile','registration','chatHub','chatPublic','chatReps','chatDirect','playerProfile','board','boardEdit','globalSearch','notifications','rules','news','settings','fortHub','guildHub','guilds','statistics','homeFortCatalog','freeForts','conflicts','fortSearch']);
const hubMap=new Set(['fortHub','guildHub','myGuildHub','fortSearch','favorites']);
for(const x of hubMap)mapPages.add(x);
const hubParents={meta:'home',metaCalculators:'meta',metaSkinCalculator:'metaCalculators',metaGlyphCalculator:'metaCalculators',metaArtifactCalculator:'metaCalculators',metaRelicCalculator:'metaCalculators',fortHub:'home',guildHub:'home',myGuildHub:'guildHub',fortSearch:'fortHub',favorites:'fortHub',forts:'fortHub',homeFortCatalog:'fortHub',freeForts:'fortHub',conflicts:'fortHub',statistics:'fortHub',guilds:'guildHub',admin:'profile',adminRequests:'admin',manageGuilds:'admin',editGuild:'manageGuilds',territories:'admin',archive:'admin',contentAdmin:'admin',mapSettings:'admin',boardEdit:'board',chatDirect:'chatHub',chatPublic:'chatHub',chatReps:'chatHub',registration:'profile'};
function hubBack(){const id=activePage();showPage(id==='playerProfile'?profileBack:hubParents[id]||'home');}
const originalLoadForts=loadForts;loadForts=function(){if(fortsLoaded&&!mapError&&Date.now()-mapLoadedAt<10000)return Promise.resolve();return originalLoadForts();};
const baseShowPage=showPage,baseRender=render,baseNav=updateNav,baseRenderForts=renderForts,baseOpenDirect=openDirect;
const hubKey=k=>'ah106:'+String(state?.user.telegram_id||'anonymous')+':'+k;
function hubRead(k,fallback){try{return JSON.parse(localStorage.getItem(hubKey(k)))??fallback}catch{return fallback}}
function hubWrite(k,v){try{localStorage.setItem(hubKey(k),JSON.stringify(v))}catch{}}
function hubHaptic(){try{tg?.HapticFeedback?.selectionChanged()}catch{}}
function hubMember(){return !!state&&(state.user.role==='admin'||!!hubGuild()&&state.user.guild_role!=='none')}
function hubGuild(){return state?.guilds.find(g=>String(g.id)===String(state.user.guild_id))}
function hubCanJoin(){return !!state&&!hubGuild()&&state.registration?.status!=='pending'}
showPage=function(id){if(!hubMember()&&!hubPublic.has(id))return;const before=activePage();baseShowPage(id);if(activePage()!==id)return;if(before!==id)hubHaptic();el('hubBack').hidden=id==='home';if(id==='home')tg?.BackButton?.hide();else tg?.BackButton?.show();hubRenderPage(id);};
try{tg?.BackButton?.onClick(hubBack)}catch{}
updateNav=function(id){const tab=id.startsWith('chat')?'chatHub':id==='settings'?'settings':['profile','registration','admin','adminRequests','manageGuilds','editGuild','territories','archive','mapSettings','contentAdmin','adminUsers','maintenance','playerProfile'].includes(id)?'profile':'home';document.querySelectorAll('nav [data-tab]').forEach(b=>{b.classList.toggle('selected',b.dataset.tab===tab);if(b.dataset.tab===tab)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')})};
let restoredFor='';
render=function(){baseRender();const member=hubMember();document.querySelectorAll('[data-hub-private=true],nav [data-tab=fortHub],nav [data-tab=guildHub]').forEach(b=>b.hidden=!member);el('joinHub').hidden=!hubCanJoin();el('profileJoin').hidden=!hubCanJoin();if(!member&&!hubPublic.has(activePage()))showPage('home');const uid=String(state.user.telegram_id);if(restoredFor!==uid){restoredFor=uid;for(const id of ['guildLeagueFilter','manageLeagueFilter','myFortLevel','catalogFortLevel','searchLevel','boardKind','boardLeague']){const e=el(id),v=hubRead('filter:'+id,null);if(e&&v!=null&&[...e.options].some(o=>o.value===v))e.value=v;}for(const id of ['chatPublic','chatReps','chatGuild'])el(id+'Input').value=hubRead('draft:'+id,'');renderGuilds();}hubRenderPage(activePage());};
renderForts=function(){baseRenderForts();if(['fortSearch','favorites','myGuildHub'].includes(activePage()))hubRenderPage(activePage());};
function hubRenderPage(id){if(!state)return;if(id==='myGuildHub')hubRenderMine();if(id==='fortSearch')hubFortSearch();if(id==='favorites')hubFavorites();if(id==='globalSearch'&&el('globalQuery').value.trim()==='')hubGlobalLocal();if(id==='notifications')hubNotifications();if(id==='registration')hubJoinOptions();}
let joinOptionsSignature='';
function hubJoinOptions(){const select=el('joinGuildSelect'),previous=select.value;const guilds=state.guilds.filter(g=>g.active!==false).sort((a,b)=>a.name.localeCompare(b.name,'ru'));const signature=JSON.stringify(guilds.map(g=>[g.id,g.name,g.league]));if(signature===joinOptionsSignature)return;joinOptionsSignature=signature;select.replaceChildren(new Option('Не нашёл свою гильдию',''));for(const g of guilds)select.add(rawOption(g.name+' · '+g.league,g.id));if([...select.options].some(o=>o.value===previous))select.value=previous;}
el('joinGuildSelect').addEventListener('change',()=>{const g=state?.guilds.find(x=>String(x.id)===el('joinGuildSelect').value);if(g){el('guildName').value=g.name;el('league').value=guildLeague(g.league);el('guildRank').value=g.rank??'';}else{el('guildName').value='';el('league').value='';el('guildRank').value='';}});
function hubRenderMine(){const c=el('myGuildHubContent');c.replaceChildren();const g=hubGuild();if(!g){line(c,'Вы пока не состоите в гильдии.');if(hubCanJoin())button(c,'Подать заявку',()=>showPage('registration'),'full-button');return;}const b=card(c,g.name,true);line(b,g.league+' лига · место '+(g.rank??'—'));const mg=matchedMapGuild(g);const own=mg?forts.filter(f=>!f.contested&&String(f.guild_id)===String(mg.id)):[];line(b,fortsLoaded?'Фортов: '+own.length:'Загрузка карты…');line(b,'Представителей: '+(g.representatives??'—'));if(own.length&&canCopyForts())button(b,'Копировать координаты',()=>copyForts(own),'full-button');line(c,'Полный состав и гильдейский чат требуют серверного обновления.');}
function hubFortMatch(f,q){const v=q.trim().toLowerCase();if(!v)return true;const n=v.match(/^\s*(\d+)\s*[:;,/\s]\s*(\d+)\s*$/);return n?Number(f.x)===Number(n[1])&&Number(f.y)===Number(n[2]):[coords(f),String(f.x),String(f.y),f.guild_name,f.type_ru].some(t=>String(t||'').toLowerCase().includes(v));}
function hubFortSearch(){const c=el('fortSearchResults');c.replaceChildren();mapStatus(c);if(!fortsLoaded)return;const q=el('fortQuery').value,l=el('searchLevel').value;const found=forts.filter(f=>(l==='all'||Number(f.level)===Number(l))&&hubFortMatch(f,q));line(c,'Найдено: '+found.length);if(found.length&&canCopyForts())button(c,'Копировать все найденные координаты',()=>copyForts(found),'full-button');for(const f of found)hubFortRow(c,f);}
function hubFortRow(c,f){const b=card(c,`Ур. ${f.level} · ${coords(f)}`);line(b,f.contested?'Спорный':f.guild_name||'Свободен');button(b,'Подробнее',()=>hubFortDetails(f),'hub-mini');if(canCopyForts())button(b,'Копировать',()=>copyForts([f]),'hub-mini');}
function hubToggleFavorite(kind,id){const a=hubRead('favorites',[]),i=a.findIndex(v=>v.kind===kind&&String(v.id)===String(id));if(i>=0)a.splice(i,1);else a.push({kind,id:String(id)});hubWrite('favorites',a);return i<0;}
function hubFavoriteButton(c,kind,id){const has=()=>hubRead('favorites',[]).some(v=>v.kind===kind&&String(v.id)===String(id));const b=button(c,has()?'★ Убрать из избранного':'☆ В избранное',()=>{hubToggleFavorite(kind,id);b.textContent=has()?'★ Убрать из избранного':'☆ В избранное';if(activePage()==='favorites')hubFavorites();},'full-button');}
function hubDialog(){const d=el('hubDialog'),c=el('hubDialogContent');c.replaceChildren();if(!d.open)d.showModal();return c;}
function hubFortDetails(f){const c=hubDialog();card(c,'Форт '+f.level+' уровня');line(c,coords(f));line(c,f.contested?'Спорный':f.guild_name||'Свободен');if(f.bonus)line(c,f.bonus);if(canCopyForts())button(c,'Копировать координаты',()=>copyForts([f]),'full-button');hubFavoriteButton(c,'fort',f.id);}
function hubGuildDetails(g){const c=hubDialog();card(c,g.name,true);const local=mapGuildLocal(g);line(c,local?.league||'Лига не указана');const fs=forts.filter(f=>!f.contested&&String(f.guild_id)===String(g.id));line(c,'Фортов: '+fs.length);appendFortCoordinateRows(c,fs);hubFavoriteButton(c,'guild',g.id);}
function hubFavorites(){const c=el('favoriteList');c.replaceChildren();const a=hubRead('favorites',[]);if(!a.length)return line(c,'Избранное пока пусто.');for(const v of a){if(v.kind==='fort'){const f=forts.find(x=>String(x.id)===String(v.id));if(f)hubFortRow(c,f);}else{const g=mapGuilds.find(x=>String(x.id)===String(v.id));if(g)button(c,g.name,()=>hubGuildDetails(g),'full-button');}}}
function hubRecent(q){if(q.trim().length<2)return;hubWrite('recent',[q.trim(),...hubRead('recent',[]).filter(x=>x!==q.trim())].slice(0,8));}
let hubSearchTicket=0,hubSearchTimer;
function hubGlobalLocal(){const q=el('globalQuery').value.trim(),c=el('globalResults'),r=el('recentSearch');c.replaceChildren();r.replaceChildren();if(!q){for(const x of hubRead('recent',[]))button(r,x,()=>{el('globalQuery').value=x;hubGlobalSearch()},'hub-mini');return;}if(hubMember()){for(const g of mapGuilds.filter(g=>normalizeName(g.name).includes(normalizeName(q))).slice(0,15))button(c,g.name,()=>{hubRecent(q);hubGuildDetails(g)},'full-button');for(const f of forts.filter(f=>hubFortMatch(f,q)).slice(0,20))hubFortRow(c,f);} }
function hubGlobalSearch(){hubGlobalLocal();const ticket=++hubSearchTicket,q=el('globalQuery').value.trim();clearTimeout(hubSearchTimer);if(q.length<2)return;hubSearchTimer=setTimeout(async()=>{try{const d=await api('player_search',{query:q});if(ticket!==hubSearchTicket||activePage()!=='globalSearch')return;for(const u of d.players||[])button(el('globalResults'),u.nickname,()=>{hubRecent(q);openPlayer(u.player_id)},'full-button').setAttribute('data-no-translate','');}catch(e){if(ticket===hubSearchTicket&&activePage()==='globalSearch')line(el('globalResults'),'Поиск игроков: '+e.message);}},350);}
function hubNotifications(){const c=el('hubNotifications');c.replaceChildren();const pending=state.pending?.length||0;if(isAdmin())button(c,'Заявки на регистрацию · '+pending,()=>showPage('adminRequests'),'full-button');button(c,'Сообщения · '+(el('chatUnread').textContent||'0'),()=>showPage('chatHub'),'full-button');if(hubMember())button(c,'Новости · '+(el('newsUnread').textContent||'0'),()=>showPage('news'),'full-button');}
// Switch rooms from each current chat, including the direct thread list.
for(const id of ['chatPublic','chatReps','chatDirect','chatGuild','chatHub']){const target=el(id);const nav=document.createElement('div');nav.className='hub-chat-tabs';for(const [name,to] of [['Общий','chatPublic'],['Личные','chatHub'],['Гильдия','chatGuild'],['Представители','chatReps']]){const b=button(nav,name,()=>showPage(to),'');if(to==='chatGuild')b.classList.add('hub-guild-chat');if(to==='chatReps')b.classList.add('hub-reps');if(id===to||id==='chatDirect'&&to==='chatHub')b.classList.add('selected');}if(id==='chatHub')target.prepend(nav);else target.querySelector('.chat-top').after(nav);}
const oldHubRender=render;render=function(){oldHubRender();document.querySelectorAll('.hub-reps').forEach(b=>b.hidden=false);};
for(const id of ['guildLeagueFilter','manageLeagueFilter','myFortLevel','catalogFortLevel','searchLevel','boardKind','boardLeague'])el(id)?.addEventListener('change',()=>hubWrite('filter:'+id,el(id).value));
el('guildQuery').addEventListener('input',()=>{if(state)renderGuilds()});el('fortQuery').addEventListener('input',hubFortSearch);el('searchLevel').addEventListener('change',hubFortSearch);el('globalQuery').addEventListener('input',hubGlobalSearch);
for(const id of ['chatPublic','chatReps','chatDirect','chatGuild'])el(id+'Input').addEventListener('input',()=>hubWrite('draft:'+id+(id==='chatDirect'?':'+directPeer:''),el(id+'Input').value));
openDirect=function(id,name){baseOpenDirect(id,name);if(String(directPeer)===String(id))el('chatDirectInput').value=hubRead('draft:chatDirect:'+id,'');};
const baseSend=sendChat;sendChat=async function(e,room,id){const peer=directPeer;await baseSend(e,room,id);hubWrite('draft:'+id+(id==='chatDirect'?':'+peer:''),id==='chatDirect'&&peer!==directPeer?hubRead('draft:chatDirect:'+peer,''):el(id+'Input').value);};
// Add favorites to existing catalog cards without changing data.
const baseFortList=fortList;fortList=function(id,items,empty){baseFortList(id,items,empty);const rows=el(id).querySelectorAll('.fort-coordinate-heading');const sorted=[...items].sort((a,b)=>Number(a.level)-Number(b.level)||String(a.id).localeCompare(String(b.id),undefined,{numeric:true}));rows.forEach((h,i)=>{if(sorted[i])button(h,'☆',()=>hubFortDetails(sorted[i]),'hub-mini');});};
const oldGuildRender=renderGuilds;renderGuilds=function(){oldGuildRender();if(!state||!fortsLoaded)return;for(const b of el('guildList').querySelectorAll('.info-card')){const g=mapGuilds.find(g=>String(g.id)===b.dataset.mapGuildId);if(g)button(b,'Подробнее / избранное',()=>hubGuildDetails(g),'full-button');}};
// Pull down to refresh only when at top and not interacting with controls.
let touchStart=null;document.addEventListener('touchstart',e=>{if(e.touches.length===1&&!e.target.closest('input,textarea,select,button,dialog'))touchStart={x:e.touches[0].clientX,y:e.touches[0].clientY,top:window.scrollY===0};},{passive:true});document.addEventListener('touchend',e=>{if(!touchStart)return;const t=e.changedTouches[0],dx=t.clientX-touchStart.x,dy=t.clientY-touchStart.y;const id=activePage();if(Math.abs(dx)>95&&Math.abs(dx)>2*Math.abs(dy)&&isChat(id)){const a=['chatPublic','chatHub',...(hubGuild()?['chatGuild']:[]),...['chatReps']];const i=a.indexOf(id==='chatDirect'?'chatHub':id);showPage(a[(i+(dx<0?1:a.length-1))%a.length]);}else if(touchStart.top&&dy>100&&Math.abs(dx)<50&&!isChat(id)){mapLoadedAt=0;refreshState();if(mapPages.has(id))refreshMap();}touchStart=null;},{passive:true});

// V10.6.2: connect installed RPCs.
Object.assign(hubParents,{chatGuild:'chatHub',guildApplications:'myGuildHub',adminUsers:'admin',maintenance:'admin',notifications:'home',globalSearch:'home',settings:'home'});
const hubAdminPages=new Set(['admin','adminRequests','adminUsers','maintenance','manageGuilds','editGuild','territories','archive','mapSettings','contentAdmin']);
const hubOldShow=showPage;
showPage=function(id){if(hubAdminPages.has(id)&&!isAdmin())return;if(['chatGuild','guildApplications'].includes(id)&&!hubGuild())return;if(id==='guildApplications'&&!canApply())return;hubOldShow(id);if(activePage()!==id)return;if(id==='chatGuild')pollChat(id);};
const hubOldRender2=render;render=function(){hubOldRender2();const g=hubGuild(),u=state.user;document.body.dataset.role=hubMember()?(isAdmin()?'admin':'representative'):'guest';document.querySelectorAll('.hub-guild-chat,#hubGuildChat').forEach(b=>b.hidden=!g);document.querySelector('nav [data-tab=settings]').hidden=false;text('myRole',g?u.guild_position||'Член гильдии':isAdmin()?'Управление сервером':state.registration?.status==='pending'?'Ожидает подтверждения':'Гость');if(g)text('registrationStatus','Регистрация подтверждена');const c=el('profileDetails');c.replaceChildren();if(u.nickname)line(c,'Игрок: '+u.nickname);if(g){line(c,'Гильдия: '+g.name);line(c,'Лига: '+g.league);line(c,'Должность: '+(u.guild_position||'Член гильдии'));}if(hubAdminPages.has(activePage())&&!isAdmin())showPage('profile');if(activePage()==='chatGuild'&&!g)showPage('chatHub');};
async function hubAction(action,payload={},reload){try{const d=await api(action,payload);await refreshState();if(reload)await reload();return d;}catch(e){alert(e.message);return null;}}
let guildTicket=0;
hubRenderMine=async function(){const c=el('myGuildHubContent'),g=hubGuild(),ticket=++guildTicket;c.replaceChildren();if(!g){line(c,'Вы пока не состоите в гильдии.');if(hubCanJoin())button(c,'Подать заявку',()=>showPage('registration'),'full-button');return;}const b=card(c,g.name,true);line(b,g.league+' лига · место '+(g.rank??'—'));button(b,'Чат гильдии',()=>showPage('chatGuild'),'full-button');if(canApply())button(b,'Заявки на вступление · '+(state.guild_pending?.length||0),()=>showPage('guildApplications'),'full-button');try{const d=await api('guild_state');if(ticket!==guildTicket||activePage()!=='myGuildHub')return;const m=card(c,'Состав · '+d.members.length);for(const p of d.members){const r=card(m,p.nickname,true);line(r,p.position||'Член гильдии');button(r,'Профиль',()=>openPlayer(p.player_id),'hub-mini');if(d.can_manage&&p.guild_role==='member'&&String(p.player_id)!==String(state.user.telegram_id))button(r,'Исключить',()=>{if(confirm('Исключить участника?'))hubAction('guild_member_remove',{player_id:p.player_id},hubRenderMine)},'hub-mini');}if(state.user.guild_role!=='leader')button(c,'Покинуть гильдию',async()=>{if(confirm('Покинуть гильдию?')){if(await hubAction('guild_leave'))showPage('profile');}},'full-button reject-button');}catch(e){if(ticket===guildTicket)line(c,e.message);}};
function hubApplications(c,items){c.replaceChildren();if(!items.length){line(c,'Новых заявок нет.');return;}const selected=new Set();const all=document.createElement('input');all.type='checkbox';const label=document.createElement('label');label.append(all,document.createTextNode(' Выбрать все'));c.append(label);const controls=[];const bar=document.createElement('div');bar.className='admin-actions';for(const [a,t] of [['bulk_approve','Принять выбранные'],['bulk_reject','Отклонить выбранные']])button(bar,t,async()=>{if(!selected.size)return alert('Выберите заявки');if(selected.size>50)return alert('Не более 50 заявок');if(!confirm(t+'?'))return;const d=await hubAction(a,{ids:[...selected]});if(d){alert('Обработано: '+d.success_count+' · Ошибок: '+d.failed_count);hubRenderPage(activePage());}},'hub-mini');c.append(bar);for(const p of items){const b=card(c,p.nickname,true);const cb=document.createElement('input');cb.type='checkbox';cb.addEventListener('change',()=>{cb.checked?selected.add(p.id):selected.delete(p.id);all.checked=selected.size===items.length;});controls.push([cb,p.id]);b.prepend(cb);line(b,p.guild_name+' · '+p.guild_position);for(const [a,t] of [['approve','Принять'],['reject','Отклонить']])button(b,t,async()=>{if(confirm(t+' заявку?'))await hubAction(a,{id:p.id});},'hub-mini');}all.onchange=()=>{for(const [cb,id] of controls){cb.checked=all.checked;all.checked?selected.add(id):selected.delete(id);}};}
let usersData=null;async function hubUsers(){const c=el('adminUsersList');c.replaceChildren();line(c,'Загрузка…');try{usersData=await api('admin_users');if(usersData.can_manage_roles){const result=await api('server_grant_list');usersData.grants=result.grants;}if(activePage()==='adminUsers')hubDrawUsers();}catch(e){c.replaceChildren();line(c,e.message);}}
function hubDrawUsers(){if(!usersData)return;const c=el('adminUsersList'),q=el('adminUserQuery').value.toLowerCase();c.replaceChildren();const players=(usersData.users||[]).filter(p=>p&&p.server_role!=='owner'&&String(p.player_id)!=='7237606561'&&[p.nickname,p.telegram_name,p.player_id,p.guild_name].join(' ').toLowerCase().includes(q));if(!players.length){const empty=document.createElement('p');empty.textContent='Пользователи не найдены';c.append(empty);return;}for(const p of players){const b=document.createElement('div');b.className='info-card';const h=document.createElement('h3');h.textContent=p.nickname||p.telegram_name||'Игрок';const info=document.createElement('p');info.textContent=(p.guild_name||'Без гильдии')+' · '+({admin:'Администратор',moderator:'Модератор',user:'Пользователь'}[p.server_role]||'Пользователь');b.append(h,info);c.append(b);if(usersData.can_manage_roles)drawServerGrants(b,p);}}

el('adminUserQuery').oninput=hubDrawUsers;
async function hubMaintenance(){const c=el('maintenanceContent');c.replaceChildren();try{const d=await api('maintenance_state');if(activePage()!=='maintenance')return;const label=document.createElement('label'),check=document.createElement('input');check.type='checkbox';check.checked=!!d.maintenance?.enabled;label.append(check,document.createTextNode(' Техническое обслуживание'));c.append(label);const msg=document.createElement('textarea');msg.value=d.maintenance?.message||'';c.append(msg);button(c,'Сохранить',()=>{if(confirm('Изменить режим обслуживания?'))hubAction('maintenance_set',{enabled:check.checked,message:msg.value},hubMaintenance)},'full-button');}catch(e){line(c,e.message);}}
let hubNoticeTicket=0,hubNoticeBusy=false;
function hubApplyNotices(d){
 const n=Math.max(0,Number(d.unread)||0),badge=el('hubBellCount');
 badge.textContent=n>0?String(n):'';badge.hidden=n===0;
 if(activePage()==='notifications')hubDrawNotifications(d);
}
async function hubBell(){
 if(!state||document.hidden||hubNoticeBusy)return;
 const ticket=++hubNoticeTicket;
 try{const d=await api('notifications_list');if(ticket===hubNoticeTicket)hubApplyNotices(d);}catch(e){if(ticket===hubNoticeTicket&&activePage()==='notifications'){const c=el('hubNotifications');c.replaceChildren();line(c,'Не удалось загрузить уведомления: '+e.message);button(c,'Повторить',hubBell,'full-button');}}
}
async function hubMarkNotice(id){
 if(hubNoticeBusy)return false;
 hubNoticeBusy=true;++hubNoticeTicket;
 try{const d=await api(id?'notification_read':'notifications_read_all',id?{id}:{});hubApplyNotices(d);return true;}
 catch(e){alert(e.message);return false;}
 finally{hubNoticeBusy=false;}
}
function hubDrawNotifications(d){
 const c=el('hubNotifications');c.replaceChildren();
 const unread=(d.notifications||[]).filter(n=>!n.read_at);
 if(Number(d.unread)>0)button(c,'Прочитать все ('+d.unread+')',()=>hubMarkNotice(null),'full-button');
 else line(c,'Новых уведомлений нет.');
 for(const n of unread){
  const b=card(c,'● '+n.title);b.classList.add('notice-unread');if(n.body)line(b,n.body,true);line(b,dateLabel(n.created_at));
  const read=button(b,'Отметить прочитанным',async()=>{read.disabled=true;if(!await hubMarkNotice(n.id))read.disabled=false;},'hub-mini');
  const page={admin_applications:'adminRequests',guild_applications:'guildApplications',news:'news',profile:'profile',chatHub:'chatHub'}[n.target?.page];
  const canOpen=!['role_request','role_decision','guild_position','poll','diplomacy'].includes(n.kind)&&(page||['case','ranking','rank_reminder'].includes(n.kind));
  if(canOpen)button(b,'Открыть',async()=>{if(!await hubMarkNotice(n.id))return;try{if(n.kind==='case')openDesk('cases');else if(n.kind==='ranking'||n.kind==='rank_reminder')showLocalCard();else if(page)showPage(page);}catch(e){alert(e.message);}},'hub-mini');
 }
 const history=(d.notifications||[]).filter(n=>n.read_at);
 if(history.length){const details=document.createElement('details');const summary=document.createElement('summary');summary.textContent='Прочитанные уведомления';details.append(summary);for(const n of history){const b=card(details,n.title,true);if(n.body)line(b,n.body,true);line(b,dateLabel(n.created_at));}c.append(details);}
}
hubNotifications=hubBell;
const hubOldPage=hubRenderPage;hubRenderPage=function(id){hubOldPage(id);if(id==='adminRequests'&&isAdmin())hubApplications(el('adminApplications'),state.pending||[]);if(id==='guildApplications'&&canApply())hubApplications(el('guildApplicationsList'),state.guild_pending||[]);};
const hubLastShow=showPage;showPage=function(id){hubLastShow(id);if(activePage()!==id)return;if(id==='adminUsers')hubUsers();if(id==='maintenance')hubMaintenance();};
setInterval(hubBell,30000);refreshState().then(()=>{updateSocial();hubBell();});

function drawServerGrants(box,player){
 const current=usersData.grants?.find(g=>g.id===String(player.player_id));
 if(!current)return;
 for(const [grant,title] of [['admin','Администратор'],['moderator','Модератор']]){
  const label=document.createElement('label'),input=document.createElement('input');
  label.className='compact-server-grant';input.type='checkbox';input.checked=current[grant];label.append(input,document.createTextNode(title));box.append(label);
  input.onchange=async()=>{
   const enabled=input.checked;input.disabled=true;
   try{await api('server_grant_set',{player:player.player_id,grant,enabled});current[grant]=enabled;}
   catch(error){input.checked=!enabled;alert(error.message);}
   finally{input.disabled=false;}
  };
 }
}
