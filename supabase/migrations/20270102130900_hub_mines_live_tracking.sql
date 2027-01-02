create table public.hub_mines_live (
  server_id integer not null check (server_id = 1269),
  map_id text not null,
  mine_id uuid not null,
  mine_config_id integer,
  x integer,
  y integer,
  resource_amount bigint,
  expires_at timestamptz,
  owner_user_id text,
  owner_name text,
  owner_level integer,
  owner_power bigint,
  clan_id text,
  clan_name text,
  gathering_started_at timestamptz,
  gathering_speed numeric(20,6),
  planned_duration_ms bigint,
  owner_known boolean not null default false,
  status text not null default 'unknown' check (status in ('occupied','free','unknown')),
  observed_at timestamptz not null,
  capture_owner_id bigint references public.users(telegram_id) on delete set null,
  raw jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (map_id, mine_id)
);
create index hub_mines_live_status_observed_idx on public.hub_mines_live(status, observed_at desc);
create index hub_mines_live_clan_idx on public.hub_mines_live(clan_id, observed_at desc);
create index hub_mines_live_coords_idx on public.hub_mines_live(x, y);

create table public.hub_mines_history (
  id bigint generated always as identity primary key,
  event_key text not null unique,
  server_id integer not null check (server_id = 1269),
  map_id text not null,
  mine_id uuid not null,
  mine_config_id integer,
  x integer,
  y integer,
  event_type text not null check (event_type in ('occupied','freed','owner_changed','status_confirmed')),
  previous_owner_user_id text,
  previous_owner_name text,
  previous_clan_id text,
  previous_clan_name text,
  new_owner_user_id text,
  new_owner_name text,
  new_clan_id text,
  new_clan_name text,
  resource_amount bigint,
  observed_at timestamptz not null,
  capture_owner_id bigint references public.users(telegram_id) on delete set null,
  notified_at timestamptz,
  notification_claimed_at timestamptz,
  notification_error text,
  created_at timestamptz not null default now()
);
create index hub_mines_history_pending_idx on public.hub_mines_history(observed_at) where notified_at is null;
create index hub_mines_history_mine_idx on public.hub_mines_history(map_id, mine_id, observed_at desc);

create table public.hub_mines_watchlist (
  clan_id text primary key,
  clan_name text not null,
  enabled boolean not null default true,
  created_by bigint references public.users(telegram_id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index hub_mines_watchlist_enabled_idx on public.hub_mines_watchlist(enabled, clan_name);

create table public.hub_mines_config (
  id smallint primary key default 1 check (id = 1),
  telegram_chat_id text,
  telegram_chat_title text,
  tracking_enabled boolean not null default false,
  baseline_at timestamptz,
  last_sync_at timestamptz,
  last_capture_owner_id bigint references public.users(telegram_id) on delete set null,
  updated_at timestamptz not null default now()
);
insert into public.hub_mines_config(id) values (1) on conflict (id) do nothing;

create table public.hub_mines_capture_tokens (
  id uuid primary key default gen_random_uuid(),
  owner_id bigint not null references public.users(telegram_id) on delete cascade,
  token_hash text not null unique,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  last_used_at timestamptz,
  revoked_at timestamptz
);
create index hub_mines_capture_tokens_owner_idx on public.hub_mines_capture_tokens(owner_id, created_at desc);

alter table public.hub_mines_live enable row level security;
alter table public.hub_mines_history enable row level security;
alter table public.hub_mines_watchlist enable row level security;
alter table public.hub_mines_config enable row level security;
alter table public.hub_mines_capture_tokens enable row level security;

revoke all on public.hub_mines_live, public.hub_mines_history, public.hub_mines_watchlist, public.hub_mines_config, public.hub_mines_capture_tokens from public, anon, authenticated;
grant select, insert, update, delete on public.hub_mines_live, public.hub_mines_history, public.hub_mines_watchlist, public.hub_mines_config, public.hub_mines_capture_tokens to service_role;
grant usage, select on sequence public.hub_mines_history_id_seq to service_role;
