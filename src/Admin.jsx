import {useEffect,useState} from 'react'
import {db,slugify} from './lib'
const blank={title:'',description:'',slug:'',category_id:'',video_embed_url:'',seo_title:'',seo_description:'',is_featured:false,status:'published',thumbnail_url:'',published_at:null}
async function webp(file){const b=await createImageBitmap(file),s=Math.min(1,1280/b.width),c=document.createElement('canvas');c.width=b.width*s;c.height=b.height*s;c.getContext('2d').drawImage(b,0,0,c.width,c.height);return new Promise(r=>c.toBlob(r,'image/webp',.82))}
export default function Admin(){const [user,setUser]=useState(undefined),[admin,setAdmin]=useState(false),[msg,setMsg]=useState('')
 useEffect(()=>{const m=document.createElement('meta');m.name='robots';m.content='noindex';document.head.append(m);db.auth.getSession().then(r=>setUser(r.data.session?.user||null));const {data}=db.auth.onAuthStateChange((_,s)=>setUser(s?.user||null));return()=>{m.remove();data.subscription.unsubscribe()}},[])
 useEffect(()=>{if(user)db.rpc('is_admin').then(r=>setAdmin(!!r.data))},[user?.id])
 if(user===undefined)return null
 const login=async e=>{e.preventDefault();const f=new FormData(e.target);const {error}=await db.auth.signInWithPassword(Object.fromEntries(f));setMsg(error?.message||'')}
 return <div className="max-w-xl mx-auto p-4">{!user?<form onSubmit={login} className="grid gap-3"><h1 className="text-3xl">Admin login</h1><input name="email" type="email" placeholder="Email" required/><input name="password" type="password" placeholder="Password" required/><button className="btn">Log in</button><p role="alert">{msg}</p></form>:!admin?<p>This account has no admin access. <button className="underline" onClick={()=>db.auth.signOut()}>Log out</button></p>:<Desk user={user}/>}</div>}
function Desk({user}){const [list,setList]=useState([]),[cats,setCats]=useState([]),[f,setF]=useState(null),[file,setFile]=useState(),[msg,setMsg]=useState(''),[busy,setBusy]=useState(false)
 const load=()=>db.from('articles').select('*').order('created_at',{ascending:false}).then(r=>r.error?setMsg(r.error.message):setList(r.data))
 useEffect(()=>{load();db.from('categories').select('*').then(r=>setCats(r.data||[]))},[])
 const set=k=>e=>setF({...f,[k]:e.target.type==='checkbox'?e.target.checked:e.target.value})
 const open=a=>{setF(a);setFile();setMsg('')}
 async function save(e){e.preventDefault();if(!file&&!f.thumbnail_url)return setMsg('Choose a thumbnail.');setBusy(true)
  try{let url=f.thumbnail_url
   if(file){setMsg('Uploading image…');const blob=await webp(file),name=`${crypto.randomUUID()}.${blob.type.split('/')[1]}`;const {error}=await db.storage.from('thumbnails').upload(name,blob,{contentType:blob.type,cacheControl:'31536000'});if(error)throw error;url=db.storage.from('thumbnails').getPublicUrl(name).data.publicUrl}
   setMsg('Saving…');const {id,created_at,updated_at,view_count,...rest}=f
   const row={...rest,thumbnail_url:url,category_id:f.category_id||null,author_id:f.author_id||user.id,slug:slugify(f.slug||f.title),seo_title:f.seo_title||f.title,seo_description:f.seo_description||f.description.slice(0,155),published_at:f.published_at||(f.status==='published'?new Date().toISOString():null)}
   const write=()=>id?db.from('articles').update(row).eq('id',id):db.from('articles').insert(row)
   let {error}=await write();if(error?.code==='23505'){row.slug+='-'+Date.now().toString(36);({error}=await write())}if(error)throw error
   setF(null);setMsg(f.status==='published'?'Published':'Draft saved');load()}catch(x){setMsg(x.message)}setBusy(false)}
 const del=async a=>{if(!confirm(`Delete "${a.title}"?`))return;const {error}=await db.from('articles').delete().eq('id',a.id);setMsg(error?.message||'Deleted');load()}
 const toggle=async a=>{const s=a.status==='published'?'draft':'published';const {error}=await db.from('articles').update({status:s,published_at:a.published_at||new Date().toISOString()}).eq('id',a.id);setMsg(error?.message||(s==='draft'?'Unpublished':'Published'));load()}
 if(f)return <form onSubmit={save} className="grid gap-3"><button type="button" className="text-left underline" onClick={()=>setF(null)}>Back to posts</button>
  <label>Thumbnail<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>setFile(e.target.files[0])}/></label>{(file||f.thumbnail_url)&&<><img alt="Preview" className="rounded-lg" src={file?URL.createObjectURL(file):f.thumbnail_url}/><button type="button" onClick={()=>{setFile();setF({...f,thumbnail_url:''})}}>Remove image</button></>}
  <input placeholder="Title" required value={f.title} onChange={set('title')}/><textarea placeholder="Description (**bold**, [link](https://…))" rows="8" required value={f.description} onChange={set('description')}/>
  <details><summary className="py-3">Advanced settings</summary><div className="grid gap-3"><input placeholder="URL slug" value={f.slug} onChange={set('slug')}/><select value={f.category_id||''} onChange={set('category_id')}><option value="">No category</option>{cats.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select><input type="url" placeholder="YouTube link" value={f.video_embed_url||''} onChange={set('video_embed_url')}/><input placeholder="SEO title" value={f.seo_title||''} onChange={set('seo_title')}/><input placeholder="SEO description" value={f.seo_description||''} onChange={set('seo_description')}/><label><input type="checkbox" className="!w-auto mr-2" checked={f.is_featured} onChange={set('is_featured')}/>Featured</label><select value={f.status} onChange={set('status')}><option value="published">Published</option><option value="draft">Draft</option></select></div></details>
  <button className="btn" disabled={busy}>{f.status==='draft'?'Save draft':'Publish'}</button><p role="status">{msg}</p></form>
 const pub=list.filter(a=>a.status==='published').length
 return <><h1 className="text-3xl">Your posts</h1><p className="my-2">{pub} published, {list.length-pub} drafts, {list.reduce((n,a)=>n+a.view_count,0)} views</p><button className="btn w-full" onClick={()=>open(blank)}>Create new post</button><p role="status">{msg}</p>
 {list.map(a=><div key={a.id} className="flex gap-3 py-3"><img src={a.thumbnail_url} alt="" className="w-24 h-16 object-cover rounded"/><div className="min-w-0"><b className="block truncate">{a.title}</b><small>{a.status}, {new Date(a.created_at).toLocaleDateString()}, {a.view_count} views</small><div className="flex gap-4"><button className="py-2 underline" onClick={()=>open(a)}>Edit</button><button className="py-2 underline" onClick={()=>toggle(a)}>{a.status==='published'?'Unpublish':'Publish'}</button><button className="py-2 underline" onClick={()=>del(a)}>Delete</button></div></div></div>)}
 <button className="underline mt-6" onClick={()=>db.auth.signOut()}>Log out</button></>}
