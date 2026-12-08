hubPublic.add('council');
let councilRequest=0;
async function openCouncil(action='poll_list',payload={}){
 showPage('council');
 const ticket=++councilRequest;
 text('pollStatus','Загрузка…');
 try{
  const result=await api(action,payload);
  if(ticket!==councilRequest || activePage()!=='council')return;
  el('pollForm').hidden=!result.can_create;
  if(action==='poll_create')el('pollForm').reset();
  text('pollStatus',result.polls.length?'':'Голосований пока нет.');
  const list=el('pollList');list.replaceChildren();
  for(const closed of [false,true]){
   const items=result.polls.filter(p=>p.closed===closed);
   if(!items.length)continue;
   const heading=document.createElement('h3');heading.textContent=closed?'Завершённые':'Открытые';list.append(heading);
   for(const poll of items){
    const box=card(list,poll.title);
    line(box,'Окончание · '+dateLabel(poll.deadline));
    poll.options.forEach((option,index)=>{
     const label=option.name+' · '+option.votes+(poll.choice===index+1?' ✓':'');
     if(!closed && result.leader && !poll.choice){
      button(box,label,()=>openCouncil('poll_vote',{id:poll.id,choice:index+1}),'full-button');
     }else line(box,label);
    });
   }
  }
 }catch(error){if(ticket===councilRequest)text('pollStatus',error.message);}
}
el('pollForm').onsubmit=async event=>{
 event.preventDefault();
 const submit=event.submitter;if(submit.disabled)return;submit.disabled=true;
 try{await openCouncil('poll_create',{title:el('pollTitle').value,options:el('pollOptions').value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean),deadline:new Date(el('pollDeadline').value).toISOString()});}
 finally{submit.disabled=false;}
};
const originalMinePage=hubRenderMine;
hubRenderMine=function(){
 originalMinePage();
 el('guildRoleManage').hidden=!(isAdmin()||state?.user.guild_role==='leader');
};
async function openRolePanel(action='role_list',payload={}){
 const area=hubDialog();line(area,'Загрузка…');
 try{
  const result=await api(action,payload);area.replaceChildren();
  function form(title,players,positions,action,label){
   if(!players.length)return;
   const box=card(area,title);
   const person=document.createElement('select'),position=document.createElement('select');
   person.setAttribute('aria-label','Игрок');position.setAttribute('aria-label','Должность');
   for(const p of players)person.add(new Option(p.guild+' · '+p.name+' · '+(p.position||'Участник'),p.id));
   for(const p of positions)position.add(new Option(p,p));
   box.append(person,position);
   button(box,label,()=>openRolePanel(action,{player:person.value,position:position.value}),'full-button');
  }
  if(result.leader)form('Назначение представителя или генерала',result.players.filter(p=>p.own && p.position!=='Глава'),['Представитель','Генерал'],'role_request','Отправить заявку');
  if(result.admin)form('Изменение должности',result.players,['Участник','Представитель','Генерал','Глава'],'guild_position_set','Сохранить должность');
  const statuses={pending:'На рассмотрении',approved:'Одобрена',rejected:'Отклонена'};
  if(!result.requests.length)line(area,'Заявок пока нет.');
  for(const r of result.requests){
   const box=card(area,r.guild+' · '+r.name);
   line(box,r.position+' · '+statuses[r.status]+' · '+dateLabel(r.created));
   if(result.admin && r.status==='pending')for(const [status,label] of [['approved','Одобрить'],['rejected','Отклонить']])
    button(box,label,()=>openRolePanel('role_decide',{id:r.id,status}),'full-button');
  }
 }catch(error){area.replaceChildren();line(area,error.message);button(area,'Вернуться',()=>openRolePanel(),'full-button');}
}
