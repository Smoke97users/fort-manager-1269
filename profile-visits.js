// Owner-only aggregate, fetched exclusively while the profile is open.
(()=>{
 const card=document.getElementById('profileVisitStats'),number=document.getElementById('profileVisitToday'),status=document.getElementById('profileVisitStatus');
 if(!card||!number||!status)return;
 let active=false,busy=false,lastAttempt=0,seenDay='',ticket=0;
 const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 function message(value){status.textContent=value;status.hidden=!value;}
 async function sync(){
  const owner=typeof state!=='undefined'&&state?.user?.server_role==='owner';
  card.hidden=!owner;
  if(!owner){if(active||busy){ticket++;busy=false;}active=false;lastAttempt=0;seenDay='';number.textContent='—';message('');return;}
  const visible=!document.hidden&&document.getElementById('profile')?.classList.contains('active');
  if(!visible){active=false;return;}
  const day=today(),newDay=day!==seenDay;
  if(newDay){number.textContent='—';message('');}
  if(busy)return;
  if(active&&!newDay&&Date.now()-lastAttempt<60000)return;
  active=true;lastAttempt=Date.now();seenDay=day;busy=true;const request=++ticket;
  try{
   const result=await api('owner_visit_stats');
   if(request!==ticket||state?.user?.server_role!=='owner')return;
   if(!Number.isSafeInteger(result.visitors_today)||result.visitors_today<0)throw Error('Invalid visitor count');
   if(day!==today()){seenDay='';return;}
   number.textContent=String(result.visitors_today);message('');
  }catch(e){if(request===ticket){number.textContent='—';message('Не удалось обновить статистику.');}}
  finally{if(request===ticket)busy=false;}
 }
 setInterval(sync,2000);
 document.addEventListener('visibilitychange',sync);
 sync();
})();
