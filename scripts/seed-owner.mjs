import {createClient} from '@supabase/supabase-js'
const {VITE_SUPABASE_URL:u,SUPABASE_SERVICE_ROLE_KEY:k,OWNER_USERNAME:n,OWNER_PASSWORD:p}=process.env

async function main(){
 if(!u||!k||!n||!p)throw new Error('Missing a value in .env (need VITE_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, OWNER_USERNAME, OWNER_PASSWORD)')
 const sb=createClient(u,k,{auth:{persistSession:false}})
 const email=`${n.toLowerCase()}@robloxalts.app`
 const {error}=await sb.auth.admin.createUser({email,password:p,email_confirm:true,user_metadata:{username:n}})
 if(error&&!/already|registered/i.test(error.message))throw error
 const {data:list,error:e2}=await sb.auth.admin.listUsers({perPage:1000})
 if(e2)throw e2
 const id=list.users.find(x=>x.email===email)?.id
 if(!id)throw new Error('Could not find the owner user')
 const {error:e3}=await sb.auth.admin.updateUserById(id,{password:p})
 if(e3)throw e3
 const {error:e4}=await sb.from('profiles').upsert({id,username:n,role:'owner'})
 if(e4)throw e4
 console.log('Owner ready:',n)
}
main().catch(e=>{console.error('FAILED:',e.message||e);process.exitCode=1})