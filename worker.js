// Routes /api/* to the checkout + webhook handlers; everything else is the built site.
import {onRequestPost as checkout} from './functions/api/create-checkout.js'
import {onRequestPost as webhook} from './functions/api/stripe-webhook.js'
export default {
 async fetch(request,env,ctx){
  const {pathname}=new URL(request.url)
  if(request.method==='POST'&&pathname==='/api/create-checkout')return checkout({request,env,ctx})
  if(request.method==='POST'&&pathname==='/api/stripe-webhook')return webhook({request,env,ctx})
  if(pathname.startsWith('/api/'))return new Response('Not found',{status:404})
  return env.ASSETS.fetch(request)
 }
}
