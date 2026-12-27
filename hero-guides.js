/* Hero Wars: Alliance mobile; curated community draft, 2026-12-27.
Ranking and teams use the existing December meta snapshot; no runtime requests.
Source slugs below refer to https://hwa-guide.com/; not shown in the UI.
Priorities are recommendations, not official results or universal optimization. */
(function(){
'use strict';
const pageId='metaHeroGuides', owner=()=>state?.user?.server_role==='owner';
const stats={"hp":["Здоровье","Health","Здоров’я"],"ma":["Магическая атака","Magic attack","Магічна атака"],"mp":["Пробивание маг. защиты","Magic penetration","Пробиття маг. захисту"],"int":["Интеллект","Intelligence","Інтелект"],"arm":["Броня","Armor","Броня"],"md":["Магическая защита","Magic defense","Магічний захист"],"pa":["Физическая атака","Physical attack","Фізична атака"],"str":["Сила","Strength","Сила"],"crit":["Критический удар","Critical hit chance","Критичний удар"],"tough":["Стойкость","Toughness","Стійкість"],"agi":["Ловкость","Agility","Спритність"],"ap":["Пробивание брони","Armor penetration","Пробиття броні"],"reflect":["Отражение магии","Magic reflection","Відбиття магії"],"weapon":["Оружие","Weapon","Зброя"],"book":["Книга","Book","Книга"],"ring":["Кольцо","Ring","Кільце"]};
const heroes=[
 {
  "name": [
   "Бирна",
   "Byrna",
   "Бірна"
  ],
  "rank": 1,
  "teams": [
   [
    [
     "Леонель",
     "Leonel",
     "Леонель"
    ],
    [
     "Бирна",
     "Byrna",
     "Бірна"
    ],
    [
     "Гус",
     "Guus",
     "Гус"
    ],
    [
     "Полярис",
     "Polaris",
     "Поляріс"
    ],
    [
     "Эйден",
     "Aidan",
     "Ейден"
    ]
   ],
   [
    [
     "Юлиус",
     "Julius",
     "Юліус"
    ],
    [
     "Бирна",
     "Byrna",
     "Бірна"
    ],
    [
     "Фолиант",
     "Folio",
     "Фоліант"
    ],
    [
     "Полярис",
     "Polaris",
     "Поляріс"
    ],
    [
     "Эйден",
     "Aidan",
     "Ейден"
    ]
   ],
   [
    [
     "Юлиус",
     "Julius",
     "Юліус"
    ],
    [
     "Бирна",
     "Byrna",
     "Бірна"
    ],
    [
     "Судья",
     "Judge",
     "Суддя"
    ],
    [
     "Фолиант",
     "Folio",
     "Фоліант"
    ],
    [
     "Полярис",
     "Polaris",
     "Поляріс"
    ]
   ],
   [
    [
     "Тесак",
     "Cleaver",
     "Тесак"
    ],
    [
     "Бирна",
     "Byrna",
     "Бірна"
    ],
    [
     "Дориан",
     "Dorian",
     "Доріан"
    ],
    [
     "Кендл",
     "Kendle",
     "Кендл"
    ],
    [
     "Эйден",
     "Aidan",
     "Ейден"
    ]
   ]
  ],
  "skins": "Tribal:ma,Winter:mp,Default:int,Cybernetic:hp,Crimson Grove:arm",
  "glyph": "ma hp mp md int",
  "art": "weapon book ring",
  "tal": "Orc Princess:int mp,Bearocious:arm reflect",
  "relic": [
   [
    10,
    "Очищение отрицательных эффектов",
    "Debuff cleanse",
    "Очищення негативних ефектів"
   ],
   [
    20,
    "Избыточное лечение увеличивает здоровье",
    "Overhealing increases max health",
    "Надлишкове лікування збільшує здоров’я"
   ],
   [
    30,
    "Усиление лечения",
    "Stronger healing",
    "Посилення лікування"
   ]
  ],
  "src": "byrna"
 },
 {
  "name": [
   "Эйден",
   "Aidan",
   "Ейден"
  ],
  "rank": 2,
  "teams": [
   [
    [
     "Леонель",
     "Leonel",
     "Леонель"
    ],
    [
     "Бирна",
     "Byrna",
     "Бірна"
    ],
    [
     "Гус",
     "Guus",
     "Гус"
    ],
    [
     "Полярис",
     "Polaris",
     "Поляріс"
    ],
    [
     "Эйден",
     "Aidan",
     "Ейден"
    ]
   ],
   [
    [
     "Юлиус",
     "Julius",
     "Юліус"
    ],
    [
     "Бирна",
     "Byrna",
     "Бірна"
    ],
    [
     "Фолиант",
     "Folio",
     "Фоліант"
    ],
    [
     "Полярис",
     "Polaris",
     "Поляріс"
    ],
    [
     "Эйден",
     "Aidan",
     "Ейден"
    ]
   ],
   [
    [
     "Тесак",
     "Cleaver",
     "Тесак"
    ],
    [
     "Бирна",
     "Byrna",
     "Бірна"
    ],
    [
     "Дориан",
     "Dorian",
     "Доріан"
    ],
    [
     "Кендл",
     "Kendle",
     "Кендл"
    ],
    [
     "Эйден",
     "Aidan",
     "Ейден"
    ]
   ],
   [
    [
     "Леонель",
     "Leonel",
     "Леонель"
    ],
    [
     "Бирна",
     "Byrna",
     "Бірна"
    ],
    [
     "Темпус",
     "Tempus",
     "Темпус"
    ],
    [
     "Айрис",
     "Iris",
     "Айріс"
    ],
    [
     "Эйден",
     "Aidan",
     "Ейден"
    ]
   ]
  ],
  "skins": "Celestial:hp,Blazing:hp,Cybernetic:ma,Solar:ma,Masquerade:arm,Default:int",
  "glyph": "hp ma int arm md",
  "art": "book ring weapon",
  "tal": "Relentlessness:tough hp",
  "relic": [
   [
    1,
    "Возрождение Кейлы и лечение",
    "Kayla revival and healing",
    "Відродження Кейли та лікування"
   ],
   [
    10,
    "Снижение входящего урона",
    "Incoming damage reduction",
    "Зменшення вхідної шкоди"
   ],
   [
    20,
    "Лечение при снятии щита",
    "Healing when shield ends",
    "Лікування після зняття щита"
   ],
   [
    30,
    "Накопление интеллекта",
    "Stacking intelligence",
    "Накопичення інтелекту"
   ]
  ],
  "src": "aidan"
 },
 {
  "name": [
   "Дориан",
   "Dorian",
   "Доріан"
  ],
  "rank": 3,
  "teams": [
   [
    [
     "Тесак",
     "Cleaver",
     "Тесак"
    ],
    [
     "Бирна",
     "Byrna",
     "Бірна"
    ],
    [
     "Дориан",
     "Dorian",
     "Доріан"
    ],
    [
     "Кендл",
     "Kendle",
     "Кендл"
    ],
    [
     "Эйден",
     "Aidan",
     "Ейден"
    ]
   ],
   [
    [
     "Электра фон Грейв",
     "Electra von Grave",
     "Електра фон Грейв"
    ],
    [
     "Бирна",
     "Byrna",
     "Бірна"
    ],
    [
     "Темпус",
     "Tempus",
     "Темпус"
    ],
    [
     "Айрис",
     "Iris",
     "Айріс"
    ],
    [
     "Дориан",
     "Dorian",
     "Доріан"
    ]
   ]
  ],
  "skins": "Default:int,Romantic:hp,Champion:ma,Winter:md,Blazing:mp,Masquerade:arm",
  "glyph": "ma hp int md arm",
  "art": "book ring weapon",
  "tal": "Blood:int mp,Thirst:arm hp",
  "relic": [
   [
    10,
    "Усиление лечения от метки",
    "Enhanced marked-target healing",
    "Посилене лікування від мітки"
   ],
   [
    20,
    "Защита от оглушения и сна",
    "Stun and sleep immunity",
    "Захист від оглушення та сну"
   ],
   [
    30,
    "Возрождение союзника",
    "Ally resurrection",
    "Відродження союзника"
   ]
  ],
  "src": "dorian"
 },
 {
  "name": [
   "Гус",
   "Guus",
   "Гус"
  ],
  "rank": 4,
  "teams": [
   [
    [
     "Леонель",
     "Leonel",
     "Леонель"
    ],
    [
     "Бирна",
     "Byrna",
     "Бірна"
    ],
    [
     "Гус",
     "Guus",
     "Гус"
    ],
    [
     "Полярис",
     "Polaris",
     "Поляріс"
    ],
    [
     "Эйден",
     "Aidan",
     "Ейден"
    ]
   ]
  ],
  "skins": "Default:str,Harvest:pa,Twilight:crit,Angel:hp,Mysterious:arm,Dapper:md,Gentleman:tough",
  "glyph": "pa hp crit arm str",
  "art": "book ring weapon",
  "tal": "Feathers:str crit,Grand Yolk:arm pa",
  "relic": [
   [
    10,
    "Критическое лечение",
    "Critical healing",
    "Критичне лікування"
   ],
   [
    20,
    "Критический урон и перья",
    "Critical damage and feathers",
    "Критична шкода та пір’я"
   ],
   [
    30,
    "Защита от магического и чистого критического урона",
    "Magic and pure critical damage protection",
    "Захист від магічної та чистої критичної шкоди"
   ]
  ],
  "src": "guus"
 },
 {
  "name": [
   "Небула",
   "Nebula",
   "Небула"
  ],
  "rank": 5,
  "teams": [
   [
    [
     "Юлиус",
     "Julius",
     "Юліус"
    ],
    [
     "Судья",
     "Judge",
     "Суддя"
    ],
    [
     "Небула",
     "Nebula",
     "Небула"
    ],
    [
     "Айзек",
     "Isaac",
     "Айзек"
    ],
    [
     "Ева",
     "Eva",
     "Єва"
    ]
   ]
  ],
  "relic": [
   [
    null,
    "Усиление основной характеристики союзников",
    "Allied main-stat boost",
    "Посилення основної характеристики союзників"
   ],
   [
    null,
    "Лечение и очищение всей команды",
    "Team healing and cleanse",
    "Лікування та очищення всієї команди"
   ],
   [
    null,
    "Усиление атаки двух соседних героев",
    "Attack boost for two adjacent allies",
    "Посилення атаки двох сусідніх героїв"
   ],
   [
    null,
    "Продление положительных эффектов",
    "Extended buffs",
    "Подовження позитивних ефектів"
   ]
  ],
  "src": "eva-live-stream"
 },
 {
  "name": [
   "Ева",
   "Eva",
   "Єва"
  ],
  "rank": 6,
  "teams": [
   [
    [
     "Юлиус",
     "Julius",
     "Юліус"
    ],
    [
     "Судья",
     "Judge",
     "Суддя"
    ],
    [
     "Небула",
     "Nebula",
     "Небула"
    ],
    [
     "Айзек",
     "Isaac",
     "Айзек"
    ],
    [
     "Ева",
     "Eva",
     "Єва"
    ]
   ],
   [
    [
     "Ева",
     "Eva",
     "Єва"
    ],
    [
     "Сатори",
     "Satori",
     "Саторі"
    ],
    [
     "Бирна",
     "Byrna",
     "Бірна"
    ],
    [
     "Каскад",
     "Cascade",
     "Каскад"
    ],
    [
     "Лиэн",
     "Lian",
     "Ліен"
    ]
   ]
  ],
  "skins": "Desert Jewel:ap,Default:agi,Singularity:hp,Plasma:pa,Flawless Guardian:crit",
  "glyph": "ap pa agi crit hp",
  "art": "weapon book ring",
  "tal": "Candidate:agi ap",
  "relic": [
   [
    1,
    "Очищение и иммунитет к контролю",
    "Cleanse and control immunity",
    "Очищення та імунітет до контролю"
   ],
   [
    10,
    "Усиление урона от здоровья цели",
    "Increased target-health damage",
    "Посилення шкоди від здоров’я цілі"
   ],
   [
    20,
    "Восстановление энергии за задетых врагов",
    "Energy per enemy hit",
    "Енергія за уражених ворогів"
   ],
   [
    30,
    "Дополнительный урон от здоровья цели",
    "Extra target-health damage",
    "Додаткова шкода від здоров’я цілі"
   ]
  ],
  "src": "eva"
 },
 {
  "name": [
   "Полярис",
   "Polaris",
   "Поляріс"
  ],
  "rank": 7,
  "teams": [
   [
    [
     "Леонель",
     "Leonel",
     "Леонель"
    ],
    [
     "Бирна",
     "Byrna",
     "Бірна"
    ],
    [
     "Гус",
     "Guus",
     "Гус"
    ],
    [
     "Полярис",
     "Polaris",
     "Поляріс"
    ],
    [
     "Эйден",
     "Aidan",
     "Ейден"
    ]
   ],
   [
    [
     "Юлиус",
     "Julius",
     "Юліус"
    ],
    [
     "Бирна",
     "Byrna",
     "Бірна"
    ],
    [
     "Фолиант",
     "Folio",
     "Фоліант"
    ],
    [
     "Полярис",
     "Polaris",
     "Поляріс"
    ],
    [
     "Эйден",
     "Aidan",
     "Ейден"
    ]
   ],
   [
    [
     "Юлиус",
     "Julius",
     "Юліус"
    ],
    [
     "Бирна",
     "Byrna",
     "Бірна"
    ],
    [
     "Судья",
     "Judge",
     "Суддя"
    ],
    [
     "Фолиант",
     "Folio",
     "Фоліант"
    ],
    [
     "Полярис",
     "Polaris",
     "Поляріс"
    ]
   ],
   [
    [
     "Юлиус",
     "Julius",
     "Юліус"
    ],
    [
     "Судья",
     "Judge",
     "Суддя"
    ],
    [
     "Фолиант",
     "Folio",
     "Фоліант"
    ],
    [
     "Айзек",
     "Isaac",
     "Айзек"
    ],
    [
     "Полярис",
     "Polaris",
     "Поляріс"
    ]
   ]
  ]
 },
 {
  "name": [
   "Юлиус",
   "Julius",
   "Юліус"
  ],
  "rank": 8,
  "teams": [
   [
    [
     "Юлиус",
     "Julius",
     "Юліус"
    ],
    [
     "Бирна",
     "Byrna",
     "Бірна"
    ],
    [
     "Фолиант",
     "Folio",
     "Фоліант"
    ],
    [
     "Полярис",
     "Polaris",
     "Поляріс"
    ],
    [
     "Эйден",
     "Aidan",
     "Ейден"
    ]
   ],
   [
    [
     "Юлиус",
     "Julius",
     "Юліус"
    ],
    [
     "Бирна",
     "Byrna",
     "Бірна"
    ],
    [
     "Судья",
     "Judge",
     "Суддя"
    ],
    [
     "Фолиант",
     "Folio",
     "Фоліант"
    ],
    [
     "Полярис",
     "Polaris",
     "Поляріс"
    ]
   ],
   [
    [
     "Юлиус",
     "Julius",
     "Юліус"
    ],
    [
     "Судья",
     "Judge",
     "Суддя"
    ],
    [
     "Фолиант",
     "Folio",
     "Фоліант"
    ],
    [
     "Айзек",
     "Isaac",
     "Айзек"
    ],
    [
     "Полярис",
     "Polaris",
     "Поляріс"
    ]
   ],
   [
    [
     "Юлиус",
     "Julius",
     "Юліус"
    ],
    [
     "Судья",
     "Judge",
     "Суддя"
    ],
    [
     "Небула",
     "Nebula",
     "Небула"
    ],
    [
     "Айзек",
     "Isaac",
     "Айзек"
    ],
    [
     "Ева",
     "Eva",
     "Єва"
    ]
   ]
  ]
 },
 {
  "name": [
   "Судья",
   "Judge",
   "Суддя"
  ],
  "rank": 9,
  "teams": [
   [
    [
     "Юлиус",
     "Julius",
     "Юліус"
    ],
    [
     "Бирна",
     "Byrna",
     "Бірна"
    ],
    [
     "Судья",
     "Judge",
     "Суддя"
    ],
    [
     "Фолиант",
     "Folio",
     "Фоліант"
    ],
    [
     "Полярис",
     "Polaris",
     "Поляріс"
    ]
   ],
   [
    [
     "Юлиус",
     "Julius",
     "Юліус"
    ],
    [
     "Судья",
     "Judge",
     "Суддя"
    ],
    [
     "Фолиант",
     "Folio",
     "Фоліант"
    ],
    [
     "Айзек",
     "Isaac",
     "Айзек"
    ],
    [
     "Полярис",
     "Polaris",
     "Поляріс"
    ]
   ],
   [
    [
     "Юлиус",
     "Julius",
     "Юліус"
    ],
    [
     "Судья",
     "Judge",
     "Суддя"
    ],
    [
     "Небула",
     "Nebula",
     "Небула"
    ],
    [
     "Айзек",
     "Isaac",
     "Айзек"
    ],
    [
     "Ева",
     "Eva",
     "Єва"
    ]
   ]
  ]
 },
 {
  "name": [
   "Тесак",
   "Cleaver",
   "Тесак"
  ],
  "rank": 10,
  "teams": [
   [
    [
     "Тесак",
     "Cleaver",
     "Тесак"
    ],
    [
     "Бирна",
     "Byrna",
     "Бірна"
    ],
    [
     "Дориан",
     "Dorian",
     "Доріан"
    ],
    [
     "Кендл",
     "Kendle",
     "Кендл"
    ],
    [
     "Эйден",
     "Aidan",
     "Ейден"
    ]
   ]
  ],
  "skins": "Masquerade:arm,Beach:md,Barbarian:hp,Default:str,Lunar:tough,Champion:pa,Inner Demons:hp",
  "glyph": "arm hp md str pa",
  "art": "weapon book ring",
  "relic": [
   [
    1,
    "Чистый урон по области",
    "Area pure damage",
    "Чиста шкода по області"
   ],
   [
    10,
    "Снижение лечения противника",
    "Enemy healing reduction",
    "Зменшення лікування ворогів"
   ],
   [
    20,
    "Очищение при уроне от союзных навыков",
    "Cleanse on allied skill damage",
    "Очищення при шкоді від союзних умінь"
   ],
   [
    30,
    "Усиление урона за ближайших врагов",
    "Damage bonus per nearby enemy",
    "Бонус шкоди за ворогів поблизу"
   ]
  ],
  "src": "cleaver"
 }
];
const labels={
title:['Герои','Heroes','Герої'],search:['Поиск героя','Search heroes','Пошук героя'],period:['Мета: 23.11–20.12.2026','Meta: 23 Nov–20 Dec 2026','Мета: 23.11–20.12.2026'],back:['← Назад','← Back','← Назад'],all:['← Все герои','← All heroes','← Усі герої'],skins:['Приоритет обликов','Skin priority','Пріоритет образів'],glyph:['Приоритет символов','Glyph priority','Пріоритет символів'],art:['Приоритет артефактов','Artifact priority','Пріоритет артефактів'],tal:['Талисманы','Talismans','Талісмани'],relic:['Реликвии: эффекты','Relic milestones','Реліквії: ефекти'],teams:['Составы из меты','Meta teams','Склади з мети'],pending:['В подготовке','In preparation','У підготовці'],draft:['Рекомендации','Recommendations','Рекомендації'],note:['Приоритеты ориентировочные: зависят от состава, противника и выживаемости.','Priorities are approximate and depend on the team, opponent and survivability.','Пріоритети орієнтовні: залежать від складу, суперника та виживання.'],empty:['Герои не найдены','No heroes found','Героїв не знайдено'],calc:['Открыть калькулятор','Open calculator','Відкрити калькулятор'],level:['Ур.','Lv.','Рів.'],glyphNote:['Сначала равномерно до 40, затем по приоритету.','Develop all evenly to 40, then follow the priority.','Спочатку рівномірно до 40, потім за пріоритетом.'],skinNote:['Если облик недоступен, переходите к следующему.','Skip unavailable skins.','Якщо образ недоступний, переходьте до наступного.'],talNote:['Варианты для разных задач, не порядок вложений.','Options for different situations, not an investment order.','Варіанти для різних ситуацій, не порядок вкладень.'],partial:['Некоторые данные ещё проверяются.','Some details are still being verified.','Деякі дані ще перевіряються.']};
const lang=()=>['ru','en','uk'].includes(document.documentElement.lang)?document.documentElement.lang:'ru';
const loc=()=>({ru:0,en:1,uk:2})[lang()];
const tr=k=>labels[k][loc()];
const st=k=>stats[k]?.[loc()]||k;
const el=(tag,cls,txt)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(txt!==undefined)x.textContent=txt;return x;};
const btn=(txt,fn,cls='full-button')=>{const b=el('button',cls,txt);b.type='button';b.addEventListener('click',fn);return b;};
const norm=x=>String(x).toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').trim();
let page=null,button=null,title=null,search=null,period=null,list=null,detail=null,back=null,selected=null;
function card(key){const box=el('section','info-card hg-card');box.append(el('h3','',tr(key)));return box;}
function line(box,main,sub){const r=el('div','hg-row');r.append(el('span','',main));if(sub)r.append(el('small','',sub));box.append(r);}
function calc(box,id){box.append(btn(tr('calc'),()=>{if(owner())showPage(id)},'full-button hg-calc'));}
function renderList(){
if(!list||!owner())return;list.replaceChildren();const q=norm(search.value);
const matches=heroes.filter(h=>!q||h.name.some(n=>norm(n).startsWith(q)));
if(q)matches.sort((a,b)=>a.name[loc()].localeCompare(b.name[loc()],lang()));
for(const h of matches){const b=btn('',()=>{if(!owner())return;selected=h;renderDetail();},'full-button hg-hero');b.append(el('span','hg-rank',String(h.rank)),el('span','hg-name',h.name[loc()]),el('small','hg-status',h.skins?tr('draft'):tr('pending')),el('span','hg-arrow','›'));list.append(b);}
if(!matches.length)list.append(el('p','hint',tr('empty')));
}
function renderDetail(){
if(!page||!owner())return;
const h=selected;search.hidden=period.hidden=list.hidden=!!h;detail.hidden=!h;back.hidden=!!h;detail.replaceChildren();title.textContent=h?h.name[loc()]:tr('title');
if(!h){renderList();return;}
detail.append(btn(tr('all'),()=>{selected=null;search.value='';renderDetail()},'full-button hg-calc'));
detail.append(el('p','hint',tr('note')));
if(!h.skins||!h.tal)detail.append(el('p','hint',tr('partial')));
const ordered=(key,values,id,note)=>{const box=card(key);if(values){if(note)box.append(el('p','hint',tr(note)));values.forEach((v,i)=>line(box,(i+1)+'. '+v[0],v[1]));}else box.append(el('p','hint',tr('pending')));if(id)calc(box,id);detail.append(box);};
const pairs=s=>s?.split(',').map(p=>p.split(':'));
ordered('skins',pairs(h.skins)?.map(([name,k])=>[st(k),name]),'metaSkinCalculator','skinNote');
ordered('glyph',h.glyph?.split(' ').map(k=>[st(k)]),'metaGlyphCalculator','glyphNote');
ordered('art',h.art?.split(' ').map(k=>[st(k)]),'metaArtifactCalculator');
const tal=card('tal');if(h.tal){tal.append(el('p','hint',tr('talNote')));for(const [name,keys] of pairs(h.tal))line(tal,keys.split(' ').map(st).join(' · '),name);}else tal.append(el('p','hint',tr('pending')));detail.append(tal);
const relic=card('relic');if(h.relic){for(const [lv,...desc] of h.relic)line(relic,desc[loc()],lv?tr('level')+' '+lv:'');}else relic.append(el('p','hint',tr('pending')));calc(relic,'metaRelicCalculator');detail.append(relic);
const teams=card('teams');for(const team of h.teams){const r=el('div','hg-team');for(const n of team)r.append(el('span',n[0]===h.name[0]?'hg-chosen':'',n[loc()]));teams.append(r);}if(!h.teams.length)teams.append(el('p','hint',tr('pending')));detail.append(teams);
}
function localize(){if(!page||!owner())return;button.textContent=tr('title');search.placeholder=tr('search');search.setAttribute('aria-label',tr('search'));period.textContent=tr('period');back.textContent=tr('back');renderDetail();}
function mount(){if(page||!owner())return;const home=document.getElementById('meta'),menu=home?.querySelector('.meta-tools');if(!menu)return;
button=btn(tr('title'),()=>{if(owner()){selected=null;search.value='';renderDetail();showPage(pageId);}},'full-button meta-tool');button.dataset.art='stats';button.setAttribute('data-no-translate','');button.id='metaHeroGuidesButton';menu.append(button);
page=el('section','page');page.id=pageId;page.setAttribute('data-no-translate','');
const style=el('style');style.textContent='#metaHeroGuides [hidden]{display:none!important}#metaHeroGuides .hg-search{width:100%;box-sizing:border-box;min-height:45px;padding:10px 12px;border:1px solid #536a7d;border-radius:10px;background:#112230;color:#dce7ed;font:inherit;font-size:16px;margin:6px 0}#metaHeroGuides .hg-hero{display:flex;align-items:center;text-align:left;gap:10px;margin:0 0 7px;min-height:53px;padding:10px}#metaHeroGuides .hg-rank{color:#e3c682;min-width:22px;text-align:center}#metaHeroGuides .hg-name{flex:1;min-width:0}#metaHeroGuides .hg-status{font-size:11px;color:#a8bdce;white-space:normal;text-align:right}#metaHeroGuides .hg-arrow{color:#b0c1ce}#metaHeroGuides .hg-card{margin:0 0 12px;padding:13px}#metaHeroGuides h3{margin:0 0 10px;color:#e3c682}#metaHeroGuides .hg-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 0;border-top:1px solid #405669;font-size:15px}#metaHeroGuides .hg-row small{color:#a8bdce;text-align:right;font-size:12px;max-width:45%;overflow-wrap:anywhere}#metaHeroGuides .hg-calc{margin-top:8px;min-height:44px;font-size:14px}#metaHeroGuides .hg-team{display:flex;flex-wrap:wrap;gap:5px;padding:8px 0;border-top:1px solid #405669}#metaHeroGuides .hg-team span{padding:7px 8px;border:1px solid #536a7d;border-radius:8px;background:#112230;font-size:13px}#metaHeroGuides .hg-team .hg-chosen{color:#e3c682;border-color:#e3c682}';
title=el('h2','section-title',tr('title'));title.dataset.art='stats';
search=el('input','hg-search');search.type='search';search.autocomplete='off';search.spellcheck=false;search.addEventListener('input',renderList);
period=el('p','hint');list=el('div');detail=el('div');back=btn(tr('back'),()=>showPage('meta'));page.append(style,title,search,period,list,detail,back);home.after(page);localize();}
function sync(){if(owner()){mount();return;}if(page){if(activePage()===pageId)showPage('meta');page.remove();button?.remove();page=button=null;selected=null;}}
hubParents[pageId]='meta';const oldRender=render;render=function(...args){const result=oldRender.apply(this,args);try{sync()}catch(e){console.warn('Hero guides:',e)}return result;};
const oldShow=showPage;showPage=function(id){if(id===pageId&&!owner())return;return oldShow.apply(this,arguments);};
document.getElementById('hubLang')?.addEventListener('change',localize);
sync();
})();
