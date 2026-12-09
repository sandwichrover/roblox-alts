import {createClient} from '@supabase/supabase-js'
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')
async function verify(raw,header,secret){
 const parts=Object.fromEntries((header||'').split(',').map(x=>x.split('=')));const t=parts.t,v1=parts.v1
 if(!t||!v1||Math.abs(Date.now()/1000-Number(t))>300)return false
 const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign'])
 const sig=hex(await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(`${t}.${raw}`)))
 return sig.length===v1.length&&sig===v1
}
export async function onRequestPost({request,env}){
 const raw=await request.text()
 if(!await verify(raw,request.headers.get('stripe-signature'),env.STRIPE_WEBHOOK_SECRET))return new Response('bad signature',{status:400})
 const ev=JSON.parse(raw)
 if(ev.type==='checkout.session.completed'&&ev.data.object.payment_status==='paid'){
  const s=ev.data.object;const sb=createClient(env.SUPABASE_URL,env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false}})
  const{data,error}=await sb.rpc('fulfill_order',{p_session:s.id,p_user:s.metadata.user_id,p_product:s.metadata.product_id,p_amount:s.amount_total})
  if(error)return new Response(error.message,{status:500}) // Stripe will retry
  if(!data&&s.payment_intent)await fetch('https://api.stripe.com/v1/refunds',{method:'POST',headers:{Authorization:`Bearer ${env.STRIPE_SECRET_KEY}`},body:new URLSearchParams({payment_intent:s.payment_intent})}) // sold-out race
 }
 return new Response('ok')
}
