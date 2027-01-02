-- Jhalak monetization and discovery upgrade.
-- Additive only: preserves all existing tables, columns, rows, storage and policies.

create table if not exists public.ad_placements (
  id uuid primary key default gen_random_uuid(),
  placement_key text not null unique check (placement_key ~ '^[a-z0-9][a-z0-9_-]{1,79}$'),
  name text not null,
  format text not null default 'banner',
  embed_html text not null default '',
  enabled boolean not null default false,
  target_pages text[] not null default array['all']::text[],
  device_target text not null default 'all' check (device_target in ('all','mobile','tablet','desktop')),
  country_target text[] not null default array[]::text[],
  max_impressions_per_session integer not null default 3 check (max_impressions_per_session between 0 and 100),
  min_interval_seconds integer not null default 60 check (min_interval_seconds between 0 and 86400),
  priority integer not null default 0,
  starts_at timestamptz,
  ends_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists ad_placements_active_idx on public.ad_placements(enabled, priority desc);
alter table public.ad_placements enable row level security;
drop policy if exists ad_placements_admin_all on public.ad_placements;
create policy ad_placements_admin_all on public.ad_placements for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists ad_placements_public_read on public.ad_placements;
create policy ad_placements_public_read on public.ad_placements for select to anon, authenticated
using (true);
grant select on public.ad_placements to anon, authenticated;
grant insert, update, delete on public.ad_placements to authenticated;

create table if not exists public.ad_experiments (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  placement_key text not null references public.ad_placements(placement_key) on update cascade on delete cascade,
  variant_a text not null,
  variant_b text not null,
  traffic_percent integer not null default 50 check (traffic_percent between 0 and 100),
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists ad_experiments_active_idx on public.ad_experiments(is_active, starts_at, ends_at);
alter table public.ad_experiments enable row level security;
drop policy if exists ad_experiments_admin_all on public.ad_experiments;
create policy ad_experiments_admin_all on public.ad_experiments for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists ad_experiments_public_read on public.ad_experiments;
create policy ad_experiments_public_read on public.ad_experiments for select to anon, authenticated
using (is_active = true and starts_at <= now() and (ends_at is null or ends_at > now()));
grant select on public.ad_experiments to anon, authenticated;
grant insert, update, delete on public.ad_experiments to authenticated;

create table if not exists public.ad_revenue_daily (
  id bigint generated always as identity primary key,
  report_date date not null,
  placement_key text not null,
  country_code text not null default 'ALL',
  device text not null default 'all' check (device in ('all','mobile','tablet','desktop')),
  impressions bigint not null default 0 check (impressions >= 0),
  clicks bigint not null default 0 check (clicks >= 0),
  revenue numeric(14,6) not null default 0 check (revenue >= 0),
  currency text not null default 'USD',
  source text not null check (source in ('adsterra_csv','adsterra_api','manual','estimate')),
  created_at timestamptz not null default now(),
  unique(report_date, placement_key, country_code, device, source)
);
create index if not exists ad_revenue_daily_date_idx on public.ad_revenue_daily(report_date desc);
create index if not exists ad_revenue_daily_placement_idx on public.ad_revenue_daily(placement_key, report_date desc);
alter table public.ad_revenue_daily enable row level security;
drop policy if exists ad_revenue_admin_all on public.ad_revenue_daily;
create policy ad_revenue_admin_all on public.ad_revenue_daily for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on public.ad_revenue_daily to authenticated;

-- Daily video view aggregates support a recency-weighted trending list without scanning
-- the full catalogue on every public request.
alter table public.videos add column if not exists view_count bigint not null default 0;
create table if not exists public.video_daily_views (
  video_id uuid not null references public.videos(id) on delete cascade,
  view_date date not null default current_date,
  views bigint not null default 0,
  primary key(video_id, view_date)
);
create index if not exists video_daily_views_date_idx on public.video_daily_views(view_date desc, video_id);
alter table public.video_daily_views enable row level security;
drop policy if exists video_daily_views_admin_read on public.video_daily_views;
create policy video_daily_views_admin_read on public.video_daily_views for select to authenticated using (public.is_admin());

create or replace function public.add_video_view(video_uuid uuid)
returns void language plpgsql security definer set search_path=public as $$
begin
  update public.videos set view_count = view_count + 1
  where id = video_uuid and status = 'published' and published_at is not null and published_at <= now();
  if found then
    insert into public.video_daily_views(video_id, view_date, views)
    values(video_uuid, current_date, 1)
    on conflict(video_id, view_date) do update set views = public.video_daily_views.views + 1;
  end if;
end $$;
revoke all on function public.add_video_view(uuid) from public;
grant execute on function public.add_video_view(uuid) to anon, authenticated;

-- Append new columns only, preserving the existing public view contract.
create or replace view public.public_videos with (security_invoker=true) as
select v.id,v.title,v.slug,v.description,v.thumbnail_url,v.published_at,v.created_at,
       c.name as category_name,c.slug as category_slug,
       v.category_id, v.view_count, v.updated_at
from public.videos v left join public.categories c on c.id=v.category_id
where v.status='published' and v.published_at is not null and v.published_at<=now();
grant select on public.public_videos to anon, authenticated;

create or replace function public.get_trending_videos(limit_count integer default 24)
returns setof public.public_videos
language sql stable security definer set search_path=public as $$
  select pv.*
  from public.public_videos pv
  left join lateral (
    select coalesce(sum(d.views),0) as recent_views
    from public.video_daily_views d
    where d.video_id = pv.id and d.view_date >= current_date - 6
  ) recent on true
  order by (recent.recent_views * 5 + pv.view_count * 0.15
    + greatest(0, 14 - extract(epoch from (now() - pv.published_at))/86400) * 2) desc,
    pv.published_at desc
  limit greatest(1, least(coalesce(limit_count,24),60));
$$;
grant execute on function public.get_trending_videos(integer) to anon, authenticated;

-- Aggregate A/B assignment and impression counts without storing visitor identifiers.
create table if not exists public.ad_experiment_daily (
  experiment_id uuid not null references public.ad_experiments(id) on delete cascade,
  report_date date not null default current_date,
  variant text not null check (variant in ('A','B')),
  assignments bigint not null default 0,
  impressions bigint not null default 0,
  primary key(experiment_id, report_date, variant)
);
alter table public.ad_experiment_daily enable row level security;
drop policy if exists ad_experiment_daily_admin_read on public.ad_experiment_daily;
create policy ad_experiment_daily_admin_read on public.ad_experiment_daily for select to authenticated using (public.is_admin());
grant select on public.ad_experiment_daily to authenticated;

create or replace function public.record_ad_experiment_event(experiment_uuid uuid, variant_key text, event_key text)
returns void language plpgsql security definer set search_path=public as $$
begin
  if variant_key not in ('A','B') or event_key not in ('assignment','impression') then return; end if;
  if not exists(select 1 from public.ad_experiments e where e.id=experiment_uuid and e.is_active=true
    and e.starts_at<=now() and (e.ends_at is null or e.ends_at>now())) then return; end if;
  insert into public.ad_experiment_daily(experiment_id,report_date,variant,assignments,impressions)
  values(experiment_uuid,current_date,variant_key,
    case when event_key='assignment' then 1 else 0 end,
    case when event_key='impression' then 1 else 0 end)
  on conflict(experiment_id,report_date,variant) do update set
    assignments=public.ad_experiment_daily.assignments+excluded.assignments,
    impressions=public.ad_experiment_daily.impressions+excluded.impressions;
end $$;
revoke all on function public.record_ad_experiment_event(uuid,text,text) from public;
grant execute on function public.record_ad_experiment_event(uuid,text,text) to anon,authenticated;

insert into public.website_settings(setting_key,setting_value)
values
 ('ad_global_enabled','true'),
 ('ad_global_max_per_page','3'),
 ('ad_global_max_per_session','12'),
 ('ad_mobile_max_per_session','8'),
 ('ad_global_min_interval_seconds','20')
on conflict(setting_key) do nothing;
