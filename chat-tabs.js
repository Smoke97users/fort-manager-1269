// Reuse existing chat navigation; never create a second row.
const roomLinks=[
 ['chatPublic','Общий','public_unread'],['chatHub','Личные','direct_unread'],
 ['chatGuild','Гильдия','guild_unread'],['chatReps','Представители','representatives_unread']
];
function updateRoomTabs(counts={}){
 for(const page of ['chatPublic','chatReps','chatGuild','chatHub','chatDirect']){
  const container=el(page);if(!container)continue;
  container.querySelectorAll('.room-tabs').forEach(t=>t.remove());
  const tabs=container.querySelector('.hub-chat-tabs');if(!tabs)continue;
  const buttons=Array.from(tabs.querySelectorAll('button'));
  if(buttons.length!==roomLinks.length)continue;
  roomLinks.forEach(([id,title,key],i)=>{
   const b=buttons[i];
   b.hidden=id==='chatGuild'&&!hubGuild()||id==='chatReps'&&!canApply()&&!isAdmin();
   const n=Number(counts[key]||0);
   b.textContent=title+(n>0?' ('+(n>99?'99+':n)+')':'');
   const current=id===page||id==='chatHub'&&page==='chatDirect';
   b.classList.toggle('selected',current);
   if(current)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
  });
 }
}
