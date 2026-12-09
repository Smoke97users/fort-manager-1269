const canModerate=()=>isAdmin()||state?.user.server_role==='moderator';
const canPin=id=>id!=='chatDirect'&&(canModerate()||id==='chatGuild'&&state?.user.guild_role==='leader');
const translators=new Map();
async function translateMessage(m,output){
 try{
  if(!('Translator' in window))throw Error('На этом устройстве встроенный перевод недоступен.');
  const russian=/[а-яё]/i.test(m.body);
  const options={sourceLanguage:russian?'ru':'en',targetLanguage:russian?'en':'ru'};
  let translator=translators.get(options.targetLanguage);
  if(!translator){translator=await Translator.create(options);translators.set(options.targetLanguage,translator);}
  const result=await translator.translate(m.body);
  output.textContent=m.body+'\n\n'+result;
 }catch(error){alert(error.message);}
}
function addMessageTools(id,m,foot,content){
 // Translation is postponed; keep implementation available for later.
 if(canPin(id))button(foot,'Закрепить',async()=>{
  try{await api('chat_pin',chatPayload(id,{id:m.id}));await refreshPin(id,chatEpoch);}catch(error){text(id+'Status',error.message);}
 });
 if(canModerate()&&!m.mine&&id!=='chatDirect')button(foot,'Блокировка',async()=>{
  if(confirm('Заблокировать доступ игроку '+m.author+'?')){
   try{await api('block_player',{player:m.player_id});text(id+'Status','Доступ игрока заблокирован');}catch(error){text(id+'Status',error.message);}
  }
 });
}
async function refreshPin(id,epoch){
 try{
  const {pin}=await api('chat_pinned',chatPayload(id));if(activePage()!==id||epoch!==chatEpoch)return;
  let area=el(id+'Pin');if(!area){area=document.createElement('div');area.id=id+'Pin';area.className='chat-quote';el(id+'List').before(area);}
  area.replaceChildren();area.hidden=!pin;if(!pin)return;
  line(area,'Закреплено · '+pin.body);
  if(canPin(id))button(area,'Открепить',async()=>{try{await api('chat_unpin',chatPayload(id));await refreshPin(id,chatEpoch);}catch(error){text(id+'Status',error.message);}});
 }catch(error){if(activePage()===id)text(id+'Status',error.message);}
}
const renderHubUsersWithRoles=hubDrawUsers;
hubDrawUsers=function(){
 renderHubUsersWithRoles();
 if(!usersData)return;
 const q=el('adminUserQuery').value.toLowerCase();
 const players=(usersData.users||[]).filter(p=>p&&p.server_role!=='owner'&&String(p.player_id)!=='7237606561'&&[p.nickname,p.telegram_name,p.player_id,p.guild_name].join(' ').toLowerCase().includes(q));
 const rows=el('adminUsersList').children;
 players.forEach((p,i)=>{
  if(p.server_role!=='user'||!rows[i])return;
  for(const [action,label] of [['block_player','Заблокировать'],['unblock_player','Снять блокировку']])
   button(rows[i],label,async()=>{if(confirm(label+' доступ игрока?'))try{await api(action,{player:p.player_id});alert('Сохранено');}catch(error){alert(error.message);}},'full-button');
 });
};
