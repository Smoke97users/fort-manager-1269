create table public.hub_cases(
 id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(), author bigint not null references public.users(telegram_id),
 category text not null check(category in ('mines','forts','chat')), guild_id uuid references public.guilds(id), player bigint references public.users(telegram_id),
 coordinates text not null default '', body text not null check(length(body) between 1 and 3000), image text,
 status text not null default 'pending' check(status in ('pending','review','resolved','rejected'))
);
create table public.hub_events(
 id uuid primary key default gen_random_uuid(), title text not null check(length(title) between 1 and 180),
 starts_at timestamptz not null, details text not null check(length(details)<=2000), creator bigint not null references public.users(telegram_id)
);
create table public.hub_agreements(
 id uuid primary key default gen_random_uuid(), creator bigint not null references public.users(telegram_id), created_at timestamptz not null default now(),
 source uuid not null references public.guilds(id), destination uuid not null references public.guilds(id), check(source<>destination),
 kind text not null check(kind in ('alliance','exchange')), terms text not null check(length(terms) between 1 and 2000),
 status text not null default 'pending' check(status in ('pending','accepted','rejected','withdrawn')), decided_at timestamptz
);
alter table public.hub_cases enable row level security;
alter table public.hub_events enable row level security;
alter table public.hub_agreements enable row level security;
revoke all on public.hub_cases,public.hub_events,public.hub_agreements from public,anon,authenticated;
grant select,insert,update on public.hub_cases,public.hub_events,public.hub_agreements to service_role;
create function public.fm_server_desk(p_actor bigint,p_action text,p_payload jsonb) returns jsonb language plpgsql set search_path=public,pg_temp as $fn$
declare u users%rowtype; a boolean; leader boolean; r hub_agreements%rowtype; c hub_cases%rowtype; dst uuid; target bigint; pic text; section text:=p_payload->>'section'; result jsonb;
begin
 select * into strict u from users where telegram_id=p_actor for share;
 a:=coalesce(u.server_role in ('admin','owner','moderator'),false);
 leader:=coalesce(u.guild_role='leader' and exists(select from guilds where id=u.guild_id and active),false);
 if p_action='case_create' then
  section:='cases'; dst:=nullif(p_payload->>'guild','')::uuid;target:=nullif(p_payload->>'player','')::bigint;pic:=nullif(p_payload->>'image','');
  if target is not null and not exists(select from users where telegram_id=target and guild_id=dst) then raise exception 'Игрок не состоит в выбранной гильдии';end if;
  if pic is not null and (length(pic)>78000 or pic !~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+=*$') then raise exception 'Недопустимый скриншот';end if;
  if coalesce(p_payload->>'coordinates','') !~ '^([0-9]{1,6}:[0-9]{1,6})?$' then raise exception 'Формат координат 555:555';end if;
  insert into hub_cases(author,category,guild_id,player,coordinates,body,image) values(p_actor,p_payload->>'category',dst,target,coalesce(p_payload->>'coordinates',''),btrim(p_payload->>'body'),pic);
  insert into fm_notifications(recipient,kind,title,body) select telegram_id,'case','Новая жалоба','Требуется рассмотрение' from users where server_role in ('owner','admin','moderator');
 elsif p_action='case_decide' then
  section:='cases';if not a then raise exception 'Недостаточно прав';end if;
  update hub_cases set status=p_payload->>'status' where id=(p_payload->>'id')::uuid returning * into strict c;
  insert into fm_notifications(recipient,kind,title,body) values(c.author,'case','Изменён статус жалобы',c.status);
 elsif p_action='event_create' then
  section:='events';if u.server_role not in ('owner','admin') then raise exception 'Недостаточно прав';end if;
  insert into hub_events(title,starts_at,details,creator) values(btrim(p_payload->>'title'),(p_payload->>'date')::timestamptz,coalesce(p_payload->>'details',''),p_actor);
 elsif p_action='agreement_create' then
  section:='agreements';dst:=(p_payload->>'guild')::uuid;
  if not leader or not exists(select from guilds where id=dst and active) then raise exception 'Требуется действующая гильдия и полномочия главы';end if;
  insert into hub_agreements(creator,source,destination,kind,terms) values(p_actor,u.guild_id,dst,p_payload->>'kind',btrim(p_payload->>'terms'));
  insert into fm_notifications(recipient,kind,title,body) select telegram_id,'diplomacy','Дипломатическое предложение','Откройте дипломатию' from users where guild_id=dst and guild_role='leader';
 elsif p_action='agreement_decide' then
  section:='agreements';select * into strict r from hub_agreements where id=(p_payload->>'id')::uuid for update;
  if not leader or r.status<>'pending' or not ((r.destination=u.guild_id and p_payload->>'status' in ('accepted','rejected')) or (r.source=u.guild_id and p_payload->>'status'='withdrawn')) then raise exception 'Недостаточно прав или предложение уже закрыто';end if;
  update hub_agreements set status=p_payload->>'status',decided_at=now() where id=r.id;
 elsif p_action<>'desk_list' then raise exception 'Неизвестная команда';end if;
 if section='cases' then
  select coalesce(jsonb_agg(jsonb_build_object('id',q.id,'created',q.created_at,'kind',q.category,'body',q.body,'status',q.status,'coordinates',q.coordinates,'image',q.image,'guild',g.name,'player',coalesce(s.nickname,s.telegram_name)) order by q.created_at desc),'[]') into result
  from hub_cases q left join guilds g on q.guild_id=g.id left join users s on q.player=s.telegram_id where q.author=p_actor or a;
 elsif section='events' then
  select coalesce(jsonb_agg(jsonb_build_object('id',id,'title',title,'date',starts_at,'body',details) order by starts_at),'[]') into result from hub_events;
 elsif section='agreements' then
  select coalesce(jsonb_agg(jsonb_build_object('id',q.id,'kind',q.kind,'from',s.name,'to',d.name,'incoming',q.destination=u.guild_id,'outgoing',q.source=u.guild_id,'status',q.status,'body',q.terms,'created',q.created_at) order by q.created_at desc),'[]') into result
  from hub_agreements q join guilds s on q.source=s.id join guilds d on q.destination=d.id where u.guild_id in(q.source,q.destination) or q.status='accepted' or a;
 else raise exception 'Неизвестный раздел';end if;
 return jsonb_build_object('items',result,'admin',u.server_role in ('admin','owner'),'reviewer',a,'leader',leader);
end;$fn$;
revoke all on function public.fm_server_desk(bigint,text,jsonb) from public,anon,authenticated;
grant execute on function public.fm_server_desk(bigint,text,jsonb) to service_role;
