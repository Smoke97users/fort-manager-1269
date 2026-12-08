function showLocalCard(){const guild=hubGuild();if(guild)showGuildCard({guild_id:guild.id},matchedMapGuild(guild));}
hubGuildDetails=function(mapGuild){showGuildCard({map_id:mapGuild.id},mapGuild);};
async function showGuildCard(key,mapGuild){
 const area=hubDialog();
 if(mapGuild){
  card(area,mapGuild.name);hubFavoriteButton(area,'guild',mapGuild.id);
  const own=forts.filter(f=>!f.contested&&String(f.guild_id)===String(mapGuild.id));
  const box=card(area,'Закреплённые форты · '+own.length);
  for(const f of own)line(box,'Ур. '+f.level+' · '+coords(f));
 }
 const content=document.createElement('div');area.append(content);
 try{
  const result=await api('card_read',key),g=result.guild;
  if(!g){line(content,'Гильдия пока не зарегистрирована в Alliance Hub.');return;}
  const heading=card(content,g.name);guildColor(heading.querySelector('h3'),g.color);
  if(g.emblem){const img=document.createElement('img');img.src=g.emblem;img.alt='Эмблема';img.width=80;heading.append(img);}
  line(heading,g.league+' лига · место '+(g.rank??'—'));line(heading,g.recruiting?'Набор открыт':'Набор закрыт');
  if(g.description)line(heading,g.description);if(g.requirements)line(heading,'Требования · '+g.requirements);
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
 const image=deskField(form,'Эмблема','file');image.accept='image/jpeg,image/png,image/webp';
 const remove=deskField(form,'Убрать эмблему','checkbox');
 const submit=document.createElement('button');submit.className='full-button';submit.textContent='Сохранить';form.append(submit);
 form.onsubmit=async e=>{e.preventDefault();submit.disabled=true;
  try{const data={guild_id:g.id,name:name.value,league:league.value,rank:rank.value,color:color.value,description:desc.value,requirements:req.value,recruiting:recruit.checked};
   if(image.files[0])data.emblem=await resizeNewsImage(image.files[0]);else if(remove.checked)data.emblem='';
   await api('card_save',data);await refreshState();await showGuildCard({guild_id:g.id},mapGuild);
  }catch(error){alert(error.message);}finally{submit.disabled=false;}
 };
}
