import {createClient} from '@supabase/supabase-js'
const json=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{'Content-Type':'application/json'}})
export async function onRequestPost({request,env}){
 try{
  const missing=['SUPABASE_SERVICE_ROLE_KEY','STRIPE_SECRET_KEY'].filter(k=>!env[k])
  if(missing.length)return json({error:'Server is missing: '+missing.join(', ')},500)
  const sb=createClient(env.SUPABASE_URL||'https://uusgzldasbepdfckyjyw.supabase.co',env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false}})
  const token=(request.headers.get('Authorization')||'').replace('Bearer ','')
  const{data:{user}}=await sb.auth.getUser(token)
  if(!user)return json({error:'Log in first'},401)
  const body=await request.json()
  const raw=Array.isArray(body.items)?body.items:body.product_id?[{product_id:body.product_id,qty:1}]:[]
  const merged=new Map() // merge duplicates, cap quantity and number of products
  for(const it of raw){const q=Math.max(1,Math.min(10,parseInt(it.qty)||1));merged.set(it.product_id,Math.min(10,(merged.get(it.product_id)||0)+q))}
  if(merged.size===0)return json({error:'Your cart is empty'},400)
  if(merged.size>8)return json({error:'Max 8 different products per order'},400)
  const origin=new URL(request.url).origin
  const params=new URLSearchParams({mode:'payment',customer_email:user.email,success_url:`${origin}/?paid=1#/orders`,cancel_url:`${origin}/#/store`})
  const meta=[];let i=0
  for(const[pid,qty]of merged){
   const{data:p}=await sb.from('products_public').select('*').eq('id',pid).single()
   if(!p)return json({error:'A product in your cart no longer exists. Remove it and try again.'},409)
   if(p.stock_count<qty)return json({error:`${p.title}: only ${p.stock_count} left in stock`},409)
   params.set(`line_items[${i}][quantity]`,String(qty))
   params.set(`line_items[${i}][price_data][currency]`,'usd')
   params.set(`line_items[${i}][price_data][unit_amount]`,String(p.price_cents))
   params.set(`line_items[${i}][price_data][product_data][name]`,p.title)
   meta.push(`${p.id}:${qty}:${p.price_cents}`);i++
  }
  params.set('metadata[user_id]',user.id);params.set('metadata[items]',meta.join(','))
  params.set('managed_payments[enabled]','false') // you are the seller; Stripe Managed Payments (merchant of record) is not used
  const r=await fetch('https://api.stripe.com/v1/checkout/sessions',{method:'POST',headers:{Authorization:`Bearer ${env.STRIPE_SECRET_KEY}`},body:params})
  const s=await r.json()
  return s.url?json({url:s.url}):json({error:s.error?.message||'Stripe error'},500)
 }catch(e){return json({error:String(e)},500)}
}
