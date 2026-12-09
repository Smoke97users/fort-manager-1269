const roomLinks=[
 ['chatPublic','Общий','public_unread'],['chatReps','Представители','representatives_unread'],
 ['chatGuild','Гильдия','guild_unread'],['chatHub','Личные','direct_unread']
];
function updateRoomTabs(counts={}){
 for(const page of ['chatPublic','chatReps','chatGuild','chatHub','chatDirect']){
  const container=el(page);let tabs=container.querySelector('.room-tabs');
  if(!tabs){
   tabs=document.createElement('div');tabs.className='room-tabs';tabs.setAttribute('role','navigation');
   tabs.setAttribute('aria-label','Разделы чата');tabs.style.cssText='display:flex;flex-wrap:wrap;gap:4px;flex-shrink:0';
   container.firstElementChild.after(tabs);
   for(const [id,title] of roomLinks){
    const b=button(tabs,title,()=>showPage(id),'hub-mini');b.dataset.room=id;
    if(id===page||id==='chatHub'&&page==='chatDirect')b.setAttribute('aria-current','page');
   }
  }
  for(const [id,title,key] of roomLinks){
   const b=tabs.querySelector('[data-room="'+id+'"]');
   b.hidden=id==='chatGuild'&&!hubGuild()||id==='chatReps'&&!canApply()&&!isAdmin();
   b.textContent=title+(counts[key]>0?' ('+counts[key]+')':'');
  }
 }
}
