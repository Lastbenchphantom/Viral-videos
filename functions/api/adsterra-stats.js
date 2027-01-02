const json=(body,status=200)=>Response.json(body,{status,headers:{'cache-control':'no-store','vary':'Authorization'}});
const validDate=s=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&!Number.isNaN(Date.parse(s));
export async function onRequestGet({request,env}) {
  const base=String(env.SUPABASE_URL||env.VITE_SUPABASE_URL||'').replace(/\/$/,'');
  const anon=env.SUPABASE_ANON_KEY||env.VITE_SUPABASE_ANON_KEY;
  const token=env.ADSTERRA_API_TOKEN;
  if(!base||!anon||!token)return json({error:'Adsterra API is not configured. Add the server-side ADSTERRA_API_TOKEN secret.'},503);
  const authorization=request.headers.get('authorization')||'';
  if(!authorization.startsWith('Bearer '))return json({error:'Sign in as an administrator.'},401);
  const userResponse=await fetch(base+'/auth/v1/user',{headers:{apikey:anon,authorization}});
  if(!userResponse.ok)return json({error:'Your admin session is invalid or expired.'},401);
  const adminResponse=await fetch(base+'/rest/v1/rpc/is_admin',{method:'POST',headers:{apikey:anon,authorization,'content-type':'application/json'},body:'{}'});
  if(!adminResponse.ok||await adminResponse.json().catch(()=>false)!==true)return json({error:'Administrator access is required.'},403);
  const params=new URL(request.url).searchParams,action=params.get('action')||'stats';
  const upstreamHeaders={'X-API-Key':token,'Accept':'application/json'};
  if(action==='domains'){
    let response,data;try{response=await fetch('https://api3.adsterratools.com/publisher/domains.json',{headers:upstreamHeaders});data=await response.json().catch(()=>null)}catch{return json({error:'Could not reach the Adsterra Publisher API.'},502)}
    if(!response.ok)return json({error:'Adsterra domains request failed.',provider_status:response.status},502);
    return json({data});
  }
  if(action!=='stats')return json({error:'Unsupported action.'},400);
  const start=params.get('start_date'),finish=params.get('finish_date'),domain=params.get('domain');
  if(!validDate(start)||!validDate(finish)||finish<start)return json({error:'Provide valid start_date and finish_date values.'},400);
  if(!domain||!/^\d+$/.test(domain))return json({error:'Select a valid Adsterra domain ID.'},400);
  const url=new URL('https://api3.adsterratools.com/publisher/stats.json');
  url.searchParams.set('domain',domain);url.searchParams.set('start_date',start);url.searchParams.set('finish_date',finish);
  for(const group of (params.get('group_by')||'date').split(',').filter(Boolean)){
    if(!['date','placement','placement_sub_id','country','device','os','browser'].includes(group))return json({error:'Unsupported report grouping.'},400);
    url.searchParams.append('group_by[]',group);
  }
  let response,data;try{response=await fetch(url.toString(),{headers:upstreamHeaders});data=await response.json().catch(()=>null)}catch{return json({error:'Could not reach the Adsterra Publisher API.'},502)}
  if(!response.ok)return json({error:'Adsterra statistics request failed.',provider_status:response.status,provider_message:typeof data?.message==='string'?data.message:undefined},502);
  return json({data,source:'Adsterra Publisher API',start_date:start,finish_date:finish,domain});
}
