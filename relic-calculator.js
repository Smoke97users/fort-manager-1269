// Hero Wars: Alliance (mobile): official relic costs, levels 0–30.
// https://support-hwa.nexters.com/hc/en-us/articles/28693395673490-Relics
(()=>{
 'use strict';
 const page=document.getElementById('metaRelicCalculator');
 if(!page)return;
 const q=s=>page.querySelector(s), from=q('#relic-from'), to=q('#relic-to'), hero=q('#relic-owned-hero'), universal=q('#relic-owned-universal');
 const bands=[20,40,60,100,150,200];
 const read=(input,fallback)=>input.validity.badInput?NaN:input.value===''?fallback:input.valueAsNumber;
 const validLevel=n=>Number.isInteger(n)&&n>=0&&n<=30;
 const validCount=n=>Number.isSafeInteger(n)&&n>=0;
 const numbers=()=>new Intl.NumberFormat(document.documentElement.lang==='en'?'en-US':document.documentElement.lang==='uk'?'uk-UA':'ru-RU');
 const write=(selector,n,fmt)=>{q(selector).textContent=fmt.format(n);};
 function cost(a,b){
  const unlock=a===0&&b>=1?50:0;
  let upgrade=0;
  for(let level=Math.max(2,a+1);level<=b;level++)upgrade+=bands[Math.floor((level-1)/5)];
  return {unlock,upgrade};
 }
 function update(){
  const a=read(from,0),b=read(to,30),fmt=numbers();
  const range=validLevel(a)&&validLevel(b),order=range&&b>=a,ok=range&&order;
  from.setAttribute('aria-invalid',String(!validLevel(a)));
  to.setAttribute('aria-invalid',String(!validLevel(b)||range&&!order));
  q('[data-relic-range]').hidden=range;
  q('[data-relic-order]').hidden=!range||order;
  q('[data-relic-result]').hidden=!ok;
  const requirements=[...page.querySelectorAll('[data-relic-requirement]')];
  for(const item of requirements){const lvl=Number(item.dataset.relicRequirement);item.hidden=!ok||a>=lvl||b<lvl;}
  q('[data-relic-requirements]').hidden=requirements.every(item=>item.hidden);
  const h=read(hero,0),u=read(universal,0),balanceOK=validCount(h)&&validCount(u);
  hero.setAttribute('aria-invalid',String(!validCount(h)));
  universal.setAttribute('aria-invalid',String(!validCount(u)));
  q('[data-relic-inventory-error]').hidden=balanceOK;
  q('[data-relic-missing]').hidden=!ok||!balanceOK;
  if(!ok)return;
  const {unlock,upgrade}=cost(a,b);
  write('[data-relic-total]',unlock+upgrade,fmt);
  write('[data-relic-unlock]',unlock,fmt);
  write('[data-relic-upgrade]',upgrade,fmt);
  q('[data-relic-unlock-wrap]').hidden=unlock===0;
  q('[data-relic-upgrade-wrap]').hidden=upgrade===0;
  if(!balanceOK)return;
  const needHero=Math.max(0,unlock-h);
  const heroForUpgrade=Math.max(0,h-unlock);
  const needAny=Math.max(0,upgrade-heroForUpgrade-u);
  write('[data-relic-missing-total]',needHero+needAny,fmt);
  write('[data-relic-missing-hero]',needHero,fmt);
  write('[data-relic-missing-any]',needAny,fmt);
  q('[data-relic-missing-hero-wrap]').hidden=needHero===0;
  q('[data-relic-missing-any-wrap]').hidden=needAny===0;
 }
 for(const input of [from,to,hero,universal])input.addEventListener('input',update);
 document.getElementById('hubLang')?.addEventListener('change',()=>setTimeout(update,0));
 update();
})();
