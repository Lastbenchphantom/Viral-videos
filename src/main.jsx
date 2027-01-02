import {createRoot} from 'react-dom/client'
import {lazy,Suspense} from 'react'
import {BrowserRouter,Routes,Route} from 'react-router-dom'
import {Layout,Home,Article,List,Page} from './site'
import {VideoLibrary,WatchVideo} from './videos'
import './index.css'
const Admin=lazy(()=>import('./Admin'))
createRoot(document.getElementById('root')).render(<BrowserRouter><Suspense fallback={<p className="p-6">Loading…</p>}><Routes>
<Route element={<Layout/>}><Route index element={<Home/>}/><Route path="video/:slug" element={<Article/>}/><Route path="videos" element={<VideoLibrary/>}/><Route path="watch/:slug" element={<WatchVideo/>}/><Route path="latest" element={<List/>}/><Route path="trending" element={<List popular/>}/><Route path="category/:cat" element={<List/>}/><Route path="search" element={<List/>}/><Route path=":page" element={<Page/>}/></Route>
<Route path="admin/*" element={<Admin/>}/></Routes></Suspense></BrowserRouter>)
