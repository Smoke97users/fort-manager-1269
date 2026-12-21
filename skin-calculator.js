// Alliance mobile: cost of each target level, in blocks of five. Ordinary skin starts at level 1; acquisition not included.
(()=>{
 'use strict';
 const curves={base:[35,55,130,150,345,395,525,580,700,850,1050,1350],normal:[65,105,255,300,700,790,1050,1160,1270,1370,1460,1570]};
 const page=document.getElementById('metaSkinCalculator');
 if(!page)return;
 const formatter=()=>new Intl.NumberFormat(document.documentElement.lang==='en'?'en-US':document.documentElement.lang==='uk'?'uk-UA':'ru-RU');
 for(const card of page.querySelectorAll('[data-skin-curve]')){
  const kind=card.dataset.skinCurve, curve=curves[kind], min=kind==='base'?0:1;
  const from=card.querySelector('input[id$="-from"]'),to=card.querySelector('input[id$="-to"]'),out=card.querySelector('[data-skin-total]'),error=card.querySelector('[data-skin-error]');
  function update(){
   const current=from.valueAsNumber,target=to.valueAsNumber;
   const valid=Number.isInteger(current)&&Number.isInteger(target)&&current>=min&&target>=min&&current<=60&&target<=60;
   const ok=valid&&target>=current;
   from.setAttribute('aria-invalid',String(!valid&&(!Number.isInteger(current)||current<min||current>60)));
   to.setAttribute('aria-invalid',String(!ok));
   error.hidden=ok;
   if(!ok){out.textContent='—';error.textContent=valid?'Желаемый уровень должен быть не ниже текущего.':(min===0?'Укажите целые уровни от 0 до 60.':'Укажите целые уровни от 1 до 60.');return;}
   error.textContent='';
   let total=0;
   for(let level=current+1;level<=target;level++){total+=curve[Math.floor((level-1)/5)];}
   out.textContent=formatter().format(total);
  }
  from.addEventListener('input',update);to.addEventListener('input',update);
  document.getElementById('hubLang')?.addEventListener('change',()=>setTimeout(update,0));
  update();
 }
})();
