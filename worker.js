import {onRequestPost as checkout} from './functions/api/create-checkout.js'
import {onRequestPost as webhook} from './functions/api/stripe-webhook.js'
export default {
 async fetch(request,env,ctx){
  const {pathname}=new URL(request.url)
  if(pathname==='/api/health')return new Response('worker ok v2',{headers:{'Content-Type':'text/plain'}})
  if(request.method==='POST'&&pathname==='/api/create-checkout')return checkout({request,env,ctx})
  if(request.method==='POST'&&pathname==='/api/stripe-webhook')return webhook({request,env,ctx})
  if(pathname.startsWith('/api/'))return new Response('Not found',{status:404})
  return env.ASSETS.fetch(request)
 }
}
