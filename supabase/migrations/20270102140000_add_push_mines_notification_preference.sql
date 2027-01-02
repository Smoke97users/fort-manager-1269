CREATE OR REPLACE FUNCTION public.fm_social(p_actor bigint, p_action text, p_payload jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
 u public.users%ROWTYPE; ad public.fm_board%ROWTYPE; peer bigint; room_v text; channel_v text; body_v text; title_v text; kind_v text; league_v text; slots_v integer; mid uuid; rid uuid; aid uuid; emoji_v text; mark_v timestamptz; allowed boolean; guild_v uuid; result jsonb; query_v text;
BEGIN
 IF jsonb_typeof(p_payload) IS DISTINCT FROM 'object' THEN RAISE EXCEPTION 'Некорректный запрос'; END IF;
 SELECT * INTO u FROM public.users WHERE telegram_id=p_actor;
 IF NOT FOUND THEN RAISE EXCEPTION 'Пользователь не найден'; END IF;
 allowed:=u.role='admin' OR (u.role='representative' AND EXISTS(SELECT 1 FROM public.guilds WHERE id=u.guild_id AND active));
 -- Only expose fields already used for player-facing identity. No credentials or private contacts.
 IF p_action IN ('player_profile','player_search') THEN
   IF p_action='player_profile' THEN
     peer:=(p_payload->>'player_id')::bigint;
     SELECT jsonb_build_object('player_id',s.telegram_id::text,'nickname',coalesce(nullif(s.nickname,''),'Игрок'),'role',CASE WHEN s.role='representative' AND NOT coalesce(g.active,false) THEN 'guest' ELSE s.role END,'guild_name',CASE WHEN g.active THEN g.name END,'guild_color',CASE WHEN g.active THEN g.color END,'league',CASE WHEN g.active THEN g.league END,'position',CASE WHEN g.active THEN s.guild_position END) INTO result FROM public.users s LEFT JOIN public.guilds g ON g.id=s.guild_id WHERE s.telegram_id=peer;
     IF NOT FOUND THEN RAISE EXCEPTION 'Игрок не найден'; END IF;
     RETURN jsonb_build_object('profile',result);
   END IF;
   IF p_payload->>'directory'='representatives' THEN
     RETURN jsonb_build_object('players',coalesce((SELECT jsonb_agg(to_jsonb(q) ORDER BY q.guild_name,q.nickname) FROM (
       SELECT s.telegram_id::text AS player_id,coalesce(nullif(s.nickname,''),'Игрок') AS nickname,g.name AS guild_name,s.guild_position AS position,
       CASE WHEN s.server_role='owner' THEN 'normal' WHEN s.server_role='admin' THEN 'admin' WHEN s.server_role='moderator' THEN 'moderator' WHEN s.guild_role='leader' THEN 'leader' ELSE 'representative' END AS author_style
       FROM public.users s JOIN public.guilds g ON g.id=s.guild_id AND g.active
       WHERE s.guild_role IN ('leader','representative') AND s.telegram_id<>p_actor
     ) q),'[]'::jsonb));
   END IF;
   query_v:=lower(btrim(coalesce(p_payload->>'query','')));
   IF length(query_v) NOT BETWEEN 2 AND 80 THEN RAISE EXCEPTION 'Введите от 2 до 80 символов'; END IF;
   RETURN jsonb_build_object('players',coalesce((SELECT jsonb_agg(to_jsonb(q)) FROM (SELECT s.telegram_id::text AS player_id,coalesce(nullif(s.nickname,''),'Игрок') AS nickname,CASE WHEN g.active THEN g.name END AS guild_name,CASE WHEN g.active THEN g.color END AS guild_color FROM public.users s LEFT JOIN public.guilds g ON g.id=s.guild_id WHERE s.telegram_id<>p_actor AND (position(query_v in lower(coalesce(s.nickname,'')))>0 OR position(query_v in lower(coalesce(g.name,'')))>0) ORDER BY nickname LIMIT 30) q),'[]'::jsonb));
 END IF;
 -- Counts are per user; direct messages are never visible to unrelated users, including admins.
 IF p_action='social_state' AND p_payload->>'settings'='true' THEN
   IF jsonb_typeof(p_payload->'patch')='object' THEN
     INSERT INTO public.hub_user_settings(recipient,prefs) VALUES(p_actor,'{}') ON CONFLICT(recipient) DO NOTHING;
     UPDATE public.hub_user_settings SET prefs=prefs||(SELECT coalesce(jsonb_object_agg(key,value),'{}'::jsonb) FROM jsonb_each(p_payload->'patch') WHERE key IN ('block_dm','hide_online','push_dm','push_news','push_cases','push_apps','push_forts','push_mines') AND jsonb_typeof(value)='boolean') WHERE recipient=p_actor;
     IF EXISTS(SELECT 1 FROM public.hub_user_settings WHERE recipient=p_actor AND prefs->>'hide_online'='true') THEN DELETE FROM public.hub_presence WHERE recipient=p_actor; END IF;
   END IF;
   RETURN jsonb_build_object('prefs',coalesce((SELECT prefs FROM public.hub_user_settings WHERE recipient=p_actor),'{}'::jsonb));
 END IF;
 IF p_action='social_state' AND p_payload->>'presence'='true' THEN
  IF NOT EXISTS(SELECT 1 FROM public.hub_user_settings WHERE recipient=p_actor AND prefs->>'hide_online'='true') THEN INSERT INTO public.hub_presence(recipient,last_seen) VALUES(p_actor,clock_timestamp()) ON CONFLICT(recipient) DO UPDATE SET last_seen=excluded.last_seen; ELSE DELETE FROM public.hub_presence WHERE recipient=p_actor; END IF;
  RETURN jsonb_build_object('online',(SELECT count(*) FROM public.hub_presence WHERE last_seen>clock_timestamp()-interval '45 seconds'),'registered_players',(SELECT count(*) FROM public.users s JOIN public.guilds g ON g.id=s.guild_id AND g.active WHERE s.guild_role<>'none'),'registered_guilds',(SELECT count(*) FROM public.guilds WHERE active));
 END IF;
 IF p_action='social_state' THEN
   RETURN jsonb_build_object('public_unread',(SELECT count(*) FROM public.fm_messages m WHERE m.room='public' AND m.sender<>p_actor AND m.deleted_at IS NULL AND m.created_at>coalesce((SELECT read_at FROM public.fm_read_marks WHERE actor=p_actor AND channel='public'),'-infinity'::timestamptz)), 'representatives_unread',CASE WHEN allowed THEN (SELECT count(*) FROM public.fm_messages m WHERE m.room='representatives' AND m.sender<>p_actor AND m.deleted_at IS NULL AND m.created_at>coalesce((SELECT read_at FROM public.fm_read_marks WHERE actor=p_actor AND channel='representatives'),'-infinity'::timestamptz)) ELSE 0 END,'direct_unread',(SELECT count(*) FROM public.fm_direct_messages m WHERE m.recipient=p_actor AND m.created_at>coalesce((SELECT read_at FROM public.fm_read_marks WHERE actor=p_actor AND channel='direct:'||m.sender::text),'-infinity'::timestamptz)), 
        'guild_unread',
        CASE
            WHEN u.guild_id IS NOT NULL
            AND u.guild_role <> 'none'
            AND EXISTS (
                SELECT 1 FROM public.guilds
                WHERE id = u.guild_id AND active
            )
            THEN (
                SELECT count(*)
                FROM public.fm_messages m
                WHERE m.room = 'guild:' || u.guild_id::text
                AND m.sender <> p_actor
                AND m.deleted_at IS NULL
                AND m.created_at > coalesce(
                    (
                        SELECT read_at
                        FROM public.fm_read_marks
                        WHERE actor = p_actor
                        AND channel =
                            'guild:' || u.guild_id::text
                    ),
                    '-infinity'::timestamptz
                )
            )
            ELSE 0
        END,
        'news_unread',(SELECT count(*) FROM public.news n WHERE n.published AND n.created_at>coalesce((SELECT read_at FROM public.fm_read_marks WHERE actor=p_actor AND channel='news'),'-infinity'::timestamptz)));
 END IF;
 IF p_action='news_read' THEN
   SELECT created_at INTO mark_v FROM public.news WHERE id=(p_payload->>'id')::uuid AND published;
   IF NOT FOUND THEN RAISE EXCEPTION 'Новость не найдена'; END IF;
   INSERT INTO public.fm_read_marks(actor,channel,read_at) VALUES(p_actor,'news',mark_v) ON CONFLICT(actor,channel) DO UPDATE SET read_at=greatest(public.fm_read_marks.read_at,excluded.read_at);
   RETURN jsonb_build_object('ok',true);
 END IF;
 IF p_action='dm_threads' THEN
   RETURN jsonb_build_object('threads',coalesce((SELECT jsonb_agg(to_jsonb(q) ORDER BY q.created_at DESC) FROM (SELECT d.peer::text AS player_id,coalesce(nullif(s.nickname,''),'Игрок') AS nickname,CASE WHEN g.active THEN g.name END AS guild_name,CASE WHEN g.active THEN g.color END AS guild_color,d.body,d.created_at,(SELECT count(*) FROM public.fm_direct_messages t WHERE t.sender=d.peer AND t.recipient=p_actor AND t.created_at>coalesce((SELECT read_at FROM public.fm_read_marks WHERE actor=p_actor AND channel='direct:'||d.peer::text),'-infinity'::timestamptz)) AS unread FROM (SELECT DISTINCT ON (peer_id) peer_id AS peer,body,created_at,id FROM (SELECT CASE WHEN m.sender=p_actor THEN m.recipient ELSE m.sender END AS peer_id,m.body,m.created_at,m.id FROM public.fm_direct_messages m WHERE m.sender=p_actor OR m.recipient=p_actor) z ORDER BY peer_id,created_at DESC,id DESC) d JOIN public.users s ON s.telegram_id=d.peer LEFT JOIN public.guilds g ON g.id=s.guild_id ORDER BY d.created_at DESC LIMIT 100) q),'[]'::jsonb));
 END IF;
 IF p_action IN ('chat_list','chat_send','chat_read','chat_react','chat_delete') THEN
   room_v:=p_payload->>'room';
   
        IF room_v IS NULL OR room_v NOT IN (
            'public', 'representatives', 'direct', 'guild'
        ) THEN
            RAISE EXCEPTION 'Неизвестный чат';
        END IF;

        IF room_v = 'guild' THEN
            PERFORM pg_advisory_xact_lock(81723001);

            SELECT * INTO u
            FROM public.users
            WHERE telegram_id = p_actor;

            IF u.guild_id IS NULL
            OR u.guild_role = 'none'
            OR NOT EXISTS (
                SELECT 1 FROM public.guilds
                WHERE id = u.guild_id AND active
            ) THEN
                RAISE EXCEPTION 'Нет доступа к чату гильдии';
            END IF;

            room_v := 'guild:' || u.guild_id::text;
        END IF;
        
   IF room_v='representatives' AND NOT allowed THEN RAISE EXCEPTION 'Нет доступа к чату'; END IF;
   IF room_v='direct' THEN
     peer:=(p_payload->>'player_id')::bigint;
     IF peer IS NULL OR peer=p_actor OR NOT EXISTS(SELECT 1 FROM public.users WHERE telegram_id=peer) THEN RAISE EXCEPTION 'Игрок не найден'; END IF;
   END IF;
   channel_v:=CASE WHEN room_v='direct' THEN 'direct:'||peer::text ELSE room_v END;
   IF p_action='chat_send' THEN
     -- Serialize sends by actor across rooms; retain server-side anti-spam.
     PERFORM pg_advisory_xact_lock(hashtextextended('fm_social_send:'||p_actor::text,0));
     body_v:=btrim(p_payload->>'body');rid:=(p_payload->>'reply_to')::uuid;
     IF body_v IS NULL OR length(body_v) NOT BETWEEN 1 AND 1000 THEN RAISE EXCEPTION 'Сообщение: от 1 до 1000 символов'; END IF;
     IF EXISTS(SELECT 1 FROM public.fm_messages WHERE sender=p_actor AND created_at>clock_timestamp()-interval '2 seconds') OR EXISTS(SELECT 1 FROM public.fm_direct_messages WHERE sender=p_actor AND created_at>clock_timestamp()-interval '2 seconds') THEN RAISE EXCEPTION 'Слишком частая отправка'; END IF;
     IF room_v='direct' THEN
       IF rid IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.fm_direct_messages m WHERE m.id=rid AND ((m.sender=p_actor AND m.recipient=peer) OR (m.sender=peer AND m.recipient=p_actor))) THEN RAISE EXCEPTION 'Сообщение для ответа не найдено'; END IF;
       INSERT INTO public.fm_direct_messages(sender,recipient,body,reply_to) VALUES(p_actor,peer,body_v,rid);
     ELSE
       IF rid IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.fm_messages m WHERE m.id=rid AND m.room=room_v AND m.deleted_at IS NULL) THEN RAISE EXCEPTION 'Сообщение для ответа не найдено'; END IF;
       INSERT INTO public.fm_messages(sender,room,body,reply_to,created_at) VALUES(p_actor,room_v,body_v,rid,clock_timestamp());
     END IF;
   ELSIF p_action IN ('chat_read','chat_react','chat_delete') THEN
     mid:=(p_payload->>'id')::uuid;
     IF room_v='direct' THEN
       SELECT m.created_at INTO mark_v FROM public.fm_direct_messages m WHERE m.id=mid AND ((m.sender=p_actor AND m.recipient=peer) OR (m.sender=peer AND m.recipient=p_actor));
     ELSE
       SELECT m.created_at INTO mark_v FROM public.fm_messages m WHERE m.id=mid AND m.room=room_v AND m.deleted_at IS NULL;
     END IF;
     IF NOT FOUND THEN RAISE EXCEPTION 'Сообщение не найдено'; END IF;
     IF p_action='chat_read' THEN
       INSERT INTO public.fm_read_marks(actor,channel,read_at) VALUES(p_actor,channel_v,mark_v) ON CONFLICT(actor,channel) DO UPDATE SET read_at=greatest(public.fm_read_marks.read_at,excluded.read_at);
       RETURN jsonb_build_object('ok',true);
     ELSIF p_action='chat_delete' THEN
       
        IF room_v = 'direct' THEN
            RAISE EXCEPTION 'Нет прав на удаление';
        ELSIF room_v LIKE 'guild:%' THEN
            IF u.guild_role NOT IN (
                'leader', 'representative'
            )
            AND NOT EXISTS (
                SELECT 1 FROM public.fm_messages
                WHERE id = mid
                AND sender = p_actor
                AND room = room_v
            ) THEN
                RAISE EXCEPTION 'Нет прав на удаление';
            END IF;
        ELSE
            IF NOT (
                u.server_role IN ('owner', 'admin')
                OR (
                    room_v = 'public'
                    AND u.server_role = 'moderator'
                )
                OR EXISTS (
                    SELECT 1
                    FROM public.fm_messages
                    WHERE id = mid
                    AND sender = p_actor
                    AND room = room_v
                )
            ) THEN
                RAISE EXCEPTION 'Нет прав на удаление';
            END IF;
        END IF;
        
       UPDATE public.fm_messages SET deleted_at=clock_timestamp() WHERE id=mid AND room=room_v;
       INSERT INTO public.history(telegram_id,action,details) VALUES(p_actor,'chat_delete',jsonb_build_object('id',mid));
       RETURN jsonb_build_object('ok',true);
     ELSE
       emoji_v:=p_payload->>'emoji';
       IF emoji_v IS NULL OR emoji_v NOT IN ('👍','❤️','😂','🔥','👏','😮') THEN RAISE EXCEPTION 'Неизвестная реакция'; END IF;
       PERFORM pg_advisory_xact_lock(hashtextextended('fm_react:'||p_actor::text||':'||mid::text,0));
       IF room_v='direct' THEN
         DELETE FROM public.fm_reactions WHERE actor=p_actor AND direct_id=mid AND emoji=emoji_v;
         IF NOT FOUND THEN INSERT INTO public.fm_reactions(actor,direct_id,emoji) VALUES(p_actor,mid,emoji_v); END IF;
       ELSE
         DELETE FROM public.fm_reactions WHERE actor=p_actor AND message_id=mid AND emoji=emoji_v;
         IF NOT FOUND THEN INSERT INTO public.fm_reactions(actor,message_id,emoji) VALUES(p_actor,mid,emoji_v); END IF;
       END IF;
     END IF;
   END IF;
   IF room_v='direct' THEN
     SELECT coalesce(jsonb_agg(to_jsonb(q) ORDER BY q.created_at,q.id),'[]'::jsonb) INTO result FROM (
       SELECT m.id,m.body,m.created_at,m.sender::text AS player_id,coalesce(nullif(s.nickname,''),'Игрок') AS author,CASE WHEN s.server_role='owner' THEN CASE WHEN g.active AND s.guild_role IN ('leader','representative') THEN 'representative' ELSE 'guest' END ELSE s.role END AS role,CASE WHEN s.server_role='owner' THEN 'normal' WHEN s.server_role='admin' THEN 'admin' WHEN s.server_role='moderator' THEN 'moderator' WHEN g.active AND s.guild_role='leader' THEN 'leader' WHEN g.active AND s.guild_role='representative' THEN 'representative' ELSE 'normal' END AS author_style,CASE WHEN g.active THEN g.name END AS guild_name,CASE WHEN g.active THEN g.color END AS guild_color,(m.sender=p_actor) AS mine,m.reply_to,CASE WHEN r.id IS NOT NULL THEN left(r.body,150) END AS reply_body,coalesce((SELECT jsonb_agg(to_jsonb(v) ORDER BY v.emoji) FROM (SELECT a.emoji,count(*) AS count,bool_or(a.actor=p_actor) AS mine FROM public.fm_reactions a WHERE a.direct_id=m.id GROUP BY a.emoji) v),'[]'::jsonb) AS reactions
       FROM public.fm_direct_messages m JOIN public.users s ON s.telegram_id=m.sender LEFT JOIN public.guilds g ON g.id=s.guild_id LEFT JOIN public.fm_direct_messages r ON r.id=m.reply_to AND ((r.sender=p_actor AND r.recipient=peer) OR (r.sender=peer AND r.recipient=p_actor)) WHERE (m.sender=p_actor AND m.recipient=peer) OR (m.sender=peer AND m.recipient=p_actor) ORDER BY m.created_at DESC,m.id DESC LIMIT 100) q;
   ELSE
     SELECT coalesce(jsonb_agg(to_jsonb(q) ORDER BY q.created_at,q.id),'[]'::jsonb) INTO result FROM (
       SELECT m.id,m.body,m.created_at,m.sender::text AS player_id,coalesce(nullif(s.nickname,''),'Игрок') AS author,CASE WHEN s.server_role='owner' THEN CASE WHEN g.active AND s.guild_role IN ('leader','representative') THEN 'representative' ELSE 'guest' END ELSE s.role END AS role,CASE WHEN s.server_role='owner' THEN 'normal' WHEN s.server_role='admin' THEN 'admin' WHEN s.server_role='moderator' THEN 'moderator' WHEN g.active AND s.guild_role='leader' THEN 'leader' WHEN g.active AND s.guild_role='representative' THEN 'representative' ELSE 'normal' END AS author_style,CASE WHEN g.active THEN g.name END AS guild_name,CASE WHEN g.active THEN g.color END AS guild_color,(m.sender=p_actor) AS mine,m.reply_to,CASE WHEN r.id IS NOT NULL THEN left(r.body,150) END AS reply_body,coalesce((SELECT jsonb_agg(to_jsonb(v) ORDER BY v.emoji) FROM (SELECT a.emoji,count(*) AS count,bool_or(a.actor=p_actor) AS mine FROM public.fm_reactions a WHERE a.message_id=m.id GROUP BY a.emoji) v),'[]'::jsonb) AS reactions
       FROM public.fm_messages m JOIN public.users s ON s.telegram_id=m.sender LEFT JOIN public.guilds g ON g.id=s.guild_id LEFT JOIN public.fm_messages r ON r.id=m.reply_to AND r.room=m.room AND r.deleted_at IS NULL WHERE m.room=room_v AND m.deleted_at IS NULL ORDER BY m.created_at DESC,m.id DESC LIMIT 100) q;
   END IF;
   RETURN jsonb_build_object('messages',result);
 END IF;
 IF p_action='board_list' THEN
   RETURN jsonb_build_object('ads',coalesce((SELECT jsonb_agg(to_jsonb(q) ORDER BY q.updated_at DESC) FROM (SELECT a.id,a.author::text AS player_id,a.kind,a.title,a.body,a.league,a.slots,a.created_at,a.updated_at,a.expires_at,a.closed,(a.author=p_actor) AS mine,coalesce(nullif(s.nickname,''),'Игрок') AS author,CASE WHEN g.active THEN g.name END AS guild_name,CASE WHEN g.active THEN g.color END AS guild_color FROM public.fm_board a JOIN public.users s ON s.telegram_id=a.author LEFT JOIN public.guilds g ON g.id=a.guild_id WHERE a.author=p_actor OR ((NOT a.closed) AND a.expires_at>now() AND (a.kind='looking' OR (g.active AND s.role='representative' AND s.guild_id=a.guild_id))) ORDER BY a.updated_at DESC LIMIT 200) q),'[]'::jsonb));
 END IF;
 IF p_action IN ('board_save','board_close','board_delete','board_renew') THEN
   PERFORM pg_advisory_xact_lock(hashtextextended('fm_board:'||p_actor::text,0));
   aid:=(p_payload->>'id')::uuid;
   IF aid IS NOT NULL THEN
     SELECT * INTO ad FROM public.fm_board WHERE id=aid FOR UPDATE;
     IF NOT FOUND THEN RAISE EXCEPTION 'Объявление не найдено'; END IF;
     IF ad.author<>p_actor AND NOT (u.role='admin' AND p_action IN ('board_close','board_delete')) THEN RAISE EXCEPTION 'Нет прав'; END IF;
   ELSIF p_action<>'board_save' THEN RAISE EXCEPTION 'Выберите объявление'; END IF;
   IF p_action='board_delete' THEN DELETE FROM public.fm_board WHERE id=aid;
   ELSIF p_action='board_close' THEN UPDATE public.fm_board SET closed=true,updated_at=clock_timestamp() WHERE id=aid;
   ELSE
     IF p_action='board_renew' THEN kind_v:=ad.kind; title_v:=ad.title;body_v:=ad.body;league_v:=ad.league;slots_v:=ad.slots;
     ELSE kind_v:=p_payload->>'kind';title_v:=btrim(p_payload->>'title');body_v:=btrim(p_payload->>'body');league_v:=p_payload->>'league';slots_v:=(p_payload->>'slots')::integer; END IF;
     IF kind_v IS NULL OR kind_v NOT IN ('recruit','looking') OR title_v IS NULL OR length(title_v) NOT BETWEEN 1 AND 100 OR body_v IS NULL OR length(body_v) NOT BETWEEN 1 AND 2000 OR league_v IS NULL OR league_v NOT IN ('Любая','Золотая','Серебряная','Бронзовая') THEN RAISE EXCEPTION 'Проверьте поля объявления'; END IF;
     IF kind_v='recruit' THEN
       IF u.role<>'representative' OR NOT allowed THEN RAISE EXCEPTION 'Набор доступен представителям гильдий'; END IF;
       SELECT id,league INTO guild_v,league_v FROM public.guilds WHERE id=u.guild_id AND active;
       IF NOT FOUND OR slots_v IS NULL OR slots_v NOT BETWEEN 1 AND 30 THEN RAISE EXCEPTION 'Укажите от 1 до 30 свободных мест'; END IF;
     ELSE guild_v:=NULL;slots_v:=NULL; END IF;
     IF EXISTS(SELECT 1 FROM public.fm_board a WHERE a.author=p_actor AND a.kind=kind_v AND NOT a.closed AND a.expires_at>now() AND a.id IS DISTINCT FROM aid) THEN RAISE EXCEPTION 'У вас уже есть активное объявление этого типа'; END IF;
     IF aid IS NULL THEN
       IF EXISTS(SELECT 1 FROM public.fm_board a WHERE a.author=p_actor AND a.created_at>clock_timestamp()-interval '1 minute') THEN RAISE EXCEPTION 'Подождите минуту перед новой публикацией'; END IF;
       INSERT INTO public.fm_board(author,guild_id,kind,title,body,league,slots) VALUES(p_actor,guild_v,kind_v,title_v,body_v,league_v,slots_v);
     ELSIF p_action='board_renew' THEN
       UPDATE public.fm_board SET guild_id=guild_v,league=league_v,closed=false,expires_at=clock_timestamp()+interval '7 days',updated_at=clock_timestamp() WHERE id=aid;
     ELSE
       UPDATE public.fm_board SET guild_id=guild_v,kind=kind_v,title=title_v,body=body_v,league=league_v,slots=slots_v,updated_at=clock_timestamp() WHERE id=aid;
     END IF;
   END IF;
   RETURN jsonb_build_object('ok',true);
 END IF;
 RAISE EXCEPTION 'Неизвестное действие';
END; $function$
