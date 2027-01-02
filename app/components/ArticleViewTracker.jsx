'use client'
import {useEffect} from 'react'
export default function ArticleViewTracker({articleId}){useEffect(()=>{fetch('/api/article-view',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({articleId}),keepalive:true}).catch(()=>{})},[articleId]);return null}
