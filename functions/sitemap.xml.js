const xml=s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
const entry=(url,lastmod)=>'<url><loc>'+xml(url)+'</loc>'+(lastmod?'<lastmod>'+xml(new Date(lastmod).toISOString())+'</lastmod>':'')+'</url>';
export async function onRequest({env,request}) {
 const origin=new URL(request.url).origin,key=env.VITE_SUPABASE_ANON_KEY,url=env.VITE_SUPABASE_URL;
 if(!key||!url)return new Response('Unavailable',{status:503});
 const headers={apikey:key,authorization:'Bearer '+key};
 const [articles,videos,categories]=await Promise.all([
  fetch(url+'/rest/v1/articles?select=slug,updated_at&status=eq.published&published_at=not.is.null&order=published_at.desc&limit=1000',{headers}),
  fetch(url+'/rest/v1/public_videos?select=slug,updated_at&order=published_at.desc&limit=1000',{headers}),
  fetch(url+'/rest/v1/categories?select=slug&order=name.asc',{headers})
 ]);
 if(!articles.ok||!videos.ok||!categories.ok)return new Response('Unavailable',{status:503});
 const a=(await articles.json()).map(x=>entry(origin+'/video/'+encodeURIComponent(x.slug),x.updated_at)).join('');
 const v=(await videos.json()).map(x=>entry(origin+'/watch/'+encodeURIComponent(x.slug),x.updated_at)).join('');
 const cats=(await categories.json()).map(x=>entry(origin+'/category/'+encodeURIComponent(x.slug))).join('');
 const staticUrls=['/','/latest','/trending','/videos','/videos/trending'].map(x=>entry(origin+x)).join('');
 const body='<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+staticUrls+cats+a+v+'</urlset>';
 return new Response(body,{headers:{'content-type':'application/xml; charset=utf-8','cache-control':'public, max-age=900'}});
}
