import {useEffect,useState} from 'react'
import {db} from './lib'
const H='https://carwheelcn.com'
const banner=(key,width,height)=>({width,height,code:`<script>atOptions={key:'${key}',format:'iframe',height:${height},width:${width},params:{}}</script><script data-cfasync="false" src="${H}/22/${key}"></script>`})
const id='d3dcd56ec168ea105a47b1332ce90e9b'
const native={width:'100%',height:340,code:`<script async data-cfasync="false" src="${H}/21/${id}"></script><div id="container-${id}"></div>`}
const b320=banner('30db18ca4b05766d4198c9897b3de160',320,50),b300=banner('a1430053ad052807428df56fad7698fb',300,250)
// [phone, wider screens]
const slots={
 header:[b320,banner('b27f60afc128a1e3ef77def0157ea94a',728,90)],
 homepage:[native,native],
 'below-title':[b320,banner('96ebb00bd4acd6102b26f98bc5437ac9',468,60)],
 'below-video':[b300,b300],'article-middle':[b300,b300],
 'below-description':[native,native],
 'sidebar-tall':[null,banner('5f6da78fb7e26107fc9421b91e1cbe1b',160,600)],
 'sidebar-short':[null,banner('e10f54f71ff2936c5efb8ebacd0567af',160,300)]}
export const smartlink='https://apiguinee.org/4/d1b8cb4d9a7db95a015d73b4b29ed543'
export function AdSlot({placement}){
 const [wide]=useState(()=>matchMedia(placement.startsWith('sidebar')?'(min-width:1024px)':'(min-width:768px)').matches),[custom,setCustom]=useState()
 useEffect(()=>{db.from('website_settings').select('setting_value').eq('setting_key','ad_'+placement).maybeSingle().then(r=>setCustom(r.data?.setting_value))},[placement])
 const ad=slots[placement]?.[wide?1:0]
 if(!ad)return null
 // Sandboxed without same-origin: ad code cannot read this site's storage or redirect the page
 return <aside className="my-6 text-center"><small className="block opacity-60">Advertisement</small><iframe title="Advertisement" scrolling="no" className="mx-auto max-w-full border-0" width={ad.width} height={ad.height} sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox" srcDoc={`<body style="margin:0">${custom||ad.code}</body>`}/></aside>}
// Social Bar and Popunder run on the page itself, so they are skipped for a signed-in admin
export function loadPageAds(){
 if(window.pageAds||Object.keys(localStorage).some(k=>/^sb-.*-auth-token$/.test(k)))return
 window.pageAds=true
 for(const src of [H+'/14/ee7ea379d060d61c5e277125262ee62b','https://sufae.com/1/aea0d3f64e8c2bcf97c78c0518cc7f13']){const s=document.createElement('script');s.src=src;s.async=true;s.dataset.cfasync='false';document.body.append(s)}}
