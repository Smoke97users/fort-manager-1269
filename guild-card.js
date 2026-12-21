function showLocalCard(){const guild=hubGuild();if(guild)showGuildCard({guild_id:guild.id},matchedMapGuild(guild));}
hubGuildDetails=function(mapGuild){showGuildCard({map_id:mapGuild.id},mapGuild);};
async function showGuildCard(key,mapGuild){
 const area=hubDialog();
 if(mapGuild){
  card(area,mapGuild.name,true);hubFavoriteButton(area,'guild',mapGuild.id);
  const own=forts.filter(f=>!f.contested&&String(f.guild_id)===String(mapGuild.id));
  const box=card(area,'Закреплённые форты · '+own.length);
  appendFortCoordinateRows(box,own);
 }
 const content=document.createElement('div');area.append(content);
 try{
  const result=await api('card_read',key),g=result.guild;
  if(!g){line(content,'Гильдия пока не зарегистрирована в Alliance Hub.');return;}
  const heading=card(content,g.name,true);guildColor(heading.querySelector('h3'),g.color);
  if(g.emblem){const img=document.createElement('img');img.src=g.emblem;img.alt='Эмблема';img.width=80;heading.append(img);}
  line(heading,g.league+' лига · место '+(g.rank??'—'));line(heading,g.recruiting?'Набор открыт':'Набор закрыт');
  if(g.description)line(heading,g.description,true);if(g.requirements)line(heading,'Требования · '+g.requirements);
  const members=card(content,'Зарегистрированные участники · '+result.members.length);
  for(const m of result.members){
   line(members,m.name+' · '+(m.position||'Участник'));
   if(['Глава','Генерал','Представитель'].includes(m.position))button(members,'Написать · '+m.name,()=>{el('hubDialog').close();openDirect(m.id,m.name);},'full-button');
  }
  const history=card(content,'История рейтинга');for(const h of result.history)line(history,dateLabel(h.date)+' · '+h.league+' · '+(h.rank??'—'));
  if(result.can_edit)button(heading,'Редактировать гильдию',()=>editGuildCard(g,mapGuild),'full-button');
 }catch(error){line(content,error.message);}
}
function editGuildCard(g,mapGuild){
 const area=hubDialog(),form=document.createElement('form');area.append(form);
 const name=deskField(form,'Название','text');name.value=g.name;name.maxLength=80;name.required=true;
 const league=deskField(form,'Лига','select',['Золотая','Серебряная','Бронзовая','Квалификационная'].map(s=>[s,s]));league.value=g.league;
 const rank=deskField(form,'Место за предыдущую неделю','number');rank.min='1';rank.value=g.rank??'';
 const color=deskField(form,'Цвет','color');color.value=g.color||'#3366aa';
 const desc=deskField(form,'Описание','textarea'),req=deskField(form,'Требования','textarea');desc.value=g.description||'';req.value=g.requirements||'';desc.maxLength=req.maxLength=2000;
 const recruit=deskField(form,'Набор открыт','checkbox');recruit.checked=g.recruiting;
 
 const submit=document.createElement('button');submit.className='full-button';submit.textContent='Сохранить';form.append(submit);
 form.onsubmit=async e=>{e.preventDefault();submit.disabled=true;
  try{const data={guild_id:g.id,name:name.value,league:league.value,rank:rank.value,color:color.value,description:desc.value,requirements:req.value,recruiting:recruit.checked};
   
   await api('card_save',data);await refreshState();el('hubDialog').close();
  }catch(error){alert(error.message);}finally{submit.disabled=false;}
 };
}

