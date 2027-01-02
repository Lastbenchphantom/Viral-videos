import VideoBrowser from '../components/VideoBrowser'
import {getVideos} from '../lib/supabase'
export const dynamic='force-dynamic'
export const metadata={title:'Watch videos'}
export default async function VideosPage(){let videos=[];try{videos=await getVideos()}catch{}return <section className="section"><div className="hero compact"><span className="eyebrow">The watchlist</span><h1>Watch something <em>good.</em></h1><p>The clips, moments and stories everyone's talking about. All in one place.</p></div><VideoBrowser videos={videos}/>{!videos.length&&<p className="empty">New clips are on the way. Check back soon.</p>}</section>}
