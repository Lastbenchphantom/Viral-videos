import {useState} from 'react'
const H='https://carwheelcn.com'
// A different origin from the site, so ad code cannot read the admin login. Deployed from the "ads" branch.
const AD_PAGE='https://ads.jhalak-5y8.pages.dev/ad.html'
const unit=(name,width,height)=>({name,width,height})
const native=unit('native','100%',340),b320=unit('320x50',320,50),b300=unit('300x250',300,250)
// [phone, wider screens]
const slots={
 header:[b320,unit('728x90',728,90)],
 homepage:[native,native],
 'below-title':[b320,unit('468x60',468,60)],
 'below-video':[b300,b300],'article-middle':[b300,b300],
 'below-description':[native,native],
 'sidebar-tall':[null,unit('160x600',160,600)],
 'sidebar-short':[null,unit('160x300',160,300)]}
export const smartlink='https://apiguinee.org/4/d1b8cb4d9a7db95a015d73b4b29ed543'
export function AdSlot({placement}){
 const [wide]=useState(()=>matchMedia(placement.startsWith('sidebar')?'(min-width:1024px)':'(min-width:768px)').matches)
 const ad=slots[placement]?.[wide?1:0]
 if(!ad)return null
 // No top-navigation permission, so a banner cannot redirect the page
 return <aside className="my-6 text-center"><small className="block opacity-60">Advertisement</small><iframe title="Advertisement" scrolling="no" className="mx-auto max-w-full border-0" width={ad.width} height={ad.height} sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox" src={`${AD_PAGE}?u=${ad.name}`}/></aside>}
// Social Bar and Popunder run on the page itself, so they are skipped for a signed-in admin
export function loadPageAds(){
 if(window.pageAds||Object.keys(localStorage).some(k=>/^sb-.*-auth-token$/.test(k)))return
 window.pageAds=true
 for(const src of [H+'/14/ee7ea379d060d61c5e277125262ee62b','https://sufae.com/1/aea0d3f64e8c2bcf97c78c0518cc7f13']){const s=document.createElement('script');s.src=src;s.async=true;s.dataset.cfasync='false';document.body.append(s)}}
