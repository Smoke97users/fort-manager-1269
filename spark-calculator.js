// Hero Wars: Alliance (mobile), Gift of the Elements, target levels 1–30.
// Community level data (Theria Games, Aug 2026; older mobile table agrees):
// https://theriagames.com/hero-wars-alliance/calculators/gift-of-elements
// Level 27 gold = 651,000. Official maximum stat gain is 720/360/360.
(()=>{
 'use strict';
 const page=document.getElementById('metaSparkCalculator');
 if(!page)return;
 const sparks=[250,260,270,280,290,800,840,880,920,960,1500,1560,1620,1680,1740,2300,2380,2460,2540,2620,3200,3300,3400,3500,3600,4200,4300,4400,4500,4600];
 const gold=[7000,7500,8000,8000,8500,44000,47500,51500,55000,59000,120500,128500,136500,144500,153000,239000,252500,266500,280500,294500,405500,426000,447000,468500,490000,627000,651000,675500,700000,725000];
 const q=s=>page.querySelector(s), from=q('#spark-from'), to=q('#spark-to'), owned=q('#spark-owned'), goldOwned=q('#spark-gold-owned');
 const read=(input,fallback)=>input.validity.badInput?NaN:input.value===''?fallback:input.valueAsNumber;
 const validLevel=n=>Number.isInteger(n)&&n>=0&&n<=30;
 const validCount=n=>Number.isSafeInteger(n)&&n>=0;
 const numbers=()=>new Intl.NumberFormat(document.documentElement.lang==='en'?'en-US':document.documentElement.lang==='uk'?'uk-UA':'ru-RU');
 const write=(selector,n,fmt,prefix='')=>{q(selector).textContent=prefix+fmt.format(n);};
 function update(){
  const a=read(from,0),b=read(to,30),fmt=numbers();
  const range=validLevel(a)&&validLevel(b),order=range&&b>=a,ok=range&&order;
  from.setAttribute('aria-invalid',String(!validLevel(a)));
  to.setAttribute('aria-invalid',String(!validLevel(b)||range&&!order));
  q('[data-spark-range]').hidden=range;
  q('[data-spark-order]').hidden=!range||order;
  q('[data-spark-result]').hidden=!ok;
  const s=read(owned,0),g=read(goldOwned,0),balanceOK=validCount(s)&&validCount(g);
  owned.setAttribute('aria-invalid',String(!validCount(s)));
  goldOwned.setAttribute('aria-invalid',String(!validCount(g)));
  q('[data-spark-inventory-error]').hidden=balanceOK;
  q('[data-spark-missing]').hidden=!ok||!balanceOK;
  if(!ok)return;
  let sparkCost=0,goldCost=0,primary=0;
  for(let level=a+1;level<=b;level++){
   sparkCost+=sparks[level-1];goldCost+=gold[level-1];
   primary+=4+8*Math.floor((level-1)/5);
  }
  write('[data-spark-total]',sparkCost,fmt);
  write('[data-spark-gold]',goldCost,fmt);
  write('[data-spark-primary]',primary,fmt,'+');
  write('[data-spark-secondary]',primary/2,fmt,'+');
  if(balanceOK){
   write('[data-spark-missing-sparks]',Math.max(0,sparkCost-s),fmt);
   write('[data-spark-missing-gold]',Math.max(0,goldCost-g),fmt);
  }
 }
 for(const i of [from,to,owned,goldOwned])i.addEventListener('input',update);
 document.getElementById('hubLang')?.addEventListener('change',()=>setTimeout(update,0));
 update();
})();
