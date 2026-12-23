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
'amira|Амира|Amira|Аміра|D','artemis|Артемис|Artemis|Артеміс|D','astrid|Астрид и Лукас|Astrid & Lucas|Астрід і Лукас|D','byrna|Бирна|Byrna|Бірна|D','cascade|Каскад|Cascade|Каскад|D','cornelius|Корнелиус|Cornelius|Корнеліус|D','dante|Данте|Dante|Данте|D','daredevil|Сорвиголова|Daredevil|Шибайголова|D','darkstar|Темная звезда|Dark Star|Темна Зірка|D','elmir|Эльмир|Elmir|Елмір|D','eva|Ева|Eva|Єва|D','folio|Фолиант|Folio|Фоліант|D','fox|Фокс|Fox|Лисиця|D','ginger|Джинджер|Ginger|Джинджер|D','heidi|Хайди|Heidi|Хайді|D','helios|Гелиос|Helios|Геліос|D','iris|Айрис|Iris|Айріс|D','ishmael|Исмаил|Ishmael|Ісмаїл|D','jhu|Джу|Jhu|Джу|D','kai|Кай|Kai|Кай|D',"karkh|К'Арх|K'arkh|Кар'х|D",'kayla|Кейла|Kayla|Кейла|D','keira|Кира|Keira|Кіра|D','kendle|Кендл|Kendle|Кендл|D','krista|Криста|Krista|Кріста|D','lara|Лара Крофт|Lara Croft|Лара Крофт|D','lars|Ларс|Lars|Ларс|D','lilith|Лилит|Lilith|Ліліт|D','miu|Миу|Miu|Міу|D','mojo|Моджо|Mojo|Моджо|D','orion|Орион|Orion|Оріон|D','peppy|Пеппи|Peppy|Пеппі|D','qingmao|Цин Мао|Qing Mao|Цін Мао|D','satori|Сатори|Satori|Саторі|D','turtles|Черепашки-ниндзя|Teenage Mutant Ninja Turtles|Черепашки-ніндзя|D',"xesha|Ксе\'Ша|Xe'Sha|Ксеша|D",'yasmine|Ясмин|Yasmine|Ясмін|D',
'andvari|Андвари|Andvari|Андварі|S','arachne|Арахна|Arachne|Арахна|S','crow|Кроу|Crow|Кроу|S','drayne|Дрейн|Drayne|Дрейн|S','faceless|Безликий|Faceless|Безликий|S','fafnir|Фафнир|Fafnir|Фафнір|S','isaac|Айзек|Isaac|Айзек|S','jet|Джет|Jet|Джет|S','jorgen|Йорген|Jorgen|Йорген|S','judge|Судья|Judge|Суддя|S','lian|Лиэн|Lian|Ліен|S','morrigan|Морриган|Morrigan|Морріган|S','nebula|Небула|Nebula|Небула|S','octavia|Октавия|Octavia|Октавія|S','oya|Ойя|Oya|Ойя|S','peech|Пич|Peech|Піч|S','phobos|Фобос|Phobos|Фобос|S','polaris|Полярис|Polaris|Поляріс|S','sebastian|Себастьян|Sebastian|Себастьян|S','soleil|Солей|Soleil|Солей|S','somna|Сомна|Somna|Сомна|S','tempus|Темпус|Tempus|Темпус|S','tristan|Тристан|Tristan|Трістан|S','agama|Агама|Agama|Агама|','wodryn|Водрин|Wodryn|Водрін|'
];
/* Counter evidence review 2026-12-23 — Hero Wars: Alliance (mobile) only.
   Official examples: support-hwa.nexters.com/hc/en-us/articles/17672642541074-Hero-Combinations.
   Candidate screening: omg.rocks/herowars-mobile-best-hero-counters (Oct 2026), individual mobile guides,
   theriagames.com/hero-wars-alliance/guides (older; retain only compatible mechanics);
   focused analysis: herowars-olympus.com/wodryn-counter-guide-2026/, /the-secret-eva-counter-2026/,
   /the-best-crow-counter/; YouTube NtI8Az5M3Qo (Byrna), iG32ciWBTEM (Kendle),
   bgEWZrrxXvk (Agama), BEC-1sTg8kk (Crow); hwa.nexters.com/news-hub-news/agamas-season/get-ready-for-the-season.
   December Martha rework: healing/totem candidates are conditional where current tests are absent.
   Arena ratings and complete-team tests are NOT individual-matchup win rates. No Dominion Era imports.
   4 = named publisher example; 3 = corroborated interaction; 2 = mobile guide/mechanical candidate;
   1 = especially conditional candidate. Weights are heuristic evidence priorities, not statistics.
   Some old community entries were removed or demoted (e.g. Crow silence is not a normal debuff;
   Phobos targets highest MAGIC attack, not automatically Leonel). */
