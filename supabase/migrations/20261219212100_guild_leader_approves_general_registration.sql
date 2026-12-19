-- Only the active guild leader can decide general registration requests.
CREATE OR REPLACE FUNCTION public.fm_registration(p_actor bigint, p_action text, p_payload jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    u public.users%ROWTYPE;
    r public.registrations%ROWTYPE;
    g public.guilds%ROWTYPE;
    n text;
    gn text;
    l text;
    pos text;
    rk integer;
    scope_v text;
    gid uuid;
    is_admin boolean;
    is_leader boolean;
BEGIN
    PERFORM pg_advisory_xact_lock(81723001);

    SELECT * INTO u
    FROM public.users
    WHERE telegram_id = p_actor;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Пользователь не найден';
    END IF;

    is_admin := u.server_role IN ('owner', 'admin');

    is_leader := u.guild_role IN ('leader', 'representative')
        AND EXISTS (
            SELECT 1 FROM public.guilds
            WHERE id = u.guild_id AND active
        );

    IF p_action = 'register' THEN

        IF u.guild_id IS NOT NULL THEN
            RAISE EXCEPTION 'Вы уже состоите в гильдии';
        END IF;

        IF EXISTS (
            SELECT 1 FROM public.registrations
            WHERE telegram_id = p_actor
            AND status = 'pending'
        ) THEN
            RAISE EXCEPTION 'У вас уже есть активная заявка';
        END IF;

        n := btrim(p_payload->>'nickname');
        gn := btrim(p_payload->>'guild');
        pos := p_payload->>'position';
        l := p_payload->>'league';
        rk := (p_payload->>'rank')::integer;
        gid := nullif(p_payload->>'guild_id', '')::uuid;

        IF n IS NULL OR length(n) NOT BETWEEN 1 AND 80 THEN
            RAISE EXCEPTION 'Укажите игровой никнейм';
        END IF;

        IF pos IS NULL OR pos NOT IN (
            'Глава',
            'Представитель',
            'Генерал',
            'Член гильдии'
        ) THEN
            RAISE EXCEPTION 'Выберите должность';
        END IF;

        IF gid IS NOT NULL THEN
            SELECT * INTO g FROM public.guilds
            WHERE id = gid AND active;

            IF NOT FOUND THEN
                RAISE EXCEPTION 'Гильдия недоступна';
            END IF;
        ELSE
            IF gn IS NULL OR length(gn) NOT BETWEEN 1 AND 80 THEN
                RAISE EXCEPTION 'Укажите название гильдии';
            END IF;

            IF (
                SELECT count(*) FROM public.guilds
                WHERE active AND lower(btrim(name)) = lower(gn)
            ) > 1 THEN
                RAISE EXCEPTION 'Выберите гильдию из списка';
            END IF;

            SELECT * INTO g FROM public.guilds
            WHERE active AND lower(btrim(name)) = lower(gn);
        END IF;

        IF g.id IS NOT NULL THEN
            gn := g.name;
            l := g.league;
            rk := g.rank;
        ELSE
            IF EXISTS (
                SELECT 1 FROM public.guilds
                WHERE lower(btrim(name)) = lower(gn)
            ) THEN
                RAISE EXCEPTION 'Гильдия находится в архиве';
            END IF;
        END IF;

        IF l IS NULL OR l NOT IN (
            'Золотая', 'Серебряная', 'Бронзовая'
        ) OR rk IS NULL OR rk < 1 THEN
            RAISE EXCEPTION 'Проверьте лигу и место гильдии';
        END IF;

        IF pos = 'Генерал' AND g.id IS NULL THEN
            RAISE EXCEPTION 'Сначала глава должен зарегистрировать гильдию';
        END IF;

        scope_v := CASE
            WHEN pos IN ('Член гильдии', 'Генерал')
            AND g.id IS NOT NULL THEN 'guild'
            ELSE 'admin'
        END;

        INSERT INTO public.registrations (
            telegram_id,
            nickname,
            guild_name,
            league,
            guild_rank,
            guild_position,
            target_guild_id,
            review_scope
        )
        VALUES (
            p_actor, n, gn, l, rk, pos, g.id, scope_v
        );

    ELSIF p_action IN ('approve', 'reject') THEN

        SELECT * INTO r
        FROM public.registrations
        WHERE id = (p_payload->>'id')::uuid
        AND status = 'pending'
        FOR UPDATE;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'Заявка уже обработана';
        END IF;

        IF r.guild_position = 'Генерал' THEN
            IF r.review_scope <> 'guild'
            OR r.target_guild_id IS NULL
            OR NOT is_leader
            OR u.guild_role <> 'leader'
            OR r.target_guild_id IS DISTINCT FROM u.guild_id THEN
                RAISE EXCEPTION 'Заявку генерала подтверждает только глава его гильдии';
            END IF;
        ELSIF r.review_scope = 'admin' THEN
            IF NOT is_admin THEN
                RAISE EXCEPTION 'Недостаточно полномочий';
            END IF;
        ELSE
            IF NOT is_leader
            OR r.target_guild_id IS DISTINCT FROM u.guild_id
            OR r.guild_position <> 'Член гильдии' THEN
                RAISE EXCEPTION 'Нет доступа к этой заявке';
            END IF;
        END IF;

        IF p_action = 'approve' THEN

            IF r.target_guild_id IS NOT NULL THEN
                SELECT * INTO g FROM public.guilds
                WHERE id = r.target_guild_id AND active;

                IF NOT FOUND THEN
                    RAISE EXCEPTION 'Гильдия недоступна';
                END IF;
            ELSE
                IF (
                    SELECT count(*) FROM public.guilds
                    WHERE active
                    AND lower(btrim(name)) =
                        lower(btrim(r.guild_name))
                ) > 1 THEN
                    RAISE EXCEPTION 'Обнаружены дубликаты гильдий';
                END IF;

                SELECT * INTO g FROM public.guilds
                WHERE active
                AND lower(btrim(name)) =
                    lower(btrim(r.guild_name));

                IF NOT FOUND THEN
                    IF NOT is_admin THEN
                        RAISE EXCEPTION 'Создание гильдии запрещено';
                    END IF;

                    IF EXISTS (
                        SELECT 1 FROM public.guilds
                        WHERE lower(btrim(name)) =
                            lower(btrim(r.guild_name))
                    ) THEN
                        RAISE EXCEPTION 'Гильдия находится в архиве';
                    END IF;

                    INSERT INTO public.guilds(name, league, rank)
                    VALUES (
                        r.guild_name,
                        r.league,
                        r.guild_rank
                    )
                    RETURNING * INTO g;
                END IF;
            END IF;

            IF r.guild_position = 'Глава'
            AND EXISTS (
                SELECT 1 FROM public.users
                WHERE guild_id = g.id
                AND guild_role = 'leader'
                AND telegram_id <> r.telegram_id
            ) THEN
                RAISE EXCEPTION 'В гильдии уже есть глава';
            END IF;

            UPDATE public.users
            SET
                nickname = r.nickname,
                guild_id = g.id,
                guild_position = r.guild_position,
                role = CASE
                    WHEN server_role IN ('owner', 'admin')
                    OR role = 'admin' THEN 'admin'
                    WHEN r.guild_position = 'Член гильдии'
                        THEN 'guest'
                    ELSE 'representative'
                END
            WHERE telegram_id = r.telegram_id
            AND guild_id IS NULL;

            IF NOT FOUND THEN
                RAISE EXCEPTION 'Игрок уже состоит в гильдии';
            END IF;

        END IF;

        UPDATE public.registrations
        SET
            status = CASE
                WHEN p_action = 'approve' THEN 'approved'
                ELSE 'rejected'
            END,
            reviewed_at = now(),
            reviewed_by = p_actor,
            target_guild_id = coalesce(g.id, r.target_guild_id)
        WHERE id = r.id;

        INSERT INTO public.history (
            telegram_id, guild_id, action, details
        )
        VALUES (
            p_actor,
            coalesce(g.id, r.target_guild_id),
            'registration_' || p_action,
            jsonb_build_object(
                'registration_id', r.id,
                'telegram_id', r.telegram_id,
                'nickname', r.nickname,
                'position', r.guild_position
            )
        );

    ELSIF p_action = 'map' THEN

        IF NOT is_admin THEN
            RAISE EXCEPTION 'Недостаточно полномочий';
        END IF;

        IF coalesce(p_payload->>'url', '')
            !~ '^https://[^[:space:]]+$'
        OR length(p_payload->>'url') > 2048 THEN
            RAISE EXCEPTION 'Некорректная ссылка';
        END IF;

        INSERT INTO public.settings(key, value)
        VALUES ('map_url', to_jsonb(p_payload->>'url'))
        ON CONFLICT(key) DO UPDATE
        SET value = excluded.value, updated_at = now();

    ELSIF p_action IS DISTINCT FROM 'state' THEN
        RAISE EXCEPTION 'Неизвестная команда';
    END IF;

    SELECT * INTO u FROM public.users
    WHERE telegram_id = p_actor;

    RETURN jsonb_build_object(
        'user', to_jsonb(u),

        'registration', (
            SELECT to_jsonb(rr)
            FROM public.registrations rr
            WHERE telegram_id = p_actor
            ORDER BY created_at DESC LIMIT 1
        ),

        'guilds', coalesce((
            SELECT jsonb_agg(
                jsonb_build_object(
                    'id', gg.id,
                    'name', gg.name,
                    'league', gg.league,
                    'rank', gg.rank,
                    'color', gg.color,
                    'fort_limit', gg.fort_limit,
                    'representatives', (
                        SELECT count(*) FROM public.users uu
                        WHERE uu.guild_id = gg.id
                        AND uu.guild_role IN (
                            'leader', 'representative'
                        )
                    )
                ) ORDER BY gg.league, gg.rank
            )
            FROM public.guilds gg WHERE gg.active
        ), '[]'::jsonb),

        'map_url', coalesce((
            SELECT value FROM public.settings
            WHERE key = 'map_url'
        ), '""'::jsonb),

        'pending', CASE
            WHEN is_admin THEN coalesce((
                SELECT jsonb_agg(to_jsonb(rr) ORDER BY rr.created_at)
                FROM public.registrations rr
                WHERE rr.status = 'pending'
                AND rr.review_scope = 'admin'
            ), '[]'::jsonb)
            ELSE '[]'::jsonb
        END,

        'guild_pending', CASE
            WHEN is_leader THEN coalesce((
                SELECT jsonb_agg(to_jsonb(rr) ORDER BY rr.created_at)
                FROM public.registrations rr
                WHERE rr.status = 'pending'
                AND rr.review_scope = 'guild'
                AND rr.target_guild_id = u.guild_id
                AND (rr.guild_position <> 'Генерал' OR u.guild_role = 'leader')
            ), '[]'::jsonb)
            ELSE '[]'::jsonb
        END,

        'representative_count', CASE
            WHEN is_admin THEN (
                SELECT count(*) FROM public.users uu
                JOIN public.guilds gg ON gg.id = uu.guild_id
                WHERE gg.active
                AND uu.guild_role IN ('leader', 'representative')
            )
            ELSE 0
        END
    );
END;
$function$;
CREATE OR REPLACE FUNCTION public.fm_guild_v106(p_actor bigint, p_action text, p_payload jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    u public.users%ROWTYPE;
    t public.users%ROWTYPE;
    g public.guilds%ROWTYPE;
    target_id bigint;
    can_manage boolean;
BEGIN
    PERFORM pg_advisory_xact_lock(81723001);

    SELECT * INTO u
    FROM public.users
    WHERE telegram_id = p_actor;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Пользователь не найден';
    END IF;

    SELECT * INTO g
    FROM public.guilds
    WHERE id = u.guild_id AND active;

    IF NOT FOUND OR u.guild_role = 'none' THEN
        RAISE EXCEPTION 'Вы не состоите в активной гильдии';
    END IF;

    can_manage := u.guild_role IN (
        'leader', 'representative'
    );

    IF p_action = 'guild_member_remove' THEN

        IF NOT can_manage THEN
            RAISE EXCEPTION 'Недостаточно полномочий';
        END IF;

        target_id := (p_payload->>'player_id')::bigint;

        SELECT * INTO t
        FROM public.users
        WHERE telegram_id = target_id
        FOR UPDATE;

        IF NOT FOUND
        OR t.guild_id IS DISTINCT FROM u.guild_id
        OR t.guild_role <> 'member'
        OR target_id = p_actor THEN
            RAISE EXCEPTION 'Нельзя исключить этого игрока';
        END IF;

        UPDATE public.users
        SET guild_id = NULL,
            guild_position = NULL,
            guild_role = 'none',
            role = CASE
                WHEN server_role IN ('owner', 'admin')
                    OR role = 'admin' THEN 'admin'
                ELSE 'guest'
            END
        WHERE telegram_id = target_id;

        INSERT INTO public.history(
            telegram_id, guild_id, action, details
        )
        VALUES (
            p_actor,
            u.guild_id,
            'guild_member_remove',
            jsonb_build_object(
                'player_id', target_id::text,
                'nickname', t.nickname
            )
        );

    ELSIF p_action = 'guild_leave' THEN

        IF u.guild_role = 'leader' THEN
            RAISE EXCEPTION
                'Сначала необходимо передать полномочия главы через администрацию';
        END IF;

        UPDATE public.users
        SET guild_id = NULL,
            guild_position = NULL,
            guild_role = 'none',
            role = CASE
                WHEN server_role IN ('owner', 'admin')
                    OR role = 'admin' THEN 'admin'
                ELSE 'guest'
            END
        WHERE telegram_id = p_actor;

        UPDATE public.applications
        SET status = 'cancelled',
            updated_at = now()
        WHERE telegram_id = p_actor
        AND status = 'pending';

        INSERT INTO public.history(
            telegram_id, guild_id, action, details
        )
        VALUES (
            p_actor,
            u.guild_id,
            'guild_leave',
            jsonb_build_object('nickname', u.nickname)
        );

        RETURN jsonb_build_object('ok', true);

    ELSIF p_action IS DISTINCT FROM 'guild_state' THEN

        RAISE EXCEPTION 'Неизвестная команда';

    END IF;

    RETURN jsonb_build_object(

        'guild', to_jsonb(g),

        'can_manage', can_manage,

        'members', coalesce((
            SELECT jsonb_agg(
                jsonb_build_object(
                    'player_id', s.telegram_id::text,
                    'nickname', coalesce(
                        s.nickname,
                        s.telegram_name,
                        'Игрок'
                    ),
                    'position', s.guild_position,
                    'guild_role', s.guild_role
                )
                ORDER BY CASE s.guild_role
                    WHEN 'leader' THEN 1
                    WHEN 'representative' THEN 2
                    ELSE 3
                END, s.nickname
            )
            FROM public.users s
            WHERE s.guild_id = u.guild_id
            AND s.guild_role <> 'none'
        ), '[]'::jsonb),

        'pending', CASE
            WHEN can_manage THEN coalesce((
                SELECT jsonb_agg(
                    to_jsonb(r) ORDER BY r.created_at
                )
                FROM public.registrations r
                WHERE r.target_guild_id = u.guild_id
                AND r.review_scope = 'guild'
                AND r.status = 'pending'
                AND (r.guild_position <> 'Генерал' OR u.guild_role = 'leader')
            ), '[]'::jsonb)
            ELSE '[]'::jsonb
        END
    );
END;
$function$;

-- Route already pending requests for existing guilds to their leader.
WITH moved AS (
    UPDATE public.registrations
    SET review_scope = 'guild'
    WHERE status = 'pending' AND guild_position = 'Генерал'
      AND review_scope = 'admin' AND target_guild_id IS NOT NULL
    RETURNING id, target_guild_id, telegram_id, nickname
)
INSERT INTO public.fm_notifications(recipient,kind,title,body,target)
SELECT u.telegram_id,'guild_application','Новая заявка в гильдию',
       m.nickname || ' — заявка на должность генерала',
       jsonb_build_object('page','guild_applications','id',m.id)
FROM moved m
JOIN public.users u ON u.guild_id=m.target_guild_id AND u.guild_role='leader'
JOIN public.guilds g ON g.id=u.guild_id AND g.active
WHERE u.telegram_id<>m.telegram_id;

-- Mark obsolete administrative notices for rerouted pending requests as read.
UPDATE public.fm_notifications n SET read_at=now()
FROM public.registrations r
WHERE r.status='pending' AND r.guild_position='Генерал' AND r.review_scope='guild'
  AND n.kind='registration_pending' AND n.target->>'id'=r.id::text
  AND n.read_at IS NULL;
