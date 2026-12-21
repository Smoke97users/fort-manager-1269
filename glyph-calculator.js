// Hero Wars: Alliance (mobile). Community-observed level costs; official cap rules.
// Rune stones: 16 five-level blocks. Rune spheres: first 8 class-rune upgrades unlock caps 45–80.
// The ninth upgrade (8,000 spheres) enhances the class rune but is not needed to unlock glyphs.
(()=>{
 'use strict';
 const stoneCosts=[150,240,570,660,1560,1770,2370,2610,3000,3300,3600,4050,4350,4650,4950,5850];
 const sphereCosts=[1000,1900,2800,3700,4600,5500,6400,7300];
 const validLevel=n=>Number.isInteger(n)&&n>=0&&n<=80;
 const capFor=level=>Math.max(40,5*Math.ceil(level/5));
 const stoneCost=(from,to)=>{
  let total=0;
  for(let level=from+1;level<=to;level++)total+=stoneCosts[Math.floor((level-1)/5)];
  return total;
 };
 function calculate(levels,selectedCap=40){
  if(![1,5].includes(levels.length)||levels.some(([a,b])=>!validLevel(a)||!validLevel(b)))return {error:'range'};
  if(levels.some(([a,b])=>b<a))return {error:'order'};
  const maxCurrent=Math.max(...levels.map(([a])=>a)), maxTarget=Math.max(...levels.map(([,b])=>b));
  const minCap=capFor(maxCurrent), cap=Math.max(minCap,selectedCap);
  const targetCap=capFor(maxTarget), prerequisite=targetCap-5;
  const spheres=targetCap>cap?sphereCosts.slice((cap-40)/5,(targetCap-40)/5).reduce((sum,c)=>sum+c,0):0;
  const individual=levels.map(([a,b])=>stoneCost(a,b));
  // If a target crosses the unlocked cap, all five glyphs must first reach the preceding cap.
  // With five glyphs selected, automatically include missing prerequisite upgrades once.
  const extra=levels.length===5&&spheres>0?levels.reduce((sum,[,b])=>sum+stoneCost(b,Math.max(b,prerequisite)),0):0;
  const inconsistent=cap>40&&levels.some(([a])=>a<cap-5);
  return {minCap,cap,maxTarget,prerequisite,spheres,individual,extra,stones:individual.reduce((sum,n)=>sum+n,0)+extra,inconsistent};
 }
 if(typeof document==='undefined'){if(typeof module!=='undefined')module.exports={calculate,stoneCost};return;}
 const page=document.getElementById('metaGlyphCalculator');
 if(!page)return;
 const q=selector=>page.querySelector(selector);
 const cards=[...page.querySelectorAll('[data-glyph-row]')].map(row=>({
  row,heading:row.querySelector('[data-glyph-heading]'),from:row.querySelector('[data-glyph-from]'),to:row.querySelector('[data-glyph-to]'),
  total:row.querySelector('[data-glyph-row-total]'),stones:row.querySelector('[data-glyph-row-stones]')
 }));
 const buttons=[...page.querySelectorAll('[data-glyph-mode]')];
 const capInput=q('#glyph-cap'),capWrap=q('[data-glyph-cap-wrap]'),stones=q('[data-glyph-stones]'),spheres=q('[data-glyph-spheres]'),sphereWrap=q('[data-glyph-spheres-wrap]');
 const extra=q('[data-glyph-extra]'),extraStones=q('[data-glyph-extra-stones]'),error=q('[data-glyph-error]'),orderError=q('[data-glyph-order-error]'),capError=q('[data-glyph-cap-error]'),note=q('[data-glyph-note]'),prerequisite=q('[data-glyph-prerequisite]');
 const applyAll=q('#glyph-apply-all'),applyWrap=q('[data-glyph-apply-wrap]');
 let mode='one',preferredCap=40;
 function syncLevels(){
  const linked=mode==='all'&&applyAll.checked;
  for(const card of cards.slice(1)){
   card.from.readOnly=linked;card.to.readOnly=linked;
   if(linked){card.from.value=cards[0].from.value;card.to.value=cards[0].to.value;}
  }
 }
 const formatter=()=>new Intl.NumberFormat(document.documentElement.lang==='en'?'en-US':document.documentElement.lang==='uk'?'uk-UA':'ru-RU');
 const visibleCards=()=>mode==='one'?cards.slice(0,1):cards;
 function update(){
  const active=visibleCards(),fmt=formatter(),levels=active.map(c=>[c.from.valueAsNumber,c.to.valueAsNumber]);
  const allCurrent=levels.map(([a])=>a).filter(validLevel),allTarget=levels.map(([,b])=>b).filter(validLevel);
  const minCap=capFor(Math.max(0,...allCurrent)),effectiveCap=Math.max(minCap,preferredCap);
  for(const option of capInput.options)option.disabled=Number(option.value)<minCap;
  capInput.value=String(effectiveCap);
  capWrap.hidden=Math.max(0,...allTarget)<=40;
  const result=calculate(levels,effectiveCap);
  for(const [i,c] of active.entries()){
   const [a,b]=levels[i];
   c.from.setAttribute('aria-invalid',String(!validLevel(a)));
   c.to.setAttribute('aria-invalid',String(!validLevel(b)||validLevel(a)&&b<a));
   c.total.hidden=mode!=='all';
   c.stones.textContent=validLevel(a)&&validLevel(b)&&b>=a?fmt.format(stoneCost(a,b)):'—';
  }
  error.hidden=result.error!=='range';orderError.hidden=result.error!=='order';
  if(result.error){
   stones.textContent='—';sphereWrap.hidden=true;extra.hidden=true;note.hidden=true;capError.hidden=true;
   capInput.setAttribute('aria-invalid','false');return;
  }
  stones.textContent=fmt.format(result.stones);
  extra.hidden=result.extra===0;extraStones.textContent=fmt.format(result.extra);
  sphereWrap.hidden=result.spheres===0;spheres.textContent=fmt.format(result.spheres);
  capError.hidden=!result.inconsistent||capWrap.hidden;capInput.setAttribute('aria-invalid',String(!capError.hidden));
  note.hidden=mode!=='one'||result.spheres===0;
  prerequisite.textContent=String(result.prerequisite);
 }
 function setMode(next){
  mode=next;
  applyWrap.hidden=mode!=='all';
  syncLevels();
  for(const b of buttons){const selected=b.dataset.glyphMode===mode;b.classList.toggle('selected',selected);b.setAttribute('aria-pressed',String(selected));}
  for(const [i,c] of cards.entries()){c.row.hidden=mode==='one'&&i!==0;c.heading.hidden=mode==='one';c.total.hidden=mode==='one';}
  update();
 }
 for(const button of buttons)button.addEventListener('click',()=>setMode(button.dataset.glyphMode));
 for(const card of cards){
  for(const input of [card.from,card.to]){
   input.placeholder='0';
   let clearedZero=false;
   input.addEventListener('focus',()=>{
    clearedZero=!input.readOnly&&input.value==='0';
    if(clearedZero)input.value='';
   });
   input.addEventListener('input',()=>{syncLevels();update();});
   input.addEventListener('blur',()=>{
    if(clearedZero&&input.value==='')input.value='0';
    clearedZero=false;syncLevels();update();
   });
  }
 }
 applyAll.addEventListener('change',()=>{syncLevels();update();});
 capInput.addEventListener('change',()=>{preferredCap=Number(capInput.value);update();});
 document.getElementById('hubLang')?.addEventListener('change',()=>setTimeout(update,0));
 setMode('one');
})();
