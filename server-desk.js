const deskNames={events:'Календарь событий',cases:'Жалобы',agreements:'Дипломатия',mines:'Шахты',forts:'Форты',chat:'Чат',pending:'На рассмотрении',review:'На проверке',resolved:'Рассмотрена',rejected:'Отклонено',alliance:'Союз',exchange:'Согласование обмена фортами',accepted:'Принято',withdrawn:'Отозвано'};
let deskTicket=0;
function deskField(form,title,type,choices=[]){
 const label=document.createElement('label');label.textContent=title;
 const input=document.createElement(type==='select'?'select':type==='textarea'?'textarea':'input');
 if(input.tagName==='INPUT')input.type=type;
 for(const [id,name,raw] of choices)input.add(raw?rawOption(name,id):new Option(name,id));
 label.append(input);form.append(label);return input;
}
function deskForm(area,section,result){
 if(section==='events'&&!result.admin || section==='agreements'&&!result.leader)return;
 const form=document.createElement('form');area.append(form);
 const guildOptions=(state.guilds||[]).filter(g=>g.active!==false).map(g=>[g.id,g.name,true]);
 let collect,action;
 if(section==='events'){
  const title=deskField(form,'Событие','text'),date=deskField(form,'Дата и время','datetime-local'),details=deskField(form,'Описание','textarea');
  title.required=date.required=true;title.maxLength=180;details.maxLength=2000;
  action='event_create';collect=()=>({title:title.value,date:new Date(date.value).toISOString(),details:details.value});
 }else if(section==='agreements'){
  const guild=deskField(form,'Другая гильдия','select',guildOptions.filter(([id])=>String(id)!==String(state.user.guild_id)));
  const kind=deskField(form,'Тип предложения','select',[['alliance','Союз'],['exchange','Согласование обмена фортами']]);
  const terms=deskField(form,'Условия, для обмена укажите координаты фортов','textarea');terms.required=true;terms.maxLength=2000;
  line(form,'Принятый обмен фиксирует договорённость сторон. Смену владельцев выполняют на оригинальной карте.');
  action='agreement_create';collect=()=>({guild:guild.value,kind:kind.value,terms:terms.value});
 }else{
  const category=deskField(form,'Нарушение','select',['mines','forts','chat'].map(k=>[k,deskNames[k]]));
  const guild=deskField(form,'Гильдия','select',[['','Не указана'],...guildOptions]);
  const query=deskField(form,'Ник игрока','text');
  const player=deskField(form,'Игрок','select',[['','Не указан']]);
  let playerSearchTicket=0;
  guild.onchange=()=>{++playerSearchTicket;player.replaceChildren(new Option('Не указан',''));};
  query.oninput=()=>{++playerSearchTicket;player.replaceChildren(new Option('Не указан',''));};
  button(form,'Найти игрока',async()=>{
   try{const id=guild.value,term=query.value.trim(),ticket=++playerSearchTicket;
    if(!id||term.length<2)throw Error('Выберите гильдию и введите минимум два символа ника.');
    const d=await api('player_search',{query:term});if(ticket!==playerSearchTicket||id!==guild.value||term!==query.value.trim()||!form.isConnected)return;
    const guildName=(state.guilds||[]).find(g=>String(g.id)===id)?.name;
    const matches=(d.players||[]).filter(p=>p.guild_id!=null?String(p.guild_id)===id:!!guildName&&p.guild_name===guildName);
    player.replaceChildren(new Option(matches.length?'Не указан':'Игроки не найдены',''));
    for(const p of matches)player.add(rawOption(p.nickname,p.player_id));
   }catch(error){alert(error.message);}
  },'full-button');
  const coords=deskField(form,'Координаты','text');coords.placeholder='555:555';coords.pattern='[0-9]{1,6}\\s*:\\s*[0-9]{1,6}';
  const body=deskField(form,'Описание ситуации','textarea');body.required=true;body.maxLength=3000;
  const image=deskField(form,'Скриншот','file');image.accept='image/jpeg,image/png,image/webp';
  action='case_create';collect=async()=>({category:category.value,guild:guild.value,player:player.value,coordinates:coords.value.replace(/\s/g,''),body:body.value,image:image.files[0]?await resizeNewsImage(image.files[0]):''});
 }
 const submit=document.createElement('button');submit.className='full-button';submit.textContent=section==='events'?'Добавить событие':'Отправить';form.append(submit);
 form.onsubmit=async e=>{e.preventDefault();submit.disabled=true;
  try{await api(action,await collect());await openDesk(section,section==='cases'?'mine':undefined);}catch(error){alert(error.message);}finally{submit.disabled=false;}
 };
}
hubPublic.add('cases');
hubParents.cases='home';
let caseMode='menu';
async function openDesk(section,mode){
 if(section!=='cases')return; // Calendar and diplomacy postponed.
 caseMode=mode||'menu';
 const ticket=++deskTicket;
 showPage('cases');
 if(activePage()!=='cases')return;
 const area=el('caseContent'),menu=el('caseModeButtons'),back=el('caseBackButton');
 const syncMode=()=>{menu.hidden=caseMode!=='menu';area.hidden=caseMode==='menu';back.textContent=caseMode==='menu'?'← На главную':'← К разделу жалоб';back.onclick=()=>caseMode==='menu'?showPage('home'):openDesk('cases','menu');};
 syncMode();el('caseReviewerGroup').hidden=true;el('caseReviewButton').hidden=true;area.replaceChildren();line(area,'Загрузка…');
 try{
  const result=await api('desk_list',{section});if(ticket!==deskTicket||activePage()!=='cases')return;
  el('caseReviewButton').hidden=!result.reviewer;el('caseReviewerGroup').hidden=!result.reviewer;
  const itemsAll=Array.isArray(result.items)?result.items:[];
  if(result.reviewer)text('casePendingCount','Ожидают рассмотрения: '+itemsAll.filter(item=>['pending','review'].includes(item.status)).length);
  if(caseMode==='review'&&!result.reviewer)caseMode='menu';
  syncMode();area.replaceChildren();
  if(caseMode==='menu')return;
  const heading=document.createElement('h3');heading.className='case-subtitle';heading.textContent=caseMode==='create'?'Подать жалобу':caseMode==='review'?'Рассмотрение жалоб':'Мои жалобы';area.append(heading);
  if(caseMode==='create'){deskForm(area,section,result);return;}
  const items=caseMode==='review'?result.items:result.items.filter(item=>!result.reviewer||item.mine===true);
  if(result.reviewer&&caseMode==='mine'&&!result.items.every(item=>typeof item.mine==='boolean')){line(area,'Для просмотра только своих жалоб требуется обновление сервера. Все доступные жалобы находятся в разделе рассмотрения.');return;}
  if(!items.length){const empty=document.createElement('p');empty.className='case-empty';empty.textContent=caseMode==='review'?'Жалоб пока нет.':'Вы ещё не подавали жалобы.';area.append(empty);}
  for(const item of items){
   const box=card(area,item.title||deskNames[item.kind],!!item.title);
   if(item.date||item.created)line(box,dateLabel(item.date||item.created));
   for(const value of [item.guild,item.player,item.coordinates,item.from&&item.from+' → '+item.to,item.body])if(value)line(box,value,true);if(deskNames[item.status])line(box,deskNames[item.status]);
   if(item.image){const img=document.createElement('img');img.src=item.image;img.alt='Скриншот нарушения';img.style.maxWidth='100%';box.append(img);}
   const statuses=section==='cases'&&result.reviewer&&caseMode==='review'?['review','resolved','rejected']:section==='agreements'&&item.status==='pending'&&result.leader?(item.incoming?['accepted','rejected']:item.outgoing?['withdrawn']:[]):[];
   for(const status of statuses.filter(s=>s!==item.status))button(box,deskNames[status],async()=>{
    try{await api(section==='cases'?'case_decide':'agreement_decide',{id:item.id,status});await openDesk(section,'review');}catch(error){alert(error.message);}
   },'full-button');
  }
 }catch(error){if(ticket===deskTicket){area.hidden=false;area.replaceChildren();line(area,error.message);button(area,'Повторить',()=>openDesk('cases',caseMode),'full-button');}}
}
