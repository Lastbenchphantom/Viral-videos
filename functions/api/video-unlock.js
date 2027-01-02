export async function onRequestPost({request,env}) {
 const base=String(env.SUPABASE_URL||env.VITE_SUPABASE_URL||"").replace(/\/$/,"");
 const key=env.SUPABASE_ANON_KEY||env.VITE_SUPABASE_ANON_KEY;
 if(!base||!key)return Response.json({error:"Video service is not configured."},{status:503,headers:{"cache-control":"no-store"}});
 let body;try{body=await request.json()}catch{return Response.json({error:"Invalid request."},{status:400})}
 if(!["start","cancel","complete"].includes(body?.action))return Response.json({error:"Unsupported action."},{status:400});
 const upstream=await fetch(base+"/functions/v1/video-unlock",{method:"POST",headers:{apikey:key,authorization:"Bearer "+key,"content-type":"application/json"},body:JSON.stringify(body)});
 const data=await upstream.json().catch(()=>({error:"Video service returned an invalid response."}));
 return Response.json(data,{status:upstream.status,headers:{"cache-control":"no-store"}});
}
