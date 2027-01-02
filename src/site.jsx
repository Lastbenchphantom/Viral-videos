import {useEffect,useState,Fragment} from 'react'
import {Link,Outlet,useNavigate,useParams,useSearchParams,useLocation} from 'react-router-dom'
import {Search,Menu,MonitorSmartphone,ArrowUpRight} from 'lucide-react'
import {db,live,embed,ready} from './lib'
import {AdSlot,smartlink,loadPageAds} from './ads'
import {applySeo,applySiteSeo} from './seo'
const cats=['entertainment','celebrity','lifestyle','fashion','technology','viral','interesting']
const legal=['about','contact','privacy','terms','dmca','disclaimer']
const date=d=>new Date(d).toLocaleDateString('en-GB',{dateStyle:'medium'})
function useQuery(fn,key){const [s,set]=useState({loading:true})
 useEffect(()=>{let on=true;set({loading:true});fn().then(r=>on&&set(r));return()=>{on=false}},[key]);return s}
export function Layout(){const {pathname}=useLocation(),[open,setOpen]=useState(false)
 useEffect(()=>{setOpen(false);window.scrollTo({top:0,behavior:'auto'})},[pathname])
 useEffect(loadPageAds,[])
 const links=[['Latest','/latest'],['Trending','/trending'],['Videos','/videos'],...cats.map(x=>[x,'/category/'+x])]
 return <div className="site-shell"><header className="site-header"><div className="header-inner"><button aria-label="Open navigation" aria-expanded={open} className="icon-button md:hidden" onClick={()=>setOpen(!open)}><Menu size={19}/></button><Link to="/" className="brand mr-auto">Jhalak<span className="brand-mark">.</span></Link><nav className="primary-nav">{links.slice(0,4).map(([label,to])=><Link key={to} to={to} className="nav-link" aria-current={pathname===to?'page':undefined}>{label}</Link>)}</nav><Link to="/search" aria-label="Search" className="icon-button"><Search size={18}/></Link><span title="Theme follows your device settings" aria-label="Theme follows your device settings" className="icon-button"><MonitorSmartphone size={17}/></span></div>{open&&<nav className="mobile-nav">{links.map(([label,to])=><Link key={to} to={to} className="nav-link">{label}</Link>)}</nav>}</header>
 {!ready&&<p className="my-4 rounded-xl bg-(--surface) p-4 text-sm">Connect Supabase to load posts.</p>}
 <AdSlot key={pathname} placement="header"/><main className="page-main"><Outlet/></main>
 <footer className="site-footer"><div className="flex flex-wrap items-center justify-between gap-5 mb-5"><Link to="/" className="brand">Jhalak<span className="brand-mark">.</span></Link><p className="text-sm text-muted">Stories, moments and videos worth a look.</p></div><nav className="footer-links">{legal.map(p=><Link key={p} to={'/'+p}>{p}</Link>)}</nav><p className="text-xs text-muted mt-6">© {new Date().getFullYear()} Jhalak. All rights reserved.</p></footer></div>}
const Card=({a,big})=><Link to={'/video/'+a.slug} className={big?'feature-card':'content-card'}><div className="media"><img src={a.thumbnail_url} alt={a.title} loading={big?'eager':'lazy'}/></div><div className={big?'feature-copy':''}>{big&&<span className="eyebrow">Featured story</span>}<h3 className={big?'':'text-lg'}>{a.title}</h3>{big&&<><p className="text-muted line-clamp-3 mb-5">{a.description}</p><span className="btn">Read the story <ArrowUpRight size={16}/></span></>}<p className="meta">{date(a.published_at)}{a.categories&&' · '+a.categories.name}</p></div></Link>
const Grid=({items=[]})=><div className="grid gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">{items.map(a=><Card key={a.id} a={a}/>)}</div>
const q=()=>live('*,categories(name,slug)')
const Section=({title,sort})=>{const {data}=useQuery(()=>q().order(sort,{ascending:false}).limit(6),sort);return data?.length?<section className="mt-14"><div className="section-heading"><h2>{title}</h2><Link to="/latest" className="text-sm font-bold text-(--accent)">Explore all ↗</Link></div><Grid items={data}/></section>:null}
export function Home(){const {data,loading,error}=useQuery(()=>q().order('is_featured',{ascending:false}).order('published_at',{ascending:false}).limit(1),'f')
 useEffect(()=>{applySiteSeo()},[])
 if(loading)return <div className="empty-state">Loading stories…</div>;if(error)return <div className="empty-state"><h2>We hit a small snag</h2><p className="text-muted">Stories could not load. Please refresh and try again.</p></div>
 if(!data?.length)return <><section className="rounded-[28px] bg-(--surface) p-8 md:p-12"><span className="eyebrow">Welcome to Jhalak</span><h1 className="text-4xl md:text-6xl max-w-2xl mt-3 mb-4">The internet is full of moments. <span className="text-(--accent)">Catch the good ones.</span></h1><p className="text-muted max-w-xl mb-7">Discover the latest viral clips, entertainment stories and moments people are talking about.</p><Link to="/videos" className="btn">Explore videos <ArrowUpRight size={17}/></Link></section><Section title="Latest stories" sort="published_at"/><section className="mt-14"><div className="section-heading"><h2>Watch something good</h2><Link to="/videos" className="text-sm font-bold text-(--accent)">Browse videos ↗</Link></div><p className="text-muted">Fresh videos are coming soon. Check back for new clips.</p></section></>
 return <><Card a={data[0]} big/><AdSlot placement="homepage"/><Section title="Latest stories" sort="published_at"/><Section title="Most popular" sort="view_count"/><section className="mt-14 rounded-[26px] bg-(--surface) p-7 md:p-9 flex flex-wrap items-center justify-between gap-4"><div><span className="eyebrow">Popular right now</span><h2 className="text-3xl mt-2">Trending videos</h2><p className="text-muted mt-2">See what viewers are watching this week.</p></div><Link to="/videos/trending" className="btn">Explore trending <ArrowUpRight size={17}/></Link></section>
 <section className="mt-14 rounded-[26px] bg-(--surface) p-7 md:p-10 flex flex-wrap items-center justify-between gap-5"><div><span className="eyebrow">Keep watching</span><h2 className="text-3xl mt-2">Find your next favourite video.</h2><p className="text-muted mt-2">Explore the latest clips in one place.</p></div><Link to="/videos" className="btn">Explore videos <ArrowUpRight size={17}/></Link></section></>}
