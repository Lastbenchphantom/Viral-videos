const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
const base=Deno.env.get("SUPABASE_URL")?.replace(/\/$/,"");
const key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
async function sb(path,init={}){if(!base||!key)throw new Error("Video service is not configured.");const r=await fetch(base+path,{...init,headers:{apikey:key,authorization:"Bearer "+key,"content-type":"application/json",...(init.headers||{})}});const d=await r.json().catch(()=>null);if(!r.ok)throw new Error(d?.message||d?.hint||"Supabase request failed.");return d;}
Deno.serve(async req=>{if(req.method!=="POST")return json({error:"Method not allowed."},405);try{const b=await req.json();
 if(b.action==="start"){if(typeof b.slug!=="string"||b.slug.length>120)return json({error:"Invalid video."},400);
 const rows=await sb("/rest/v1/videos?select=id&slug=eq."+encodeURIComponent(b.slug)+"&status=eq.published&limit=1");
 if(!rows?.[0])return json({error:"This video is unavailable."},404);
 const s=await sb("/rest/v1/rpc/start_video_unlock",{method:"POST",body:JSON.stringify({video_uuid:rows[0].id})});
 if(!s?.[0]?.session_id||!s?.[0]?.ad_url)return json({error:"Advertisement is not configured for this video."},409);
 let ad;try{ad=new URL(s[0].ad_url)}catch{return json({error:"Invalid advertisement link."},409)}
 if(!["https:","http:"].includes(ad.protocol))return json({error:"Invalid advertisement link."},409);
 return json({sessionId:s[0].session_id,adUrl:ad.href});}
 if(b.action==="cancel"){if(typeof b.sessionId!=="string")return json({error:"Invalid session."},400);await sb("/rest/v1/rpc/cancel_video_unlock",{method:"POST",body:JSON.stringify({session_uuid:b.sessionId})});return json({ok:true});}
 if(b.action==="complete"){if(typeof b.sessionId!=="string")return json({error:"Invalid session."},400);
 const rows=await sb("/rest/v1/rpc/complete_video_unlock",{method:"POST",body:JSON.stringify({session_uuid:b.sessionId})});
 if(!rows?.[0]?.storage_path)return json({error:"Unlock session invalid or expired."},403);
 const storagePath=rows[0].storage_path.split("/").map(encodeURIComponent).join("/");
 const signed=await sb("/storage/v1/object/sign/video-files/"+storagePath,{method:"POST",body:JSON.stringify({expiresIn:600})});
 const signedPath=signed?.signedURL||signed?.signedUrl;if(!signedPath)return json({error:"Could not prepare video."},502);
 // Storage returns a path relative to its own /storage/v1 base (for example,
 // /object/sign/...). Resolving that against the project root drops /storage/v1
 // and produces a URL that cannot serve the private video.
 let videoUrl;
 if(/^https?:\/\//i.test(signedPath)){
  const absolute=new URL(signedPath);
  if(absolute.origin!==new URL(base).origin)return json({error:"Storage returned an invalid video URL."},502);
  videoUrl=absolute.href;
 }else{
  const relative=signedPath.replace(/^\/+/, "");
  const storageUrlPath=relative.startsWith("storage/v1/")?"/"+relative:"/storage/v1/"+relative;
  videoUrl=new URL(storageUrlPath,base).href;
 }
 return json({videoUrl});}
 return json({error:"Unsupported action."},400);
 }catch(e){const m=String(e?.message||"Request failed.");const status=m.includes("UNLOCK_NOT_READY")?403:m.includes("VIDEO_UNAVAILABLE")?404:500;return json({error:status===500?"Video service is temporarily unavailable.":m},status);}});
