begin;
-- Trigger-only functions do not need execute privileges for API roles.
revoke execute on function public.fm_news_notify_v106(), public.fm_registration_notify_v106(), public.fm_sync_access_v106(), public.fm_sync_legacy_roles(), public.fm_user_notify_v106() from public, anon, authenticated;
-- Temporary replay protection following an approved erasure.
create table if not exists hub_internal.erased_sessions (telegram_id bigint primary key, expires_at timestamptz not null);
revoke all on hub_internal.erased_sessions from public, anon, authenticated;
create or replace function public.hub_erasure_gate(p_actor bigint) returns boolean language sql stable security definer set search_path=pg_catalog,pg_temp as $$
 select exists(select 1 from hub_internal.erased_sessions where telegram_id=p_actor and expires_at>now())
$$;
revoke all on function public.hub_erasure_gate(bigint) from public,anon,authenticated;
grant execute on function public.hub_erasure_gate(bigint) to service_role;
-- Owner-approved erasure. Accounts holding special roles or shared dispute/event records need individual review.
create or replace function public.hub_erase_account(p_owner bigint,p_request bigint) returns jsonb language plpgsql security definer set search_path=pg_catalog,pg_temp as $$
declare u bigint; role_name text; guild_position text; nick text;
begin
 if not exists(select 1 from public.users where telegram_id=p_owner and server_role='owner') then raise exception 'forbidden'; end if;
 select requester into u from public.hub_privacy_requests where id=p_request and kind='deletion' and status='pending' for update;
 if u is null or u=p_owner then raise exception 'invalid request'; end if;
 select server_role,guild_role,nickname into role_name,guild_position,nick from public.users where telegram_id=u for update;
 if role_name is not null and (role_name<>'user' or guild_position not in ('none','member')) then raise exception 'transfer privileged role before erasure'; end if;
 if exists(select 1 from public.hub_cases where author=u or player=u) or exists(select 1 from public.hub_agreements where creator=u) or exists(select 1 from public.hub_events where creator=u) or exists(select 1 from public.hub_polls where creator=u) or exists(select 1 from public.hub_war_capture_batches where owner_id=u) then raise exception 'shared records require individual review'; end if;
 insert into hub_internal.erased_sessions(telegram_id,expires_at) values(u,now()+interval '2 hours') on conflict(telegram_id) do update set expires_at=excluded.expires_at;
 delete from hub_internal.outbox where recipient=u;
 delete from public.fm_reactions where actor=u;
 delete from public.hub_pins where message in (select id from public.fm_messages where sender=u);
 delete from public.fm_direct_messages where sender=u or recipient=u;
 delete from public.fm_messages where sender=u;
 delete from public.fm_read_marks where actor=u;
 delete from public.fm_board where author=u;
 delete from public.fm_notifications where recipient=u;
 delete from public.hub_presence where recipient=u;
 delete from public.hub_push_prefs where recipient=u;
 delete from public.hub_user_settings where recipient=u;
 delete from public.hub_votes where voter=u;
 delete from public.hub_role_requests where requester=u or player=u;
 delete from public.hub_sync_test_profiles where owner_id=u;
 delete from public.hub_sync_test_tokens where owner_id=u;
 delete from public.hub_war_capture_tokens where owner_id=u;
 delete from public.applications where telegram_id=u;
 delete from public.registrations where telegram_id=u;
 update public.applications set reviewed_by=null where reviewed_by=u;
 update public.registrations set reviewed_by=null where reviewed_by=u;
 update public.news set created_by=null where created_by=u;
 -- Keep ownership changes and audit timestamps, remove linked identifying detail.
 update public.history set telegram_id=null,details='{}'::jsonb where telegram_id=u or details->>'telegram_id'=u::text or details->>'player_id'=u::text or (nick is not null and details->>'nickname'=nick);
 update public.map_events set payload=payload-'actor' where payload->>'actor'=u::text;
 delete from public.hub_privacy_requests where requester=u;
 delete from public.users where telegram_id=u;
 return jsonb_build_object('success',true,'completed',true);
end;
$$;
revoke all on function public.hub_erase_account(bigint,bigint) from public,anon,authenticated;
grant execute on function public.hub_erase_account(bigint,bigint) to service_role;
-- Discard obsolete test-only records (no game automation is supported).
delete from public.hub_sync_test_profiles;
delete from public.hub_sync_test_tokens;
delete from public.hub_war_capture_tokens;
-- Old images, if any, are not needed for the manually published schedule.
update public.hub_war_capture_batches set images='[]'::jsonb where images<>'[]'::jsonb;
select cron.schedule('hub_erased_sessions_cleanup','15 * * * *','delete from hub_internal.erased_sessions where expires_at<=now()');
select cron.alter_job((select jobid from cron.job where jobname='alliance-rewards-refresh'), active := false);
commit;