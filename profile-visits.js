// Owner-only aggregate, fetched exclusively while the profile is open.
(()=>{
 const card=document.getElementById('profileVisitStats'),number=document.getElementById('profileVisitToday'),status=document.getElementById('profileVisitStatus'),openings=document.getElementById('profileOpeningToday'),rollout=document.getElementById('profileVisitRollout');
 if(!card||!number||!status||!openings||!rollout)return;
 let openingRequested=false;
 function recordOpening(){
  if(openingRequested||document.hidden||typeof state==='undefined'||!state?.user)return;
  openingRequested=true;
  if(state.user.server_role!=='owner')api('record_app_opening').then(()=>refreshHubPresence()).catch(()=>{});
 }
 let active=false,busy=false,lastAttempt=0,seenDay='',ticket=0;
 const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 function message(value){status.textContent=value;status.hidden=!value;}
 async function sync(){
  recordOpening();
  const owner=typeof state!=='undefined'&&state?.user?.server_role==='owner';
  card.hidden=!owner;
  if(!owner){if(active||busy){ticket++;busy=false;}active=false;lastAttempt=0;seenDay='';number.textContent='—';openings.textContent='—';message('');return;}
  const visible=!document.hidden&&document.getElementById('profile')?.classList.contains('active');
  if(!visible){active=false;return;}
  const day=today(),newDay=day!==seenDay;
  if(newDay){number.textContent='—';openings.textContent='—';message('');}
  if(busy)return;
  if(active&&!newDay&&Date.now()-lastAttempt<60000)return;
  active=true;lastAttempt=Date.now();seenDay=day;busy=true;const request=++ticket;
  try{
   const result=await api('owner_visit_stats');
   if(request!==ticket||state?.user?.server_role!=='owner')return;
   if(!Number.isSafeInteger(result.visitors_today)||result.visitors_today<0)throw Error('Invalid visitor count');
   if(day!==today()){seenDay='';return;}
   if(!Number.isSafeInteger(result.openings_today)||result.openings_today<0)throw Error('Invalid opening count');
   openings.textContent=String(result.openings_today);number.textContent=String(result.visitors_today);rollout.hidden=result.day!=='2026-12-20';message('');
  }catch(e){if(request===ticket){number.textContent='—';openings.textContent='—';message('Не удалось обновить статистику.');}}
  finally{if(request===ticket)busy=false;}
 }
 setInterval(sync,2000);
 document.addEventListener('visibilitychange',sync);
 sync();
})();
