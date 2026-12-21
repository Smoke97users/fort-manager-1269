const tg=window.Telegram?.WebApp;
const endpoint='https://anplyqujafmxblmmsbad.supabase.co/functions/v1/fort-manager';
const el=id=>document.getElementById(id);
let state=null,busy=false,forts=[],applications=[],fortsLoaded=false,appsLoaded=false;
let busyDone=Promise.resolve();
function lockAction(){busy=true;let done;busyDone=new Promise(resolve=>{done=resolve;});return ()=>{busy=false;done();};}
const canApply=()=>['leader','representative'].includes(state?.user.guild_role)&&state.guilds.some(g=>g.id===state.user.guild_id);
tg?.ready();tg?.expand();
const unavailable=[];
// Only these database routes are released. Other meta routes stay owner-only by default.
const metaPublishedPages=new Set(['meta','metaCalculators','metaHeroCalculators','metaTitanCalculators','metaSkinCalculator','metaGlyphCalculator','metaArtifactCalculator','metaRelicCalculator','metaSparkCalculator','metaTitanLevelCalculator','metaTitanSkinCalculator','metaTitanArtifactCalculator']);
function isMetaStaging(id){return typeof id==='string'&&id.startsWith('meta')&&!metaPublishedPages.has(id);}
function showPage(id){
 if(isMetaStaging(id)&&state?.user?.server_role!=='owner')return;
 if(['adminRequests','admin','mapSettings','fortAdmin','territories','manageGuilds','editGuild','archive','fortEdit','bulkForts','contentAdmin'].includes(id)&&state?.user.role!=='admin')return;
 if(unavailable.includes(id)){alert('Этот раздел будет подключён в следующем обновлении.');return;}
 if(['application','fortAdmin','fortEdit','bulkForts'].includes(id))return;

 const target=el(id);if(!target)return;
 document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));target.classList.add('active');document.body.dataset.page=id;updateNav(id);window.scrollTo(0,0);document.body.classList.toggle('chat-open',isChat(id));if(isChat(id)){if(id==='chatDirect'){el(id+'List').replaceChildren();chatSignatures.delete(id);}text(id+'Status','Подключение…');el(id+'Bottom').hidden=true;}
 if(mapPages.has(id)){if(id==='territories'){renderFilters();renderTerritories();}refreshMap();}
 if(['manageGuilds','archive','contentAdmin','news','rules','chatPublic','chatReps','chatDirect','chatGuild'].includes(id))loadPage(id); if(id==='chatHub')loadThreads();if(id==='chatReps')loadRepresentativeDirectory();if(id==='board')loadBoard();
}
function text(id,v){el(id).textContent=v;}
function line(parent,value,raw=false){const p=document.createElement('p');p.textContent=value;if(raw)p.setAttribute('data-no-translate','');parent.append(p);}
function rawOption(label,value,enumLabel){const option=new Option(enumLabel==null?label:label+' · '+enumLabel,value);option.setAttribute('data-no-translate','');if(enumLabel!=null){option.setAttribute('data-option-prefix',label);option.setAttribute('data-option-enum',enumLabel);}return option;}

const noticeVersion='2026-12-20';
let noticePromise=null,noticeAccepted=false;
function privacyAcknowledgement(){
 if(noticeAccepted)return Promise.resolve();
 let key='alliance-privacy-'+noticeVersion+'-'+(tg?.initDataUnsafe?.user?.id||'session');
 try{if(localStorage.getItem(key)==='yes'){noticeAccepted=true;return Promise.resolve();}}catch{}
 if(noticePromise)return noticePromise;
 const d=el('privacyWelcome'),check=el('privacyWelcomeCheck'),accept=el('privacyWelcomeAccept'),decline=el('privacyWelcomeDecline');
 let lng='ru';try{lng=localStorage.getItem('alliance-interface-lang')||'ru';}catch{}
 const words={ru:['Для работы сервиса нужны ваш идентификатор Telegram, игровой ник и предоставленные вами сведения. Имя Telegram используется для вашего профиля. Данные не передаются в игру.','Политика конфиденциальности и правила','Я ознакомился с правилами и добровольно разрешаю обработку предоставленных мной данных для работы Alliance Hub. Отозвать разрешение или запросить удаление можно через «О приложении».','Принять и продолжить','Закрыть'],en:['The service uses your Telegram ID, game nickname and the information you provide. Your Telegram name is used for your profile. Data is not sent to the game.','Privacy policy and rules','I have read the rules and voluntarily allow processing of the data I provide for Alliance Hub. I may withdraw permission or request erasure in About the app.','Accept and continue','Close'],uk:['Для роботи сервісу потрібні ваш ID Telegram, ігровий нік та надані вами відомості. Ім’я Telegram використовується для профілю. Дані не передаються до гри.','Політика конфіденційності та правила','Я ознайомився з правилами та добровільно дозволяю обробку наданих мною даних для Alliance Hub. Відкликати дозвіл або запитати видалення можна в «Про застосунок».','Прийняти та продовжити','Закрити']};const w=words[lng]||words.ru;
 el('privacyWelcomeText').textContent=w[0];el('privacyWelcomeLink').textContent=w[1];el('privacyWelcomeConsent').textContent=w[2];accept.textContent=w[3];decline.textContent=w[4];
 noticePromise=new Promise(resolve=>{
 check.checked=false;accept.disabled=true;check.onchange=()=>{accept.disabled=!check.checked;};
 accept.onclick=()=>{if(!check.checked)return;noticeAccepted=true;try{localStorage.setItem(key,'yes');}catch{}d.close();resolve();};
 decline.onclick=()=>{tg?.close();};d.addEventListener('cancel',e=>e.preventDefault(),{once:false});if(!d.open)d.showModal();
 });return noticePromise;
}

async function api(action='state',payload={}){
 if(!tg?.initData)throw Error('Откройте приложение через Telegram');
 await privacyAcknowledgement();
 const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({initData:tg.initData,notice_ack:noticeVersion,action,payload})});
 const d=await r.json();if(!r.ok||!d.success)throw Error(d.error||'Ошибка сервера');return d;
}
let mapGuilds=[],mapSync=null,mapError='',mapReading=null,mapLoadedAt=0;
const mapPages=new Set(['home','homeFortCatalog','forts','freeForts','conflicts','guilds','statistics','territories']);
const normalizeName=s=>{const n=String(s??'').normalize('NFKC').replace(/[\s.·]/g,'').toLowerCase();return n==='типтоп'?'tiptop':n;};
function matchedMapGuild(local){if(!local)return null;const matches=mapGuilds.filter(g=>normalizeName(g.name)===normalizeName(local.name));return matches.length===1?matches[0]:null;}
async function loadForts(){
 if(mapReading)return mapReading;
 mapReading=(async()=>{try{
 const d=await api('map_data');
 if(!Array.isArray(d.forts)||d.forts.length!==87||!Array.isArray(d.guilds))throw Error('Неполный каталог карты');
 forts=d.forts.map(f=>({...f,level:f.lvl,guild_id:f.owner_guild_id,guild_name:f.owner_guild_name}));mapGuilds=d.guilds;mapSync=d.sync;fortsLoaded=true;mapError='';mapLoadedAt=Date.now();
 }catch(e){mapError=e.message;throw e;}finally{if(state){renderForts();renderGuilds();if(activePage()==='territories'){renderFilters();renderTerritories();}}}})();
 try{return await mapReading;}finally{mapReading=null;}
}
function refreshMap(){if(state&&!document.hidden)loadForts().catch(()=>{});}

