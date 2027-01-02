import ArticleCard from '../components/ArticleCard'
import {getArticles} from '../lib/supabase'
export const dynamic='force-dynamic'
export const metadata={title:'Trending stories'}
export default async function TrendingPage(){let items=[];try{items=await getArticles({sort:'view_count',limit:60})}catch{}return <section className="section"><span className="eyebrow">Popular now</span><h1 className="page-title">Trending stories</h1><div className="cards">{items.map(a=><ArticleCard key={a.id} article={a}/>)}</div>{!items.length&&<p className="empty">No trending stories are available right now.</p>}</section>}
