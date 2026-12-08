create table public.hub_guild_profiles(
 guild_id uuid primary key references public.guilds(id), map_id bigint unique, description text not null default '',
 requirements text not null default '', recruiting boolean not null default false, emblem text
);
create table public.hub_rank_history(
 id bigint generated always as identity primary key, guild_id uuid not null references public.guilds(id),
 changed_at timestamptz not null default now(),league text not null,rank integer
);
alter table public.hub_guild_profiles enable row level security;
alter table public.hub_rank_history enable row level security;
revoke all on public.hub_guild_profiles,public.hub_rank_history from public,anon,authenticated;
grant select,insert,update on public.hub_guild_profiles,public.hub_rank_history to service_role;
insert into public.hub_guild_profiles(guild_id,map_id)
select g.id,m.id from guilds g join map_guilds m on lower(trim(m.name))=lower(trim(g.name))
where (select count(*) from map_guilds x where lower(trim(x.name))=lower(trim(g.name)))=1
and (select count(*) from guilds x where lower(trim(x.name))=lower(trim(g.name)))=1;
insert into public.hub_rank_history(guild_id,league,rank) select id,league,rank from guilds;
create function public.fm_record_rank() returns trigger language plpgsql set search_path=public,pg_temp as $fn$
begin
 if tg_op='INSERT' or (old.league,old.rank) is distinct from (new.league,new.rank) then
  insert into hub_rank_history(guild_id,league,rank) values(new.id,new.league,new.rank);
  if tg_op='UPDATE' then
   insert into fm_notifications(recipient,kind,title,body) select telegram_id,'ranking','Изменён рейтинг гильдии',new.name||' · '||new.league||' · '||coalesce(new.rank::text,'—') from users where guild_id=new.id;
  end if;
 end if;
 return new;
end;$fn$;
create trigger hub_rank_changed after insert or update of league,rank on public.guilds for each row execute function public.fm_record_rank();
create function public.fm_card(p_actor bigint,p_action text,p_payload jsonb) returns jsonb language plpgsql set search_path=public,pg_temp as $fn$
declare u users%rowtype; g guilds%rowtype; prof hub_guild_profiles%rowtype; can_edit boolean; pic text; mid bigint; vname text;
begin
 select * into strict u from users where telegram_id=p_actor;
 if p_payload ? 'map_id' then
  mid:=(p_payload->>'map_id')::bigint;
  select a.* into g from guilds a join hub_guild_profiles h on h.guild_id=a.id where h.map_id=mid and a.active;
  if not found then
   select a.* into g from guilds a join map_guilds m on lower(trim(a.name))=lower(trim(m.name)) where m.id=mid and a.active;
  end if;
 else select * into g from guilds where id=(p_payload->>'guild_id')::uuid and active; end if;
 if g.id is null then return jsonb_build_object('guild',null);end if;
 can_edit:=coalesce(u.server_role in ('owner','admin') or (u.guild_id=g.id and u.guild_role='leader'),false);
 if p_action='card_save' then
  if not can_edit then raise exception 'Недостаточно прав'; end if;
  if exists(select from jsonb_object_keys(p_payload) k where k not in ('guild_id','name','league','rank','color','description','requirements','recruiting','emblem')) then raise exception 'Недопустимое поле'; end if;
  vname:=btrim(p_payload->>'name');pic:=nullif(p_payload->>'emblem','');
  if coalesce(length(vname),0) not between 1 and 80 or coalesce(p_payload->>'league','') not in ('Золотая','Серебряная','Бронзовая','Квалификационная') or coalesce(p_payload->>'color','') !~ '^#[0-9a-fA-F]{6}$' or length(p_payload->>'description')>2000 or length(p_payload->>'requirements')>2000 or (pic is not null and (length(pic)>78000 or pic !~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+=*$')) then raise exception 'Проверьте поля гильдии'; end if;
  perform pg_advisory_xact_lock(12690009);
  if exists(select from guilds where id<>g.id and lower(btrim(name))=lower(vname)) then raise exception 'Название уже используется'; end if;
  select min(m.id) into mid from map_guilds m where lower(trim(m.name))=lower(trim(g.name)) having count(*)=1;
  update guilds set name=vname,league=p_payload->>'league',rank=nullif(p_payload->>'rank','')::int,color=p_payload->>'color' where id=g.id and active returning * into strict g;
  insert into hub_guild_profiles(guild_id,map_id,description,requirements,recruiting,emblem) values(g.id,mid,coalesce(p_payload->>'description',''),coalesce(p_payload->>'requirements',''),coalesce((p_payload->>'recruiting')::boolean,false),pic)
  on conflict(guild_id) do update set map_id=coalesce(hub_guild_profiles.map_id,excluded.map_id),description=excluded.description,requirements=excluded.requirements,recruiting=excluded.recruiting,emblem=case when p_payload ? 'emblem' then excluded.emblem else hub_guild_profiles.emblem end;
 elsif p_action<>'card_read' then raise exception 'Неизвестная команда'; end if;
 select * into prof from hub_guild_profiles where guild_id=g.id;
 return jsonb_build_object('can_edit',can_edit,'guild',jsonb_build_object('id',g.id,'name',g.name,'league',g.league,'rank',g.rank,'color',g.color,'emblem',prof.emblem,'description',prof.description,'requirements',prof.requirements,'recruiting',prof.recruiting),
 'members',coalesce((select jsonb_agg(jsonb_build_object('id',s.telegram_id::text,'name',coalesce(nullif(s.nickname,''),s.telegram_name,'Игрок'),'position',s.guild_position) order by s.nickname) from users s where s.guild_id=g.id),'[]'),
 'history',coalesce((select jsonb_agg(jsonb_build_object('date',h.changed_at,'rank',h.rank,'league',h.league) order by h.changed_at desc,h.id desc) from hub_rank_history h where h.guild_id=g.id),'[]'));
end;$fn$;
revoke all on function public.fm_card(bigint,text,jsonb),public.fm_record_rank() from public,anon,authenticated;
grant execute on function public.fm_card(bigint,text,jsonb) to service_role;
