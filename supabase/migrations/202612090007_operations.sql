create schema if not exists hub_internal;
revoke all on schema hub_internal from public,anon,authenticated,service_role;
create table hub_internal.snapshots(day date primary key, created_at timestamptz not null default now(), tables jsonb not null);
create function hub_internal.snapshot() returns void language plpgsql set search_path=pg_catalog,pg_temp as $fn$
declare t record; rows jsonb; result jsonb:='{}';
begin
 for t in select tablename from pg_tables where schemaname='public' order by tablename loop
  execute format('select coalesce(jsonb_agg(to_jsonb(r)),''[]''::jsonb) from public.%I r',t.tablename) into rows;
  result:=result||jsonb_build_object(t.tablename,rows);
 end loop;
 insert into hub_internal.snapshots(day,tables) values(current_date,result) on conflict(day) do nothing;
 delete from hub_internal.snapshots where day<current_date-6;
end;$fn$;
revoke all on function hub_internal.snapshot() from public,anon,authenticated,service_role;
select hub_internal.snapshot();
select cron.schedule('hub_daily_snapshot','10 2 * * *','select hub_internal.snapshot()');
select cron.schedule('hub_weekly_rank_notice','0 8 * * 1',$job$
insert into public.fm_notifications(recipient,kind,title,body) select u.telegram_id,'rank_reminder','Обновите рейтинг гильдии','Проверьте лигу и место за предыдущую неделю в карточке гильдии.' from public.users u join public.guilds g on g.id=u.guild_id and g.active where u.guild_role='leader';
$job$);
create table hub_internal.delivery_secret(value text not null);
insert into hub_internal.delivery_secret values(gen_random_uuid()::text||gen_random_uuid()::text);
create table public.hub_push_prefs(recipient bigint primary key references public.users(telegram_id), enabled boolean not null default false);
alter table public.hub_push_prefs enable row level security;
revoke all on public.hub_push_prefs from public,anon,authenticated;
grant select,insert,update on public.hub_push_prefs to service_role;
create table hub_internal.outbox(
 id uuid primary key references public.fm_notifications(id) on delete cascade, recipient bigint not null, title text not null,
 retry_at timestamptz not null default now(),attempts int not null default 0
);
create function hub_internal.enqueue() returns trigger language plpgsql security definer set search_path=pg_catalog,pg_temp as $fn$
begin
 if exists(select from public.hub_push_prefs where recipient=new.recipient and enabled) then
  insert into hub_internal.outbox(id,recipient,title) values(new.id,new.recipient,new.title);
 end if;return new;
end;$fn$;
revoke all on function hub_internal.enqueue() from public,anon,authenticated,service_role;
create trigger hub_push_enqueue after insert on public.fm_notifications for each row execute function hub_internal.enqueue();
create function hub_internal.dispatch() returns void language plpgsql set search_path=pg_catalog,pg_temp as $fn$
begin
 if exists(select from hub_internal.outbox where retry_at<=now() and attempts<5) then
  perform net.http_post(url:='https://anplyqujafmxblmmsbad.supabase.co/functions/v1/fort-manager',body:='{"action":"deliver_notifications"}'::jsonb,headers:=jsonb_build_object('content-type','application/json','x-hub-delivery',(select value from hub_internal.delivery_secret)),timeout_milliseconds:=25000);
 end if;
end;$fn$;
revoke all on function hub_internal.dispatch() from public,anon,authenticated,service_role;
select cron.schedule('hub_delivery','* * * * *','select hub_internal.dispatch()');
create function public.fm_delivery_claim(p_secret text) returns jsonb language plpgsql security definer set search_path=pg_catalog,pg_temp as $fn$
declare tasks jsonb;
begin
 if p_secret is null or not exists(select from hub_internal.delivery_secret where value=p_secret) then raise exception 'Недостаточно прав';end if;
 delete from hub_internal.outbox o where not exists(select from public.hub_push_prefs where recipient=o.recipient and enabled) or (attempts>=5 and retry_at<=now());
 with ready as (select o.id from hub_internal.outbox o where retry_at<=now() and attempts<5 order by retry_at limit 10 for update skip locked),
 claimed as(update hub_internal.outbox o set attempts=attempts+1,retry_at=now()+ interval '5 minutes' from ready where ready.id=o.id returning o.id,o.title,o.recipient::text)
 select coalesce(jsonb_agg(to_jsonb(claimed)),'[]') into tasks from claimed;return tasks;
end;$fn$;
create function public.fm_delivery_done(p_ids uuid[]) returns void language sql security definer set search_path=pg_catalog,pg_temp as $fn$
delete from hub_internal.outbox where id=any(p_ids);
$fn$;
revoke all on function public.fm_delivery_claim(text),public.fm_delivery_done(uuid[]) from public,anon,authenticated;
grant execute on function public.fm_delivery_claim(text),public.fm_delivery_done(uuid[]) to service_role;