async function run(action='state',payload={}){
 while(busy){if(action==='state')return false;await busyDone;}
 const release=lockAction();
 try{
 const result=await api(action,payload);
 if(!Array.isArray(result.guilds)||!result.user)throw Error('Некорректный ответ профиля');
 state=result;render();if(isMetaStaging(activePage())&&state?.user?.server_role!=='owner')showPage('home');
 text('connection','');
 if(!fortsLoaded||mapPages.has(activePage()))try{await loadForts();}catch(e){text('connection','Профиль подключён. '+e.message);}
 return true;
 }catch(e){text('connection','Ошибка: '+e.message);if(action!=='state')alert(e.message);return false;}finally{release();}
}
function refreshState(){return run('state',{}).then(result=>{refreshHubPresence();return result;});}
function render(){const u=state.user,r=state.registration,g=state.guilds.find(a=>a.id===u.guild_id);el('metaStrategyButton').hidden=u.server_role!=='owner';const status=u.server_role==='owner'?'Разработчик':u.server_role==='admin'||u.role==='admin'?'Администратор':u.server_role==='moderator'?'Модератор':g&&g.active!==false?({leader:'Глава гильдии',representative:u.guild_position==='Генерал'?'Генерал':'Представитель',member:'Участник гильдии'}[u.guild_role]||'Гость'):'Гость';const roleLabel=el('hubUserStatus');roleLabel.textContent=status;roleLabel.dataset.status=u.server_role==='owner'?'developer':u.server_role==='admin'||u.role==='admin'?'admin':u.server_role==='moderator'?'moderator':g&&g.active!==false?u.guild_role:'guest';text('telegramName',u.telegram_name||'—');text('guildHeading',u.role==='admin'?'Сервер 1269':'Моя гильдия');const guildDisplay=el('myGuild');guildDisplay.toggleAttribute('data-no-translate',!!(g?.name||r?.guild_name)&&!(u.role==='admin'&&!g));text('myGuild',u.role==='admin'&&!g?'Управление сервером':g?.name||r?.guild_name||'Не зарегистрирована');document.body.dataset.role=u.role;text('myRole',u.role==='admin'?'Администратор':u.role==='representative'?'Представитель гильдии':r?.status==='pending'?'Ожидает подтверждения':'Гость');text('registrationStatus',r?.status==='pending'?'Заявка ожидает подтверждения':r?.status==='rejected'?'Заявка отклонена':u.role==='representative'?'Регистрация подтверждена':u.role==='admin'?'Администратор':'Вы не зарегистрированы');el('adminButton').hidden=u.role!=='admin';el('applicationButton').hidden=false;text('applicationButton',u.role==='admin'?'Панель администратора':canApply()?'Открыть карту':u.role==='representative'?'Гильдия неактивна':r?.status==='pending'?'Ожидает подтверждения':'Зарегистрироваться');el('privateChatButton').hidden=!(canApply()||u.role==='admin');el('chatSwitchPrivate').hidden=false;el('chatSwitchPrivate').textContent='☷';el('chatSwitchPrivate').setAttribute('aria-label','Представители гильдий');text('myFortsButton','Мои форты');text('myFortsTitle','Мои форты');const details=el('profileDetails');details.replaceChildren();if(r){line(details,'Игрок: '+r.nickname);line(details,'Гильдия: '+(g?.name||r.guild_name));line(details,'Лига: '+(g?.league||r.league));line(details,'Место за предыдущую неделю: '+(g?.rank??r.guild_rank));line(details,'Должность: '+r.guild_position);}renderGuilds();renderAdmin();el('hubReps').hidden=!(canApply()||isAdmin());syncChatRegistration();}
function mapStatus(parent){const p=document.createElement('p');p.className='map-status';const t=mapSync?.last_full_sync;p.textContent=mapError?'Не удалось обновить карту: '+mapError+(fortsLoaded?' · показаны последние полученные данные':''):fortsLoaded?'Данные карты · проверено '+new Date(mapLoadedAt).toLocaleTimeString('ru-RU')+(t?' · полная сверка '+dateLabel(t):''):'Загрузка карты…';parent.append(p);}
// V10.5.7 — guild league dropdowns; map rank is not a league.
function guildLeague(value){const s=normalizeName(value);if(/^(?:золотая(?:лига)?|золота(?:ліга)?|золото|gold(?:league)?)$/.test(s))return 'Золотая';if(/^(?:серебряная(?:лига)?|срібна(?:ліга)?|серебро|silver(?:league)?)$/.test(s))return 'Серебряная';if(/^(?:бронзовая(?:лига)?|бронзова(?:ліга)?|бронза|bronze(?:league)?)$/.test(s))return 'Бронзовая';if(/^(?:квалификационная(?:лига)?|кваліфікаційна(?:ліга)?|qualifying(?:league)?|qualification(?:league)?)$/.test(s))return 'Квалификационная';return 'unknown';}
function mapGuildLocal(g){const matches=state.guilds.filter(x=>normalizeName(x.name)===normalizeName(g.name));return matches.length===1?matches[0]:null;}
function guildRankValue(v){const n=Number(v);return v!=null&&v!==''&&Number.isFinite(n)&&n>0?n:Infinity;}
function selectGuilds(items,mode){const value=el(mode+'LeagueFilter').value;const rows=items.map(g=>{const local=mode==='guild'?mapGuildLocal(g):g;return {g,league:mode==='manage'&&!g.active?'archive':guildLeague(local?.league??g.league),rank:guildRankValue(mode==='guild'?local?.rank:g.rank)};});const order=['Золотая','Серебряная','Бронзовая','Квалификационная','unknown','archive'];const result=rows.filter(r=>value==='all'||r.league===value).sort((a,b)=>order.indexOf(a.league)-order.indexOf(b.league)||a.rank-b.rank||String(a.g.name).localeCompare(String(b.g.name),'ru'));text(mode+'LeagueCount',`Показано: ${result.length} из ${rows.length}`);return result.map(r=>r.g);}
function refreshGuildLeague(mode){if(mode==='guild'&&state)renderGuilds();if(mode==='manage'&&isAdmin()&&management)renderManagement();}

function renderGuilds(){const c=el('guildList');c.replaceChildren();mapStatus(c);if(!fortsLoaded){text('guildLeagueCount','');return;}const selected=selectGuilds(mapGuilds,'guild').filter(g=>normalizeName(g.name).includes(normalizeName(el('guildQuery')?.value||'')));if(!selected.length)line(c,'Гильдий выбранной лиги нет.');for(const g of selected){const box=card(c,g.name,true);box.dataset.mapGuildId=String(g.id);guildColor(box.querySelector('h3'),g.color);const local=state.guilds.filter(x=>normalizeName(x.name)===normalizeName(g.name));const own=forts.filter(f=>!f.contested&&String(f.guild_id)===String(g.id));const disputes=forts.filter(f=>f.contested&&f.claims.some(a=>String(a.guild_id)===String(g.id)));line(box,(local.length===1&&local[0].rank!=null?'Место за предыдущую неделю: '+local[0].rank+' · ':'')+'Занято: '+own.length+' · Спорных: '+disputes.length);const league=guildLeague(local.length===1?local[0].league??g.league:g.league);line(box,(league==='unknown'?'Лига не указана':league+' лига')+(local.length===1?' · представителей: '+local[0].representatives:''));const levels=Array.from({length:7},(_,i)=>({level:i+1,count:own.filter(f=>Number(f.level)===i+1).length})).filter(x=>x.count>0);if(levels.length){const breakdown=document.createElement('div');breakdown.className='guild-level-breakdown';const title=document.createElement('small');title.textContent='Форты по уровням';breakdown.append(title);const chips=document.createElement('div');chips.className='guild-level-chips';for(const x of levels){const chip=document.createElement('span');chip.textContent=(x.level===7?'Столица':x.level+' ур.')+' — '+x.count;chips.append(chip);}breakdown.append(chips);box.append(breakdown);}else line(box,'Занятых фортов нет.');const details=document.createElement('details'),summary=document.createElement('summary');summary.textContent='Территории гильдии';details.append(summary);if(!own.length)line(details,'Нет закреплённых фортов.');appendFortCoordinateRows(details,own);box.append(details);}}

