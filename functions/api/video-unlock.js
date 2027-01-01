const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store'}});
const cfg=env=>({url:String(env.SUPABASE_URL||env.VITE_SUPABASE_URL||'').replace(/\/$/,''),key:env.SUPABASE_SERVICE_ROLE_KEY});
async function sb(env,path,init={}){const c=cfg(env);if(!c.url||!c.key)throw new Error('Video service is not configured.');const r=await fetch(c.url+path,{...init,headers:{apikey:c.key,authorization:'Bearer '+c.key,'content-type':'application/json',...(init.headers||{})}});const d=await r.json().catch(()=>null);if(!r.ok)throw new Error(d?.message||d?.hint||'Supabase request failed.');return d;}
export async function onRequestPost({request,env}){try{const b=await request.json();
 if(b.action==='start'){if(typeof b.slug!=='string'||b.slug.length>120)return json({error:'Invalid video.'},400);
 const rows=await sb(env,'/rest/v1/videos?select=id&slug=eq.'+encodeURIComponent(b.slug)+'&status=eq.published&limit=1');
 if(!rows?.[0])return json({error:'This video is unavailable.'},404);
 const s=await sb(env,'/rest/v1/rpc/start_video_unlock',{method:'POST',body:JSON.stringify({video_uuid:rows[0].id})});
 if(!s?.[0]?.session_id||!s?.[0]?.ad_url)return json({error:'Advertisement is not configured for this video.'},409);
 let ad;try{ad=new URL(s[0].ad_url)}catch{return json({error:'Invalid advertisement link.'},409)}
 if(!['https:','http:'].includes(ad.protocol))return json({error:'Invalid advertisement link.'},409);
 return json({sessionId:s[0].session_id,adUrl:ad.href});}
 if(b.action==='cancel'){if(typeof b.sessionId!=='string')return json({error:'Invalid session.'},400);await sb(env,'/rest/v1/rpc/cancel_video_unlock',{method:'POST',body:JSON.stringify({session_uuid:b.sessionId})});return json({ok:true});}
 if(b.action==='complete'){if(typeof b.sessionId!=='string')return json({error:'Invalid session.'},400);
 const rows=await sb(env,'/rest/v1/rpc/complete_video_unlock',{method:'POST',body:JSON.stringify({session_uuid:b.sessionId})});
 if(!rows?.[0]?.storage_path)return json({error:'Unlock session invalid or expired.'},403);
 const path=rows[0].storage_path.split('/').map(encodeURIComponent).join('/');
 const signed=await sb(env,'/storage/v1/object/sign/video-files/'+path,{method:'POST',body:JSON.stringify({expiresIn:600})});
 const p=signed?.signedURL||signed?.signedUrl;if(!p)return json({error:'Could not prepare video.'},502);
 return json({videoUrl:new URL(p,cfg(env).url).href});}
 return json({error:'Unsupported action.'},400);
 }catch(e){const m=String(e?.message||'Request failed.');const status=m.includes('UNLOCK_NOT_READY')?403:m.includes('VIDEO_UNAVAILABLE')?404:500;return json({error:status===500?'Video service is temporarily unavailable.':m},status);}}
