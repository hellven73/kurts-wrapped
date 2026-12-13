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
