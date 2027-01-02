export async function onRequest({env,request}) {
 const origin=new URL(request.url).origin,key=env.VITE_SUPABASE_ANON_KEY,url=env.VITE_SUPABASE_URL;
 if(!key||!url)return new Response('Unavailable',{status:503});
 const headers={apikey:key,authorization:'Bearer '+key};
 const [articles,videos]=await Promise.all([
  fetch(url+'/rest/v1/articles?select=slug,updated_at&status=eq.published&order=published_at.desc&limit=1000',{headers}),
  fetch(url+'/rest/v1/public_videos?select=slug,created_at&order=published_at.desc&limit=1000',{headers})
 ]);
 if(!articles.ok||!videos.ok)return new Response('Unavailable',{status:503});
 const a=(await articles.json()).map(x=>'<url><loc>'+origin+'/video/'+encodeURIComponent(x.slug)+'</loc><lastmod>'+x.updated_at+'</lastmod></url>').join('');
 const v=(await videos.json()).map(x=>'<url><loc>'+origin+'/watch/'+encodeURIComponent(x.slug)+'</loc><lastmod>'+x.created_at+'</lastmod></url>').join('');
 return new Response('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>'+origin+'/</loc></url><url><loc>'+origin+'/videos</loc></url>'+a+v+'</urlset>',{headers:{'content-type':'application/xml'}});
}
