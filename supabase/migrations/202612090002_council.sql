create table public.hub_polls (
 id uuid primary key default gen_random_uuid(), title text not null check(length(title) between 1 and 200),
 options text[] not null check(cardinality(options) between 2 and 8),
 created_at timestamptz not null default now(), deadline timestamptz not null,
 creator bigint not null references public.users(telegram_id)
);
create table public.hub_votes (
 poll_id uuid references public.hub_polls(id), guild_id uuid references public.guilds(id),
 voter bigint not null references public.users(telegram_id), choice integer not null check(choice between 1 and 8),
 primary key(poll_id,guild_id), unique(poll_id,voter)
);
alter table public.hub_polls enable row level security;
alter table public.hub_votes enable row level security;
revoke all on public.hub_polls,public.hub_votes from public,anon,authenticated;
grant select,insert on public.hub_polls,public.hub_votes to service_role;
create function public.fm_council(p_actor bigint,p_action text,p_payload jsonb) returns jsonb
language plpgsql set search_path=public,pg_temp as $fn$
declare u users%rowtype; leader boolean; poll hub_polls%rowtype; deadline_v timestamptz; choices text[]; selected integer;
begin
 select * into strict u from users where telegram_id=p_actor for share;
 leader:=u.guild_role='leader' and exists(select from guilds where id=u.guild_id and active);
 if p_action='poll_create' then
  if not (leader or u.server_role in ('owner','admin')) then raise exception 'Недостаточно прав'; end if;
  deadline_v:=(p_payload->>'deadline')::timestamptz;
  if deadline_v is null or not isfinite(deadline_v) or deadline_v<=now() then raise exception 'Укажите будущий срок'; end if;
  select array_agg(btrim(x) order by ord) into choices from jsonb_array_elements_text(p_payload->'options') with ordinality as a(x,ord);
  if coalesce(cardinality(choices),0) not between 2 and 8 or exists(select from unnest(choices) x where x is null or length(x) not between 1 and 100)
   or (select count(distinct lower(x)) from unnest(choices) x)<>cardinality(choices) then raise exception 'Нужно от 2 до 8 разных вариантов'; end if;
  insert into hub_polls(title,options,deadline,creator) values(btrim(p_payload->>'title'),choices,deadline_v,p_actor) returning * into poll;
  insert into fm_notifications(recipient,kind,title,body,target) select s.telegram_id,'poll','Новое голосование',poll.title,jsonb_build_object('page','council') from users s join guilds g on g.id=s.guild_id and g.active where s.guild_role='leader';
 elsif p_action='poll_vote' then
  if not leader then raise exception 'Голосовать может только глава действующей гильдии'; end if;
  select * into poll from hub_polls where id=(p_payload->>'id')::uuid for share;
  if not found or poll.deadline<=clock_timestamp() then raise exception 'Голосование закрыто'; end if;
  selected:=(p_payload->>'choice')::integer;
  if selected is null or selected not between 1 and cardinality(poll.options) then raise exception 'Выберите вариант'; end if;
  insert into hub_votes values(poll.id,u.guild_id,p_actor,selected) on conflict do nothing;
  if not found then raise exception 'Голос уже учтён'; end if;
 elsif p_action<>'poll_list' then raise exception 'Неизвестная команда';
 end if;
 return jsonb_build_object('can_create',leader or u.server_role in ('owner','admin'),'leader',leader,'polls',coalesce((
 select jsonb_agg(jsonb_build_object('id',p.id,'title',p.title,'deadline',p.deadline,'closed',p.deadline<=now(),
 'choice',(select choice from hub_votes where poll_id=p.id and guild_id=u.guild_id),
 'options',(select jsonb_agg(jsonb_build_object('name',opt,'votes',(select count(*) from hub_votes where poll_id=p.id and choice=i)) order by i)
 from unnest(p.options) with ordinality o(opt,i))) order by p.created_at desc) from hub_polls p),'[]'));
end;$fn$;
revoke all on function public.fm_council(bigint,text,jsonb) from public,anon,authenticated;
grant execute on function public.fm_council(bigint,text,jsonb) to service_role;
