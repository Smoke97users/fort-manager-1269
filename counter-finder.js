/* Alliance Hub — private-in-app developer preview, Hero Wars: Alliance mobile.
   Factual counter rules curated from the official combinations guide and selected community examples.
   This is a heuristic, not a simulator or measured win-rate model. No network calls. */
(function(){
'use strict';
const pageId='metaCounters', buttonId='metaCountersButton';
const owner=()=>state?.user?.server_role==='owner';
const rows=[
'astaroth|Астарот|Astaroth|Астарот|T','aurora|Аврора|Aurora|Аврора|T','chabba|Чабба|Chabba|Чабба|T','cleaver|Тесак|Cleaver|Тесак|T','corvus|Корвус|Corvus|Корвус|T','galahad|Галахад|Galahad|Галахад|T','julius|Юлиус|Julius|Юліус|T','luther|Лютер|Luther|Лютер|T','rufus|Руфус|Rufus|Руфус|T','ziri|Зири|Ziri|Зірі|T','leonel|Леонель|Leonel|Леонель|T','electra|Электра фон Грейв|Electra von Grave|Електра фон Грейв|T','mushy|Муши и Шрум|Mushy and Shroom|Муші та Шрум|T',
'aidan|Эйден|Aidan|Ейден|H','alvanor|Альванор|Alvanor|Альванор|H','celeste|Селеста|Celeste|Селеста|H','dorian|Дориан|Dorian|Доріан|H','guus|Гус|Guus|Гус|H','markus|Маркус|Markus|Маркус|H','martha|Марта|Martha|Марта|H','maya|Майя|Maya|Майя|H','thea|Тея|Thea|Тея|H',
'amira|Амира|Amira|Аміра|D','artemis|Артемис|Artemis|Артеміс|D','astrid|Астрид и Лукас|Astrid and Lucas|Астрід і Лукас|D','byrna|Бирна|Byrna|Бірна|D','cascade|Каскад|Cascade|Каскад|D','cornelius|Корнелиус|Cornelius|Корнеліус|D','dante|Данте|Dante|Данте|D','daredevil|Сорвиголова|Daredevil|Шибайголова|D','darkstar|Темная Звезда|Dark Star|Темна Зірка|D','elmir|Элмир|Elmir|Елмір|D','eva|Ева|Eva|Єва|D','folio|Фолиант|Folio|Фоліант|D','fox|Лиса|Fox|Лисиця|D','ginger|Джинджер|Ginger|Джинджер|D','heidi|Хайди|Heidi|Хайді|D','helios|Гелиос|Helios|Геліос|D','iris|Айрис|Iris|Айріс|D','ishmael|Исмаил|Ishmael|Ісмаїл|D','jhu|Джу|Jhu|Джу|D','kai|Кай|Kai|Кай|D',"karkh|Кар'х|K'arkh|Кар'х|D",'kayla|Кейла|Kayla|Кейла|D','keira|Кира|Keira|Кіра|D','kendle|Кендл|Kendle|Кендл|D','krista|Криста|Krista|Кріста|D','lara|Лара Крофт|Lara Croft|Лара Крофт|D','lars|Ларс|Lars|Ларс|D','lilith|Лилит|Lilith|Ліліт|D','miu|Миу|Miu|Міу|D','mojo|Моджо|Mojo|Моджо|D','orion|Орион|Orion|Оріон|D','peppy|Пеппи|Peppy|Пеппі|D','qingmao|Цин Мао|Qing Mao|Цін Мао|D','satori|Сатори|Satori|Саторі|D','turtles|Черепашки-ниндзя|Ninja Turtles|Черепашки-ніндзя|D',"xesha|Ксеша|Xe'Sha|Ксеша|D",'yasmine|Ясмин|Yasmine|Ясмін|D',
'andvari|Андвари|Andvari|Андварі|S','arachne|Арахна|Arachne|Арахна|S','crow|Кроу|Crow|Кроу|S','drayne|Дрейн|Drayne|Дрейн|S','faceless|Безликий|Faceless|Безликий|S','fafnir|Фафнир|Fafnir|Фафнір|S','isaac|Айзек|Isaac|Айзек|S','jet|Джет|Jet|Джет|S','jorgen|Йорген|Jorgen|Йорген|S','judge|Судья|Judge|Суддя|S','lian|Лиэн|Lian|Ліен|S','morrigan|Морриган|Morrigan|Морріган|S','nebula|Небула|Nebula|Небула|S','octavia|Октавия|Octavia|Октавія|S','oya|Ойя|Oya|Ойя|S','peech|Пич|Peech|Піч|S','phobos|Фобос|Phobos|Фобос|S','polaris|Полярис|Polaris|Поляріс|S','sebastian|Себастьян|Sebastian|Себастьян|S','soleil|Солей|Soleil|Солей|S','somna|Сомна|Somna|Сомна|S','tempus|Темпус|Tempus|Темпус|S','tristan|Тристан|Tristan|Трістан|S','agama|Агама|Agama|Агама|'
];
// Curated pairs; 2 = official documented example, 1 = community hypothesis.
const official={
 maya:'rufus celeste',judge:'rufus',helios:'rufus',orion:'rufus satori',ishmael:'celeste',thea:'celeste',astaroth:'celeste morrigan',dorian:'celeste',jorgen:'satori sebastian',karkh:'satori andvari',faceless:'andvari',kai:'andvari',lars:'andvari',keira:'corvus',ginger:'corvus',jet:'helios',yasmine:'helios'
};
const community={
 aidan:'morrigan celeste phobos',alvanor:'iris phobos',amira:'cornelius phobos xesha',andvari:'heidi satori',arachne:'sebastian nebula',artemis:'helios ziri',aurora:'rufus corvus',byrna:'cornelius lian satori',cascade:'corvus iris',cleaver:'andvari dorian',corvus:'karkh qingmao',dante:'heidi phobos',daredevil:'helios corvus',dorian:'jorgen',electra:'iris julius',fafnir:'heidi oya',folio:'satori yasmine',guus:'celeste jorgen',heidi:'phobos lian',iris:'rufus phobos julius',isaac:'heidi soleil',jhu:'celeste martha',judge:'sebastian heidi',julius:'heidi oya jorgen',kayla:'morrigan corvus',kendle:'phobos jorgen',krista:'rufus andvari',leonel:'corvus phobos lian',lian:'nebula sebastian',martha:'celeste kayla',morrigan:'cornelius phobos',nebula:'heidi dante',octavia:'satori tempus',orion:'isaac cornelius',oya:'corvus iris',peech:'satori sebastian',phobos:'rufus jorgen',polaris:'satori soleil',rufus:'morrigan',satori:'rufus phobos',sebastian:'jorgen helios',soleil:'celeste iris',somna:'iris soleil',tempus:'iris cornelius',tristan:'satori jorgen',turtles:'heidi helios',xesha:'rufus phobos',yasmine:'corvus'
};
const synergy=['krista lars','karkh faceless','ishmael sebastian','cleaver peppy','kayla aidan'].map(x=>x.split(' '));
const heroes=Object.fromEntries(rows.map(row=>{const [id,ru,en,uk,role]=row.split('|');return [id,{id,ru,en,uk,role}];}));
const ids=Object.keys(heroes), rules={};
for(const [weight,source] of [[1,community],[2,official]])for(const [target,list] of Object.entries(source)){
 if(!heroes[target])continue;
 for(const id of list.split(' '))if(heroes[id]){rules[target]??={};rules[target][id]=Math.max(rules[target][id]||0,weight);}
}
const baseline={T:['corvus','julius','aurora','astaroth','rufus','leonel','cleaver'],D:['iris','heidi','satori','dante','byrna','yasmine','folio','kayla','xesha'],S:['nebula','jorgen','sebastian','polaris','phobos','morrigan','andvari','isaac','faceless','fafnir'],H:['aidan','celeste','dorian','martha','guus','thea']};
const translations={
ru:{title:'Контрсоставы',enemy:'Состав противника',choose:'Выберите героев противника (от 1 до 5)',slot:'Герой',none:'Выбрать героя',exclude:'Исключить непрокачанных героев',excludePick:'Выбрать исключаемого героя',add:'Исключить',find:'Найти контрсоставы',reset:'Сбросить',back:'← Назад',note:'Подбор по механикам и отдельным контргероям. Не симуляция боя; мощь, прокачка и вероятность победы не рассчитываются.',empty:'Сначала выберите хотя бы одного противника.',noData:'Для выбранных героев пока нет известных контрпиков в базе.',missing:'Пока нет данных по:',noTeam:'Не удалось собрать сбалансированную пятёрку из доступных героев.',best:'Лучшие контрпики',teams:'Составы для проверки',coverage:'Покрытие',vs:'против',of:'из',official:'Официальные механики',community:'Данные сообщества',sources:'Основания подбора',heuristic:'Оценка по контрпикам, не процент побед.',against:'Контрит по данным базы:',remove:'Убрать из исключений',open:'Контрсоставы',recommend:'Рекомендуемый состав',noExclude:'Нет исключений',unknown:'Не учитываются в подборе:',sourceOfficial:'Официальная справка Hero Wars: Alliance',sourceCommunity:'Публичный справочник контргероев (мобильная версия)'},
en:{title:'Counter teams',enemy:'Enemy team',choose:'Choose 1–5 enemy heroes',slot:'Hero',none:'Choose a hero',exclude:'Exclude unavailable heroes',excludePick:'Choose a hero to exclude',add:'Exclude',find:'Find counter teams',reset:'Reset',back:'← Back',note:'Based on documented hero interactions and individual counters. Not a battle simulation; power, upgrades and win chance are not calculated.',empty:'Choose at least one enemy first.',noData:'No known counter picks for these heroes yet.',missing:'No data yet for:',noTeam:'Could not build a balanced five-hero team from available heroes.',best:'Top counter picks',teams:'Teams to try',coverage:'Coverage',vs:'against',of:'of',official:'Official mechanics',community:'Community data',sources:'Selection evidence',heuristic:'Counter coverage, not a win rate.',against:'Counters in the database:',remove:'Remove exclusion',open:'Counter teams',recommend:'Suggested team',noExclude:'No exclusions',unknown:'Not covered:',sourceOfficial:'Official Hero Wars: Alliance guide',sourceCommunity:'Public mobile counter guide'},
uk:{title:'Контрсклади',enemy:'Склад противника',choose:'Виберіть від 1 до 5 героїв противника',slot:'Герой',none:'Вибрати героя',exclude:'Виключити непрокачаних героїв',excludePick:'Вибрати героя для виключення',add:'Виключити',find:'Знайти контрсклади',reset:'Скинути',back:'← Назад',note:'Підбір за механіками та окремими контргероями. Це не симуляція бою; сила, прокачування й імовірність перемоги не розраховуються.',empty:'Спочатку виберіть хоча б одного противника.',noData:'Для цих героїв поки немає відомих контрпіків.',missing:'Поки немає даних про:',noTeam:'Не вдалося зібрати збалансовану п’ятірку з доступних героїв.',best:'Найкращі контрпіки',teams:'Склади для перевірки',coverage:'Покриття',vs:'проти',of:'з',official:'Офіційні механіки',community:'Дані спільноти',sources:'Підстави підбору',heuristic:'Оцінка за контрпіками, не відсоток перемог.',against:'Контрпік за даними бази:',remove:'Прибрати виключення',open:'Контрсклади',recommend:'Рекомендований склад',noExclude:'Немає виключень',unknown:'Не враховано:',sourceOfficial:'Офіційний довідник Hero Wars: Alliance',sourceCommunity:'Публічний довідник контргероїв (мобільна версія)'}
};
const lang=()=>['ru','en','uk'].includes(document.documentElement.lang)?document.documentElement.lang:'ru';
const tr=k=>translations[lang()][k]||translations.ru[k]||k;
const name=id=>heroes[id]?.[lang()]||id;
let page=null,button=null,slots=[],excluded=new Set(),excludeSelect=null,result=null,resultBox=null,status=null,excludeBox=null;
const el=(tag,cls,value)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(value!=null)a.textContent=value;return a;};
const label=(tag,cls,key)=>{const a=el(tag,cls,tr(key));a.dataset.cfText=key;return a;};
const btn=(key,fn,cls='full-button')=>{const b=label('button',cls,key);b.type='button';b.addEventListener('click',fn);return b;};
const selected=()=>slots.map(s=>s.value).filter(Boolean);
const sorted=()=>ids.slice().sort((a,b)=>name(a).localeCompare(name(b),lang()));
function refreshSelects(){
 const order=sorted();
 for(const s of slots){const current=s.value,others=new Set(slots.filter(x=>x!==s).map(x=>x.value));s.replaceChildren(new Option(tr('none'),''));
  for(const id of order){const o=new Option(name(id),id);o.disabled=others.has(id);s.add(o);}s.value=current;
 }
 const current=excludeSelect.value;excludeSelect.replaceChildren(new Option(tr('excludePick'),''));
 for(const id of order){const o=new Option(name(id),id);o.disabled=excluded.has(id);excludeSelect.add(o);}excludeSelect.value=excluded.has(current)?'':current;
}
function updateExcluded(){
 excludeBox.replaceChildren();
 if(!excluded.size){excludeBox.append(label('small','hint','noExclude'));return;}
 for(const id of [...excluded].sort((a,b)=>name(a).localeCompare(name(b),lang()))){
  const b=el('button','cf-chip',name(id)+' ×');b.type='button';b.setAttribute('aria-label',tr('remove')+': '+name(id));
  b.addEventListener('click',()=>{if(!owner())return;excluded.delete(id);refreshSelects();updateExcluded();invalidate();});excludeBox.append(b);
 }
}
function invalidate(){result=null;status.textContent='';resultBox.replaceChildren();}
function scoreHero(id,enemies){
 const hits=enemies.map(e=>({e,w:rules[e]?.[id]||0})).filter(x=>x.w);
 return {id,hits,count:hits.length,official:hits.filter(x=>x.w===2).length};
}
function calculate(enemies,excludedSet){
 const available=ids.filter(id=>!excludedSet.has(id)&&heroes[id].role);
 const hStats=Object.fromEntries(available.map(id=>[id,scoreHero(id,enemies)]));
 const byHero=(a,b)=>hStats[b].count-hStats[a].count||hStats[b].official-hStats[a].official||a.localeCompare(b);
 const picks=available.filter(id=>hStats[id].count).sort(byHero);
 const missing=enemies.filter(e=>!picks.some(id=>rules[e]?.[id]));
 if(!picks.length)return {enemies,picks,missing,teams:[],hStats};
 const pool=(role,cap)=>[...new Set([...picks.filter(id=>heroes[id].role===role),...(baseline[role]||[]).filter(id=>available.includes(id)),...available.filter(id=>heroes[id].role===role)])].slice(0,cap);
 const tanks=pool('T',7),damage=pool('D',9),support=pool('S',9),heals=pool('H',7);
 const flex=[...new Set([...picks.filter(id=>heroes[id].role!=='T'),...damage,...support,...heals])].slice(0,16);
 const all=[],seen=new Set();
 const evaluate=team=>{
  const hits=enemies.map(e=>({e,w:Math.max(...team.map(id=>rules[e]?.[id]||0))})).filter(x=>x.w);
  if(!hits.length)return null;
  let pairs=0;for(const p of synergy)if(p.every(id=>team.includes(id)))pairs++;
  const known=hits.filter(x=>x.w===2).length;
  const interactions=team.reduce((sum,id)=>sum+hStats[id].count,0);
  return {team,hits,score:hits.length*100+known*12+pairs*5+Math.min(interactions,8)};
 };
 for(const t of tanks)for(const d of damage)for(const h of heals)for(const s of support)for(const f of flex){
  if(f===d||f===h||f===s)continue;
  const team=[t,d,h,s,f];const key=team.slice().sort().join(',');if(seen.has(key))continue;seen.add(key);
  const x=evaluate(team);if(x)all.push(x);
 }
 all.sort((a,b)=>b.score-a.score);
 const teams=[];for(const x of all){
  if(teams.length===4)break;
  if(teams.every(y=>x.team.filter(id=>y.team.includes(id)).length<=3))teams.push(x);
 }
 if(!teams.length&&all.length)teams.push(all[0]);
 return {enemies,picks,missing,teams,hStats};
}
function heroChips(list){
 const div=el('div','meta-team-heroes cf-heroes');for(const id of list)div.append(el('span','',name(id)));return div;
}
function section(key){const box=el('section','info-card cf-card');box.append(label('h3','',key));return box;}
function renderResults(){
 if(!owner()||!page)return;
 resultBox.replaceChildren();if(!result){return;}
 const data=result;
 if(!data.picks.length){status.textContent=tr('noData');return;}
 status.textContent='';
 if(data.missing.length){const p=el('p','hint',tr('missing')+' '+data.missing.map(name).join(', '));resultBox.append(p);}
 const counterCard=section('best');
 for(const id of data.picks.slice(0,10)){
  const item=el('div','cf-result-row');const stat=data.hStats[id];
  const head=el('div','cf-result-head');head.append(el('strong','',name(id)),el('small','cf-coverage',stat.count+' / '+data.enemies.length));item.append(head);
  item.append(el('small','hint',stat.hits.map(x=>name(x.e)+' ('+tr(x.w===2?'official':'community')+')').join(' · ')));
  counterCard.append(item);
 }
 resultBox.append(counterCard);
 const teamCard=section('teams');teamCard.append(label('p','hint','heuristic'));
 if(!data.teams.length)teamCard.append(label('p','hint','noTeam'));
 for(const [i,t] of data.teams.entries()){
  const wrap=el('div','cf-result-row');const header=el('div','cf-result-head');
  header.append(el('strong','',tr('recommend')+' '+(i+1)),el('small','cf-coverage',tr('coverage')+' '+t.hits.length+'/'+data.enemies.length));
  wrap.append(header,heroChips(t.team),el('small','hint',tr('against')+' '+t.hits.map(x=>name(x.e)).join(', ')));teamCard.append(wrap);
 }
 resultBox.append(teamCard);
}
function localize(){
 if(!page)return;
 button.textContent=tr('open');
 for(const e of page.querySelectorAll('[data-cf-text]'))e.textContent=tr(e.dataset.cfText);
 for(const [i,s] of slots.entries()){s.setAttribute('aria-label',tr('slot')+' '+(i+1));}
 excludeSelect.setAttribute('aria-label',tr('excludePick'));refreshSelects();updateExcluded();renderResults();
}
function mount(){
 if(page||!owner())return;
 const menu=document.querySelector('#meta .meta-tools');const home=document.getElementById('meta');if(!menu||!home)return;
 button=btn('open',()=>{if(owner())showPage(pageId);},'full-button meta-tool');button.id=buttonId;button.dataset.art='stats';button.setAttribute('data-no-translate','');menu.append(button);
 page=el('section','page');page.id=pageId;page.setAttribute('data-no-translate','');
 const style=el('style');style.textContent='#metaCounters .cf-card{margin:0 0 12px;padding:13px;overflow:hidden}#metaCounters h3{margin:0 0 12px;color:#e3c682}#metaCounters .cf-slot-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}#metaCounters .cf-slot-grid label{min-width:0;margin:0}#metaCounters .cf-slot-grid label:last-child{grid-column:1/-1}#metaCounters select{width:100%;min-width:0;text-overflow:ellipsis;margin:5px 0 0}#metaCounters .cf-exclude-row{display:flex;gap:8px;align-items:end}#metaCounters .cf-exclude-row select{flex:1;min-width:0}#metaCounters .cf-exclude-row button{width:auto;margin:0;min-height:44px;padding:8px 12px}#metaCounters .cf-excludes{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}#metaCounters .cf-chip{border:1px solid #536a7d;border-radius:10px;padding:6px 10px;background:#112230;color:#dce7ed;font:inherit;width:auto}#metaCounters .cf-result-row{padding:10px 0;border-top:1px solid #405669}#metaCounters .cf-result-head{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px}#metaCounters .cf-coverage{color:#e3c682;white-space:nowrap;font-weight:600}#metaCounters .cf-heroes{margin:8px 0;display:flex;flex-wrap:wrap;gap:5px}#metaCounters .cf-status:empty{display:none}#metaCounters .cf-actions{display:grid;grid-template-columns:1fr;gap:3px}#metaCounters .cf-actions button{margin:0}#metaCounters .cf-source a{display:block;color:#a8c9e6;margin:8px 0}';
 page.append(style);
 const title=label('h2','section-title','title');title.dataset.art='stats';page.append(title);
 const card=section('enemy');card.append(label('p','hint','choose'));const grid=el('div','cf-slot-grid');slots=[];
 for(let i=0;i<5;i++){const wrap=el('label');const span=el('span','',String(i+1));const s=el('select');s.id='cfEnemy'+i;s.setAttribute('aria-label',tr('slot')+' '+(i+1));s.addEventListener('change',()=>{if(!owner())return;refreshSelects();invalidate();});wrap.append(span,s);grid.append(wrap);slots.push(s);}
 card.append(grid);page.append(card);
 const exc=section('exclude'),row=el('div','cf-exclude-row');excludeSelect=el('select');excludeSelect.setAttribute('aria-label',tr('excludePick'));
 row.append(excludeSelect,btn('add',()=>{if(!owner()||!heroes[excludeSelect.value])return;excluded.add(excludeSelect.value);refreshSelects();updateExcluded();invalidate();}));excludeBox=el('div','cf-excludes');exc.append(row,excludeBox);page.append(exc);
 const actions=el('div','cf-actions');actions.append(btn('find',()=>{
  if(!owner())return;
  const enemies=selected();invalidate();if(!enemies.length){status.textContent=tr('empty');return;}
  result=calculate(enemies,excluded);renderResults();
 }),btn('reset',()=>{if(!owner())return;for(const s of slots)s.value='';excluded.clear();refreshSelects();updateExcluded();invalidate();}));
 page.append(actions);
 status=el('p','hint cf-status');status.setAttribute('role','status');resultBox=el('div');resultBox.setAttribute('aria-live','polite');page.append(status,resultBox,label('p','hint','note'));
 const source=el('details','info-card cf-card cf-source');source.append(label('summary','','sources'));
 for(const [key,url] of [['sourceOfficial','https://support-hwa.nexters.com/hc/en-us/articles/17672642541074-Hero-Combinations'],['sourceCommunity','https://omg.rocks/herowars-mobile-best-hero-counters']]){
  const a=label('a','',key);a.href=url;a.target='_blank';a.rel='noopener noreferrer';source.append(a);
 }
 page.append(source,btn('back',()=>showPage('meta')));home.after(page);localize();
}
function sync(){
 if(owner()){mount();return;}
 if(page){if(activePage()===pageId)showPage('meta');page.remove();button?.remove();page=null;button=null;slots=[];excluded.clear();result=null;}
}
hubParents[pageId]='meta';
const oldRender=render;render=function(...args){const out=oldRender.apply(this,args);try{sync();}catch(e){console.warn('Counter preview:',e);}return out;};
const oldShow=showPage;showPage=function(id){if(id===pageId&&!owner())return;return oldShow.apply(this,arguments);};
document.getElementById('hubLang')?.addEventListener('change',()=>{if(owner())localize();});
sync();
})();
