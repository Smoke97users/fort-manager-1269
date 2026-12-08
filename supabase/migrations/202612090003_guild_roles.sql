create table public.hub_role_requests(
 id uuid primary key default gen_random_uuid(), guild_id uuid not null references public.guilds(id),
 requester bigint not null references public.users(telegram_id), player bigint not null references public.users(telegram_id),
 position text not null check(position in ('Генерал','Представитель')),
 status text not null default 'pending' check(status in ('pending','approved','rejected')),
 created_at timestamptz not null default now(), decided_at timestamptz
);
create unique index hub_one_pending_role on public.hub_role_requests(player,guild_id) where status='pending';
alter table public.hub_role_requests enable row level security;
revoke all on public.hub_role_requests from public,anon,authenticated;
grant select,insert,update on public.hub_role_requests to service_role;
create function public.fm_roles(p_actor bigint,p_action text,p_payload jsonb) returns jsonb
language plpgsql set search_path=public,pg_temp as $fn$
declare u users%rowtype; t users%rowtype; r hub_role_requests%rowtype; admin_v boolean; leader_v boolean; position_v text;
begin
 perform pg_advisory_xact_lock(12690009);
 select * into strict u from users where telegram_id=p_actor for share;
 admin_v:=coalesce(u.server_role in ('owner','admin'),false);
 leader_v:=coalesce(u.guild_role='leader' and exists(select from guilds where id=u.guild_id and active),false);
 if not(admin_v or leader_v) then raise exception 'Недостаточно прав'; end if;
 if p_action='role_request' then
  if not leader_v then raise exception 'Заявку отправляет глава гильдии'; end if;
  select * into strict t from users where telegram_id=(p_payload->>'player')::bigint and guild_id=u.guild_id for share;
  if t.guild_role='leader' then raise exception 'Выберите участника гильдии'; end if;
  insert into hub_role_requests(guild_id,requester,player,position) values(u.guild_id,p_actor,t.telegram_id,p_payload->>'position') returning * into r;
  insert into fm_notifications(recipient,kind,title,body) select telegram_id,'role_request','Новая заявка на полномочия',r.position from users where server_role in ('owner','admin');
 elsif p_action='role_decide' then
  if not admin_v then raise exception 'Требуются права администратора'; end if;
  select * into strict r from hub_role_requests where id=(p_payload->>'id')::uuid for update;
  if r.status<>'pending' or p_payload->>'status' is null or p_payload->>'status' not in ('approved','rejected') then raise exception 'Невозможно изменить статус'; end if;
  if p_payload->>'status'='approved' then
   update users set guild_position=r.position where telegram_id=r.player and guild_id=r.guild_id and guild_role<>'leader' and exists(select from guilds where id=r.guild_id and active);
   if not found then raise exception 'Состав гильдии изменился'; end if;
  end if;
  update hub_role_requests set status=p_payload->>'status',decided_at=now() where id=r.id;
  insert into fm_notifications(recipient,kind,title,body) select distinct x,'role_decision',case when p_payload->>'status'='approved' then 'Заявка одобрена' else 'Заявка отклонена' end,r.position from unnest(array[r.requester,r.player]) x;
 elsif p_action='guild_position_set' then
  if not admin_v then raise exception 'Требуются права администратора'; end if;
  position_v:=p_payload->>'position';
  if position_v is null or position_v not in ('Глава','Генерал','Представитель','Участник') then raise exception 'Некорректная должность'; end if;
  select * into strict t from users where telegram_id=(p_payload->>'player')::bigint and guild_id is not null for update;
  if not exists(select from guilds where id=t.guild_id and active) then raise exception 'Гильдия в архиве'; end if;
  update users set guild_position=position_v where telegram_id=t.telegram_id;
  insert into history(telegram_id,guild_id,action,details) values(p_actor,t.guild_id,'guild_position_set',jsonb_build_object('position',position_v,'old_role',t.guild_position,'nickname',t.nickname));
  insert into fm_notifications(recipient,kind,title,body) values(t.telegram_id,'guild_position','Изменена должность в гильдии',position_v);
 elsif p_action<>'role_list' then raise exception 'Неизвестная команда'; end if;
 return jsonb_build_object('admin',admin_v,'leader',leader_v,'players',coalesce((
 select jsonb_agg(jsonb_build_object('id',s.telegram_id::text,'name',coalesce(nullif(s.nickname,''),s.telegram_name,'Игрок'),'guild',g.name,'own',s.guild_id=u.guild_id,'position',s.guild_position) order by g.name,s.nickname)
 from users s join guilds g on s.guild_id=g.id and g.active where admin_v or s.guild_id=u.guild_id),'[]'),
 'requests',coalesce((select jsonb_agg(jsonb_build_object('id',q.id,'name',coalesce(nullif(s.nickname,''),s.telegram_name,'Игрок'),'guild',g.name,'position',q.position,'status',q.status,'created',q.created_at) order by q.created_at desc)
 from hub_role_requests q join users s on s.telegram_id=q.player join guilds g on g.id=q.guild_id where admin_v or q.guild_id=u.guild_id),'[]'));
end;$fn$;
revoke all on function public.fm_roles(bigint,text,jsonb) from public,anon,authenticated;
grant execute on function public.fm_roles(bigint,text,jsonb) to service_role;
