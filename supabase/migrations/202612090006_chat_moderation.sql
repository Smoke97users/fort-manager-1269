alter table public.users add column hub_blocked boolean not null default false;
create table public.hub_pins(room text primary key,message uuid not null references public.fm_messages(id));
alter table public.hub_pins enable row level security;
revoke all on public.hub_pins from public,anon,authenticated;
grant select,insert,update,delete on public.hub_pins to service_role;
create function public.fm_moderation(p_actor bigint,p_action text,p_payload jsonb) returns jsonb language plpgsql set search_path=public,pg_temp as $fn$
declare u users%rowtype;t users%rowtype;room_v text:=p_payload->>'room'; privileged boolean; rep boolean; pin jsonb;
begin
 select * into strict u from users where telegram_id=p_actor for share;
 privileged:=coalesce(u.server_role in ('owner','admin','moderator'),false);
 if p_action in ('block_player','unblock_player') then
  if not privileged then raise exception 'Недостаточно прав'; end if;
  select * into strict t from users where telegram_id=(p_payload->>'player')::bigint for update;
  if t.server_role in ('admin','owner','moderator') or t.telegram_id=p_actor then raise exception 'Действие недоступно для этого игрока'; end if;
  update users set hub_blocked=p_action='block_player' where telegram_id=t.telegram_id;
  insert into history(telegram_id,action,details) values(p_actor,p_action,jsonb_build_object('nickname',t.nickname,'player_id',t.telegram_id::text));
  return jsonb_build_object('ok',true);
 end if;
 rep:=u.guild_role in ('leader','representative') and exists(select from guilds where id=u.guild_id and active);
 if room_v='guild' and exists(select from guilds where id=u.guild_id and active) then room_v:='guild:'||u.guild_id::text;
 elsif room_v='representatives' and (u.server_role in ('admin','owner') or rep) then null;
 elsif room_v='public' then null;
 else raise exception 'Чат недоступен';end if;
 if p_action in ('chat_pin','chat_unpin') then
  if not(privileged or (room_v like 'guild:%' and u.guild_role='leader')) then raise exception 'Недостаточно прав';end if;
  if p_action='chat_pin' then
   if not exists(select from fm_messages where id=(p_payload->>'id')::uuid and room=room_v and deleted_at is null) then raise exception 'Сообщение недоступно';end if;
   insert into hub_pins(room,message) values(room_v,(p_payload->>'id')::uuid) on conflict(room) do update set message=excluded.message;
  else delete from hub_pins where room=room_v;end if;
 elsif p_action<>'chat_pinned' then raise exception 'Неизвестная команда'; end if;
 select jsonb_build_object('id',m.id,'body',m.body) into pin from hub_pins p join fm_messages m on m.id=p.message and m.room=p.room and m.deleted_at is null where p.room=room_v;
 return jsonb_build_object('pin',pin);
end;$fn$;
revoke all on function public.fm_moderation(bigint,text,jsonb) from public,anon,authenticated;
grant execute on function public.fm_moderation(bigint,text,jsonb) to service_role;
