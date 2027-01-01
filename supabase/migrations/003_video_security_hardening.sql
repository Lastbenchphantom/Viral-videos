-- Harden video metadata exposure and keep unlock RPCs backend-only.
drop view if exists public.public_videos;
create view public.public_videos with (security_invoker=true) as
select v.id,v.title,v.slug,v.description,v.thumbnail_url,v.published_at,v.created_at,
       c.name as category_name,c.slug as category_slug
from public.videos v left join public.categories c on c.id=v.category_id
where v.status='published' and v.published_at is not null and v.published_at<=now();
grant select on public.public_videos to anon,authenticated;
revoke all on public.videos from anon;
grant select (id,title,slug,description,thumbnail_url,category_id,status,published_at,created_at) on public.videos to anon;
revoke execute on function public.start_video_unlock(uuid) from public,anon,authenticated;
revoke execute on function public.cancel_video_unlock(uuid) from public,anon,authenticated;
revoke execute on function public.complete_video_unlock(uuid) from public,anon,authenticated;
grant execute on function public.start_video_unlock(uuid) to service_role;
grant execute on function public.cancel_video_unlock(uuid) to service_role;
grant execute on function public.complete_video_unlock(uuid) to service_role;