const official={
 maya:'rufus celeste',
 judge:'rufus',
 helios:'rufus',
 orion:'rufus satori',
 ishmael:'celeste',
 thea:'celeste',
 astaroth:'celeste morrigan',
 dorian:'celeste',
 jorgen:'satori sebastian',
 karkh:'satori andvari',
 faceless:'andvari',
 kai:'andvari',
 lars:'andvari',
 keira:'corvus',
 ginger:'corvus',
 jet:'helios',
 yasmine:'helios'
};
const mechanic={
 aidan:'celeste jorgen',
 alvanor:'celeste phobos rufus',
 amira:'phobos cornelius xesha',
 andvari:'satori heidi soleil',
 arachne:'sebastian soleil andvari',
 artemis:'amira helios andvari ziri',
 astaroth:'oya morrigan',
 astrid:'cleaver dante iris',
 aurora:'rufus corvus',
 byrna:'satori cornelius lian yasmine',
 cascade:'corvus iris lian',
 celeste:'rufus cornelius',
 chabba:'dante qingmao',
 cleaver:'andvari',
 cornelius:'sebastian jorgen',
 corvus:'dante karkh qingmao',
 dante:'heidi andvari tempus aurora',
 daredevil:'helios corvus amira',
 darkstar:'celeste nebula sebastian',
 dorian:'jorgen cornelius',
 drayne:'chabba alvanor lian jorgen',
 electra:'iris jhu',
 elmir:'dante helios ziri',
 eva:'jorgen cleaver folio miu peech',
 faceless:'sebastian soleil rufus',
 fafnir:'oya heidi',
 folio:'satori',
 fox:'nebula sebastian soleil',
 galahad:'celeste chabba qingmao',
 ginger:'lian jorgen',
 guus:'celeste helios jorgen',
 heidi:'corvus lian phobos',
 helios:'aurora corvus jorgen',
 iris:'lian corvus phobos rufus',
 isaac:'heidi',
 ishmael:'helios amira ziri',
 jet:'amira celeste',
 jhu:'celeste martha jorgen',
 jorgen:'nebula soleil',
 judge:'heidi oya',
 julius:'heidi oya amira',
 kai:'rufus lian',
 karkh:'andvari satori',
 kayla:'corvus folio',
 keira:'lian helios',
 kendle:'phobos cornelius helios jorgen',
 krista:'andvari rufus iris',
 lara:'amira aurora heidi helios',
 lars:'rufus phobos jorgen',
 leonel:'helios corvus amira lian jorgen',
 lian:'sebastian soleil',
 lilith:'rufus lian jorgen',
 luther:'folio faceless fox',
 markus:'celeste chabba',
 martha:'celeste',
 maya:'cornelius phobos andvari',
 miu:'cornelius jorgen lian',
 mojo:'rufus lian phobos soleil',
 morrigan:'cornelius phobos',
 mushy:'corvus iris qingmao jorgen',
 nebula:'dante darkstar heidi',
 octavia:'satori tempus',
 orion:'lian isaac cornelius',
 oya:'corvus iris',
 peech:'iris jorgen sebastian tempus',
 peppy:'rufus jorgen soleil',
 phobos:'rufus sebastian soleil',
 polaris:'satori soleil',
 qingmao:'arachne sebastian ziri',
 rufus:'morrigan',
 satori:'nebula cornelius rufus phobos',
 sebastian:'helios amira jorgen',
 soleil:'celeste iris',
 somna:'iris soleil',
 tempus:'iris cornelius',
 thea:'jorgen cleaver',
 tristan:'dante aurora jorgen',
 turtles:'aurora heidi helios soleil',
 xesha:'rufus phobos cornelius',
 yasmine:'corvus faceless celeste',
 ziri:'chabba orion',
 crow:'lian somna',
 wodryn:'dante iris'
};
const corroborated={
 aidan:'celeste',
 astaroth:'oya',
 artemis:'amira helios',
 byrna:'satori cornelius yasmine',
 cleaver:'andvari',
 cornelius:'sebastian',
 corvus:'dante',
 dante:'heidi andvari',
 daredevil:'corvus helios',
 dorian:'celeste',
 elmir:'dante helios',
 fafnir:'oya heidi',
 folio:'satori',
 ginger:'corvus lian',
 guus:'celeste',
 iris:'lian rufus',
 isaac:'heidi',
 julius:'heidi oya',
 karkh:'andvari',
 kayla:'corvus',
 kendle:'phobos cornelius',
 leonel:'helios corvus',
 lilith:'rufus lian',
 maya:'celeste rufus',
 orion:'rufus satori',
 rufus:'morrigan',
 satori:'nebula',
 sebastian:'helios amira',
 yasmine:'helios corvus',
 crow:'somna lian',
 wodryn:'dante',
 eva:'jorgen'
};
const situational={
 aidan:'morrigan phobos cornelius jhu cleaver agama',
 alvanor:'cornelius iris tempus',
 amira:'rufus jorgen sebastian kendle',
 andvari:'sebastian',
 arachne:'nebula celeste folio jorgen',
 artemis:'julius isaac phobos somna',
 astaroth:'drayne kendle jet yasmine',
 astrid:'aurora darkstar keira karkh peech somna',
 aurora:'chabba tempus faceless miu',
 byrna:'celeste somna drayne thea agama',
 cascade:'jhu jorgen peech somna xesha',
 celeste:'aurora heidi isaac karkh',
 chabba:'celeste darkstar jet',
 cleaver:'dorian martha jorgen lian wodryn',
 cornelius:'jhu keira isaac',
 corvus:'ishmael faceless',
 dante:'lian phobos dorian jorgen ziri',
 daredevil:'oya ziri',
 darkstar:'soleil',
 dorian:'cleaver jhu agama',
 drayne:'amira ziri celeste',
 electra:'cleaver julius keira',
 elmir:'keira',
 eva:'kendle iris polaris',
 faceless:'phobos',
 fafnir:'amira soleil',
 folio:'yasmine cornelius rufus',
 fox:'jorgen ziri',
 galahad:'dante jet fox jorgen rufus',
 ginger:'alvanor jhu kayla luther orion yasmine',
 guus:'andvari agama',
 heidi:'cornelius tempus wodryn',
 helios:'cleaver luther phobos',
 iris:'amira aurora julius octavia somna',
 isaac:'soleil oya',
 ishmael:'astrid dante krista xesha electra',
 jet:'iris jhu phobos',
 jhu:'alvanor amira arachne elmir faceless helios judge thea',
 jorgen:'martha',
 judge:'maya sebastian soleil thea',
 julius:'jorgen',
 kai:'celeste phobos',
 karkh:'arachne celeste morrigan mushy yasmine',
 kayla:'darkstar faceless maya morrigan',
 keira:'astrid jorgen xesha',
 kendle:'oya iris satori wodryn',
 krista:'cornelius corvus dorian jorgen phobos',
 lara:'alvanor dante kayla',
 lars:'cleaver dorian iris jhu',
 leonel:'somna',
 lian:'celeste corvus kayla nebula wodryn',
 lilith:'isaac jhu kayla qingmao',
 luther:'cascade maya',
 markus:'heidi oya agama',
 martha:'cleaver kayla keira luther orion agama',
 maya:'fafnir karkh agama wodryn',
 miu:'iris jhu nebula satori',
 mojo:'cornelius iris jorgen satori',
 morrigan:'celeste ishmael jhu agama',
 mushy:'celeste fox phobos',
 nebula:'maya',
 octavia:'cascade maya heidi',
 orion:'corvus jorgen',
 oya:'satori yasmine ziri',
 peech:'satori',
 peppy:'dorian jhu',
 phobos:'cleaver corvus jhu jorgen karkh satori',
 qingmao:'celeste chabba julius',
 satori:'celeste iris isaac jorgen',
 sebastian:'celeste',
 soleil:'kayla',
 tempus:'xesha yasmine',
 thea:'iris jhu agama',
 tristan:'martha satori',
 xesha:'amira fafnir jorgen morrigan yasmine',
 yasmine:'iris',
 ziri:'yasmine',
 crow:'electra',
 agama:'crow lian tristan rufus nebula byrna',
 wodryn:'polaris judge isaac'
};
const heroes=Object.fromEntries(rows.map(row=>{const [id,ru,en,uk,role]=row.split('|');return [id,{id,ru,en,uk,role}];}));
// Picker classes are independent of the existing counter-scoring roles.
const pickerRoles={
 tank:'astaroth aurora chabba cleaver corvus electra julius luther mushy rufus wodryn ziri',
 warrior:'drayne elmir galahad ishmael karkh kayla leonel oya peech qingmao tristan turtles yasmine',
 marksman:'artemis astrid cascade dante daredevil darkstar eva fox ginger isaac jhu keira lara',
 mage:'agama cornelius folio heidi iris kai kendle lars lilith mojo orion satori xesha',
 control:'andvari arachne crow faceless jorgen judge lian peppy phobos polaris somna',
 support:'alvanor amira celeste fafnir helios jet krista miu nebula octavia sebastian soleil tempus',
 healer:'aidan byrna dorian guus markus martha maya morrigan thea'
};
const classById=Object.fromEntries(Object.entries(pickerRoles).flatMap(([role,list])=>list.split(' ').map(id=>[id,role])));
const aliases={elmir:['Элмир'],fox:['Лиса'],karkh:["Кар'х","Карх","К’Арх"],xesha:['Ксеша',"Ксе'Ша"],turtles:['Ninja Turtles','TMNT'],astrid:['Astrid and Lucas'],mushy:['Mushy & Shroom'],darkstar:['Darkstar','Тёмная звезда'],aidan:['Айдан','Аїдан'],wodryn:['Водрин','Водрін'],eva:['Ева','Єва']};
// Current in-app arena ranking snapshot, 23 Nov–20 Dec 2026.
const popular=['byrna','aidan','dorian','guus','nebula','eva','polaris','julius','judge','cleaver'];
const normalize=v=>String(v||'').toLocaleLowerCase().normalize('NFC').replace(/ё/g,'е').replace(/[^\p{L}\p{N}]+/gu,'');
const searchKeys=Object.fromEntries(Object.values(heroes).map(h=>[h.id,[h.ru,h.en,h.uk,...(aliases[h.id]||[])].map(normalize)]));
function filterHeroes(query,role,chosen,locale){
 const q=normalize(query),blocked=new Set(chosen);
 const collator=new Intl.Collator(locale,{sensitivity:'base'});
 return Object.keys(heroes).filter(id=>!blocked.has(id)&&(!role||classById[id]===role)&&(!q||searchKeys[id].some(k=>k.startsWith(q)))).sort((a,b)=>collator.compare(heroes[a][locale],heroes[b][locale]));
}
const ids=Object.keys(heroes), rules={};
for(const [weight,source] of [[1,situational],[2,mechanic],[3,corroborated],[4,official]])for(const [target,list] of Object.entries(source)){
 if(!heroes[target])continue;
 for(const id of list.split(' '))if(heroes[id]&&id!==target){rules[target]??={};rules[target][id]=Math.max(rules[target][id]||0,weight);}
}
const translations={
ru:{title:'Контрсоставы',enemy:'Состав противника',choose:'Выберите героев противника (от 1 до 5)',slot:'Герой',none:'Выбрать героя',exclude:'Исключить непрокачанных героев',excludePick:'Выбрать исключаемого героя',add:'Исключить',find:'Найти контрсоставы',reset:'Сбросить',back:'← Назад',note:'Подбор по механикам и отдельным контргероям. Не симуляция боя; мощь, прокачка и вероятность победы не рассчитываются.',empty:'Сначала выберите хотя бы одного противника.',noData:'Для выбранных героев пока нет известных контрпиков в базе.',missing:'Пока нет данных по:',noTeam:'Не удалось собрать сбалансированную пятёрку из доступных героев.',best:'Лучшие контрпики',teams:'Составы для проверки',coverage:'Покрытие',vs:'против',of:'из',official:'Официальные механики',community:'Данные сообщества',sources:'Основания подбора',heuristic:'Оценка по контрпикам, не процент побед.',against:'Контрит по данным базы:',remove:'Убрать из исключений',open:'Контрсоставы',recommend:'Рекомендуемый состав',noExclude:'Нет исключений',unknown:'Не учитываются в подборе:',sourceOfficial:'Официальная справка Hero Wars: Alliance',sourceCommunity:'Публичный справочник контргероев (мобильная версия)'},
en:{title:'Counter teams',enemy:'Enemy team',choose:'Choose 1–5 enemy heroes',slot:'Hero',none:'Choose a hero',exclude:'Exclude unavailable heroes',excludePick:'Choose a hero to exclude',add:'Exclude',find:'Find counter teams',reset:'Reset',back:'← Back',note:'Based on documented hero interactions and individual counters. Not a battle simulation; power, upgrades and win chance are not calculated.',empty:'Choose at least one enemy first.',noData:'No known counter picks for these heroes yet.',missing:'No data yet for:',noTeam:'Could not build a balanced five-hero team from available heroes.',best:'Top counter picks',teams:'Teams to try',coverage:'Coverage',vs:'against',of:'of',official:'Official mechanics',community:'Community data',sources:'Selection evidence',heuristic:'Counter coverage, not a win rate.',against:'Counters in the database:',remove:'Remove exclusion',open:'Counter teams',recommend:'Suggested team',noExclude:'No exclusions',unknown:'Not covered:',sourceOfficial:'Official Hero Wars: Alliance guide',sourceCommunity:'Public mobile counter guide'},
uk:{title:'Контрсклади',enemy:'Склад противника',choose:'Виберіть від 1 до 5 героїв противника',slot:'Герой',none:'Вибрати героя',exclude:'Виключити непрокачаних героїв',excludePick:'Вибрати героя для виключення',add:'Виключити',find:'Знайти контрсклади',reset:'Скинути',back:'← Назад',note:'Підбір за механіками та окремими контргероями. Це не симуляція бою; сила, прокачування й імовірність перемоги не розраховуються.',empty:'Спочатку виберіть хоча б одного противника.',noData:'Для цих героїв поки немає відомих контрпіків.',missing:'Поки немає даних про:',noTeam:'Не вдалося зібрати збалансовану п’ятірку з доступних героїв.',best:'Найкращі контрпіки',teams:'Склади для перевірки',coverage:'Покриття',vs:'проти',of:'з',official:'Офіційні механіки',community:'Дані спільноти',sources:'Підстави підбору',heuristic:'Оцінка за контрпіками, не відсоток перемог.',against:'Контрпік за даними бази:',remove:'Прибрати виключення',open:'Контрсклади',recommend:'Рекомендований склад',noExclude:'Немає виключень',unknown:'Не враховано:',sourceOfficial:'Офіційний довідник Hero Wars: Alliance',sourceCommunity:'Публічний довідник контргероїв (мобільна версія)'}
};
Object.assign(translations.ru,{search:'Поиск героя',allRoles:'Все роли',tank:'Танки',warrior:'Воины',marksman:'Стрелки',mage:'Маги',control:'Контроль',support:'Поддержка',healer:'Целители',recent:'Недавно выбраны',popular:'Топ героев Арены',allHeroes:'Все герои',noMatches:'Герои не найдены',removeEnemy:'Убрать героя',closePicker:'Закрыть',role:'Роль'});
Object.assign(translations.en,{search:'Search heroes',allRoles:'All roles',tank:'Tanks',warrior:'Warriors',marksman:'Marksmen',mage:'Mages',control:'Control',support:'Support',healer:'Healers',recent:'Recently selected',popular:'Top Arena heroes',allHeroes:'All heroes',noMatches:'No heroes found',removeEnemy:'Remove hero',closePicker:'Close',role:'Role'});
Object.assign(translations.uk,{search:'Пошук героя',allRoles:'Усі ролі',tank:'Танки',warrior:'Воїни',marksman:'Стрільці',mage:'Маги',control:'Контроль',support:'Підтримка',healer:'Цілителі',recent:'Нещодавно вибрані',popular:'Топ героїв Арени',allHeroes:'Усі герої',noMatches:'Героїв не знайдено',removeEnemy:'Прибрати героя',closePicker:'Закрити',role:'Роль'});
Object.assign(translations.ru,{title:'Контрпики',open:'Контрпики',find:'Найти контрпики',best:'Контрпики',communityLegend:'* Рекомендации сообщества'});
Object.assign(translations.en,{title:'Counter picks',open:'Counter picks',find:'Find counter picks',best:'Counter picks',communityLegend:'* Community recommendations'});
Object.assign(translations.uk,{title:'Контрпіки',open:'Контрпіки',find:'Знайти контрпіки',best:'Контрпіки',communityLegend:'* Рекомендації спільноти'});
Object.assign(translations.ru,{conditionalShort:'сит.',relic30:'реликвия 30',beforeRelic10:'до реликвии 10',note:'Подбор по механикам и рекомендациям. Ситуативные контрпики зависят от состава, позиции, прокачки и реликвий. Число совпадений — не вероятность победы.'});
Object.assign(translations.en,{conditionalShort:'situational',relic30:'relic 30',beforeRelic10:'before relic 10',note:'Mechanics-based recommendations. Situational picks depend on lineup, position, upgrades and relics. Match count is not a win probability.'});
Object.assign(translations.uk,{conditionalShort:'сит.',relic30:'реліквія 30',beforeRelic10:'до реліквії 10',note:'Підбір за механіками та рекомендаціями. Ситуативні контрпіки залежать від складу, позиції, прокачування й реліквій. Кількість збігів — не ймовірність перемоги.'});
const lang=()=>['ru','en','uk'].includes(document.documentElement.lang)?document.documentElement.lang:'ru';
const tr=k=>translations[lang()][k]||translations.ru[k]||k;
const name=id=>heroes[id]?.[lang()]||id;
let page=null,button=null,slots=[],chosen=Array(5).fill(''),excluded=new Set(),excludeSelect=null,result=null,resultBox=null,status=null,excludeBox=null,picker=null,searchInput=null,roleSelect=null,heroList=null,activeSlot=-1,recent=[];
const el=(tag,cls,value)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(value!=null)a.textContent=value;return a;};
const label=(tag,cls,key)=>{const a=el(tag,cls,tr(key));a.dataset.cfText=key;return a;};
const btn=(key,fn,cls='full-button')=>{const b=label('button',cls,key);b.type='button';b.addEventListener('click',fn);return b;};
const selected=()=>chosen.filter(Boolean);
const sorted=()=>ids.slice().sort((a,b)=>name(a).localeCompare(name(b),lang()));
const recentKey='hub_counter_recent_v2';
function readRecent(){try{const data=JSON.parse(localStorage.getItem(recentKey)||'[]');return Array.isArray(data)?[...new Set(data.filter(id=>typeof id==='string'&&Object.hasOwn(heroes,id)))].slice(0,8):[];}catch{return [];}}
function remember(id){recent=[id,...recent.filter(x=>x!==id)].slice(0,8);try{localStorage.setItem(recentKey,JSON.stringify(recent));}catch{}}
function refreshSelects(){
 const order=sorted();
 const current=excludeSelect.value;excludeSelect.replaceChildren(new Option(tr('excludePick'),''));
 for(const id of order){const o=new Option(name(id),id);o.disabled=excluded.has(id);excludeSelect.add(o);}excludeSelect.value=excluded.has(current)?'':current;
}
function renderSlots(){
 for(const [i,b] of slots.entries()){
  const id=chosen[i];b.textContent=id?name(id)+' ×':'+';
  b.classList.toggle('cf-filled',!!id);b.classList.toggle('cf-active',!id&&i===activeSlot&&!picker.hidden);
  b.setAttribute('aria-label',id?tr('removeEnemy')+': '+name(id):tr('none')+' '+(i+1));
 }
}
function renderPicker(){
 if(!owner()||!picker||picker.hidden)return;
 const q=searchInput.value,role=roleSelect.value;
 const order=filterHeroes(q,role,selected(),lang());
 const available=new Set(order),shown=new Set();
 heroList.replaceChildren();
 function group(key,list){
  const visible=list.filter(id=>available.has(id)&&!shown.has(id));if(!visible.length)return;
  if(key)heroList.append(el('div','cf-group-label',tr(key)));
  const grid=el('div','cf-picker-grid');
  for(const id of visible){
   shown.add(id);
   const b=el('button','cf-hero-option',name(id));b.type='button';
   b.setAttribute('aria-label',name(id));
   // Keep the real input focused during mouse selection, and restore it from the click on touch.
   b.addEventListener('mousedown',e=>e.preventDefault());
   b.addEventListener('click',()=>pickHero(id));grid.append(b);
  }
  heroList.append(grid);
 }
 if(!normalize(q)){group('recent',recent);group('popular',popular);group('allHeroes',order);}else group(null,order);
 if(!order.length)heroList.append(el('p','hint',tr('noMatches')));
 heroList.scrollTop=0;
}
function focusSearch(){try{searchInput.focus({preventScroll:true});}catch{searchInput.focus();}}
function openPicker(i){
 if(!owner()||chosen[i])return;
 activeSlot=i;picker.hidden=false;renderSlots();renderPicker();focusSearch();
}
function closePicker(){picker.hidden=true;activeSlot=-1;searchInput.blur();renderSlots();}
function runFind(){
 if(!owner())return;
 const enemies=selected();invalidate();if(!enemies.length){status.textContent=tr('empty');return;}
 result=calculate(enemies,excluded);renderResults();
}
function pickHero(id){
 if(!owner()||!Object.hasOwn(heroes,id)||chosen.includes(id))return;
 const index=activeSlot>=0&&!chosen[activeSlot]?activeSlot:chosen.indexOf('');
 if(index<0)return;
 chosen[index]=id;remember(id);searchInput.value='';invalidate();
 activeSlot=chosen.indexOf('');
 if(activeSlot<0){closePicker();runFind();return;}
 renderSlots();renderPicker();focusSearch();
}
function clickSlot(i){
 if(!owner())return;
 if(chosen[i]){chosen[i]='';invalidate();renderSlots();renderPicker();return;}
 openPicker(i);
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
 const hits=enemies.map(e=>{
  let w=rules[e]?.[id]||0;
  // Their ability to resurrect one another exists only when both are fielded.
  if(id==='morrigan'&&(e==='aidan'||e==='kayla')){
   const paired=enemies.includes('aidan')&&enemies.includes('kayla');
   if(paired)w=Math.max(w,3);
   else if(enemies.length===5)w=0;
  }
  return {e,w};
 }).filter(x=>x.w);
 return {id,hits,count:hits.length,official:hits.filter(x=>x.w===4).length,score:hits.reduce((n,x)=>n+x.w,0),direct:hits.filter(x=>x.w>=2).length};
}
function calculate(enemies,excludedSet){
 const available=ids.filter(id=>!excludedSet.has(id));
 const hStats=Object.fromEntries(available.map(id=>[id,scoreHero(id,enemies)]));
 const byHero=(a,b)=>Number(hStats[b].direct>0)-Number(hStats[a].direct>0)||hStats[b].score-hStats[a].score||hStats[b].direct-hStats[a].direct||hStats[b].count-hStats[a].count||hStats[b].official-hStats[a].official||a.localeCompare(b);
 const picks=available.filter(id=>hStats[id].count).sort(byHero);
 const missing=enemies.filter(e=>!picks.some(id=>rules[e]?.[id]));
 return {enemies,picks,missing,hStats};
}
function conditionLabel(id,target){
 if(id==='wodryn')return tr('relic30');
 if(id==='electra'&&target==='crow')return tr('relic30');
 if(target==='agama'&&(id==='nebula'||id==='byrna'))return tr('beforeRelic10');
 if(id==='morrigan'&&target==='aidan')return name('kayla')+' + '+name('aidan');
 if(id==='morrigan'&&target==='kayla')return name('kayla')+' + '+name('aidan');
 return tr('conditionalShort');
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
 for(const id of data.picks){
  const item=el('div','cf-result-row');const stat=data.hStats[id];
  const head=el('div','cf-result-head');head.append(el('strong','',name(id)),el('small','cf-coverage',stat.count+' / '+data.enemies.length));item.append(head);
  item.append(el('small','hint',tr('vs')+': '+stat.hits.slice().sort((a,b)=>b.w-a.w).map(x=>name(x.e)+(x.w===1?' ('+conditionLabel(id,x.e)+')':'')).join(', ')));
  counterCard.append(item);
 }
 resultBox.append(counterCard);
}
function localize(){
 if(!page)return;
 button.textContent=tr('open');
 for(const e of page.querySelectorAll('[data-cf-text]'))e.textContent=tr(e.dataset.cfText);
 searchInput.placeholder=tr('search');searchInput.setAttribute('aria-label',tr('search'));
 const currentRole=roleSelect.value;roleSelect.replaceChildren(new Option(tr('allRoles'),''));
 for(const role of Object.keys(pickerRoles))roleSelect.add(new Option(tr(role),role));roleSelect.value=currentRole;
 roleSelect.setAttribute('aria-label',tr('role'));
 excludeSelect.setAttribute('aria-label',tr('excludePick'));refreshSelects();updateExcluded();renderSlots();renderPicker();renderResults();
}
function mount(){
 if(page||!owner())return;
 const menu=document.querySelector('#meta .meta-tools');const home=document.getElementById('meta');if(!menu||!home)return;
 button=btn('open',()=>{if(owner())showPage(pageId);},'full-button meta-tool');button.id=buttonId;button.dataset.art='stats';button.setAttribute('data-no-translate','');menu.append(button);
 page=el('section','page');page.id=pageId;page.setAttribute('data-no-translate','');
 const style=el('style');style.textContent='#metaCounters .cf-card{margin:0 0 12px;padding:13px;overflow:hidden}#metaCounters h3{margin:0 0 12px;color:#e3c682}#metaCounters .cf-slot-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}#metaCounters .cf-slot-grid label{min-width:0;margin:0}#metaCounters .cf-slot-grid label:last-child{grid-column:1/-1}#metaCounters select{width:100%;min-width:0;text-overflow:ellipsis;margin:5px 0 0}#metaCounters .cf-exclude-row{display:flex;gap:8px;align-items:end}#metaCounters .cf-exclude-row select{flex:1;min-width:0}#metaCounters .cf-exclude-row button{width:auto;margin:0;min-height:44px;padding:8px 12px}#metaCounters .cf-excludes{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}#metaCounters .cf-chip{border:1px solid #536a7d;border-radius:10px;padding:6px 10px;background:#112230;color:#dce7ed;font:inherit;width:auto}#metaCounters .cf-result-row{padding:10px 0;border-top:1px solid #405669}#metaCounters .cf-result-head{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px}#metaCounters .cf-coverage{color:#e3c682;white-space:nowrap;font-weight:600}#metaCounters .cf-heroes{margin:8px 0;display:flex;flex-wrap:wrap;gap:5px}#metaCounters .cf-status:empty{display:none}#metaCounters .cf-actions{display:grid;grid-template-columns:1fr;gap:3px}#metaCounters .cf-actions button{margin:0}#metaCounters .cf-source a{display:block;color:#a8c9e6;margin:8px 0}';
 style.textContent+='#metaCounters .cf-slot-grid{grid-template-columns:repeat(5,minmax(0,1fr));gap:5px}#metaCounters .cf-slot{margin:0;min-width:0;min-height:60px;padding:5px 2px;border:1px dashed #536a7d;border-radius:9px;background:#112230;color:#b9c9d6;font:inherit;font-size:13px;overflow-wrap:anywhere;line-height:1.15}#metaCounters .cf-slot:not(.cf-filled){font-size:24px}#metaCounters .cf-filled{border-style:solid;color:#e3c682}#metaCounters .cf-active{border-color:#e3c682}#metaCounters .cf-picker[hidden]{display:none!important}#metaCounters .cf-picker{margin-top:12px;border-top:1px solid #405669;padding-top:10px}#metaCounters .cf-search{display:block;width:100%;margin:0;box-sizing:border-box;font-size:16px;min-height:44px;padding:10px;background:#112230;border:1px solid #536a7d;border-radius:9px;color:#dce7ed}#metaCounters .cf-picker-tools{display:flex;align-items:center;gap:8px;margin:6px 0}#metaCounters .cf-picker-tools select{flex:1;margin:0}#metaCounters .cf-picker-tools button{width:auto;margin:0;padding:8px 10px;min-height:40px}#metaCounters .cf-picker-list{max-height:250px;overflow-y:auto;overscroll-behavior:contain;padding:2px 1px 5px}#metaCounters .cf-group-label{font-size:12px;color:#a8c0d0;margin:9px 0 5px}#metaCounters .cf-picker-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}#metaCounters .cf-hero-option{min-height:42px;width:100%;margin:0;padding:6px 5px;background:#112230;color:#dce7ed;border:1px solid #536a7d;border-radius:8px;font:inherit;font-size:14px;overflow-wrap:anywhere;line-height:1.2}#metaCounters .cf-hero-option:active{border-color:#e3c682}';
 page.append(style);
 const title=label('h2','section-title','title');title.dataset.art='stats';page.append(title);
 const card=section('enemy');card.append(label('p','hint','choose'));const grid=el('div','cf-slot-grid');slots=[];chosen=Array(5).fill('');recent=readRecent();activeSlot=-1;
 for(let i=0;i<5;i++){const b=el('button','cf-slot','+');b.type='button';b.addEventListener('click',()=>clickSlot(i));grid.append(b);slots.push(b);}
 picker=el('div','cf-picker');picker.hidden=true;
 searchInput=el('input','cf-search');searchInput.type='search';searchInput.autocomplete='off';searchInput.spellcheck=false;searchInput.setAttribute('autocapitalize','off');searchInput.addEventListener('input',renderPicker);
 roleSelect=el('select');roleSelect.addEventListener('change',renderPicker);
 const tools=el('div','cf-picker-tools');tools.append(roleSelect,btn('closePicker',closePicker,'cf-chip'));
 heroList=el('div','cf-picker-list');picker.append(searchInput,tools,heroList);
 card.append(grid,picker);page.append(card);
 const exc=section('exclude'),row=el('div','cf-exclude-row');excludeSelect=el('select');excludeSelect.setAttribute('aria-label',tr('excludePick'));
 row.append(excludeSelect,btn('add',()=>{if(!owner()||!heroes[excludeSelect.value])return;excluded.add(excludeSelect.value);refreshSelects();updateExcluded();invalidate();}));excludeBox=el('div','cf-excludes');exc.append(row,excludeBox);page.append(exc);
 const actions=el('div','cf-actions');actions.append(btn('find',runFind),btn('reset',()=>{if(!owner())return;chosen.fill('');excluded.clear();searchInput.value='';roleSelect.value='';closePicker();refreshSelects();updateExcluded();invalidate();}));
 page.append(actions);
 status=el('p','hint cf-status');status.setAttribute('role','status');resultBox=el('div');resultBox.setAttribute('aria-live','polite');page.append(status,resultBox,label('p','hint','note'));
 page.append(btn('back',()=>showPage('meta')));home.after(page);localize();
}
function sync(){
 if(owner()){mount();return;}
 if(page){if(activePage()===pageId)showPage('meta');page.remove();button?.remove();page=null;button=null;slots=[];chosen=Array(5).fill('');recent=[];activeSlot=-1;excluded.clear();result=null;}
}
hubParents[pageId]='meta';
const oldRender=render;render=function(...args){const out=oldRender.apply(this,args);try{sync();}catch(e){console.warn('Counter preview:',e);}return out;};
const oldShow=showPage;showPage=function(id){if(id===pageId&&!owner())return;return oldShow.apply(this,arguments);};
document.getElementById('hubLang')?.addEventListener('change',()=>{if(owner())localize();});
sync();
})();
