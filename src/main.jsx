import {createRoot} from 'react-dom/client'
import {lazy,Suspense} from 'react'
import {BrowserRouter,Routes,Route} from 'react-router-dom'
import {Layout,Home,Article,List,Page} from './site'
import {VideoLibrary,WatchVideo,TrendingVideos} from './videos'
import './index.css'

const ADMIN_URL = 'https://jhalak-admin.mdzakaria-engineer.workers.dev'
const isPublicSite = window.location.hostname === 'jhalak-5y8.pages.dev'
if (isPublicSite && window.location.pathname.startsWith('/admin')) {
  window.location.replace(ADMIN_URL + window.location.pathname + window.location.search + window.location.hash)
} else {
  const Admin=lazy(()=>import('./Admin'))
  createRoot(document.getElementById('root')).render(<BrowserRouter><Suspense fallback={<p className="p-6">Loading…</p>}><Routes>
  <Route element={<Layout/>}><Route index element={<Home/>}/><Route path="video/:slug" element={<Article/>}/><Route path="videos/trending" element={<TrendingVideos/>}/><Route path="videos" element={<VideoLibrary/>}/><Route path="watch/:slug" element={<WatchVideo/>}/><Route path="latest" element={<List/>}/><Route path="trending" element={<List popular/>}/><Route path="category/:cat" element={<List/>}/><Route path="search" element={<List/>}/><Route path=":page" element={<Page/>}/></Route>
  <Route path="admin/*" element={<Admin/>}/></Routes></Suspense></BrowserRouter>)
}
