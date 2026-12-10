// Routes /api/* to the checkout + webhook handlers; everything else is the built site.
import {onRequestPost as checkout} from './functions/api/create-checkout.js'
import {onRequestPost as webhook} from './functions/api/stripe-webhook.js'
export default {
 async fetch(request,env,ctx){
  const {pathname}=new URL(request.url)
  if(pathname==='/api/health')return new Response(JSON.stringify({worker:'ok v3',SUPABASE_URL:!!env.SUPABASE_URL,SUPABASE_SERVICE_ROLE_KEY:!!env.SUPABASE_SERVICE_ROLE_KEY,STRIPE_SECRET_KEY:!!env.STRIPE_SECRET_KEY,STRIPE_WEBHOOK_SECRET:!!env.STRIPE_WEBHOOK_SECRET}),{headers:{'Content-Type':'application/json'}})
  if(request.method==='POST'&&pathname==='/api/create-checkout')return checkout({request,env,ctx})
  if(request.method==='POST'&&pathname==='/api/stripe-webhook')return webhook({request,env,ctx})
  if(pathname.startsWith('/api/'))return new Response('Not found',{status:404})
  return env.ASSETS.fetch(request)
 }
}
