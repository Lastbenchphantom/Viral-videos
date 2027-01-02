import {getRuntimeEnv} from './lib/runtime-env'
export const dynamic='force-dynamic'
export default async function robots(){const env=await getRuntimeEnv(),base=env.NEXT_PUBLIC_SITE_URL||'https://localhost:3000';return {rules:{userAgent:'*',allow:'/',disallow:'/admin/'},sitemap:base+'/sitemap.xml'}}