async function openRolePanel(action='role_list',payload={}){
 const area=hubDialog();line(area,'Загрузка…');
 try{
  const result=await api(action,payload);area.replaceChildren();
  function form(title,players,positions,action,label){
   if(!players.length){if(action==='role_request'){const box=card(area,title);line(box,'Нет подходящих участников. Игрок должен зарегистрироваться и состоять в вашей гильдии.');}return;}
   const box=card(area,title);
   const person=document.createElement('select'),position=document.createElement('select');
   person.setAttribute('aria-label','Игрок');position.setAttribute('aria-label','Должность');
   for(const p of players)person.add(rawOption(p.guild+' · '+p.name+' · '+(p.position||'Участник'),p.id));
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

/* Compact guild dashboard; server remains authoritative for all actions. */
function guildPanelButton(parent,label,art,action){
 const b=button(parent,label,action);b.dataset.art=art;
 b.style.cssText='min-height:64px;white-space:normal;overflow-wrap:anywhere;padding:10px 6px';
 return b;
}
hubRenderMine=function(){
 const c=el('myGuildHubContent'),g=hubGuild();++guildTicket;c.replaceChildren();
 if(!g){line(c,'Вы пока не состоите в гильдии.');if(hubCanJoin())button(c,'Подать заявку',()=>showPage('registration'),'full-button');return;}
 const top=card(c,g.name,true);guildColor(top.querySelector('h3'),g.color);
 line(top,g.league+' лига · место за предыдущую неделю: '+(g.rank??'—'));
 line(top,'Должность: '+(state.user.guild_position||'Член гильдии'));
 const menu=document.createElement('div');menu.className='menu';menu.style.cssText='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px';c.append(menu);
 guildPanelButton(menu,'Состав гильдии','guild',openGuildMembers);
 guildPanelButton(menu,'Наши форты','fort',()=>showPage('forts'));
 if(canApply())guildPanelButton(menu,'Заявки'+(state.guild_pending?.length?' ('+state.guild_pending.length+')':''),'apply',()=>showPage('guildApplications'));
 guildPanelButton(menu,'Чат гильдии','chat',()=>showPage('chatGuild'));
 if(canApply())guildPanelButton(menu,'Набор игроков','board',openGuildRecruitment);
 if(state.user.guild_role==='leader'||isAdmin())guildPanelButton(menu,'Должности и права','admin',()=>openRolePanel());
 if(state.user.guild_role==='leader')button(c,'Подать заявку на представителя / генерала',()=>openRolePanel(),'full-button');
 if(state.user.guild_role==='leader'||isAdmin())guildPanelButton(menu,'Настройки гильдии','rules',openGuildSettings);
 guildPanelButton(menu,'Статистика','stats',openGuildStatistics);
};
async function openGuildMembers(){
 const area=hubDialog();card(area,'Состав гильдии');line(area,'Загрузка…');
 try{
  const d=await api('guild_state');if(!el('hubDialog').open||activePage()!=='myGuildHub'||area.firstChild?.querySelector('h3')?.textContent!=='Состав гильдии')return;
  area.replaceChildren();card(area,'Зарегистрированные участники · '+d.members.length);
  for(const p of d.members){const r=card(area,p.nickname,true);line(r,p.position||'Член гильдии');button(r,'Профиль',()=>{el('hubDialog').close();openPlayer(p.player_id)},'hub-mini');
   if(state.user.guild_role==='leader'&&p.guild_role!=='leader'&&String(p.player_id)!==String(state.user.telegram_id))button(r,'Подать на должность',()=>openMemberRoleRequest(p),'full-button');
   if(d.can_manage&&p.guild_role==='member'&&String(p.player_id)!==String(state.user.telegram_id))button(r,'Исключить',async()=>{if(confirm('Исключить участника из Alliance Hub?')){if(await hubAction('guild_member_remove',{player_id:p.player_id}))openGuildMembers();}},'hub-mini');
  }
  if(state.user.guild_role!=='leader')button(area,'Покинуть гильдию',async()=>{if(confirm('Покинуть гильдию в Alliance Hub?')){if(await hubAction('guild_leave')){el('hubDialog').close();showPage('profile');}}},'full-button reject-button');
 }catch(e){line(area,e.message);}
}
function openGuildRecruitment(){
 const area=hubDialog();card(area,'Набор игроков');
 button(area,'Создать объявление о наборе',()=>{el('hubDialog').close();editAd();el('adKind').value='recruit';adjustAd();},'full-button');
 button(area,'Доска объявлений',()=>{el('hubDialog').close();el('boardKind').value='recruit';showPage('board');},'full-button');
}
async function openGuildSettings(){
 const g=hubGuild();if(!g)return;const area=hubDialog();card(area,'Настройки гильдии');line(area,'Загрузка…');
 try{const d=await api('card_read',{guild_id:g.id});if(!el('hubDialog').open||activePage()!=='myGuildHub'||area.firstChild?.querySelector('h3')?.textContent!=='Настройки гильдии')return;
 if(!d.guild||!d.can_edit){area.replaceChildren();line(area,'Недостаточно прав');return;}editGuildCard(d.guild,matchedMapGuild(g));
 }catch(e){line(area,e.message);}
}
async function openGuildStatistics(){
 const area=hubDialog(),g=hubGuild();if(!g)return;card(area,'Статистика');line(area,'Загрузка карты…');
 try{await loadForts();if(!el('hubDialog').open||activePage()!=='myGuildHub'||area.firstChild?.querySelector('h3')?.textContent!=='Статистика')return;
 area.replaceChildren();const b=card(area,'Форты и лимиты');
 const mg=matchedMapGuild(g);if(!fortsLoaded||mapError||!mg){line(b,'Нет актуальных данных карты для этой гильдии.');return;}
 const own=forts.filter(f=>!f.contested&&String(f.guild_id)===String(mg.id));
 line(b,'Всего: '+own.length+' / '+(g.fort_limit??'Без ограничения'));
 for(let i=1;i<=7;i++){const n=own.filter(f=>Number(f.level)===i).length;line(b,'Уровень '+i+': '+n+' / '+(g.level_limits?.[i]??'Без ограничения'));}
 }catch(e){line(area,e.message);}
}

function openMemberRoleRequest(p){
 const area=hubDialog();const box=card(area,'Заявка на должность');line(box,p.nickname,true);line(box,'Назначение после одобрения администрацией сервера.');
 const select=document.createElement('select');select.setAttribute('aria-label','Должность');for(const role of ['Представитель','Генерал'])select.add(new Option(role,role));box.append(select);
 const submit=button(box,'Отправить заявку',async()=>{if(submit.disabled)return;submit.disabled=true;try{await api('role_request',{player:String(p.player_id),position:select.value});area.replaceChildren();line(area,'Заявка отправлена на рассмотрение администрации.');button(area,'Должности и заявки',()=>openRolePanel(),'full-button');button(area,'К составу гильдии',openGuildMembers,'full-button');}catch(e){line(box,e.message);submit.disabled=false;}},'full-button');
 button(box,'Назад',openGuildMembers,'full-button');
}
