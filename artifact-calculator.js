// Hero Wars: Alliance (mobile): artifact levels 1–100, weapon/book/ring.
// Each chest contains one choice of tier of its own material, not Airship random rewards.
(()=>{
 'use strict';
 const bands=[{end:25,yield:12,cost:l=>2*l-1},{end:50,yield:7,cost:l=>l+4},{end:70,yield:4,cost:l=>l-21},{end:85,yield:3,cost:l=>l-41},{end:100,yield:2,cost:l=>l-56}];
 const page=document.getElementById('metaArtifactCalculator');
 if(!page)return;
 const q=s=>page.querySelector(s),qa=s=>[...page.querySelectorAll(s)];
 const cards=qa('[data-artifact-card]').map(row=>({row,kind:row.dataset.artifactCard,from:row.querySelector('[data-artifact-from]'),to:row.querySelector('[data-artifact-to]'),table:row.querySelector('[data-artifact-table]'),tiers:[...row.querySelectorAll('[data-artifact-tier]')].map(r=>({row:r,cost:r.querySelector('[data-artifact-cost]'),chests:r.querySelector('[data-artifact-chests]')})),result:row.querySelector('[data-artifact-result]'),total:row.querySelector('[data-artifact-count]'),rangeError:row.querySelector('[data-artifact-range-error]'),orderError:row.querySelector('[data-artifact-order-error]')}));
 const apply=q('#artifact-apply-all'),applyWrap=q('[data-artifact-apply-wrap]'),types=q('[data-artifact-types]'),overall=q('[data-artifact-overall]'),overallCount=q('[data-artifact-overall-count]');
 const modeButtons=qa('[data-artifact-mode]'),kindButtons=qa('[data-artifact-kind]');
 let mode='one',kind='weapon';
 const activeCards=()=>mode==='all'?cards:cards.filter(c=>c.kind===kind);
 const format=()=>new Intl.NumberFormat(document.documentElement.lang==='en'?'en-US':document.documentElement.lang==='uk'?'uk-UA':'ru-RU');
 const number=(input,fallback)=>input.validity.badInput?NaN:input.value===''?fallback:input.valueAsNumber;
 const valid=n=>Number.isInteger(n)&&n>=1&&n<=100;
 function sync(){
  const linked=mode==='all'&&apply.checked;
  for(const card of cards.slice(1)){
   card.from.readOnly=linked;card.to.readOnly=linked;
   if(linked){card.from.value=cards[0].from.value;card.to.value=cards[0].to.value;}
  }
 }
 function update(){
  const fmt=format();let sum=0,allValid=true;
  for(const c of activeCards()){
   const from=number(c.from,1),to=number(c.to,100);
   const rangeOK=valid(from)&&valid(to),orderOK=rangeOK&&to>=from,ok=rangeOK&&orderOK;
   c.from.setAttribute('aria-invalid',String(!valid(from)));
   c.to.setAttribute('aria-invalid',String(!valid(to)||rangeOK&&!orderOK));
   c.rangeError.hidden=rangeOK;c.orderError.hidden=!rangeOK||orderOK;
   c.table.hidden=!ok||from===to;c.result.hidden=!ok;
   if(!ok){allValid=false;c.total.textContent='—';continue;}
   const totals=bands.map(()=>0);
   for(let level=from+1;level<=to;level++){
    const i=bands.findIndex(b=>level<=b.end);
    totals[i]+=bands[i].cost(level);
   }
   let total=0;
   for(const [i,t] of c.tiers.entries()){
    const n=totals[i],chests=Math.ceil(n/bands[i].yield);
    t.row.hidden=n===0;t.cost.textContent=fmt.format(n);t.chests.textContent=fmt.format(chests);total+=chests;
   }
   c.total.textContent=fmt.format(total);sum+=total;
  }
  overall.hidden=mode!=='all'||!allValid;overallCount.textContent=allValid?fmt.format(sum):'—';
 }
 function render(){
  types.hidden=mode!=='one';applyWrap.hidden=mode!=='all';
  for(const b of modeButtons){const selected=b.dataset.artifactMode===mode;b.classList.toggle('selected',selected);b.setAttribute('aria-pressed',String(selected));}
  for(const b of kindButtons){const selected=b.dataset.artifactKind===kind;b.classList.toggle('selected',selected);b.setAttribute('aria-pressed',String(selected));}
  for(const c of cards)c.row.hidden=mode==='one'&&c.kind!==kind;
  sync();update();
 }
 for(const b of modeButtons)b.addEventListener('click',()=>{mode=b.dataset.artifactMode;render();});
 for(const b of kindButtons)b.addEventListener('click',()=>{kind=b.dataset.artifactKind;render();});
 for(const c of cards)for(const input of [c.from,c.to])input.addEventListener('input',()=>{sync();update();});
 apply.addEventListener('change',()=>{sync();update();});
 document.getElementById('hubLang')?.addEventListener('change',()=>setTimeout(update,0));
 render();
})();
