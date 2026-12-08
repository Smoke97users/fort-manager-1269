ALTER TABLE public.news ADD COLUMN IF NOT EXISTS image text, ADD COLUMN IF NOT EXISTS deleted_at timestamptz;
CREATE OR REPLACE FUNCTION public.fm_manage(p_actor bigint, p_action text, p_payload jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
 u public.users%ROWTYPE; g public.guilds%ROWTYPE; f public.forts%ROWTYPE;
 gid uuid; fid uuid; target uuid; name_v text; league_v text; color_v text;
 rank_v integer; total_v integer; limits_v jsonb; level_v integer; x_v integer; y_v integer;
 room_v text; body_v text; item jsonb; n integer; old_v jsonb; changed integer;
BEGIN
 -- Use the same lock as V9 fort operations. Registration changes are also serialized.
 PERFORM pg_advisory_xact_lock(81723001);
 PERFORM pg_advisory_xact_lock(12690009);
 SELECT * INTO u FROM public.users WHERE telegram_id=p_actor;
 IF NOT FOUND THEN RAISE EXCEPTION 'Пользователь не найден'; END IF;
 IF p_action='server_content' THEN
   RETURN jsonb_build_object('news',coalesce((SELECT jsonb_agg(to_jsonb(q) ORDER BY q.created_at DESC) FROM (SELECT id,title,content,created_at,image FROM public.news WHERE published ORDER BY created_at DESC LIMIT 50) q),'[]'::jsonb),'rules',coalesce((SELECT value FROM public.settings WHERE key='server_rules'),'""'::jsonb));
 END IF;
 IF p_action IN ('chat_list','chat_send') THEN
   room_v:=p_payload->>'room';
   IF room_v IS NULL OR room_v NOT IN ('public','representatives') THEN RAISE EXCEPTION 'Неизвестный чат'; END IF;
   IF room_v='representatives' AND NOT (u.role='admin' OR (u.role='representative' AND EXISTS(SELECT 1 FROM public.guilds WHERE id=u.guild_id AND active))) THEN RAISE EXCEPTION 'Нет доступа к чату'; END IF;
   IF p_action='chat_send' THEN
     body_v:=btrim(p_payload->>'body');
     IF body_v IS NULL OR length(body_v) NOT BETWEEN 1 AND 1000 THEN RAISE EXCEPTION 'Сообщение: от 1 до 1000 символов'; END IF;
     IF EXISTS(SELECT 1 FROM public.fm_messages WHERE sender=p_actor AND created_at>now()-interval '2 seconds') THEN RAISE EXCEPTION 'Слишком частая отправка'; END IF;
     INSERT INTO public.fm_messages(sender,room,body) VALUES(p_actor,room_v,body_v);
   END IF;
   RETURN jsonb_build_object('messages',coalesce((SELECT jsonb_agg(to_jsonb(q) ORDER BY q.created_at,q.id) FROM (SELECT m.id,m.body,m.created_at,coalesce(nullif(s.nickname,''),nullif(s.telegram_name,''),'Игрок') AS author,gg.name AS guild_name,(m.sender=p_actor) AS mine FROM public.fm_messages m JOIN public.users s ON s.telegram_id=m.sender LEFT JOIN public.guilds gg ON gg.id=s.guild_id WHERE m.room=room_v AND m.deleted_at IS NULL ORDER BY m.created_at DESC,m.id DESC LIMIT 100) q),'[]'::jsonb));
 END IF;
 IF u.role<>'admin' THEN RAISE EXCEPTION 'Требуются права администратора'; END IF;
 IF p_action='manage_state' THEN
   RETURN jsonb_build_object('guilds',coalesce((SELECT jsonb_agg(to_jsonb(a) ORDER BY a.active DESC,a.name) FROM public.guilds a),'[]'::jsonb),'representatives',coalesce((SELECT jsonb_agg(to_jsonb(a)) FROM (SELECT telegram_id,nickname,telegram_name,guild_id,guild_position FROM public.users WHERE role='representative') a),'[]'::jsonb),'news',coalesce((SELECT jsonb_agg(to_jsonb(a) ORDER BY a.created_at DESC) FROM (SELECT * FROM public.news WHERE deleted_at IS NULL ORDER BY created_at DESC LIMIT 100) a),'[]'::jsonb),'history',coalesce((SELECT jsonb_agg(to_jsonb(a) ORDER BY a.created_at DESC) FROM (SELECT h.*,gg.name AS guild_name FROM public.history h LEFT JOIN public.guilds gg ON gg.id=h.guild_id ORDER BY h.created_at DESC LIMIT 200) a),'[]'::jsonb));
 ELSIF p_action='guild_edit' THEN
   gid:=(p_payload->>'guild_id')::uuid;
   SELECT * INTO g FROM public.guilds WHERE id=gid FOR UPDATE;
   IF NOT FOUND THEN RAISE EXCEPTION 'Гильдия не найдена'; END IF;
   old_v:=to_jsonb(g); name_v:=btrim(p_payload->>'name'); league_v:=p_payload->>'league'; rank_v:=(p_payload->>'rank')::integer; color_v:=p_payload->>'color'; total_v:=(p_payload->>'fort_limit')::integer; limits_v:=coalesce(p_payload->'level_limits','{}'::jsonb);
   IF name_v IS NULL OR length(name_v) NOT BETWEEN 1 AND 80 OR league_v IS NULL OR league_v NOT IN ('Золотая','Серебряная','Бронзовая') OR rank_v IS NULL OR rank_v<1 OR color_v IS NULL OR color_v !~ '^#[0-9a-fA-F]{6}$' OR total_v<0 OR jsonb_typeof(limits_v)<>'object' THEN RAISE EXCEPTION 'Некорректные данные гильдии'; END IF;
   IF EXISTS(SELECT 1 FROM jsonb_each(limits_v) e WHERE e.key !~ '^[1-6]$' OR jsonb_typeof(e.value)<>'number' OR e.value::text !~ '^[0-9]+$') THEN RAISE EXCEPTION 'Некорректные лимиты'; END IF;
   IF EXISTS(SELECT 1 FROM public.guilds WHERE id<>gid AND lower(btrim(name))=lower(name_v)) THEN RAISE EXCEPTION 'Название уже используется'; END IF;
   UPDATE public.guilds SET name=name_v,league=league_v,rank=rank_v,color=color_v,fort_limit=total_v,level_limits=limits_v WHERE id=gid;
 ELSIF p_action IN ('guild_archive','guild_restore') THEN
   gid:=(p_payload->>'guild_id')::uuid;
   SELECT * INTO g FROM public.guilds WHERE id=gid FOR UPDATE;
   IF NOT FOUND THEN RAISE EXCEPTION 'Гильдия не найдена'; END IF;
   IF p_action='guild_archive' THEN
     IF NOT g.active THEN RAISE EXCEPTION 'Гильдия уже в архиве'; END IF;
     SELECT jsonb_build_object('guild',to_jsonb(g),'released_forts',coalesce((SELECT jsonb_agg(to_jsonb(a)) FROM public.forts a WHERE guild_id=gid),'[]'::jsonb)) INTO old_v;
     UPDATE public.forts SET guild_id=NULL,assigned_at=NULL WHERE guild_id=gid;
     UPDATE public.applications SET status='cancelled',updated_at=now(),reviewed_by=p_actor,reviewed_at=now() WHERE guild_id=gid AND status='pending';
     UPDATE public.guilds SET active=false,archived_at=now() WHERE id=gid;
   ELSE
     IF g.active THEN RAISE EXCEPTION 'Гильдия уже активна'; END IF;
     UPDATE public.guilds SET active=true,archived_at=NULL WHERE id=gid;
   END IF;
 ELSIF p_action='representative_remove' THEN
   SELECT guild_id,to_jsonb(a) INTO gid,old_v FROM public.users a WHERE telegram_id=(p_payload->>'telegram_id')::bigint AND role='representative' FOR UPDATE;
   IF NOT FOUND THEN RAISE EXCEPTION 'Представитель не найден'; END IF;
   UPDATE public.users SET role='guest',guild_id=NULL,guild_position=NULL WHERE telegram_id=(p_payload->>'telegram_id')::bigint AND role='representative';
   UPDATE public.applications SET status='cancelled',updated_at=now(),reviewed_by=p_actor,reviewed_at=now() WHERE telegram_id=(p_payload->>'telegram_id')::bigint AND status='pending';
 ELSIF p_action IN ('fort_save','fort_release','fort_transfer') THEN
   fid:=(p_payload->>'fort_id')::uuid;
   IF fid IS NOT NULL THEN SELECT * INTO f FROM public.forts WHERE id=fid FOR UPDATE; IF NOT FOUND THEN RAISE EXCEPTION 'Форт не найден'; END IF; old_v:=to_jsonb(f); END IF;
   IF p_action<>'fort_save' AND fid IS NULL THEN RAISE EXCEPTION 'Выберите форт'; END IF;
   IF p_action='fort_save' THEN
     level_v:=(p_payload->>'level')::integer; x_v:=(p_payload->>'x')::integer; y_v:=(p_payload->>'y')::integer;
     IF level_v IS NULL OR level_v NOT BETWEEN 1 AND 6 OR x_v IS NULL OR y_v IS NULL OR x_v<0 OR y_v<0 THEN RAISE EXCEPTION 'Некорректный форт'; END IF;
     target:=CASE WHEN fid IS NULL THEN NULL ELSE f.guild_id END;
     IF fid IS NOT NULL AND (f.x<>x_v OR f.y<>y_v OR f.level<>level_v) AND EXISTS(SELECT 1 FROM public.application_forts af JOIN public.applications a ON a.id=af.application_id WHERE a.status='pending' AND ((af.x=f.x AND af.y=f.y) OR (af.x=x_v AND af.y=y_v))) THEN RAISE EXCEPTION 'Сначала обработайте заявки на эти координаты'; END IF;
   ELSE
     level_v:=f.level; x_v:=f.x; y_v:=f.y;
     target:=CASE WHEN p_action='fort_release' THEN NULL ELSE (p_payload->>'guild_id')::uuid END;
     IF p_action='fort_transfer' AND target IS NULL THEN RAISE EXCEPTION 'Выберите гильдию'; END IF;
   END IF;
   IF target IS NOT NULL THEN
     SELECT * INTO g FROM public.guilds WHERE id=target AND active FOR UPDATE;
     IF NOT FOUND THEN RAISE EXCEPTION 'Гильдия неактивна'; END IF;
     IF g.fort_limit IS NOT NULL AND (SELECT count(*) FROM public.forts WHERE guild_id=target AND id IS DISTINCT FROM fid)>=g.fort_limit THEN RAISE EXCEPTION 'Превышен общий лимит'; END IF;
     IF (g.level_limits->>level_v::text) IS NOT NULL AND (SELECT count(*) FROM public.forts WHERE guild_id=target AND level=level_v AND id IS DISTINCT FROM fid)>=(g.level_limits->>level_v::text)::integer THEN RAISE EXCEPTION 'Превышен лимит уровня'; END IF;
   END IF;
   IF fid IS NULL THEN INSERT INTO public.forts(level,x,y) VALUES(level_v,x_v,y_v) RETURNING id INTO fid;
   ELSE UPDATE public.forts SET level=level_v,x=x_v,y=y_v,guild_id=target,assigned_at=CASE WHEN target IS NULL THEN NULL WHEN target IS DISTINCT FROM f.guild_id THEN now() ELSE f.assigned_at END WHERE id=fid; END IF;
   gid:=coalesce(target,f.guild_id);
 ELSIF p_action='fort_bulk_add' THEN
   IF jsonb_typeof(p_payload->'forts') IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'Нужен список фортов'; END IF;
   n:=jsonb_array_length(p_payload->'forts'); IF n NOT BETWEEN 1 AND 400 THEN RAISE EXCEPTION 'От 1 до 400 фортов'; END IF;
   FOR item IN SELECT value FROM jsonb_array_elements(p_payload->'forts') LOOP
     level_v:=(item->>'level')::integer;x_v:=(item->>'x')::integer;y_v:=(item->>'y')::integer;
     IF level_v IS NULL OR level_v NOT BETWEEN 1 AND 6 OR x_v IS NULL OR y_v IS NULL OR x_v<0 OR y_v<0 THEN RAISE EXCEPTION 'Некорректный форт'; END IF;
     INSERT INTO public.forts(level,x,y) VALUES(level_v,x_v,y_v);
   END LOOP;
 ELSIF p_action IN ('news_publish','news_edit') THEN
   name_v:=btrim(p_payload->>'title');body_v:=btrim(p_payload->>'content');
   IF name_v IS NULL OR length(name_v) NOT BETWEEN 1 AND 120 OR body_v IS NULL OR length(body_v) NOT BETWEEN 1 AND 5000 THEN RAISE EXCEPTION 'Некорректная новость'; END IF;
   IF nullif(p_payload->>'image','') IS NOT NULL AND (length(p_payload->>'image')>140000 OR (p_payload->>'image') !~ '^data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$') THEN RAISE EXCEPTION 'Недопустимое изображение'; END IF;
   IF p_action='news_publish' THEN
     INSERT INTO public.news(title,content,created_by,image) VALUES(name_v,body_v,p_actor,nullif(p_payload->>'image','')) RETURNING id INTO fid;
   ELSE
     fid:=(p_payload->>'id')::uuid;
     UPDATE public.news SET title=name_v,content=body_v,image=CASE WHEN p_payload ? 'image' THEN nullif(p_payload->>'image','') ELSE image END WHERE id=fid AND deleted_at IS NULL;
     IF NOT FOUND THEN RAISE EXCEPTION 'Новость не найдена'; END IF;
   END IF;
 ELSIF p_action='news_delete' THEN
   fid:=(p_payload->>'id')::uuid;
   UPDATE public.news SET published=false,deleted_at=now() WHERE id=fid AND deleted_at IS NULL;
   IF NOT FOUND THEN RAISE EXCEPTION 'Новость не найдена'; END IF;
 ELSIF p_action='news_hide' THEN
   fid:=(p_payload->>'id')::uuid; UPDATE public.news SET published=false WHERE id=fid; IF NOT FOUND THEN RAISE EXCEPTION 'Новость не найдена'; END IF;
 ELSIF p_action='rules_save' THEN
   body_v:=p_payload->>'rules'; IF body_v IS NULL OR length(body_v)>12000 THEN RAISE EXCEPTION 'Правила слишком длинные'; END IF;
   INSERT INTO public.settings(key,value) VALUES('server_rules',to_jsonb(body_v)) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=now();
 ELSIF p_action='chat_delete' THEN
   fid:=(p_payload->>'id')::uuid; UPDATE public.fm_messages SET deleted_at=now() WHERE id=fid AND deleted_at IS NULL; IF NOT FOUND THEN RAISE EXCEPTION 'Сообщение не найдено'; END IF;
 ELSE RAISE EXCEPTION 'Неизвестная команда'; END IF;
 INSERT INTO public.history(telegram_id,guild_id,action,details) VALUES(p_actor,gid,p_action,jsonb_build_object('id',fid,'before',old_v,'payload',CASE WHEN p_action IN ('news_publish','news_edit','rules_save') THEN '{}'::jsonb ELSE p_payload END));
 RETURN jsonb_build_object('ok',true);
END; $function$
;