function renderAdmin(){const c=el('adminApplications');c.replaceChildren();text('pendingCount',state.pending.length);text('approvedCount',state.representative_count);if(state.user.role!=='admin')return;if(!state.pending.length)line(c,'Новых заявок нет.');for(const r of state.pending){const card=document.createElement('div');card.className='info-card';line(card,r.nickname,true);line(card,r.guild_name,true);for(const v of [r.league+' лига','Место: '+r.guild_rank,r.guild_position])line(card,v);const actions=document.createElement('div');actions.className='admin-actions';for(const [action,label,cls] of [['approve','Одобрить','approve-button'],['reject','Отклонить','reject-button']]){const b=document.createElement('button');b.textContent=label;b.className=cls;b.onclick=async()=>{if(confirm(label+' заявку?'))await run(action,{id:r.id});};actions.append(b);}card.append(actions);c.append(card);}if(!el('mapSettings').classList.contains('active'))el('mapUrl').value=state.map_url||'';}
function openApplication(){if(!state)return alert('Сначала подключитесь к Telegram');if(canApply())return openMap();if(state.user.role==='admin')return showPage('admin');if(state.user.role==='representative')return alert('Гильдия неактивна');if(state.registration?.status==='pending')return showPage('profile');showPage('registration');}
function openMap(){showPage('ownMap');}
el('registrationForm').onsubmit=async e=>{e.preventDefault();const submit=e.target.querySelector('button[type=submit]');if(submit.disabled)return;submit.disabled=true;const payload={nickname:el('nickname').value.trim(),guild:el('guildName').value.trim(),league:el('league').value,rank:Number(el('guildRank').value),position:el('guildPosition').value,guild_id:el('joinGuildSelect').value||null};try{if(await run('register',payload))showPage('profile');}finally{submit.disabled=false;}};
el('mapForm').onsubmit=async e=>{e.preventDefault();const url=el('mapUrl').value.trim();try{if(new URL(url).protocol!=='https:')throw Error();}catch{return alert('Введите HTTPS-ссылку');}if(await run('map',{url}))showPage('admin');};

const statusNames={pending:'Ожидает решения',approved:'Одобрена',rejected:'Отклонена',cancelled:'Отменена'};
const coords=f=>`${f.x} : ${f.y}`;
function card(parent,title,raw=false){const c=document.createElement('div');c.className='info-card';const h=document.createElement('h3');h.textContent=title;if(raw)h.setAttribute('data-no-translate','');c.append(h);parent.append(c);return c;}
function button(parent,label,fn,cls=''){const b=document.createElement('button');b.type='button';b.textContent=label;b.className=cls;b.onclick=fn;parent.append(b);return b;}
function canCopyForts(){return isAdmin()||canApply();}
function appendFortCoordinateRows(parent,items){
 if(!items.length)return;
 if(canCopyForts())button(parent,'Копировать все координаты ('+items.length+')',()=>copyForts(items),'full-button');
 for(const f of items){const row=document.createElement('div');row.className='guild-coordinate-row';const label=document.createElement('span');label.textContent='Ур. '+f.level+' · '+coords(f)+(f.type_ru?' · '+f.type_ru:'');row.append(label);if(canCopyForts()){const b=button(row,'Копировать',()=>copyForts([f]),'fort-copy-one');b.setAttribute('aria-label','Копировать координаты '+coords(f));}parent.append(row);}
}
async function copyForts(items){if(!canCopyForts()||!items.length)return;const value=[...new Set(items.map(f=>String(f.x)+':'+String(f.y)))].join('\n');try{await navigator.clipboard.writeText(value);}catch{const t=document.createElement('textarea');t.value=value;t.style.position='fixed';t.style.opacity='0';document.body.append(t);t.select();const ok=document.execCommand('copy');t.remove();if(!ok)return prompt('Скопируйте координаты',value);}alert('Координаты скопированы');}
function fortList(id,items,empty){
 const c=el(id);c.replaceChildren();mapStatus(c);if(!fortsLoaded)return;if(!items.length)return line(c,empty);
 const sorted=[...items].sort((a,b)=>Number(a.level)-Number(b.level)||String(a.id).localeCompare(String(b.id),undefined,{numeric:true}));
 for(let level=1;level<=7;level++){
  const group=sorted.filter(f=>Number(f.level)===level);if(!group.length)continue;
  const section=document.createElement('section');section.className='fort-level-group';
  const heading=document.createElement('h3');heading.className='fort-level-heading';heading.textContent=`${level} уровень${level===7?' · Столица':''} · ${group.length} шт.`;section.append(heading);c.append(section);
  for(const f of group){const box=card(section,`Ур. ${f.level} · ${coords(f)}`);const heading=box.querySelector("h3");heading.classList.add("fort-coordinate-heading");if(canCopyForts()){const copy=button(heading,"Копировать",()=>copyForts([f]),"fort-copy-one");copy.setAttribute("aria-label",`Копировать координаты ${coords(f)}`);}line(box,f.type_ru||'Форт');if(f.bonus)line(box,f.bonus);const p=document.createElement('p');p.textContent=f.contested?'Спорный':f.guild_name||'Свободен';guildColor(p,f.owner_guild_color);box.append(p);if(f.contested)line(box,'Претенденты: '+(f.claims.map(a=>a.guild_name||'Гильдия '+a.guild_id).join(', ')||'—'));}
  if(canCopyForts())button(section,'Копировать координаты уровня',()=>copyForts(group),'full-button');
 }
 if(canCopyForts())button(c,'Копировать все координаты',()=>copyForts(sorted),'full-button');
}
function filterFortLevel(items,id){
 const value=el(id).value;
 const filtered=value==='all'?items:items.filter(f=>Number(f.level)===Number(value));
 text(id+'Count',fortsLoaded?`Показано: ${filtered.length} из ${items.length}`:'');
 return filtered;
}
function refreshFortLevelFilter(){if(state)renderForts();}
let homeCatalogMode='all';
function openHomeFortStats(mode){
 if(mode==='free')return showPage('freeForts');
 if(mode==='contested')return showPage('conflicts');
 homeCatalogMode=mode;
 text('homeFortCatalogTitle',mode==='occupied'?'Занятые форты':'Все форты');
 if(state)renderHomeFortCatalog();
 showPage('homeFortCatalog');
}
function renderHomeFortCatalog(){
 const items=homeCatalogMode==='occupied'?forts.filter(f=>!f.contested&&f.guild_id!=null):forts;
 fortList('homeFortCatalogList',filterFortLevel(items,'catalogFortLevel'),'Фортов выбранного уровня нет.');
}
function renderHomeMapStats(){
 const counts={all:forts.length,occupied:forts.filter(f=>!f.contested&&f.guild_id!=null).length,free:forts.filter(f=>!f.contested&&f.guild_id==null).length,contested:forts.filter(f=>f.contested).length};
 for(const [key,n] of Object.entries(counts)){
  text('homeCount_'+key,fortsLoaded?String(n):'—');
  if(key!=='all')el('homeBar_'+key).style.width=fortsLoaded&&counts.all?(100*n/counts.all)+'%':'0%';
 }
 const s=el('homeMapStatus');
 s.dataset.status=mapError?'error':fortsLoaded?'ok':'loading';
 s.textContent=mapError?(fortsLoaded?'Нет связи · последние данные':'Данные карты недоступны'):fortsLoaded?'Данные получены в '+new Date(mapLoadedAt).toLocaleTimeString('ru-RU'):'Загрузка данных карты…';
}
function renderForts(){
 renderHomeMapStats();
 if(activePage()==='homeFortCatalog')renderHomeFortCatalog();
 const local=state.guilds.find(g=>g.id===state.user.guild_id), matched=matchedMapGuild(local);
 const admin=state.user.role==='admin';
 const mine=matched?forts.filter(f=>!f.contested&&String(f.guild_id)===String(matched.id)):[];
 fortList('myFortList',filterFortLevel(mine,'myFortLevel'),mine.length?'Фортов выбранного уровня нет.':admin?'Каталог фортов пуст.':!local?'Сначала зарегистрируйте гильдию.':!matched?'Гильдия не сопоставлена с картой. Проверьте точное название.':'У вашей гильдии пока нет фортов.');
 fortList('freeFortsList',forts.filter(f=>!f.contested&&f.guild_id==null),'Свободных фортов нет.');
 fortList('conflictList',forts.filter(f=>f.contested),'Спорных фортов нет.');
 const stats=el('fortStats');stats.replaceChildren();mapStatus(stats);if(!fortsLoaded)return;
 const occupied=forts.filter(f=>!f.contested&&f.guild_id!=null).length, contested=forts.filter(f=>f.contested).length;
 const grid=document.createElement('div');grid.className='map-stat-grid';for(const [label,n] of [['Всего',forts.length],['Занято',occupied],['Свободно',forts.length-occupied-contested],['Спорных',contested]]){const b=card(grid,label);const strong=document.createElement('strong');strong.textContent=n;b.append(strong);}stats.append(grid);
 for(let n=1;n<=7;n++){const a=forts.filter(f=>f.level===n),b=card(stats,'Уровень '+n+' · '+a.length);line(b,'Занято: '+a.filter(f=>!f.contested&&f.guild_id!=null).length+' · Свободно: '+a.filter(f=>!f.contested&&f.guild_id==null).length+' · Спорных: '+a.filter(f=>f.contested).length);}
}
setInterval(()=>{if(mapPages.has(activePage()))refreshMap();},15000);

