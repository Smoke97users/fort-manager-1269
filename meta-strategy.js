/* Dated public community data for Hero Wars: Alliance. No external API or runtime fetching.
   Update the ranking period, scores, team records and source links here when a new report is available. */
(function(){
'use strict';
const ranking={period:'26.10–22.11.2026 · Защиты от 700 000 мощи',source:'https://hw-warden.com/hw/seasons/34',heroes:[
 ['Эйден',93.2],['Бирна',92.7],['Дориан',89.9],['Гус',88.9],['Тесак',87.6],
 ['Кендл',86.5],['Электра фон Грейв',86.0],['Полярис',85.9],['Небула',85.0],['Кроу',84.5]
]};
const sources={
 olympus:{title:'Источник: Olympus Alliance · 16.12.2026',url:'https://herowars-olympus.com/new-aidan-team-guide-2026/'},
 bastion:{title:'Источник: Le Bastion (гайд сообщества)',url:'https://lebastionhwa.fr/en/team-comps/'}
};
const groups=[
 {name:'Хаос',teams:[
  {title:'Кендл и Тесак',heroes:['Тесак','Бирна','Эйден','Кендл','Дориан'],source:'olympus'}
 ]},
 {name:'Прогресс',teams:[
  {title:'Юлиус и Ева',heroes:['Юлиус','Айзек','Судья','Небула','Ева'],source:'bastion'}
 ]},
 {name:'Смешанные составы',teams:[
  {title:'Кейла и Эйден',heroes:['Юлиус','Кейла','Эйден','Фолиант','Полярис'],source:'olympus'},
  {title:'Леонель',heroes:['Леонель','Бирна','Гус','Полярис','Эйден'],source:'olympus'},
  {title:'Кроу и Кендл',heroes:['Кроу','Кендл','Бирна','Юлиус','Эйден'],source:'bastion'},
  {title:'Ева и Сатори',heroes:['Ева','Сатори','Бирна','Каскад','Лиэн'],source:'bastion'}
 ]}
];
const node=(tag,value,cls)=>{const e=document.createElement(tag);if(value!==undefined)e.textContent=value;if(cls)e.className=cls;return e;};
const link=(label,url)=>{const a=node('a',label,'meta-source');a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;};
const card=()=>node('div',undefined,'meta-strategy-card');
const own=()=>state?.user?.server_role==='owner';
window.setMetaStrategyTab=function(tab){
 if(!own()||!['rank','teams'].includes(tab))return;
 for(const [key,cap] of [['rank','Rank'],['teams','Teams']]){
  document.getElementById('metaStrategy'+cap).hidden=key!==tab;
  document.getElementById('metaStrategy'+cap+'Tab').setAttribute('aria-pressed',String(key===tab));
 }
};
window.renderMetaStrategy=function(){
 if(!own())return;
 const rank=document.getElementById('metaStrategyRank'),teams=document.getElementById('metaStrategyTeams');
 if(rank.childElementCount)return;
 const c=card();c.append(node('h3','Рейтинг Арены по данным Warden'),node('p',ranking.period),node('p','Балл Warden (0–100), не процент побед.'));
 for(const [i,[name,score]] of ranking.heroes.entries()){const row=node('div',undefined,'meta-rank-row');row.append(node('span',String(i+1),'meta-rank-place'),node('span',name,'meta-hero-name'),node('span',score.toFixed(1),'meta-rank-score'));c.append(row);}
 c.append(link('Отчёт за завершённый сезон',ranking.source));rank.append(c);
 const intro=card();intro.append(node('h3','Рекомендованные составы сообщества'),node('p','Подборки из открытых гайдов, не рейтинг по победам. Эффективность зависит от прокачки и противника.'),node('p','Данные добавлены 21.12.2026'));teams.append(intro);
 for(const group of groups){const g=card();g.append(node('h3',group.name));for(const team of group.teams){const t=node('div',undefined,'meta-team'),list=node('div',undefined,'meta-team-heroes');t.append(node('h4',team.title));for(const hero of team.heroes)list.append(node('span',hero));const src=sources[team.source];t.append(list,link(src.title,src.url));g.append(t);}teams.append(g);}
};
if(own()&&document.body.dataset.page==='metaStrategy')window.renderMetaStrategy();
})();
