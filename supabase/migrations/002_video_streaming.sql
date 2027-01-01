-- Separate video CMS with private media storage and a server-enforced minimum wait.
create table public.videos (
  id uuid primary key default gen_random_uuid(),
  title text not null, slug text not null unique, description text not null default '',
  thumbnail_url text not null, video_storage_path text not null, adsterra_smart_link text not null,
  category_id uuid references public.categories(id) on delete set null,
  status text not null default 'draft' check (status in ('draft','published')),
  created_by uuid references public.profiles(id) on delete set null,
  published_at timestamptz, created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index videos_status_published_idx on public.videos(status,published_at desc);
create index videos_category_idx on public.videos(category_id);
create trigger videos_touch before update on public.videos for each row execute function public.touch();
alter table public.videos enable row level security;
create policy videos_admin_all on public.videos for all using (public.is_admin()) with check (public.is_admin());
create policy videos_public_read on public.videos for select using (status='published' and published_at is not null and published_at<=now());

create view public.public_videos with (security_invoker=true) as
select v.id,v.title,v.slug,v.description,v.thumbnail_url,v.published_at,v.created_at,
       c.name as category_name,c.slug as category_slug
from public.videos v left join public.categories c on c.id=v.category_id
where v.status='published' and v.published_at is not null and v.published_at<=now();
grant select on public.public_videos to anon,authenticated;
-- Keep sensitive storage paths and per-video ad links out of the anonymous REST table API.
revoke all on public.videos from anon;
grant select (id,title,slug,description,thumbnail_url,category_id,status,published_at,created_at) on public.videos to anon;
grant select,insert,update,delete on public.videos to authenticated;

create table public.video_unlock_sessions (
 id uuid primary key default gen_random_uuid(),
 video_id uuid not null references public.videos(id) on delete cascade,
 started_at timestamptz not null default now(),
 expires_at timestamptz not null default (now()+interval '15 minutes'),
 canceled_at timestamptz, completed_at timestamptz
);
create index video_unlock_sessions_video_idx on public.video_unlock_sessions(video_id,started_at desc);
alter table public.video_unlock_sessions enable row level security;
revoke all on public.video_unlock_sessions from anon,authenticated;

create or replace function public.start_video_unlock(video_uuid uuid)
returns table(session_id uuid,ad_url text)
language plpgsql security definer set search_path=public as $$
declare v public.videos%rowtype; s uuid;
begin
 select * into v from public.videos where id=video_uuid and status='published' and published_at<=now();
 if not found or coalesce(v.adsterra_smart_link,'')='' then raise exception 'VIDEO_UNAVAILABLE'; end if;
 insert into public.video_unlock_sessions(video_id) values(v.id) returning id into s;
 return query select s,v.adsterra_smart_link;
end $$;
create or replace function public.cancel_video_unlock(session_uuid uuid)
returns boolean language plpgsql security definer set search_path=public as $$
begin
 update public.video_unlock_sessions set canceled_at=now()
 where id=session_uuid and completed_at is null and canceled_at is null;
 return found;
end $$;
create or replace function public.complete_video_unlock(session_uuid uuid)
returns table(storage_path text)
language plpgsql security definer set search_path=public as $$
declare s public.video_unlock_sessions%rowtype; p text;
begin
 select u.* into s from public.video_unlock_sessions u where u.id=session_uuid for update;
 if not found or s.canceled_at is not null or s.expires_at<=now()
   or s.started_at>now()-interval '30 seconds' then raise exception 'UNLOCK_NOT_READY'; end if;
 select v.video_storage_path into p from public.videos v
 where v.id=s.video_id and v.status='published' and v.published_at<=now();
 if p is null then raise exception 'VIDEO_UNAVAILABLE'; end if;
 update public.video_unlock_sessions set completed_at=coalesce(completed_at,now()) where id=session_uuid;
 return query select p;
end $$;
revoke all on function public.start_video_unlock(uuid) from public,anon,authenticated;
revoke all on function public.cancel_video_unlock(uuid) from public,anon,authenticated;
revoke all on function public.complete_video_unlock(uuid) from public,anon,authenticated;
grant execute on function public.start_video_unlock(uuid) to service_role;
grant execute on function public.cancel_video_unlock(uuid) to service_role;
grant execute on function public.complete_video_unlock(uuid) to service_role;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('video-files','video-files',false,536870912,array['video/mp4','video/webm','video/ogg'])
on conflict(id) do update set public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
create policy video_files_admin_insert on storage.objects for insert with check(bucket_id='video-files' and public.is_admin());
create policy video_files_admin_update on storage.objects for update using(bucket_id='video-files' and public.is_admin()) with check(bucket_id='video-files' and public.is_admin());
create policy video_files_admin_delete on storage.objects for delete using(bucket_id='video-files' and public.is_admin());
create policy video_files_admin_select on storage.objects for select using(bucket_id='video-files' and public.is_admin());
