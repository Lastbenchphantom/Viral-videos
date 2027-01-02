import {getCloudflareContext} from '@opennextjs/cloudflare'
export async function getRuntimeEnv(){try{const context=await getCloudflareContext({async:true});return context.env||process.env}catch{return process.env}}
