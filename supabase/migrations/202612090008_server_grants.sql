alter table public.users add column moderator_grant boolean not null default false;
update public.users set moderator_grant=true where server_role='moderator';
create function public.fm_server_grants(p_actor bigint,p_action text,p_payload jsonb) returns jsonb language plpgsql set search_path=public,pg_temp as $fn$
declare u users%rowtype;t users%rowtype;admin_v boolean;mod_v boolean;result jsonb;
begin
 perform pg_advisory_xact_lock(12690009);
 select * into strict u from users where telegram_id=p_actor for share;
 if u.server_role<>'owner' then raise exception 'Только владелец может изменять серверные права';end if;
 if p_action='server_grant_set' then
  select * into strict t from users where telegram_id=(p_payload->>'player')::bigint for update;
  if t.server_role='owner' then raise exception 'Нельзя изменить права владельца';end if;
  if jsonb_typeof(p_payload->'enabled') is distinct from 'boolean' or coalesce(p_payload->>'grant','') not in ('admin','moderator') then raise exception 'Некорректное полномочие';end if;
  admin_v:=case when p_payload->>'grant'='admin' then (p_payload->>'enabled')::boolean else t.server_role='admin' end;
  mod_v:=case when p_payload->>'grant'='moderator' then (p_payload->>'enabled')::boolean else t.moderator_grant or t.server_role='moderator' end;
  update users set moderator_grant=mod_v,server_role=case when admin_v then 'admin' when mod_v then 'moderator' else 'user' end where telegram_id=t.telegram_id;
  insert into history(telegram_id,guild_id,action,details) values(p_actor,t.guild_id,'server_grant_set',jsonb_build_object('nickname',t.nickname,'grant',p_payload->>'grant','enabled',p_payload->'enabled'));
  insert into fm_notifications(recipient,kind,title,body) values(t.telegram_id,'permission','Изменены серверные полномочия',p_payload->>'grant');
 elsif p_action<>'server_grant_list' then raise exception 'Неизвестная команда';end if;
 select coalesce(jsonb_agg(jsonb_build_object('id',telegram_id::text,'moderator',moderator_grant or server_role='moderator','admin',server_role='admin')),'[]') into result from users where server_role<>'owner';
 return jsonb_build_object('grants',result);
end;$fn$;
revoke all on function public.fm_server_grants(bigint,text,jsonb) from public,anon,authenticated;
grant execute on function public.fm_server_grants(bigint,text,jsonb) to service_role;
