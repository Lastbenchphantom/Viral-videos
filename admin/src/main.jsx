import {createRoot} from 'react-dom/client'
import {BrowserRouter} from 'react-router-dom'
import {Suspense} from 'react'
import Admin from './Admin'
import './index.css'

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <Suspense fallback={<p className="p-6">Loading admin…</p>}>
      <Admin />
    </Suspense>
  </BrowserRouter>
)
