import {useEffect,useState,useCallback} from 'react'
import {createClient} from '@supabase/supabase-js'
const sb=createClient(import.meta.env.VITE_SUPABASE_URL,import.meta.env.VITE_SUPABASE_ANON_KEY)
const money=c=>`$${(c/100).toFixed(2)}`,when=d=>new Date(d).toLocaleString()
const toEmail=s=>s.includes('@')?s:`${s.toLowerCase()}@robloxalts.app`
function useRoute(){const g=()=>location.hash.replace('#/','')||'store';const[r,s]=useState(g());useEffect(()=>{const f=()=>s(g());addEventListener('hashchange',f);return()=>removeEventListener('hashchange',f)},[]);return r}

export default function App(){
 const route=useRoute();const[me,setMe]=useState(null);const[auth,setAuth]=useState(false);const[toast,setToast]=useState('')
 const note=m=>{setToast(m);setTimeout(()=>setToast(''),3500)}
 const load=useCallback(async()=>{const{data:{session}}=await sb.auth.getSession();if(!session)return setMe(null)
  const{data}=await sb.from('profiles').select('*').eq('id',session.user.id).single();setMe(data)},[])
 useEffect(()=>{load();const{data:l}=sb.auth.onAuthStateChange(()=>load());return()=>l.subscription.unsubscribe()},[load])
 const need=f=>(...a)=>me?f(...a):setAuth(true)
 const owner=me?.role==='owner'
 const L=({to,children})=><a className={'l'+(route===to?' on':'')} href={`#/${to}`}>{children}</a>
 return<>
  <nav><a className="logo" href="#/store">Roblox <i>Alts</i></a>
   <L to="store">Store</L><L to="reviews">Reviews</L><L to="orders">My Orders</L><L to="support">Support</L>
   {owner&&<a className="btn" href="#/admin">Owner Dashboard</a>}
   {me?<><span className="mut" style={{margin:'0 8px'}}>{me.username}</span><button onClick={()=>sb.auth.signOut()}>Log out</button></>:<button className="pri" onClick={()=>setAuth(true)}>Login / Sign Up</button>}
  </nav>
  <main>
   {route==='store'&&<Store need={need} note={note}/>}
   {route==='reviews'&&<Reviews me={me} need={need}/>}
   {route==='orders'&&<Orders me={me} need={need} open={()=>setAuth(true)}/>}
   {route==='support'&&<Support me={me} open={()=>setAuth(true)}/>}
   {route==='admin'&&(owner?<Admin/>:<div className="empty">Owner access only.</div>)}
  </main>
  {auth&&<Auth done={()=>{setAuth(false);load()}} close={()=>setAuth(false)} note={note}/>}
  {toast&&<div className="toast">{toast}</div>}
 </>}

function Auth({done,close,note}){
 const[mode,setMode]=useState('in');const[u,setU]=useState('');const[e,setE]=useState('');const[p,setP]=useState('');const[err,setErr]=useState('')
 const go=async()=>{setErr('');const r=mode==='in'?await sb.auth.signInWithPassword({email:toEmail(u),password:p}):await sb.auth.signUp({email:e,password:p,options:{data:{username:u}}})
  if(r.error)return setErr(r.error.message);if(mode==='up'&&!r.data.session){note('Check your email to confirm, then log in.');return close()}done()}
 return<div className="modal" onClick={close}><div className="glass" onClick={e=>e.stopPropagation()}>
  <h2>{mode==='in'?'Log in':'Create account'}</h2><p className="mut">You need an account to buy.</p>
  <label>{mode==='in'?'Username or email':'Username'}</label><input value={u} onChange={x=>setU(x.target.value)} autoFocus/>
  {mode==='up'&&<><label>Email</label><input type="email" value={e} onChange={x=>setE(x.target.value)}/></>}
  <label>Password</label><input type="password" value={p} onChange={x=>setP(x.target.value)} onKeyDown={x=>x.key==='Enter'&&go()}/>
  {err&&<p className="err">{err}</p>}
  <button className="pri" style={{width:'100%'}} onClick={go}>{mode==='in'?'Log in':'Sign up'}</button>
  <p className="mut" style={{textAlign:'center'}}><a href="#/store" onClick={e=>{e.preventDefault();setMode(mode==='in'?'up':'in')}} style={{color:'var(--ac)'}}>{mode==='in'?'No account? Sign up':'Have an account? Log in'}</a></p></div></div>}

