import {createClient} from '@supabase/supabase-js'
const e=import.meta.env
export const ready=!!(e.VITE_SUPABASE_URL&&e.VITE_SUPABASE_ANON_KEY)
export const db=createClient(e.VITE_SUPABASE_URL||'http://localhost:54321',e.VITE_SUPABASE_ANON_KEY||'missing')
export const slugify=s=>s.toLowerCase().normalize('NFC').replace(/[^\p{L}\p{M}\p{N}]+/gu,'-').replace(/^-|-$/g,'').slice(0,90)||'post'
export const embed=u=>{const m=u?.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/|embed\/))([\w-]{11})/);return m&&`https://www.youtube-nocookie.com/embed/${m[1]}`}
export const live=(cols='*',opt)=>db.from('articles').select(cols,opt).eq('status','published').lte('published_at',new Date().toISOString())
