export async function onRequest({env,request}){const o=new URL(request.url).origin,k=env.VITE_SUPABASE_ANON_KEY
 const r=await fetch(`${env.VITE_SUPABASE_URL}/rest/v1/articles?select=slug,updated_at&status=eq.published&order=published_at.desc&limit=1000`,{headers:{apikey:k,Authorization:`Bearer ${k}`}})
 if(!r.ok)return new Response('Unavailable',{status:503})
 const urls=(await r.json()).map(a=>`<url><loc>${o}/video/${encodeURIComponent(a.slug)}</loc><lastmod>${a.updated_at}</lastmod></url>`).join('')
 return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${o}/</loc></url>${urls}</urlset>`,{headers:{'content-type':'application/xml'}})}
