import {useEffect,useState,Fragment} from 'react'
import {Link,Outlet,useNavigate,useParams,useSearchParams,useLocation} from 'react-router-dom'
import {Moon,Search,Menu} from 'lucide-react'
import {db,live,embed,ready} from './lib'
import {AdSlot,smartlink,loadPageAds} from './ads'
const cats=['entertainment','celebrity','lifestyle','fashion','technology','viral','interesting']
const legal=['about','contact','privacy','terms','dmca','disclaimer']
const date=d=>new Date(d).toLocaleDateString('en-GB',{dateStyle:'medium'})
function useQuery(fn,key){const [s,set]=useState({loading:true})
 useEffect(()=>{let on=true;set({loading:true});fn().then(r=>on&&set(r));return()=>{on=false}},[key]);return s}
export function Layout(){const nav=useNavigate(),{pathname}=useLocation(),[open,setOpen]=useState(false)
 const [dark,setDark]=useState(()=>localStorage.theme==='dark')
 useEffect(()=>{document.documentElement.classList.toggle('dark',dark);localStorage.theme=dark?'dark':'light'},[dark])
 useEffect(()=>{setOpen(false);scrollTo(0,0)},[pathname])
 useEffect(loadPageAds,[])
 return <div className="max-w-6xl mx-auto px-4">
 <header className="py-4 flex gap-3 items-center"><button aria-label="Menu" className="md:hidden p-2" onClick={()=>setOpen(!open)}><Menu/></button><Link to="/" className="brand text-3xl mr-auto">Jhalak<span className="text-(--hi)">●</span></Link><Link to="/search" aria-label="Search" className="p-2"><Search/></Link><button aria-label="Toggle theme" className="p-2" onClick={()=>setDark(!dark)}><Moon/></button></header>
 <nav className={`${open?'grid':'hidden'} md:flex flex-wrap gap-4 pb-4 capitalize`}><Link to="/latest">Latest</Link><Link to="/trending">Trending</Link><Link to="/videos">Videos</Link>{cats.map(c=><Link key={c} to={'/category/'+c}>{c}</Link>)}</nav>
 {!ready&&<p className="btn">Add your Supabase keys to .env to load posts.</p>}
 <AdSlot key={pathname} placement="header"/><main><Outlet/></main>
 <footer className="py-10 mt-10 flex flex-wrap gap-4 capitalize text-sm">{legal.map(p=><Link key={p} to={'/'+p}>{p}</Link>)}</footer></div>}
const Card=({a,big})=><Link to={'/video/'+a.slug} className={big?'grid md:grid-cols-[3fr_2fr] gap-5 items-end':'block'}><img src={a.thumbnail_url} alt={a.title} loading={big?'eager':'lazy'} className="w-full aspect-video object-cover rounded-lg bg-(--card)"/><div><h3 className={big?'text-3xl md:text-5xl':'text-lg mt-2'}>{a.title}</h3>{big&&<p className="line-clamp-3 my-3">{a.description}</p>}<small className="opacity-60">{date(a.published_at)}{a.categories&&', '+a.categories.name}</small></div></Link>
const Grid=({items=[]})=><div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{items.map(a=><Card key={a.id} a={a}/>)}</div>
const q=()=>live('*,categories(name,slug)')
const Section=({title,sort})=>{const {data}=useQuery(()=>q().order(sort,{ascending:false}).limit(6),sort);return data?.length?<section className="mt-10"><h2 className="text-2xl mb-4">{title}</h2><Grid items={data}/></section>:null}
export function Home(){const {data,loading,error}=useQuery(()=>q().order('is_featured',{ascending:false}).order('published_at',{ascending:false}).limit(1),'f')
 useEffect(()=>{document.title='Jhalak: videos worth a look'},[])
 if(loading)return <p>Loading…</p>;if(error)return <p>Posts could not load. Refresh to try again.</p>
 if(!data?.length)return <p>No posts yet. Publish the first one from the admin page.</p>
 return <><Card a={data[0]} big/><AdSlot placement="homepage"/><Section title="Latest videos" sort="published_at"/><Section title="Most popular" sort="view_count"/></>}
export function List({popular}){const {cat}=useParams(),[sp,setSp]=useSearchParams(),term=(sp.get('q')||'').replace(/[,()%*\\]/g,' ').trim(),[n,setN]=useState(12),isSearch=useLocation().pathname==='/search'
 const {data,loading}=useQuery(async()=>{let r=live(cat?'*,categories!inner(name,slug)':'*,categories(name,slug)')
  if(cat)r=r.eq('categories.slug',cat)
  if(term){const {data:c}=await db.from('categories').select('id').ilike('name',`%${term}%`);r=r.or(`title.ilike.%${term}%,description.ilike.%${term}%`+(c?.length?`,category_id.in.(${c.map(x=>x.id)})`:''))}
  return r.order(popular?'view_count':'published_at',{ascending:false}).limit(n)},[cat,term,n,popular].join())
 return <><h1 className="text-3xl mb-4 capitalize">{cat||(isSearch?'Search':popular?'Trending':'Latest')}</h1>{isSearch&&<input aria-label="Search posts" placeholder="Search posts" className="mb-6" value={sp.get('q')||''} onChange={e=>setSp({q:e.target.value},{replace:true})}/>}
 <Grid items={data}/>{!loading&&!data?.length&&<p>No posts found.</p>}{data?.length===n&&<button className="btn mt-6" onClick={()=>setN(n+12)}>Load more</button>}</>}
