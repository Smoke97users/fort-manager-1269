// Hero Wars: Alliance (mobile). Cumulative costs indexed by target level.
// Community-observed level values (August 2026): Theria Games titan-skin and titan-artifact-level calculators.
// Default, Primordial and Biomech skin leveling uses the same cost; acquisition excluded.
// Artifact levels use Fairy Dust + Gold OR direct Emeralds. Evolution uses individual fragments.
(()=>{
 'use strict';
 const skin=[0,335,670,1005,1340,1675,2090,2505,2920,3335,3750,4275,4800,5325,5850,6375,7040,7705,8370,9035,9700,10590,11480,12370,13260,14150,15400,16650,17900,19150,20400,22080,23760,25440,27120,28800,31165,33530,35895,38260,40625,43890,47155,50420,53685,56950,61655,66360,71065,75770,80475,87335,94195,101055,107915,114775,125090,135405,145720,156035,166350];
 const artifacts=[[0,0,0],[25,20000,36],[60,42200,76],[100,65600,118],[150,90200,173],[212,116200,253],[278,143600,339],[346,172400,427],[418,202800,521],[494,234800,619],[572,268500,721],[654,304000,827],[740,341400,939],[830,380800,1057],[924,422300,1179],[1022,466100,1309],[1126,512200,1444],[1236,560800,1589],[1351,612000,1739],[1471,665900,1894],[1596,722700,2059],[1726,782600,2229],[1861,845700,2404],[2001,912200,2584],[2151,982200,2779],[2306,1056000,2984],[2466,1133800,3194],[2636,1215700,3414],[2816,1302000,3649],[3001,1392900,3889],[3196,1488700,4149],[3401,1589700,4419],[3616,1695700,4704],[3836,1807700,4994],[4066,1925700,5294],[4306,2049700,5614],[4566,2180700,5954],[4836,2318700,6314],[5116,2464700,6684],[5406,2617700,7074],[5716,2779700,7484],[6036,2949700,7914],[6376,3128700,8364],[6726,3317700,8834],[7096,3516700,9324],[7476,3726700,9834],[7876,3947700,10374],[8296,4180700,10934],[8736,4425700,11524],[9196,4683700,12144],[9676,4955700,12784],[10176,5242700,13454],[10706,5544700,14164],[11256,5862700,14904],[11836,6198700,15684],[12436,6552700,16494],[13066,6925700,17344],[13726,7317700,18234],[14416,7731700,19164],[15146,8167700,20154],[15906,8626700,21184],[16696,9110700,22254],[17526,9620700,23384],[18396,10157700,24564],[19306,10723700,25804],[20256,11319700,27094],[21256,11947700,28454],[22296,12609700,29874],[23386,13306700,31364],[24526,14040700,32924],[25716,14814700,34554],[26966,15629700,36264],[28276,16488700,38064],[29646,17393700,39944],[31076,18347700,41914],[32576,19347700,43974],[34146,20407700,46134],[35786,21527700,48394],[37506,22707700,50764],[39296,23947700,53244],[41176,25247700,55844],[43146,26617700,58574],[45206,28067700,61434],[47356,29597700,64424],[49606,31207700,67554],[51966,32897700,70834],[54426,34677700,74264],[57006,36557700,77864],[59706,38537700,81634],[62526,40627700,85574],[65476,42827700,89704],[68566,45147700,94034],[71806,47587700,98574],[75196,50157700,103334],[78736,52867700,108314],[82446,55727700,113534],[86326,58737700,119004],[90386,61907700,124734],[94636,65247700,130734],[99076,68767700,137014],[103726,72477700,143604],[108586,76387700,150504],[113676,80507700,157734],[119006,84847700,165314],[124576,89417700,173244],[130406,94227700,181554],[136506,99297700,190264],[142896,104637700,199394],[149576,110267700,208954],[156566,116197700,218974],[163886,122447700,229474],[171536,129037700,240464],[179546,135977700,251984],[187926,143287700,264054],[196696,150987700,276704],[205876,159097700,289964],[215476,167647700,303854],[225526,176657700,318414],[236036,186147700,333664],[247036,196147700,349642]];
 const stars=[0,15,315,1215,2715,7215,22215];
 const configs={skin:{min:0,max:60,table:skin.map(v=>[v])},level:{min:1,max:120,table:artifacts},star:{min:0,max:6,table:stars.map(v=>[v])}};
 const fmt=()=>new Intl.NumberFormat(document.documentElement.lang==='en'?'en-US':document.documentElement.lang==='uk'?'uk-UA':'ru-RU');
 const read=(el,empty)=>el.validity.badInput?NaN:el.value===''?empty:el.valueAsNumber;
 for(const id of ['metaTitanSkinCalculator','metaTitanArtifactCalculator']){
  const page=document.getElementById(id);if(!page)continue;
  const q=s=>page.querySelector(s), modes=[...page.querySelectorAll('[data-tc-mode]')], tabs=[...page.querySelectorAll('[data-tc-tab]')];
  const panels=[...page.querySelectorAll('[data-tc-panel]')].map(panel=>{
   const name=panel.dataset.tcPanel,config=configs[name],p=s=>panel.querySelector(s);
   return {name,panel,config,p,apply:p('[data-tc-apply]'),owned:p('[data-tc-owned]'),rows:[...panel.querySelectorAll('[data-tc-row]')].map(row=>({row,heading:row.querySelector('[data-tc-heading]'),from:row.querySelector('[data-tc-from]'),to:row.querySelector('[data-tc-to]'),cost:row.querySelector('[data-tc-cost]'),values:[...row.querySelectorAll('[data-tc-value]')],range:row.querySelector('[data-tc-range]'),order:row.querySelector('[data-tc-order]')})),totals:[...panel.querySelectorAll('[data-tc-total]')]};
  });
  let mode='one',tab=panels[0].name;
  function refresh(item){
   const {panel,config,p,rows,totals,apply,owned}=item,{min,max,table}=config,all=mode==='all',linked=all&&apply.checked;
   const format=fmt(),sum=Array(table[0].length).fill(0);let okAll=true;
   p('[data-tc-apply-wrap]').hidden=!all;
   rows.forEach((r,i)=>{
    r.row.hidden=!all&&i!==0;r.heading.hidden=!all;
    if(i>0){r.from.readOnly=linked;r.to.readOnly=linked;if(linked){r.from.value=rows[0].from.value;r.to.value=rows[0].to.value;}}
    if(r.row.hidden)return;
    const a=read(r.from,min),b=read(r.to,max),valid=v=>Number.isInteger(v)&&v>=min&&v<=max,range=valid(a)&&valid(b),order=range&&b>=a,ok=range&&order;
    r.from.setAttribute('aria-invalid',String(!valid(a)));r.to.setAttribute('aria-invalid',String(!valid(b)||range&&!order));
    r.range.hidden=range;r.order.hidden=!range||order;r.cost.hidden=!all||!ok;
    if(!ok){okAll=false;return;}
    const v=table[b-min].map((n,j)=>n-table[a-min][j]);v.forEach((n,j)=>{sum[j]+=n;r.values[j].textContent=format.format(n);});
   });
   p('[data-tc-result]').hidden=!okAll;
   totals.forEach((el,j)=>el.textContent=format.format(sum[j]));
   if(owned){
    const n=read(owned,0),valid=Number.isSafeInteger(n)&&n>=0;owned.setAttribute('aria-invalid',String(!valid));p('[data-tc-owned-error]').hidden=valid;p('[data-tc-missing]').hidden=!okAll||!valid;
    if(valid)p('[data-tc-missing-value]').textContent=format.format(Math.max(0,sum[0]-n));
   }
  }
  function update(){for(const item of panels){item.panel.hidden=item.name!==tab;refresh(item);}for(const b of [...modes,...tabs]){const selected=b.hasAttribute('data-tc-mode')?b.dataset.tcMode===mode:b.dataset.tcTab===tab;b.classList.toggle('selected',selected);b.setAttribute('aria-pressed',String(selected));}}
  modes.forEach(b=>b.addEventListener('click',()=>{mode=b.dataset.tcMode;update();}));
  tabs.forEach(b=>b.addEventListener('click',()=>{tab=b.dataset.tcTab;update();}));
  for(const item of panels){for(const r of item.rows){r.from.addEventListener('input',()=>refresh(item));r.to.addEventListener('input',()=>refresh(item));}item.apply.addEventListener('change',()=>refresh(item));item.owned?.addEventListener('input',()=>refresh(item));}
  document.getElementById('hubLang')?.addEventListener('change',()=>setTimeout(update,0));
  update();
 }
})();
