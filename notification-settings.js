el('pushSettings').onclick=async()=>{
 const area=hubDialog();
 try{
  const {enabled}=await api('push_pref');
  line(area,enabled?'Уведомления в Telegram включены.':'Уведомления в Telegram выключены.');
  button(area,enabled?'Выключить':'Включить',async()=>{
   try{
    if(!enabled){
     if(!tg?.requestWriteAccess)throw Error('Эта версия Telegram не поддерживает запрос разрешения.');
     const allowed=await new Promise(resolve=>tg.requestWriteAccess(resolve));
     if(!allowed)return;
    }
    await api('push_pref',{enabled:!enabled});area.replaceChildren();line(area,enabled?'Уведомления выключены.':'Уведомления включены.');
   }catch(error){alert(error.message);}
  },'full-button');
 }catch(error){line(area,error.message);}
};
