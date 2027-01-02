import ArticleCard from '../../components/ArticleCard'
import {getArticles} from '../../lib/supabase'
export const dynamic='force-dynamic'
export async function generateMetadata({params}){const {cat}=await params;return {title:cat.charAt(0).toUpperCase()+cat.slice(1)}}
export default async function CategoryPage({params}){const {cat}=await params;let items=[];try{items=await getArticles({category:cat,limit:60})}catch{}return <section className="section"><span className="eyebrow">Explore category</span><h1 className="page-title">{cat}</h1><div className="cards">{items.map(a=><ArticleCard key={a.id} article={a}/>)}</div>{!items.length&&<p className="empty">No stories found in this category.</p>}</section>}
