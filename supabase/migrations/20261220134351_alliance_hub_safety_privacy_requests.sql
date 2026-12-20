revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
create table if not exists public.hub_privacy_requests (
  id bigint generated always as identity primary key,
  requester bigint not null,
  kind text not null check (kind in ('access','correction','deletion','question')),
  message text not null default '' check (char_length(message)<=500),
  status text not null default 'pending' check (status in ('pending','answered')),
  response text check (char_length(response)<=1000),
  created_at timestamptz not null default now(),
  answered_at timestamptz
);
alter table public.hub_privacy_requests enable row level security;
revoke all on public.hub_privacy_requests from public, anon, authenticated;
grant select,insert,update,delete on public.hub_privacy_requests to service_role;
grant usage,select on sequence public.hub_privacy_requests_id_seq to service_role;
create unique index if not exists hub_privacy_one_pending on public.hub_privacy_requests(requester) where status='pending';
create index if not exists hub_privacy_requester_created on public.hub_privacy_requests(requester,created_at desc);
