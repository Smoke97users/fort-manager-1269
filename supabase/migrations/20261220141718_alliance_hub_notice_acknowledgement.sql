create or replace function public.hub_ack_notice(p_actor bigint) returns void language sql set search_path=pg_catalog,pg_temp as $$
 insert into public.hub_user_settings(recipient,prefs) values(p_actor,jsonb_build_object('notice_version','2026-12-20','notice_at',now()))
 on conflict(recipient) do update set prefs=coalesce(public.hub_user_settings.prefs,'{}'::jsonb)||excluded.prefs
 where public.hub_user_settings.prefs->>'notice_version' is distinct from '2026-12-20'
$$;
revoke all on function public.hub_ack_notice(bigint) from public,anon,authenticated;
grant execute on function public.hub_ack_notice(bigint) to service_role;