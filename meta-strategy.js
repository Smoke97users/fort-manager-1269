/* Dated public community data for Hero Wars: Alliance. No external API or runtime fetching.
   Update the ranking period, scores, team records and source links here when a new report is available. */
(function(){
'use strict';
const ranking={"period":"23.11–20.12.2026 · Защиты от 700 000 мощи","source":"https://hw-warden.com/hw/seasons/35","heroes":[["Бирна",91],["Эйден",90.6],["Дориан",88.9],["Гус",88.1],["Небула",87.2],["Ева",86.1],["Полярис",86],["Юлиус",85.7],["Судья",85.6],["Тесак",85.6]]};
const sources={arena:ranking.source,bastion:'https://lebastionhwa.fr/en/team-comps/'};
const groups=[
 {name:'Топ-10 защит Арены',teams:[{"title":"Леонель","school":"Смешанный состав","score":99,"heroes":["Леонель","Бирна","Гус","Полярис","Эйден"],"rank":1,"source":"arena"},{"title":"Юлиус и Фолиант","school":"Прогресс","score":96.6,"heroes":["Юлиус","Бирна","Фолиант","Полярис","Эйден"],"rank":2,"source":"arena"},{"title":"Юлиус, Судья и Бирна","school":"Прогресс","score":95.5,"heroes":["Юлиус","Бирна","Судья","Фолиант","Полярис"],"rank":3,"source":"arena"},{"title":"Юлиус, Судья и Айзек","school":"Прогресс","score":95.1,"heroes":["Юлиус","Судья","Фолиант","Айзек","Полярис"],"rank":4,"source":"arena"},{"title":"Кендл и Тесак","school":"Хаос","score":94.9,"heroes":["Тесак","Бирна","Дориан","Кендл","Эйден"],"rank":5,"source":"arena"},{"title":"Юлиус и Ева","school":"Прогресс","score":94.5,"heroes":["Юлиус","Судья","Небула","Айзек","Ева"],"rank":6,"source":"arena"},{"title":"Леонель и Айрис","school":"Смешанный состав","score":93.5,"heroes":["Леонель","Бирна","Темпус","Айрис","Эйден"],"rank":7,"source":"arena"},{"title":"Кейла и Эйден","school":"Смешанный состав","score":93.2,"heroes":["Юлиус","Кейла","Фолиант","Полярис","Эйден"],"rank":8,"source":"arena"},{"title":"Электра и Дориан","school":"Смешанный состав","score":92.9,"heroes":["Электра фон Грейв","Бирна","Темпус","Айрис","Дориан"],"rank":9,"source":"arena"},{"title":"Электра и Полярис","school":"Смешанный состав","score":92.9,"heroes":["Электра фон Грейв","Бирна","Темпус","Айрис","Полярис"],"rank":10,"source":"arena"}]},
 {name:'Дополнительные составы',description:'Рекомендации сообщества, не рейтинг Арены.',teams:[{"title":"Кроу и Кендл","school":"Смешанный состав","heroes":["Кроу","Кендл","Бирна","Юлиус","Эйден"],"source":"bastion"},{"title":"Ева и Сатори","school":"Смешанный состав","heroes":["Ева","Сатори","Бирна","Каскад","Лиэн"],"source":"bastion"}]}
];
const node=(tag,value,cls)=>{const e=document.createElement(tag);if(value!==undefined)e.textContent=value;if(cls)e.className=cls;return e;};
const card=()=>node('div',undefined,'meta-strategy-card');
window.setMetaStrategyTab=function(tab){
 if(!['rank','teams'].includes(tab))return;
 for(const [key,cap] of [['rank','Rank'],['teams','Teams']]){
  document.getElementById('metaStrategy'+cap).hidden=key!==tab;
  document.getElementById('metaStrategy'+cap+'Tab').setAttribute('aria-pressed',String(key===tab));
 }
};
window.renderMetaStrategy=function(){
 const rank=document.getElementById('metaStrategyRank'),teams=document.getElementById('metaStrategyTeams');
 if(rank.childElementCount)return;
 const c=card(),head=node('div',undefined,'meta-rank-head');head.append(node('h3','Рейтинг Арены'),node('p',ranking.period),node('p','Сводный балл (0–100), не процент побед.'));c.append(head);
 for(const [i,[name,score]] of ranking.heroes.entries()){const row=node('div',undefined,'meta-rank-row');row.append(node('span',String(i+1),'meta-rank-place'),node('span',name,'meta-hero-name'),node('span',score.toFixed(1),'meta-rank-score'));c.append(row);}
 rank.append(c);
 const intro=node('div',undefined,'meta-strategy-intro');intro.append(node('p',ranking.period),node('p','Сводный балл (0–100), не процент побед.'));teams.append(intro);
 for(const group of groups){
 const g=node('section',undefined,'meta-team-group');g.append(node('h3',group.name,'meta-group-title'));
 if(group.description)g.append(node('p',group.description,'meta-group-note'));
 for(const team of group.teams){
  const t=node('div',undefined,'meta-team'),list=node('div',undefined,'meta-team-heroes'),heading=node('div',undefined,'meta-team-heading'),title=node('div',undefined,'meta-team-title'),h4=node('h4');
  if(team.rank)h4.append(node('span',String(team.rank)+'.','meta-team-place'));
  h4.append(node('span',team.title));title.append(h4,node('p',team.school,'meta-team-school'));heading.append(title);
  if(team.score!==undefined)heading.append(node('span',team.score.toFixed(1),'meta-rank-score'));
  t.append(heading);for(const hero of team.heroes)list.append(node('span',hero));t.append(list);g.append(t);
 }
 teams.append(g);
}
};
window.renderMetaStrategy();
})();
