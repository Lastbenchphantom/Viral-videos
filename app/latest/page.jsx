import ArticleCard from '../components/ArticleCard'
import {getArticles} from '../lib/supabase'
export const dynamic='force-dynamic'
export const metadata={title:'Latest stories'}
export default async function LatestPage(){let items=[];try{items=await getArticles({limit:60})}catch{}return <section className="section"><span className="eyebrow">Discover</span><h1 className="page-title">Latest stories</h1><div className="cards">{items.map(a=><ArticleCard key={a.id} article={a}/>)}</div>{!items.length&&<p className="empty">No stories are available right now.</p>}</section>}