export function List({popular}){const {cat}=useParams(),[sp,setSp]=useSearchParams(),term=(sp.get('q')||'').replace(/[,()%*\\\\]/g,' ').trim(),[n,setN]=useState(12),isSearch=useLocation().pathname==='/search'
 const {data,loading}=useQuery(async()=>{let r=live(cat?'*,categories!inner(name,slug)':'*,categories(name,slug)')
  if(cat)r=r.eq('categories.slug',cat)
  if(term){const {data:c}=await db.from('categories').select('id').ilike('name',`%${term}%`);r=r.or(`title.ilike.%${term}%,description.ilike.%${term}%`+(c?.length?`,category_id.in.(${c.map(x=>x.id).join(',')})`:''))}
  return r.order(popular?'view_count':'published_at',{ascending:false}).limit(n)},[cat,term,n,popular].join())
 const heading=cat|| (isSearch?'Search results':popular?'Trending now':'Latest stories')
 return <section><div className="section-heading"><div><span className="eyebrow">Discover</span><h1 className="text-4xl mt-2 capitalize">{heading}</h1></div>{isSearch&&<div className="search-field"><Search size={17}/><input aria-label="Search posts" placeholder="Search stories…" value={sp.get('q')||''} onChange={e=>setSp({q:e.target.value},{replace:true})}/></div>}</div>
 {loading?<p className="text-muted py-8">Finding stories…</p>:<Grid items={data||[]}/>}
 {!loading&&!data?.length&&<div className="empty-state mt-5"><h2>No stories found</h2><p className="text-muted">Try another search or explore the latest posts.</p><Link to="/latest" className="btn mt-4">See latest stories</Link></div>}
 {data?.length===n&&<button className="btn mt-8" onClick={()=>setN(n+12)}>Load more stories</button>}</section>}
const rich=t=>t.split(/(\[[^\]]+\]\(https?:\/\/[^\s)]+\)|\*\*[^*]+\*\*)/).map((p,i)=>{const l=p.match(/^\[(.+)\]\((.+)\)$/);return l?<a key={i} href={l[2]} rel="nofollow noopener" target="_blank" className="underline">{l[1]}</a>:p.startsWith('**')&&p.endsWith('**')?<b key={i}>{p.slice(2,-2)}</b>:p})
export function Article(){const {slug}=useParams()
 const {data:a,loading}=useQuery(async()=>{const r=await live('*,categories(name,slug),profiles(display_name)').eq('slug',slug).maybeSingle();if(!r.data)return r
  const d=r.data,near=(op,asc)=>live('slug,title')[op]('published_at',d.published_at).order('published_at',{ascending:asc}).limit(1)
  let rel=live('*').neq('id',d.id).limit(5);if(d.category_id)rel=rel.eq('category_id',d.category_id)
  const [p,nx,re]=await Promise.all([near('lt',false),near('gt',true),rel]);db.rpc('add_view',{aid:d.id}).then()
  return {data:{...d,prev:p.data?.[0],next:nx.data?.[0],related:re.data}}},slug)
 useEffect(()=>{if(a)applySeo({title:(a.seo_title||a.title)+' | Jhalak',description:a.seo_description||a.description.slice(0,160),image:a.thumbnail_url,url:location.origin+'/video/'+a.slug,type:'article',publishedAt:a.published_at,modifiedAt:a.updated_at,author:a.profiles?.display_name,category:a.categories?.name})},[a])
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
