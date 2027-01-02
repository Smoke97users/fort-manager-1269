(()=>{'use strict';
const ORIGIN='https://alliance-lab.tegzoy4ik.workers.dev';
let frame=null,dialog=null;
function owner(){return typeof state!=='undefined'&&state?.user?.server_role==='owner'&&!!window.Telegram?.WebApp?.initData;}
function closeLab(){if(frame){frame.remove();frame=null;}if(dialog?.open)dialog.close();}
function openLab(){if(!owner())return;closeLab();
 if(!dialog){dialog=document.createElement('dialog');dialog.id='allianceLabDialog';dialog.setAttribute('aria-label','Alliance Lab');Object.assign(dialog.style,{position:'fixed',inset:'0',width:'100%',maxWidth:'none',height:'100%',maxHeight:'none',margin:'0',padding:'0',border:'0',background:'#14212b',color:'#fff',overflow:'hidden'});const bar=document.createElement('div');Object.assign(bar.style,{height:'46px',display:'flex',alignItems:'center',justifyContent:'space-between',padding:'0 12px'});const title=document.createElement('strong');title.textContent='Alliance Lab';const close=document.createElement('button');close.type='button';close.textContent='← Назад';close.addEventListener('click',closeLab);bar.append(title,close);dialog.append(bar);dialog.addEventListener('close',()=>{if(frame){frame.remove();frame=null;}});document.body.append(dialog);}
 frame=document.createElement('iframe');frame.title='Alliance Lab';frame.referrerPolicy='no-referrer';Object.assign(frame.style,{display:'block',border:'0',width:'100%',height:'calc(100% - 46px)',background:'#14212b'});frame.src=ORIGIN+'/';dialog.append(frame);dialog.showModal();
}
window.addEventListener('message',e=>{if(!owner()||e.origin!==ORIGIN||!frame||e.source!==frame.contentWindow||e.data?.type!=='alliance-lab-ready')return;frame.contentWindow.postMessage({type:'alliance-lab-auth',initData:window.Telegram.WebApp.initData},ORIGIN);});
function syncLab(){const menu=document.querySelector('#home .menu');let btn=document.getElementById('allianceLabEntry');if(!owner()){btn?.remove();closeLab();return;}if(menu&&!btn){btn=document.createElement('button');btn.id='allianceLabEntry';btn.type='button';btn.dataset.art='board';const label=document.createElement('span');label.className='tile-label';label.textContent='Alliance Lab';btn.append(label);btn.addEventListener('click',openLab);menu.append(btn);}}
if(typeof render==='function'){const old=render;render=function(...args){const result=old.apply(this,args);syncLab();return result;};}
syncLab();
})();