const rich=t=>t.split(/(\[[^\]]+\]\(https?:\/\/[^\s)]+\)|\*\*[^*]+\*\*)/).map((p,i)=>{const l=p.match(/^\[(.+)\]\((.+)\)$/);return l?<a key={i} href={l[2]} rel="nofollow noopener" target="_blank" className="underline">{l[1]}</a>:p.startsWith('**')&&p.endsWith('**')?<b key={i}>{p.slice(2,-2)}</b>:p})
export function Article(){const {slug}=useParams()
 const {data:a,loading}=useQuery(async()=>{const r=await live('*,categories(name,slug),profiles(display_name)').eq('slug',slug).maybeSingle();if(!r.data)return r
  const d=r.data,near=(op,asc)=>live('slug,title')[op]('published_at',d.published_at).order('published_at',{ascending:asc}).limit(1)
  let rel=live('*').neq('id',d.id).limit(3);if(d.category_id)rel=rel.eq('category_id',d.category_id)
  const [p,nx,re]=await Promise.all([near('lt',false),near('gt',true),rel]);db.rpc('add_view',{aid:d.id}).then()
  return {data:{...d,prev:p.data?.[0],next:nx.data?.[0],related:re.data}}},slug)
 useEffect(()=>{if(a)document.title=a.seo_title||a.title},[a])
 if(loading)return <p>Loading…</p>;if(!a)return <p>This post is not available. <Link to="/latest" className="underline">See latest posts</Link></p>
 const v=embed(a.video_embed_url),paras=a.description.split(/\n\s*\n/)
 return <div key={a.id} className="lg:flex lg:gap-8 justify-center"><article className="max-w-3xl mx-auto lg:mx-0 min-w-0 flex-1"><nav className="text-sm mb-3"><Link to="/">Home</Link> / {a.categories?<Link to={'/category/'+a.categories.slug}>{a.categories.name}</Link>:'Video'}</nav>
 <h1 className="text-3xl md:text-5xl">{a.title}</h1><p className="text-sm opacity-60 my-3">{a.profiles?.display_name||'Jhalak staff'}, {date(a.published_at)}, {a.view_count} views</p><AdSlot placement="below-title"/>
 <img src={a.thumbnail_url} alt={a.title} className="w-full rounded-lg"/>{v&&<><iframe title={a.title} src={v} allowFullScreen className="w-full aspect-video mt-4"/><AdSlot placement="below-video"/></>}
 {paras.map((p,i)=><Fragment key={i}><p className="my-4 text-lg whitespace-pre-line">{rich(p)}</p>{i===1&&<AdSlot placement="article-middle"/>}</Fragment>)}<AdSlot placement="below-description"/>
 <div className="flex gap-3"><button className="btn" onClick={()=>navigator.share?navigator.share({title:a.title,url:location.href}).catch(()=>{}):navigator.clipboard.writeText(location.href)}>Share or copy link</button><a className="btn" target="_blank" rel="noopener" href={'https://www.facebook.com/sharer/sharer.php?u='+encodeURIComponent(location.href)}>Facebook</a></div>
 <p className="mt-4"><a href={smartlink} target="_blank" rel="sponsored nofollow noopener" className="underline">Sponsored offer (advertisement)</a></p>
 <div className="flex justify-between gap-4 my-8">{a.prev?<Link to={'/video/'+a.prev.slug}>Previous: {a.prev.title}</Link>:<span/>}{a.next&&<Link className="text-right" to={'/video/'+a.next.slug}>Next: {a.next.title}</Link>}</div>
 {a.related?.length>0&&<><h2 className="text-2xl mb-4">Related</h2><Grid items={a.related}/></>}</article><div className="hidden lg:block w-40 shrink-0"><AdSlot placement="sidebar-tall"/><AdSlot placement="sidebar-short"/></div></div>}
const text={about:'Jhalak collects entertainment, lifestyle and viral videos.',contact:'Add your contact email here before launch.',privacy:'We count article views. Third-party video embeds and advertisers may set cookies and collect data under their own policies.',terms:'Use this site lawfully. Do not republish our content without permission.',dmca:'To report infringing content, send the page URL, proof of ownership and your contact details to the address on the Contact page.',disclaimer:'Embedded videos belong to their owners. Advertisements are labelled and are not editorial endorsements.'}
export function Page(){const {page}=useParams();return <div className="max-w-2xl"><h1 className="text-3xl capitalize mb-4">{text[page]?page:'Page not found'}</h1><p>{text[page]}</p></div>}