function Store({need,note}){
 const[items,setItems]=useState(null)
 useEffect(()=>{sb.from('products_public').select('*').order('created_at',{ascending:false}).then(r=>setItems(r.data||[]))},[])
 const buy=need(async id=>{const{data:{session}}=await sb.auth.getSession();const r=await fetch('/api/create-checkout',{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${session.access_token}`},body:JSON.stringify({product_id:id})});const data=await r.json();if(!data.url)return note(data.error||'Checkout failed');location.href=data.url})
 return<>
  <div className="hero"><h1>Verified Roblox accounts. Delivered in seconds.</h1>
   <p>Pay securely with Stripe and your login details appear on your orders page the moment payment clears.</p>
   <button className="pri" onClick={()=>document.getElementById('catalog').scrollIntoView()}>Browse accounts</button>
   <div className="badges"><span className="badge">Instant delivery</span><span className="badge">Hand-checked stock</span><span className="badge">Encrypted checkout</span><span className="badge">24/7 support tickets</span></div></div>
  <section id="catalog" style={{marginTop:0}}><h2>Catalog</h2>
   {items===null?<p className="mut">Loading…</p>:items.length===0?<div className="empty"><h3>New stock dropping soon</h3><p className="mut">Check back shortly.</p></div>:
   <div className="grid">{items.map(p=><div className="glass card" key={p.id}>
    {p.icon_url&&<img src={p.icon_url} alt=""/>}<div className="row"><h3>{p.title}</h3><span className="tag">{p.category}</span></div>
    <p className="mut">{p.description}</p><div className="row"><span className="price">{money(p.price_cents)}</span><span className="mut">{p.stock_count>0?`${p.stock_count} in stock`:<b className="err">Out of stock</b>}</span></div>
    <button className="pri" style={{width:'100%',marginTop:12}} disabled={p.stock_count<1} onClick={()=>buy(p.id)}>{p.stock_count<1?'Out of stock':'Buy now'}</button></div>)}</div>}
  </section></>}

function Orders({me,open}){
 const[o,setO]=useState([]);useEffect(()=>{if(!me)return;const f=()=>sb.from('orders').select('*').order('created_at',{ascending:false}).then(r=>setO(r.data||[]));f();const t=setInterval(f,4000);return()=>clearInterval(t)},[me])
 if(!me)return<div className="empty"><p>Log in to see your orders.</p><button className="pri" onClick={open}>Log in</button></div>
 return<><h2>My Orders</h2>{o.length===0?<div className="empty mut">No orders yet. Just paid? This page refreshes automatically.</div>:
  o.map(x=><div className="glass" key={x.id} style={{marginBottom:12}}><div className="row"><b>{x.product_title}</b><span className="mut">{money(x.amount_cents)} · {when(x.created_at)}</span></div>
  <p>Login: <code>{x.credential}</code></p><p className="mut" style={{margin:0,fontSize:13}}>Order ID: {x.id}</p></div>)}</>}

function Reviews({me,need}){
 const[r,setR]=useState([]);const[mine,setMine]=useState([]);const[f,setF]=useState({order_id:'',rating:5,body:''})
 const load=()=>{sb.from('reviews').select('*').order('created_at',{ascending:false}).then(x=>setR(x.data||[]));if(me)sb.from('orders').select('id,product_title').then(x=>setMine(x.data||[]))}
 useEffect(load,[me])
 const left=mine.filter(o=>!r.some(v=>v.order_id===o.id))
 const send=async()=>{if(!f.order_id||!f.body.trim())return;const{error}=await sb.from('reviews').insert(f);if(!error){setF({order_id:'',rating:5,body:''});load()}}
 return<><h2>Reviews</h2>
  {left.length>0&&<div className="glass" style={{marginBottom:20}}><h3>Review a purchase</h3>
   <select value={f.order_id} onChange={e=>setF({...f,order_id:e.target.value})}><option value="">Choose an order</option>{left.map(o=><option key={o.id} value={o.id}>{o.product_title}</option>)}</select>
   <select value={f.rating} onChange={e=>setF({...f,rating:+e.target.value})}>{[5,4,3,2,1].map(n=><option key={n} value={n}>{n} stars</option>)}</select>
   <textarea placeholder="How was delivery and the account?" value={f.body} onChange={e=>setF({...f,body:e.target.value})}/><button className="pri" onClick={send}>Post review</button></div>}
  {r.length===0?<div className="empty"><h3>No reviews yet</h3><p className="mut">Reviews appear here after customers receive an order.</p></div>:
  <div className="grid">{r.map(v=><div className="glass" key={v.id}><div className="row"><span className="stars">{'★'.repeat(v.rating)+'☆'.repeat(5-v.rating)}</span><span className="tag">Verified buyer</span></div>
   <p>{v.body}</p><span className="mut">{v.username} · {when(v.created_at)}</span></div>)}</div>}</>}

function Thread({id}){
 const[m,setM]=useState([]);const[t,setT]=useState('')
 const load=()=>sb.from('ticket_messages').select('*').eq('ticket_id',id).order('created_at').then(r=>setM(r.data||[]))
 useEffect(()=>{load();const c=sb.channel('t'+id).on('postgres_changes',{event:'INSERT',schema:'public',table:'ticket_messages',filter:`ticket_id=eq.${id}`},load).subscribe();return()=>sb.removeChannel(c)},[id])
 const send=async()=>{if(!t.trim())return;await sb.from('ticket_messages').insert({ticket_id:id,body:t});setT('');load()}
 return<div>{m.map(x=><div key={x.id} className={'msg'+(x.is_staff?' s':'')}>{x.body}<div className="mut" style={{fontSize:12}}>{x.is_staff?'Support':'Customer'} · {when(x.created_at)}</div></div>)}
  <textarea value={t} onChange={e=>setT(e.target.value)} placeholder="Write a reply"/><button className="pri" onClick={send}>Send</button></div>}

function Support({me,open}){
 const[tk,setTk]=useState([]);const[o,setO]=useState([]);const[sel,setSel]=useState(null);const[err,setErr]=useState('');const[f,setF]=useState({subject:'',order_id:'',body:''})
 const load=()=>{sb.from('tickets').select('*').order('created_at',{ascending:false}).then(r=>setTk(r.data||[]));sb.from('orders').select('id,product_title').then(r=>setO(r.data||[]))}
 useEffect(()=>{if(me)load()},[me])
 if(!me)return<div className="empty"><p>Log in to open a ticket.</p><button className="pri" onClick={open}>Log in</button></div>
 const create=async()=>{setErr('')
  if(!f.subject.trim()||!f.body.trim())return setErr('Please fill in a subject and a message.')
  const{data,error}=await sb.from('tickets').insert({user_id:me.id,subject:f.subject.trim(),order_id:f.order_id||null}).select().single()
  if(error)return setErr('Could not open ticket: '+error.message)
  const m=await sb.from('ticket_messages').insert({ticket_id:data.id,body:f.body.trim()})
  if(m.error)return setErr('Ticket created but message failed: '+m.error.message)
  setF({subject:'',order_id:'',body:''});load();setSel(data.id)}
 return<><h2>Support</h2><div className="grid" style={{gridTemplateColumns:'repeat(auto-fit,minmax(320px,1fr))'}}>
  <div className="glass"><h3>New ticket</h3><label>Subject</label><input value={f.subject} onChange={e=>setF({...f,subject:e.target.value})}/>
   <label>Related order (optional)</label><select value={f.order_id} onChange={e=>setF({...f,order_id:e.target.value})}><option value="">None (general question)</option>{o.map(x=><option key={x.id} value={x.id}>{x.product_title} · {x.id.slice(0,8)}</option>)}</select>
   <label>Message</label><textarea value={f.body} onChange={e=>setF({...f,body:e.target.value})}/>{err&&<p className="err">{err}</p>}<button className="pri" onClick={create}>Open ticket</button></div>
  <div className="glass"><h3>Your tickets</h3>{tk.length===0&&<p className="mut">No tickets yet.</p>}
   {tk.map(x=><div key={x.id} style={{marginBottom:8}}><button style={{width:'100%',textAlign:'left'}} onClick={()=>setSel(sel===x.id?null:x.id)}><span className={x.status}>● {x.status}</span> · {x.subject}</button>{sel===x.id&&<Thread id={x.id}/>}</div>)}</div></div></>}

function Admin(){
 const[tab,setTab]=useState('Overview')
 return<><h2>Owner Dashboard</h2><div className="tabs" style={{marginTop:16}}>{['Overview','Products','Stock','Tickets'].map(t=><button key={t} className={tab===t?'on':''} onClick={()=>setTab(t)}>{t}</button>)}</div>
  {tab==='Overview'&&<Overview/>}{tab==='Products'&&<Products/>}{tab==='Stock'&&<StockTab/>}{tab==='Tickets'&&<AdminTickets/>}</>}

function Overview(){
 const[s,setS]=useState({});useEffect(()=>{(async()=>{const o=(await sb.from('orders').select('amount_cents')).data||[]
  const st=await sb.from('stock').select('id',{count:'exact',head:true}).eq('status','available');const tk=await sb.from('tickets').select('id',{count:'exact',head:true}).neq('status','closed')
  setS({rev:o.reduce((a,x)=>a+x.amount_cents,0),n:o.length,st:st.count,tk:tk.count})})()},[])
 const C=({l,v})=><div className="glass"><div className="mut">{l}</div><div className="stat">{v??'…'}</div></div>
 return<div className="grid"><C l="Total revenue" v={s.rev!=null&&money(s.rev)}/><C l="Total orders" v={s.n}/><C l="Stock remaining" v={s.st}/><C l="Open tickets" v={s.tk}/></div>}

function Products(){
 const empty={title:'',price:'',category:'Aged',description:'',icon_url:''};const[l,setL]=useState([]);const[f,setF]=useState(empty);const[eid,setEid]=useState(null);const[msg,setMsg]=useState('')
 const load=()=>sb.from('products').select('*').order('created_at',{ascending:false}).then(r=>setL(r.data||[]));useEffect(()=>{load()},[])
 const save=async()=>{setMsg('');const price=parseFloat(f.price)
  if(!f.title.trim())return setMsg('Title is required.')
  if(!(price>0))return setMsg('Enter a price above 0, like 5 or 9.99.')
  const row={title:f.title.trim(),category:f.category.trim()||'Aged',description:f.description,icon_url:f.icon_url.trim()||null,price_cents:Math.round(price*100)}
  const{error}=await(eid?sb.from('products').update(row).eq('id',eid):sb.from('products').insert(row))
  if(error)return setMsg('Could not save: '+error.message)
  setF(empty);setEid(null);setMsg('Saved.');load()}
 return<><div className="glass" style={{marginBottom:20}}><h3>{eid?'Edit product':'New product'}</h3>
  {[['title','Title'],['price','Price (USD)'],['category','Category (Aged, Stacked, Rare Username…)'],['icon_url','Thumbnail URL']].map(([k,t])=><div key={k}><label>{t}</label><input value={f[k]} onChange={e=>setF({...f,[k]:e.target.value})}/></div>)}
  <label>Description</label><textarea value={f.description} onChange={e=>setF({...f,description:e.target.value})}/>{msg&&<p className={msg==="Saved."?"open":"err"}>{msg}</p>}<button className="pri" onClick={save}>Save product</button>{eid&&<button onClick={()=>{setF(empty);setEid(null)}} style={{marginLeft:8}}>Cancel</button>}</div>
  {l.map(p=><div className="glass row" key={p.id} style={{marginBottom:8}}><span><b>{p.title}</b> <span className="mut">{money(p.price_cents)} · {p.category}</span></span>
   <span><button onClick={()=>{setEid(p.id);setF({title:p.title,price:(p.price_cents/100).toString(),category:p.category,description:p.description,icon_url:p.icon_url||''})}}>Edit</button> <button onClick={async()=>{if(confirm('Delete product and its stock?')){await sb.from('products').delete().eq('id',p.id);load()}}}>Delete</button></span></div>)}</>}

function StockTab(){
 const[ps,setPs]=useState([]);const[pid,setPid]=useState('');const[txt,setTxt]=useState('');const[rows,setRows]=useState([])
 useEffect(()=>{sb.from('products').select('id,title').then(r=>setPs(r.data||[]))},[])
 const load=()=>pid&&sb.from('stock').select('*').eq('product_id',pid).order('created_at',{ascending:false}).then(r=>setRows(r.data||[]));useEffect(()=>{setRows([]);load()},[pid])
 const add=async()=>{const lines=[...new Set(txt.split('\n').map(x=>x.trim()).filter(x=>x.includes(':')))];if(!lines.length)return
  await sb.from('stock').insert(lines.map(c=>({product_id:pid,credential:c})));setTxt('');load()}
 return<><select value={pid} onChange={e=>setPid(e.target.value)}><option value="">Select a product</option>{ps.map(p=><option key={p.id} value={p.id}>{p.title}</option>)}</select>
  {pid&&<><div className="glass"><label>Paste accounts, one username:password per line</label><textarea value={txt} onChange={e=>setTxt(e.target.value)}/><button className="pri" onClick={add}>Add stock</button></div>
  <h3 style={{margin:'20px 0 10px'}}>{rows.filter(r=>r.status==='available').length} available</h3>
  {rows.map(r=><div key={r.id} className="glass row" style={{marginBottom:6,padding:'10px 16px'}}><code>{r.credential}</code><span><span className="mut">{r.status} </span>{r.status==='available'&&<button onClick={async()=>{await sb.from('stock').delete().eq('id',r.id);load()}}>Delete</button>}</span></div>)}</>}</>}

function AdminTickets(){
 const[tk,setTk]=useState([]);const[flt,setFlt]=useState('open');const[sel,setSel]=useState(null)
 const load=()=>sb.from('tickets').select('*').order('created_at',{ascending:false}).then(r=>setTk(r.data||[]));useEffect(()=>{load()},[])
 const list=tk.filter(t=>flt==='all'||(flt==='closed'?t.status==='closed':t.status!=='closed'))
 return<><div className="tabs">{['open','closed','all'].map(x=><button key={x} className={flt===x?'on':''} onClick={()=>setFlt(x)}>{x}</button>)}</div>
  {list.length===0&&<div className="empty mut">No tickets here.</div>}
  {list.map(t=><div key={t.id} className="glass" style={{marginBottom:10}}><div className="row"><button onClick={()=>setSel(sel===t.id?null:t.id)}><span className={t.status}>● {t.status}</span> · {t.subject}</button>
   <span className="mut">Order {t.order_id?t.order_id.slice(0,8):'—'}</span><button onClick={async()=>{await sb.from('tickets').update({status:'closed'}).eq('id',t.id);load()}}>Mark resolved</button></div>{sel===t.id&&<Thread id={t.id}/>}</div>)}</>}
