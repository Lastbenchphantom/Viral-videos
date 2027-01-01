-- Demo posts. Remove with: delete from articles where slug like 'demo-%';
insert into articles(title,slug,description,thumbnail_url,category_id,status,is_featured,view_count,published_at)
select '[Demo] '||t,'demo-'||i,'Sample description for layout testing. Replace this post with your own.','https://placehold.co/1280x720/png?text=Demo+'||i,(select id from categories order by slug offset (i%7) limit 1),'published',i=1,i*13,now()-(i||' hours')::interval
from unnest(array['A street drummer and his paint buckets','Rainy day market walk','Five saree drapes to try','The cat that waits for the ferry','Phone camera tricks at night','Village boat race highlights','A tiny rooftop garden','Wedding dance rehearsal','How clay cups are made','Sunset kites over the river']) with ordinality u(t,i);
