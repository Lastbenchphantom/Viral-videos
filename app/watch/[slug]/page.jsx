import {notFound} from 'next/navigation'
import VideoUnlockPlayer from '../../components/VideoUnlockPlayer'
import {getVideo} from '../../lib/supabase'
import {AdSlot} from '../../components/AdSlot'
export const dynamic='force-dynamic'
export async function generateMetadata({params}){const {slug}=await params;try{const v=await getVideo(slug);if(v)return {title:v.title,description:v.description,openGraph:{type:'video.other',title:v.title,description:v.description,images:[v.thumbnail_url]}}}catch{}return {title:'Watch video'}}
export default async function WatchPage({params}){const {slug}=await params;let video;try{video=await getVideo(slug)}catch{}if(!video)notFound();return <article className="watch-page"><a className="back-link" href="/videos">← All videos</a><span className="eyebrow">{video.category_name||'Featured video'}</span><h1>{video.title}</h1><p className="article-meta">{new Date(video.published_at).toLocaleDateString('en-GB',{dateStyle:'medium'})} · Jhalak video</p><VideoUnlockPlayer video={video}/><AdSlot placement="below-video"/><p className="watch-description">{video.description}</p></article>}
