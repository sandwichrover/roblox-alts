import {createClient} from '@supabase/supabase-js'
const json=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{'Content-Type':'application/json'}})
export async function onRequestPost({request,env}){
 try{
  const sb=createClient(env.SUPABASE_URL,env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false}})
  const token=(request.headers.get('Authorization')||'').replace('Bearer ','')
  const{data:{user}}=await sb.auth.getUser(token)
  if(!user)return json({error:'Log in first'},401)
  const{product_id}=await request.json()
  const{data:p}=await sb.from('products_public').select('*').eq('id',product_id).single()
  if(!p||p.stock_count<1)return json({error:'Out of stock'},409)
  const origin=new URL(request.url).origin
  const body=new URLSearchParams({mode:'payment',customer_email:user.email,
   'line_items[0][quantity]':'1','line_items[0][price_data][currency]':'usd',
   'line_items[0][price_data][unit_amount]':String(p.price_cents),'line_items[0][price_data][product_data][name]':p.title,
   'metadata[user_id]':user.id,'metadata[product_id]':p.id,success_url:`${origin}/#/orders`,cancel_url:`${origin}/#/store`})
  const r=await fetch('https://api.stripe.com/v1/checkout/sessions',{method:'POST',headers:{Authorization:`Bearer ${env.STRIPE_SECRET_KEY}`},body})
  const s=await r.json()
  return s.url?json({url:s.url}):json({error:s.error?.message||'Stripe error'},500)
 }catch(e){return json({error:String(e)},500)}
}