setInterval(()=>{if(!document.hidden&&!busy){refreshState();const page=document.querySelector('.page.active')?.id;if(['news','rules'].includes(page))loadPage(page);}},30000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!busy)refreshState();});

// V10 administration and communication
let management=null, editingGuild=null, editingFort=null, currentRules='', pageRequest=0;
const isAdmin=()=>state?.user.role==='admin';
const activePage=()=>document.querySelector('.page.active')?.id;
const dateLabel=v=>new Date(v).toLocaleString(document.documentElement.lang==='en'?'en-GB':document.documentElement.lang==='uk'?'uk-UA':'ru-RU');
function fillOptions(select, options, chosen){select.replaceChildren();for(const [value,label,raw] of options)select.add(raw?rawOption(label,value):new Option(label,value));if(options.some(([v])=>v===chosen))select.value=chosen;}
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
   if(id==='contentAdmin'){const c=await api('rules_list');if(ticket!==pageRequest||activePage()!==id)return;ruleTexts=c.rules;editRule();renderAdminNews();}
  }else if(id==='rules'){
   const d=await api('rules_list');if(ticket!==pageRequest||activePage()!==id)return;ruleTexts=d.rules;ruleImages=d.images || {};displayRules();
  }else if(id==='news'){
   const d=await api('server_content');if(ticket!==pageRequest||activePage()!==id)return;
   renderNews(d.news);if(id==='news'&&d.news?.length){const latest=[...d.news].sort((a,b)=>new Date(b.created_at)-new Date(a.created_at))[0];await api('news_read',{id:latest.id});updateSocial();}
  }else if(isChat(id)){
   await pollChat(id);
  }
 }catch(e){if(ticket===pageRequest&&activePage()===id)text('connection','Ошибка загрузки: '+e.message);}
}
async function manageAction(action,payload,question){
 if(!isAdmin())return false;if(question&&!confirm(question))return false;
 while(busy)await busyDone;
 if(!isAdmin())return false;
 const release=lockAction();let done=false;
 try{await api(action,payload);done=true;}
 catch(e){alert(e.message);return false;}
 finally{release();}
 if(done){await refreshState();const page=activePage();if(['manageGuilds','territories','archive','contentAdmin','chatPublic','chatReps'].includes(page))await loadPage(page);}
 return done;
}
function renderManagement(){
 const c=el('manageList');c.replaceChildren();const selected=selectGuilds(management.guilds,'manage');if(!selected.length)line(c,'Гильдий выбранной лиги нет.');
  for(const g of selected){const box=card(c,g.name+(g.active?'':' · Архив'),true);line(box,`${g.league} лига · место ${g.rank??'—'}`);line(box,'Общий лимит: '+(g.fort_limit??'Без ограничения'));line(box,'По уровням: '+(Object.entries(g.level_limits||{}).map(([k,v])=>`${k}: ${v}`).join(' · ')||'Не установлены'));const actions=document.createElement('div');actions.className='admin-actions';box.append(actions);button(actions,'Редактировать',()=>editGuild(g));button(actions,g.active?'В архив':'Восстановить',()=>manageAction(g.active?'guild_archive':'guild_restore',{guild_id:g.id},g.active?'Архивировать гильдию? Это изменит только локальную гильдию Alliance Hub; внешняя карта не изменится.':'Восстановить гильдию? Внешняя карта не изменится.'),g.active?'reject-button':'approve-button');
 const reps=management.representatives.filter(r=>r.guild_id===g.id);for(const r of reps){const block=document.createElement('div');block.className='member-line';line(block,`${r.nickname||r.telegram_name||'Игрок'} · ${r.guild_position||'Представитель'}`);button(block,'Снять права',()=>manageAction('representative_remove',{telegram_id:r.telegram_id},'Снять права представителя?'), 'reject-button');box.append(block);}}
}
function editGuild(g){editingGuild=g.id;el('editName').value=g.name;el('editLeague').value=guildLeague(g.league);el('editRank').value=g.rank??'';el('editColor').value=/^#[0-9a-f]{6}$/i.test(g.color||'')?g.color:'#b89a5d';el('editTotal').value=g.fort_limit??'';const c=el('limitRows');c.replaceChildren();for(let i=1;i<=6;i++){const l=document.createElement('label');l.textContent='Уровень '+i;const n=document.createElement('input');n.id='levelLimit'+i;n.type='number';n.min='0';n.step='1';n.max='2147483647';n.value=g.level_limits?.[i]??'';n.placeholder='Без ограничения';l.append(n);c.append(l);}showPage('editGuild');}
el('editForm').onsubmit=async e=>{e.preventDefault();const limits={};for(let i=1;i<=6;i++){const v=el('levelLimit'+i).value;if(v!=='')limits[i]=Number(v);}const ok=await manageAction('guild_edit',{guild_id:editingGuild,name:el('editName').value,league:el('editLeague').value,rank:Number(el('editRank').value),color:el('editColor').value,fort_limit:el('editTotal').value===''?null:Number(el('editTotal').value),level_limits:limits});if(ok)showPage('manageGuilds');};
function renderFilters(){const s=el('filterGuild');fillOptions(s,[['','Все'],['free','Свободные'],['contested','Спорные'],...mapGuilds.map(g=>[String(g.id),g.name,true])],s.value);}
function renderTerritories(){const level=el('filterLevel').value,owner=el('filterGuild').value;const items=forts.filter(f=>(!level||f.level===Number(level))&&(!owner||(owner==='free'?!f.contested&&f.guild_id==null:owner==='contested'?f.contested:!f.contested&&String(f.guild_id)===owner)));fortList('territoriesList',items,'Нет фортов по фильтру.');}
el('filterLevel').onchange=renderTerritories;el('filterGuild').onchange=renderTerritories;

const historyLabels={guild_edit:'Изменение гильдии',guild_archive:'Архивация гильдии',guild_restore:'Восстановление гильдии',representative_remove:'Снятие прав',fort_save:'Сохранение форта',fort_release:'Освобождение форта',fort_transfer:'Передача форта',fort_bulk_add:'Добавление фортов',news_publish:'Публикация новости',news_hide:'Скрытие новости',rules_save:'Изменение правил',chat_delete:'Удаление сообщения',application_submitted:'Заявка на форты',application_approved:'Одобрение заявки',application_rejected:'Отклонение заявки',application_cancelled:'Отмена заявки',registration_approve:'Подтверждение регистрации',registration_reject:'Отклонение регистрации'};
function renderHistory(){const c=el('archiveList');c.replaceChildren();for(const g of management.guilds.filter(g=>!g.active)){const box=card(c,'Архив: '+g.name);line(box,g.archived_at?dateLabel(g.archived_at):'');button(box,'Восстановить',()=>manageAction('guild_restore',{guild_id:g.id},'Восстановить локальную гильдию?'),'full-button');}if(!management.history.length)line(c,'История пуста.');for(const h of management.history){const box=card(c,historyLabels[h.action]||h.action);line(box,dateLabel(h.created_at));if(h.guild_name)line(box,h.guild_name,true);const d=document.createElement('details');const s=document.createElement('summary');s.textContent='Подробности';d.append(s);const v=h.details||{};const keys={name:'Название',league:'Лига',rank:'Место',nickname:'Игрок',telegram_id:'ID игрока',old_role:'Прежние права',new_role:'Новые права',role:'Права',x:'X',y:'Y',level:'Уровень',title:'Заголовок',count:'Количество',reason:'Причина',guild_name:'Гильдия',position:'Должность'};let shown=0;for(const [k,label] of Object.entries(keys)){if(v[k]!=null&&typeof v[k]!=='object'){line(d,label+': '+String(v[k]));shown++;}}if(!shown)line(d,'Дополнительных сведений для отображения нет.');box.append(d);}}
function renderNews(items){const c=el('newsList');c.replaceChildren();if(!items?.length)line(c,'Новых объявлений нет.');for(const n of items||[]){const box=card(c,n.title,true);line(box,'Alliance Hub · '+dateLabel(n.created_at));const p=document.createElement('p');p.className='preserve';p.textContent=n.content;box.append(p);if(n.image){const img=document.createElement('img');img.src=n.image;img.alt=n.title;img.setAttribute('data-no-translate','');img.style.maxWidth='100%';img.loading='lazy';box.append(img);}}}
function editNews(item) {
 const form=el('newsForm');
 form.reset();
 el('newsEditId').value=item?.id || '';
 el('newsTitle').value=item?.title || '';
 el('newsBody').value=item?.content || '';
 el('newsCancel').hidden=!item;
 el('newsSubmit').textContent=item?'Сохранить изменения':'Опубликовать';
 if(item) el('newsTitle').focus();
}
function renderAdminNews(){
 const list=el('adminNewsList');
 list.replaceChildren();
 for(const item of management.news){
  const box=card(list,item.title,true);
  line(box,(item.published?'Опубликована':'Скрыта')+' · '+dateLabel(item.created_at));
  button(box,'Редактировать',()=>editNews(item),'full-button');
  if(item.published)button(box,'Скрыть',()=>manageAction('news_hide',{id:item.id},'Скрыть новость?'),'full-button');
  button(box,'Удалить',async()=>{
   if(await manageAction('news_delete',{id:item.id},'Удалить эту новость?') && el('newsEditId').value===item.id)editNews(null);
  },'full-button reject-button');
 }
}
async function resizeNewsImage(file){
 if(!['image/jpeg','image/webp','image/png'].includes(file.type)||file.size>12*1024*1024)throw Error('Выберите PNG, JPEG или WebP до 12 МБ.');
 const url=URL.createObjectURL(file);
 try{
  const img=new Image();img.src=url;await img.decode();
  const canvas=document.createElement('canvas');
  for(const size of [960,720,480,320]){
   const scale=Math.min(1,size/Math.max(img.width,img.height));
   canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));
   const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
   const encoded=canvas.toDataURL('image/jpeg',0.75);if(encoded.length<=78000)return encoded;
  }
  throw Error('Изображение слишком большое.');
 }finally{URL.revokeObjectURL(url);}
}
el('newsCancel').onclick=()=>editNews(null);
el('newsForm').onsubmit=async event=>{
 event.preventDefault();
 const submit=el('newsSubmit');if(submit.disabled)return;submit.disabled=true;
 try{
  const id=el('newsEditId').value;
  const data={title:el('newsTitle').value,content:el('newsBody').value};
  const file=el('newsImage').files[0];
  if(file)data.image=await resizeNewsImage(file);
  else if(el('newsRemoveImage').checked)data.image='';
  if(id)data.id=id;
  if(await manageAction(id?'news_edit':'news_publish',data))editNews(null);
 }catch(error){alert(error.message)}finally{submit.disabled=false;}
};
let ruleTexts = {};
let ruleImages = {};
const fortSeasonAllocation=[
 {id:'gold',ru:'Золотая лига',en:'Gold league',shortRu:'Золото',shortEn:'Gold',color:'#e6c36b',levels:[5,5,5,5,4,3],capital:true},
 {id:'silver',ru:'Серебряная лига',en:'Silver league',shortRu:'Серебро',shortEn:'Silver',color:'#c4d2e5',levels:[11,11,5,2,0,0]},
 {id:'bronze',ru:'Бронзовая лига',en:'Bronze league',shortRu:'Бронза',shortEn:'Bronze',color:'#df9a61',levels:[22,6,0,0,0,0]}
];
function renderFortAllocation(lang){
 const root=el('fortAllocation');if(!root)return;
 const english=lang==='en',opened=new Map([...root.querySelectorAll('details')].map(d=>[d.dataset.section,d.open]));
 root.replaceChildren();
 const node=(parent,tag,txt,cls)=>{const e=document.createElement(tag);if(txt!=null)e.textContent=txt;if(cls)e.className=cls;parent.append(e);return e;};
 node(root,'h3',english?'Seasonal fort allocation':'Распределение фортов по сезонам');
 function section(id,title,color){
  const d=node(root,'details',null,'league-rule');d.dataset.section=id;d.open=opened.has(id)?opened.get(id):true;d.style.setProperty('--league-color',color);
  node(d,'summary',title);return node(d,'div',null,'allocation-body');
 }
 for(const g of fortSeasonAllocation){
  const total=g.levels.reduce((a,b)=>a+b,0), name=english?g.en:g.ru;
  const b=section(g.id,name+' · '+total+(g.capital?(english?' + Capital':' + Столица'):''),g.color);
  g.levels.forEach((n,i)=>{if(!n)return;const row=node(b,'div',null,'allocation-row');node(row,'span',english?'Level '+(i+1):(i+1)+' уровень');const track=node(row,'span',null,'allocation-track');node(track,'i',null,'allocation-fill').style.width=(n/Math.max(...g.levels)*100)+'%';node(row,'strong',String(n));});
  if(g.capital)node(b,'p',english?'Capital belongs to the Gold league':'Столица — за Золотом','capital-note');
 }
 const reserve=section('reserve',english?'Unallocated forts · 2':'Нераспределённые форты · 2','#82d8a2');
 [0,0,2].forEach((n,i)=>{if(!n)return;const row=node(reserve,'div',null,'allocation-row');node(row,'span',english?'Level '+(i+1):(i+1)+' уровень');const track=node(row,'span',null,'allocation-track');node(track,'i',null,'allocation-fill').style.width=(n/2*100)+'%';node(row,'strong',String(n));});
 node(reserve,'p',english?'League allocation pending approval.':'Распределение между лигами требует согласования.','allocation-note');
 const general=section('general',english?'Rules for all leagues':'Правила для всех лиг','#e6c27a');
 node(general,'p',english?'Do not capture more than one fort of the same level.':'Не захватываем больше одного форта одного номинала (уровня).');
 node(general,'p',english?'Exception: within the same league, a guild that captures a higher-level fort may yield a lower-level fort to another guild in its league.':'Исключение: в пределах лиги гильдия, захватившая форт более высокого уровня, может уступить форт более низкого уровня другой гильдии своей лиги.');
 node(root,'h3',english?'Season totals':'Итого за сезон');
 const totals=node(root,'div',null,'allocation-total');
 for(const g of fortSeasonAllocation){const b=node(totals,'div');b.style.setProperty('--league-color',g.color);node(b,'span',english?g.shortEn:g.shortRu);node(b,'strong',String(g.levels.reduce((a,b)=>a+b,0)));node(b,'span',g.capital?(english?'+ Capital':'+ Столица'):(english?'Forts':'Фортов'));}
 node(root,'p',english?'Map total: 86 forts + Capital = 87 territories. Allocated: 84 forts + Capital; unallocated: 2 level-3 forts.':'Всего на карте: 86 фортов + Столица = 87 территорий. Распределено: 84 форта + Столица; не распределено: 2 форта 3-го уровня.','allocation-note');
}

