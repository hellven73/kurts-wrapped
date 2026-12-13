create table if not exists public.wrapped_results (
 id uuid primary key default gen_random_uuid(),
 owner_hash text not null,
 edition integer not null check (edition = __YEAR__),
 total_tests integer not null check (total_tests = __TOTAL__),
 passed integer not null check (passed between 0 and __TOTAL__),
 public_payload jsonb not null check (jsonb_typeof(public_payload)='object' and public_payload @> '{"total":__TOTAL__,"year":__YEAR__}'::jsonb),
 check (not(public_payload ? 'passed') or (public_payload->>'passed')::int=passed),
 check (not(public_payload ? 'rate') or abs((public_payload->>'rate')::numeric-passed*100.0/__TOTAL__) < 0.000000001),
 check (not(public_payload ? 'attempted') or (public_payload->>'attempted')::int between passed and __TOTAL__),
 check (not(public_payload ? 'detentions') or (public_payload->>'detentions')::int between 0 and 99999),
 preview_png text check (length(preview_png) <= 1400000),
 created_at timestamptz not null default now(),
 unique(owner_hash,edition)
);
alter table public.wrapped_results enable row level security;
revoke all on public.wrapped_results from anon,authenticated;
grant all on public.wrapped_results to service_role;
create table if not exists public.wrapped_rate_limits (
 key text primary key,
 window_start timestamptz not null default now(),
 requests integer not null default 1
);
alter table public.wrapped_rate_limits enable row level security;
revoke all on public.wrapped_rate_limits from anon,authenticated;
grant all on public.wrapped_rate_limits to service_role;
create or replace function public.wrapped_take_slot(rate_key text) returns boolean language plpgsql security invoker set search_path = public, pg_temp as $$
declare count_value integer;
begin
 delete from public.wrapped_rate_limits where window_start < now()-interval '2 days';
 insert into public.wrapped_rate_limits as limits(key,window_start,requests) values(rate_key,now(),1)
 on conflict(key) do update set requests=case when limits.window_start < now()-interval '1 hour' then 1 else limits.requests+1 end, window_start=case when limits.window_start < now()-interval '1 hour' then now() else limits.window_start end
 returning requests into count_value;
 return count_value<=6;
end;
$$;
revoke all on function public.wrapped_take_slot(text) from public,anon,authenticated;
grant execute on function public.wrapped_take_slot(text) to service_role;
create table if not exists public.wrapped_responses (
 id uuid primary key default gen_random_uuid(),
 owner_hash text not null,
 edition integer not null check(edition=__YEAR__),
 payload jsonb not null check(jsonb_typeof(payload)='object' and jsonb_typeof(payload->'name')='string' and length(payload->>'name') between 1 and 32 and (payload->>'passed')::int between 0 and __TOTAL__ and (payload->>'attempted')::int between (payload->>'passed')::int and __TOTAL__ and (payload->>'detentions')::bigint between 0 and 99999),
 choices jsonb not null default '{}' check(jsonb_typeof(choices)='object'),
 consent_version text not null check(consent_version='named-results-v1'),
 consented_at timestamptz not null default now(),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique(owner_hash,edition)
);
alter table public.wrapped_responses enable row level security;
revoke all on public.wrapped_responses from public,anon,authenticated;
grant all on public.wrapped_responses to service_role;
create index if not exists wrapped_responses_updated on public.wrapped_responses(updated_at desc);
create table if not exists public.wrapped_admin_credentials (
 id boolean primary key default true check(id),
 password_hash text not null
);
alter table public.wrapped_admin_credentials enable row level security;
revoke all on public.wrapped_admin_credentials from public,anon,authenticated;
grant all on public.wrapped_admin_credentials to service_role;
create table if not exists public.wrapped_admin_sessions (
 token_hash text primary key,
 expires_at timestamptz not null,
 created_at timestamptz not null default now()
);
alter table public.wrapped_admin_sessions enable row level security;
revoke all on public.wrapped_admin_sessions from public,anon,authenticated;
grant all on public.wrapped_admin_sessions to service_role;
create index if not exists wrapped_admin_sessions_expiry on public.wrapped_admin_sessions(expires_at);
create or replace function public.wrapped_gate(rate_key text,window_seconds integer,max_requests integer) returns boolean language plpgsql security invoker set search_path=public,pg_temp as $$
declare n integer;
begin
 delete from public.wrapped_rate_limits where window_start < now()-interval '2 days';
 insert into public.wrapped_rate_limits as limits(key,window_start,requests) values(rate_key,now(),1)
 on conflict(key) do update set requests=case when limits.window_start < now()-make_interval(secs=>window_seconds) then 1 else limits.requests+1 end, window_start=case when limits.window_start < now()-make_interval(secs=>window_seconds) then now() else limits.window_start end returning requests into n;
 return n<=max_requests;
end;
$$;
revoke all on function public.wrapped_gate(text,integer,integer) from public,anon,authenticated;
grant execute on function public.wrapped_gate(text,integer,integer) to service_role;
create or replace function public.wrapped_save_response(owner_key text,edition_year integer,response jsonb,chosen jsonb) returns uuid language plpgsql security invoker set search_path=public,pg_temp as $$
declare saved_id uuid;
begin
 insert into public.wrapped_responses(owner_hash,edition,payload,choices,consent_version) values(owner_key,edition_year,response,chosen,'named-results-v1')
 on conflict(owner_hash,edition) do update set payload=excluded.payload,choices=excluded.choices,updated_at=now() returning id into saved_id;
 return saved_id;
end;
$$;
revoke all on function public.wrapped_save_response(text,integer,jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.wrapped_save_response(text,integer,jsonb,jsonb) to service_role;
