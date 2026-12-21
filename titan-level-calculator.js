// Hero Wars: Alliance (mobile), titan level 1–120. Costs per target level.
// Community costs: https://theriagames.com/hero-wars-alliance/calculators/titan-level
// Level bands cross-checked against the published level table; direct emerald cost = potions / 5.
(()=>{
 'use strict';
 const page=document.getElementById('metaTitanLevelCalculator');
 if(!page)return;
 const bands=[[2,31,100,10],[32,51,440,50],[52,71,1490,100],[72,82,3590,200],[83,100,5990,400],[101,110,13390,600],[111,120,19590,800]];
 const q=s=>page.querySelector(s), rows=[...page.querySelectorAll('[data-titan-row]')].map(row=>({row,heading:row.querySelector('[data-titan-heading]'),from:row.querySelector('[data-titan-from]'),to:row.querySelector('[data-titan-to]'),cost:row.querySelector('[data-titan-row-cost]'),potions:row.querySelector('[data-titan-potions]'),range:row.querySelector('[data-titan-range]'),order:row.querySelector('[data-titan-order]')}));
 const apply=q('#titan-apply-all'),owned=q('#titan-owned'),buttons=[...page.querySelectorAll('[data-titan-mode]')];let mode='one';
 const read=(input,fallback)=>input.validity.badInput?NaN:input.value===''?fallback:input.valueAsNumber;
 const valid=n=>Number.isInteger(n)&&n>=1&&n<=120;
 const numbers=()=>new Intl.NumberFormat(document.documentElement.lang==='en'?'en-US':document.documentElement.lang==='uk'?'uk-UA':'ru-RU');
 function cost(from,to){
  let total=0;for(let l=from+1;l<=to;l++){const [start,,first,step]=bands.find(b=>l>=b[0]&&l<=b[1]);total+=first+(l-start)*step;}return total;
 }
 function sync(){
  const linked=mode==='all'&&apply.checked;
  for(const r of rows.slice(1)){r.from.readOnly=linked;r.to.readOnly=linked;if(linked){r.from.value=rows[0].from.value;r.to.value=rows[0].to.value;}}
 }
 function update(){
  const fmt=numbers();let total=0,allValid=true;
  const active=mode==='all'?rows:[rows[0]];
  for(const r of active){
   const a=read(r.from,1),b=read(r.to,120),range=valid(a)&&valid(b),order=range&&b>=a,ok=range&&order;
   r.from.setAttribute('aria-invalid',String(!valid(a)));r.to.setAttribute('aria-invalid',String(!valid(b)||range&&!order));
   r.range.hidden=range;r.order.hidden=!range||order;r.cost.hidden=mode!=='all'||!ok;
   if(!ok){allValid=false;continue;}
   const n=cost(a,b);r.potions.textContent=fmt.format(n);total+=n;
  }
  q('[data-titan-result]').hidden=!allValid;
  q('[data-titan-total]').textContent=fmt.format(total);
  q('[data-titan-emeralds]').textContent=fmt.format(total/5);
  const balance=read(owned,0),balanceOK=Number.isSafeInteger(balance)&&balance>=0;
  owned.setAttribute('aria-invalid',String(!balanceOK));
  q('[data-titan-inventory-error]').hidden=balanceOK;
  q('[data-titan-missing]').hidden=!allValid||!balanceOK;
  if(balanceOK)q('[data-titan-missing-count]').textContent=fmt.format(Math.max(0,total-balance));
 }
 function render(){
  const all=mode==='all';
  q('[data-titan-apply-wrap]').hidden=!all;
  for(const [i,r] of rows.entries()){r.row.hidden=!all&&i!==0;r.heading.hidden=!all;}
  for(const b of buttons){const selected=b.dataset.titanMode===mode;b.classList.toggle('selected',selected);b.setAttribute('aria-pressed',String(selected));}
  sync();update();
 }
 for(const b of buttons)b.addEventListener('click',()=>{mode=b.dataset.titanMode;render();});
 for(const r of rows)for(const i of [r.from,r.to])i.addEventListener('input',()=>{sync();update();});
 apply.addEventListener('change',()=>{sync();update();});owned.addEventListener('input',update);
 document.getElementById('hubLang')?.addEventListener('change',()=>setTimeout(update,0));
 render();
})();