function displayRules() {
 const lang = el('ruleLanguage').value;
 const english = lang === 'en';
 const empty = english ? 'No rules published yet.' : 'Правила пока не опубликованы.';
 text('mineRulesHeading', english ? 'Mine attack rules' : 'Правила атаки на шахты');
 text('fortRulesHeading', english ? 'Fort attack rules' : 'Правила атаки на форты');
 text('mineRulesText', ruleTexts['mines_' + lang] || empty);
 renderFortAllocation(lang);
 text('rulesText', ruleTexts['forts_' + lang] || '');
 for(const [section,id] of [['mines','mineRulesText'],['forts','rulesText']]){
  const source=ruleImages[section+'_'+lang];if(!source)continue;
  const image=document.createElement('img');image.src=source;image.alt=english?'Rule illustration':'Изображение к правилам';image.style.cssText='display:block;max-width:100%;height:auto';el(id).append(image);
 }
}
function editRule() {
 el('ruleImage').value=''; el('ruleRemoveImage').checked=false;
 el('rulesEdit').value = ruleTexts[el('ruleField').value] || '';
}
el('ruleLanguage').onchange = displayRules;
renderFortAllocation(el('ruleLanguage').value);
el('ruleField').onchange = editRule;
el('rulesForm').onsubmit = async event => {
 event.preventDefault();
 const submit=event.submitter;if(submit?.disabled)return;if(submit)submit.disabled=true;
 try{
  const data={field:el('ruleField').value,text:el('rulesEdit').value};
  const file=el('ruleImage').files[0];
  if(file)data.image=await resizeNewsImage(file);
  else if(el('ruleRemoveImage').checked)data.image='';
  await manageAction('rule_update',data);
 }catch(error){alert(error.message)}finally{if(submit)submit.disabled=false;}
};
const isChat=id=>['chatPublic','chatDirect','chatGuild'].includes(id);
const chatSignatures=new Map(), replyTargets=new Map(), readMarks=new Map();let chatReading=false,chatSending=false,chatEpoch=0, directPeer=null,profileBack='chatHub';
function canSendChat(){
 const u=state?.user;if(!u||u.hub_blocked&&u.server_role!=='owner')return false;
 if(['owner','admin'].includes(u.server_role))return true;
 return !!u.guild_id&&['leader','representative','member'].includes(u.guild_role)&&state.guilds.some(g=>String(g.id)===String(u.guild_id)&&g.active!==false);
}
function syncChatRegistration(){
 const allowed=canSendChat();
 for(const id of ['chatPublic','chatReps','chatDirect','chatGuild']){
  const input=el(id+'Input'),form=input.form,note=el(id+'RegistrationNote');
  form.hidden=!allowed;input.disabled=!allowed;form.querySelector('button[type=submit]').disabled=!allowed||chatSending;
  if(note)note.hidden=allowed;
  if(!allowed&&replyTargets.has(id))setReply(id,null);
 }
}
const roomOf=id=>id==='chatPublic'?'public':id==='chatReps'?'representatives':id==='chatGuild'?'guild':'direct';
const chatPayload=(id,extra={})=>({room:roomOf(id),...(id==='chatDirect'?{player_id:directPeer}:{}),...extra});
function jumpChat(id){const c=el(id+'List');c.scrollTop=c.scrollHeight;el(id+'Bottom').hidden=true;markChat(id);}
function setReply(id,m){if(m&&!canSendChat())return;if(m)replyTargets.set(id,m.id);else replyTargets.delete(id);const c=el(id+'Reply');c.replaceChildren();c.hidden=!m;if(m){const p=document.createElement('p'),label=document.createElement('span'),raw=document.createElement('span');label.textContent='Ответ:';raw.setAttribute('data-no-translate','');raw.textContent=' '+m.author+' · '+m.body.slice(0,100);p.append(label,raw);c.append(p);button(c,'✕',()=>setReply(id,null));el(id+'Input').focus();}}
function guildColor(node,color){if(/^#[0-9a-f]{6}$/i.test(color||''))node.style.color=color;}
let visibleMessages=new Map();
function markChat(id){const list=visibleMessages.get(id),last=list?.at(-1);if(!last||document.hidden||activePage()!==id)return;const payload=chatPayload(id,{id:last.id}),key=id+':'+(payload.player_id||'');if(readMarks.get(key)===last.id)return;readMarks.set(key,last.id);api('chat_read',payload).then(updateSocial).catch(()=>readMarks.delete(key));}
function renderChat(id,items,force=false){
 if(!Array.isArray(items))throw Error('Нет списка сообщений');visibleMessages.set(id,items);
 const c=el(id+'List'),signature=JSON.stringify(items)+'|'+isAdmin()+'|'+canSendChat();
 if(chatSignatures.get(id)===signature){if(force)jumpChat(id);return;}
 const oldTop=c.scrollTop,nearBottom=c.scrollHeight-c.scrollTop-c.clientHeight<100,first=!chatSignatures.has(id);
 chatSignatures.set(id,signature);c.replaceChildren();let lastDay='';
 if(!items.length)line(c,'Пока нет сообщений. Начните общение!');
 for(const m of items){const dt=new Date(m.created_at),day=dt.toLocaleDateString('ru-RU');if(day!==lastDay){const sep=document.createElement('div');sep.className='chat-day';sep.textContent=day;c.append(sep);lastDay=day;}
 const row=document.createElement('div');row.className='bubble-row'+(m.mine?' own':'');const bubble=document.createElement('div');bubble.className='bubble';
 const author=button(bubble,m.author,()=>openPlayer(m.player_id),'bubble-author');const authorColors={admin:'#58ce78',moderator:'#c18af5',leader:'#65aaff',representative:'#efc16b'};author.style.color=Object.hasOwn(authorColors,m.author_style)?authorColors[m.author_style]:'#ffffff';const guild=document.createElement('div');guild.className='bubble-guild';guild.textContent=m.guild_name|| (m.role==='guest'?'Гость':'');guildColor(guild,m.guild_color);bubble.append(guild);
 if(m.reply_to){const quote=document.createElement('div');quote.className='chat-quote';if(m.reply_body)quote.setAttribute('data-no-translate','');quote.textContent=m.reply_body||'Сообщение недоступно';bubble.append(quote);}
 const content=document.createElement('div');content.className='bubble-content';content.setAttribute('data-no-translate','');content.textContent=m.body;bubble.append(content);
 const reactions=document.createElement('div');reactions.className='reaction-row';for(const r of m.reactions||[])button(reactions,r.emoji+' '+r.count,()=>reactChat(id,m.id,r.emoji),r.mine?'reacted':'');bubble.append(reactions);
 const foot=document.createElement('div');foot.className='bubble-foot';foot.textContent=dt.toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'});if(canSendChat())button(foot,'↩',()=>setReply(id,m));button(foot,'☺',()=>{picker.hidden=!picker.hidden;});const picker=document.createElement('div');picker.className='reaction-row';picker.hidden=true;for(const emoji of ['👍','❤️','😂','🔥','👏','😮'])button(picker,emoji,()=>reactChat(id,m.id,emoji));
 if(id!=='chatDirect'&&(m.mine||(id==='chatGuild'?canApply():isAdmin()||(id==='chatPublic'&&state.user.server_role==='moderator'))))button(foot,'⋯',async()=>{if(confirm('Удалить сообщение?')){try{await api('chat_delete',chatPayload(id,{id:m.id}));chatEpoch++;await pollChat(id);}catch(e){text(id+'Status',e.message);}}});addMessageTools(id,m,foot,content);bubble.append(foot,picker);row.append(bubble);c.append(row);}
 if(first||nearBottom||force)jumpChat(id);else{c.scrollTop=oldTop;el(id+'Bottom').hidden=false;}
}
async function reactChat(id,mid,emoji){try{const payload=chatPayload(id,{id:mid,emoji}),d=await api('chat_react',payload);if(activePage()===id&&(id!=='chatDirect'||payload.player_id===directPeer)){chatEpoch++;renderChat(id,d.messages);}}catch(e){text(id+'Status',e.message);}}
async function pollChat(id){if(!state||chatReading||chatSending||activePage()!==id||document.hidden)return;chatReading=true;const epoch=chatEpoch,payload=chatPayload(id);try{const d=await api('chat_list',payload);if(activePage()===id&&epoch===chatEpoch&&!chatSending&&(id!=='chatDirect'||payload.player_id===directPeer)){renderChat(id,d.messages);text(id+'Status','Последние 100 сообщений');if(id!=='chatDirect')refreshPin(id,epoch);}}catch(e){if(activePage()===id)text(id+'Status',e.message);}finally{chatReading=false;}}
async function sendChat(e,room,id){e.preventDefault();if(!state||chatSending)return;if(!canSendChat()){syncChatRegistration();return;}const input=el(id+'Input'),body=input.value.trim();if(!body)return;chatSending=true;chatEpoch++;const submit=e.target.querySelector('button[type=submit]');submit.disabled=true;const payload=chatPayload(id,{body,reply_to:replyTargets.get(id)||null});try{const d=await api('chat_send',payload);if(id!=='chatDirect'||payload.player_id===directPeer){if(input.value.trim()===body){input.value='';input.style.height='';}setReply(id,null);if(activePage()===id){renderChat(id,d.messages,true);text(id+'Status','Сообщение отправлено');}}}catch(err){text(id+'Status',err.message);}finally{chatSending=false;syncChatRegistration();}}
for(const id of ['chatPublic','chatReps','chatDirect','chatGuild']){const c=el(id+'List'),input=el(id+'Input');c.addEventListener('scroll',()=>{if(c.scrollHeight-c.scrollTop-c.clientHeight<100){el(id+'Bottom').hidden=true;markChat(id);}});input.addEventListener('input',()=>{input.style.height='auto';input.style.height=Math.min(100,input.scrollHeight)+'px';});input.addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();input.form.requestSubmit();}});}
setInterval(()=>{const id=activePage();if(isChat(id))pollChat(id);},5000);
async function updateSocial(){if(!state||document.hidden)return;try{const d=await api('social_state');updateRoomTabs(d);for(const [id,n] of [['publicUnread',d.public_unread],['repsUnread',d.representatives_unread],['newsUnread',d.news_unread],['guildUnread',d.guild_unread],['chatUnread',Number(d.public_unread)+Number(d.direct_unread)+Number(d.guild_unread||0)]]){text(id,n>0?(n>99?'99+':String(n)):'');el(id).className=n>0?'unread-badge':'';}}catch(e){console.warn('Social state unavailable',e.message);}}
setInterval(updateSocial,20000);
function openDirect(id,name){if(String(state?.user.telegram_id)===String(id))return;chatEpoch++;directPeer=String(id);el('chatDirectInput').value='';setReply('chatDirect',null);text('directTitle',name||'Личные сообщения');showPage('chatDirect');pollChat('chatDirect');}
let playerProfileTicket=0;
async function openPlayer(id){if(!id)return;const ticket=++playerProfileTicket;if(activePage()!=='playerProfile')profileBack=activePage()||'chatHub';showPage('playerProfile');const c=el('playerDetails');c.replaceChildren();line(c,'Загрузка…');try{const d=await api('player_profile',{player_id:id});if(activePage()!=='playerProfile'||ticket!==playerProfileTicket)return;const p=d.profile;c.replaceChildren();const box=card(c,p.nickname,true);line(box,p.guild_name||'Без гильдии',!!p.guild_name);line(box,[p.league,p.position].filter(Boolean).join(' · '));if(String(id)!==String(state.user.telegram_id))button(box,'Написать сообщение',()=>openDirect(id,p.nickname),'full-button');}catch(e){if(activePage()==='playerProfile'&&ticket===playerProfileTicket){c.replaceChildren();line(c,e.message);}}}
const chatDirectoryColors={admin:'#58ce78',moderator:'#c18af5',leader:'#65aaff',representative:'#efc16b'};
let representativeDirectory=[],directoryTicket=0,threadsTicket=0;
function chatPersonRow(parent,p,thread=false){
 const b=document.createElement('button');b.type='button';b.className='chat-person';
 const body=document.createElement('span');body.className='person-body';
 const name=document.createElement('span');name.className='person-name';name.textContent=p.nickname;name.style.color=chatDirectoryColors[p.author_style]||'#fff';body.append(name);
 const sub=document.createElement('span');sub.className='person-sub';sub.textContent=[p.guild_name,p.position].filter(Boolean).join(' · ');if(sub.textContent)body.append(sub);
 if(thread){const preview=document.createElement('span');preview.className='person-preview';preview.textContent=p.body||'';body.append(preview);}
 b.append(body);const side=document.createElement('span');side.className='person-side';
 if(thread&&p.created_at){const time=document.createElement('span');time.className='person-time';const d=new Date(p.created_at);time.textContent=d.toDateString()===new Date().toDateString()?d.toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'}):d.toLocaleDateString('ru-RU',{day:'2-digit',month:'2-digit'});side.append(time);}
 if(thread&&Number(p.unread)>0){const count=document.createElement('span');count.className='person-count';count.textContent=Number(p.unread)>99?'99+':String(p.unread);side.append(count);}
 else{const arrow=document.createElement('span');arrow.className='person-arrow';arrow.textContent='›';side.append(arrow);}
 b.append(side);b.onclick=()=>openDirect(p.player_id,p.nickname);parent.append(b);
}
function drawRepresentativeDirectory(){
 const c=el('representativeDirectory'),q=el('representativeQuery').value.trim().toLocaleLowerCase('ru');c.replaceChildren();
 const list=representativeDirectory.filter(p=>[p.nickname,p.guild_name,p.position].join(' ').toLocaleLowerCase('ru').includes(q));
 if(!list.length){const p=document.createElement('p');p.className='chat-empty';p.textContent=q?'Представители не найдены.':'Пока нет зарегистрированных представителей.';c.append(p);return;}
 let guild=null;for(const p of list){if(guild!==p.guild_name){guild=p.guild_name;const h=document.createElement('h3');h.className='chat-directory-group';h.textContent=guild;c.append(h);}chatPersonRow(c,p);}
}
async function loadRepresentativeDirectory(){
 if(!state)return;const ticket=++directoryTicket,c=el('representativeDirectory');c.replaceChildren();line(c,'Загрузка…');
 try{const d=await api('player_search',{directory:'representatives'});if(ticket!==directoryTicket||activePage()!=='chatReps')return;representativeDirectory=Array.isArray(d.players)?d.players:[];drawRepresentativeDirectory();}
 catch(e){if(ticket===directoryTicket&&activePage()==='chatReps'){c.replaceChildren();line(c,e.message);}}
}
el('representativeQuery').addEventListener('input',drawRepresentativeDirectory);
async function loadThreads(){
 if(!state)return;const ticket=++threadsTicket,c=el('threads');updateSocial();
 try{const d=await api('dm_threads');if(ticket!==threadsTicket||activePage()!=='chatHub')return;c.replaceChildren();if(!d.threads.length){const p=document.createElement('p');p.className='chat-empty';p.textContent='Пока нет переписок. Диалоги появятся после первого сообщения.';c.append(p);}for(const t of d.threads)chatPersonRow(c,t,true);}
 catch(e){if(ticket===threadsTicket&&activePage()==='chatHub'){c.replaceChildren();line(c,e.message);}}
}
setInterval(()=>{if(activePage()==='chatHub'&&!document.hidden)loadThreads();},15000);
el('playerSearch').onsubmit=async e=>{e.preventDefault();const c=el('playerResults');c.replaceChildren();try{const d=await api('player_search',{query:el('playerQuery').value.trim()});if(!d.players.length)line(c,'Игроки не найдены');for(const p of d.players){const box=card(c,p.nickname,true);line(box,p.guild_name||'Без гильдии',!!p.guild_name);button(box,'Профиль',()=>openPlayer(p.player_id));button(box,'Написать',()=>openDirect(p.player_id,p.nickname));}}catch(err){line(c,err.message);}};
let ads=[],editingAd=null,boardTicket=0;
async function loadBoard(){if(!state)return;const ticket=++boardTicket;try{const d=await api('board_list');if(activePage()!=='board'||ticket!==boardTicket)return;ads=d.ads;renderBoard();}catch(e){if(activePage()==='board'&&ticket===boardTicket){el('boardList').replaceChildren();line(el('boardList'),e.message);}}}
function renderBoard(){const c=el('boardList');c.replaceChildren();const k=el('boardKind').value,l=el('boardLeague').value;const filtered=ads.filter(a=>(!k||a.kind===k)&&(!l||a.league===l));if(!filtered.length)line(c,'Нет объявлений по выбранным фильтрам.');for(const a of filtered){const box=card(c,a.title,true);line(box,(a.kind==='recruit'?'Набор в гильдию':'Ищу гильдию')+' · '+a.league);const g=document.createElement('p');g.setAttribute('data-no-translate','');g.textContent=a.author+(a.guild_name?' · '+a.guild_name:'');guildColor(g,a.guild_color);box.append(g);const body=document.createElement('p');body.className='preserve';body.textContent=a.body;box.append(body);if(a.slots)line(box,'Свободных мест: '+a.slots);line(box,a.closed?'Закрыто':new Date(a.expires_at)<=new Date()?'Срок истёк':'До '+dateLabel(a.expires_at));const actions=document.createElement('div');actions.className='admin-actions';box.append(actions);if(!a.mine)button(actions,'Написать',()=>openDirect(a.player_id,a.author));if(a.mine){button(actions,'Изменить',()=>editAd(a));button(actions,'Продлить',()=>boardAction('board_renew',a.id));}if(a.mine||isAdmin()){if(!a.closed)button(actions,'Закрыть',()=>boardAction('board_close',a.id));button(actions,'Удалить',()=>boardAction('board_delete',a.id),'reject-button');}}}
el('boardKind').onchange=renderBoard;el('boardLeague').onchange=renderBoard;
function adjustAd(){const recruit=el('adKind').value==='recruit';el('adSlotsLabel').hidden=!recruit;el('adSlots').required=recruit;el('adLeague').disabled=recruit;}
el('adKind').onchange=adjustAd;
function editAd(a){if(!state)return;editingAd=a?.id||null;el('adKind').querySelector('[value=recruit]').disabled=!canApply();el('adKind').value=a?.kind||'looking';el('adLeague').value=a?.league||'Любая';el('adSlots').value=a?.slots||1;el('adTitle').value=a?.title||'';el('adBody').value=a?.body||'';adjustAd();showPage('boardEdit');}
async function boardAction(action,id){if(!confirm(action==='board_delete'?'Удалить объявление?':action==='board_close'?'Закрыть объявление?':'Продлить объявление на 7 дней?'))return;try{await api(action,{id});await loadBoard();}catch(e){alert(e.message);}}
el('boardForm').onsubmit=async e=>{e.preventDefault();const b=e.target.querySelector('[type=submit]');if(b.disabled)return;b.disabled=true;try{await api('board_save',{id:editingAd,kind:el('adKind').value,league:el('adLeague').value,title:el('adTitle').value,body:el('adBody').value,slots:el('adKind').value==='recruit'?Number(el('adSlots').value):null});showPage('board');}catch(err){alert(err.message);}finally{b.disabled=false;}};
function resizeChat(){const v=window.visualViewport;document.documentElement.style.setProperty('--chat-height',Math.floor(v?.height||window.innerHeight)+'px');}
window.visualViewport?.addEventListener('resize',resizeChat);window.addEventListener('resize',resizeChat);resizeChat();


function updateNav(id){const tab=['chatHub','chatPublic','chatReps','chatDirect'].includes(id)?'chatHub':id==='settings'?'settings':['profile','playerProfile','registration'].includes(id)?'profile':'home';document.querySelectorAll('nav [data-tab]').forEach(b=>{const on=b.dataset.tab===tab;b.classList.toggle('selected',on);if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});}

let hubPresenceBusy=false;
async function refreshHubPresence(){if(!state||document.hidden||hubPresenceBusy)return;hubPresenceBusy=true;try{const d=await api('social_state',{presence:true});if(Number.isFinite(Number(d.online))&&d.online!=null)text('hubOnline','● Онлайн: '+d.online);if(Number.isSafeInteger(d.public_openings_today)&&d.public_openings_today>=0)text('hubHomeVisits',String(d.public_openings_today));}catch(e){text('hubOnline','● Онлайн: —');}finally{hubPresenceBusy=false;}}
setInterval(refreshHubPresence,15000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshHubPresence();});
