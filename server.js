'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {Pool}=process.env.DATABASE_URL?require('pg'):{};const ROOT=__dirname,PORT=Number(process.env.PORT)||8080;
const SECRET=process.env.SESSION_SECRET||'',ADMIN_PASSWORD=process.env.ADMIN_PASSWORD||'',MASTER_PASSWORD=process.env.MASTER_PASSWORD||'';
const pool=process.env.DATABASE_URL?new Pool({connectionString:process.env.DATABASE_URL,ssl:process.env.PGSSLMODE==='disable'||new URL(process.env.DATABASE_URL).hostname.endsWith('.railway.internal')?false:{rejectUnauthorized:true},max:8,idleTimeoutMillis:30000,connectionTimeoutMillis:5000}):null;
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'application/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.svg':'image/svg+xml','.ico':'image/x-icon'};
const security={'X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin','X-Frame-Options':'DENY','Permissions-Policy':'camera=(), microphone=(), geolocation=()','Content-Security-Policy':"default-src 'self'; img-src 'self' data: https:; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'",'Cross-Origin-Opener-Policy':'same-origin'};
const rate=new Map();let dbReady=false,defaultStoreId=null;
function send(res,status,data,type='application/json; charset=utf-8',extra={}){res.writeHead(status,{...security,'Content-Type':type,'Cache-Control':'no-store',...extra});res.end(typeof data==='string'?data:JSON.stringify(data))}
function cookie(res,token){const secure=process.env.NODE_ENV==='production'?'; Secure':'';res.setHeader('Set-Cookie','nativa_session='+token+'; Path=/; HttpOnly; SameSite=Strict; Max-Age=43200'+secure)}
function clearCookie(res){const secure=process.env.NODE_ENV==='production'?'; Secure':'';res.setHeader('Set-Cookie','nativa_session=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0'+secure)}
function sign(v){return crypto.createHmac('sha256',SECRET).update(v).digest('base64url')}
function issueSession(role,storeId=null,user='',version=''){const payload=Buffer.from(JSON.stringify({exp:Date.now()+4*60*60*1000,role,storeId,user,version})).toString('base64url');return payload+'.'+sign(payload)}
function readSession(req){if(!SECRET||SECRET.length<32)return null;const raw=(req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith('nativa_session='))?.slice(15);if(!raw)return null;const [payload,sig]=raw.split('.');if(!payload||!sig)return null;const expected=sign(payload),a=Buffer.from(sig),b=Buffer.from(expected);if(a.length!==b.length||!crypto.timingSafeEqual(a,b))return null;try{const d=JSON.parse(Buffer.from(payload,'base64url').toString());return d.exp>Date.now()?d:null}catch{return null}}
function rateLimited(req,key){const ip=(req.headers['x-forwarded-for']||'unknown').split(',').at(-1).trim()+'|'+key;const now=Date.now(),item=rate.get(ip)||{count:0,start:now};if(now-item.start>15*60*1000){item.count=0;item.start=now}item.count++;rate.set(ip,item);return item.count>8}
async function body(req,limit=1024*1024){req.setEncoding('utf8');let data='';for await(const chunk of req){data+=chunk;if(data.length>limit)throw Object.assign(new Error('Corpo muito grande'),{status:413})}try{return JSON.parse(data||'{}')}catch{throw Object.assign(new Error('JSON inválido'),{status:400})}}

const demo=require('./catalog'),test=process.env.NODE_ENV==='test'&&!pool
const initial=slug=>({slug,name:slug==='nativa'?'Nativa Sucos Naturais':slug,products:slug==='nativa'?structuredClone(demo):[],settings:{},users:[],payments:[],contract:{},paused:false})
const mem={stores:{nativa:initial('nativa')},orders:[],audit:[],photos:{},views:{}}
const fail=(message='Dados inválidos',status=400)=>{throw Object.assign(Error(message),{status})}
const str=(v,n=160)=>String(v??'').trim().slice(0,n)
function amount(n){if(!Number.isSafeInteger(n)||n<0||n>10000000)fail('Valor inválido');return n}
const brl=n=>'R$ '+(n/100).toFixed(2).replace('.',',')
const same=(x,y)=>crypto.timingSafeEqual(Buffer.from(sign(String(x))),Buffer.from(sign(String(y))))
const hash=(v,salt)=>crypto.scryptSync(v,salt,64).toString('hex')
const date=()=>new Date().toISOString()
const visible=({users,payments,contract,...s})=>({...s,products:s.products.filter(x=>!x.archived)})
const masterView=({products,settings,users,...s})=>({...s,users:users.map(({user,role})=>({user,role})),count:products.filter(p=>p.active).length})
const states=['Recebido','Confirmado','Em preparação','Pronto','Entregue','Cancelado']
const {quote,zones}=require('./pricing')
function checkout(s,b){
 const a=s.settings,delivery=b.mode==='Entrega',name=str(b.name,80),phone=str(b.phone,20).replace(/\D/g,'')
 if(!a.whatsapp||!(delivery?a.delivery:b.mode==='Retirada'&&a.pickup)||!name||!/^\d{10,13}$/.test(phone))fail('Confira contato e modalidade')
 const zone=str(b.zone,30),street=str(b.street,110),number=str(b.number,16),district=str(b.district,70),extra=str(b.extra,100)
 if(delivery&&(!Object.hasOwn(zones,zone)||!street||!number||!district))fail('Preencha região, rua, número e bairro.')
 if(delivery&&zone==='Belém'&&/^icoaraci$/i.test(district))fail('Selecione Icoaraci como região.')
 const address=delivery?[street,number,district,zone,extra].filter(Boolean).join(', '):''
 let q
 try{q=quote(s.products,b.items,delivery,zone)}catch(e){fail(e.message)}
 if(q.total===null||q.subtotal<(a.minimum||0)||q.total!==b.total)fail('Verifique mínimo e total.')
 return {...q,name,phone,address,mode:b.mode,notes:str(b.notes,300),status:states[0],at:date()}
}
function message(o,id){return ['*NOVO PEDIDO — NATIVA*','Cliente: '+o.name,'Telefone: '+o.phone,'Número do pedido: '+id,'',...o.items.map(x=>x.qty+' × '+x.name+' · '+x.volume+' · '+brl(x.price)+' cada — '+brl(x.price*x.qty)),'Subtotal: '+brl(o.subtotal),'Taxa de entrega: '+brl(o.fee),'Total: '+brl(o.total),'Modalidade: '+o.mode,'Endereço: '+o.address,'Observações: '+o.notes].join('\n')}
async function api(req,action,b,db){
 const sql=async(q,p=[])=>(await db.query(q,p)).rows
 const auth=readSession(req),master=auth?.role==='master'
 const slug=['shop','order','visit'].includes(action)?'nativa':action==='login'||master?str(b.slug||'nativa',50):auth?.storeId||'nativa'
 if(!/^[a-z0-9-]{1,50}$/.test(slug))fail()
 const s=test?structuredClone(mem.stores[slug]):(await sql('SELECT data FROM ne_store WHERE slug=$1 FOR UPDATE',[slug]))[0]?.data
 let detail=''
 if(action==='login'){
  if(rateLimited(req,'login'))fail('Aguarde 15 minutos',429)
  const password=str(b.password,250),user=str(b.user,60),m=b.master===true
  if(SECRET.length<32)fail('Configuração incompleta',503)
  const u=!m&&s?.users.find(x=>x.user===user)
  const key=m?MASTER_PASSWORD:slug==='nativa'&&!user?ADMIN_PASSWORD:''
  if(!(u?same(hash(password,u.salt),u.hash):key.length>=12&&same(password,key)))fail('Acesso inválido',401)
  if(!m&&s?.paused)fail('Serviço suspenso',403)
  return {token:issueSession(m?'master':u?.role||'admin',m?null:slug,u?.user||'',u?.salt||'')}
 }
 if(action==='logout')return {}
 if(action==='company'&&master&&!s){
  const fresh=initial(slug)
  if(test)mem.stores[slug]=fresh
  else await sql('INSERT INTO ne_store VALUES($1,$2)',[slug,fresh])
  return api(req,'company',b,db)
 }
 if(!s)fail('Empresa não localizada',404)
 if(s.paused&&!master||s.paused&&['shop','visit','order'].includes(action))fail('Atendimento suspenso',503)
 if(action==='shop'){const v=visible(s);v.products=v.products.filter(p=>p.active);return v}
 if(action==='visit'){
  if(test)mem.views[slug]=(mem.views[slug]||0)+1
  else await sql('INSERT INTO ne_views VALUES($1,1) ON CONFLICT(slug) DO UPDATE SET n=ne_views.n+1',[slug])
  return {}
 }
 if(action==='order'){
  if(rateLimited(req,'order'))fail('Aguarde para repetir',429)
  const o=checkout(s,b)
  const id=test?mem.orders.push({slug,data:o,id:mem.orders.length+1}):(await sql('INSERT INTO ne_orders(slug,data) VALUES($1,$2) RETURNING id',[slug,o]))[0].id
  return {id,url:'https://wa.me/'+s.settings.whatsapp+'?text='+encodeURIComponent(message(o,id))}
 }
 if(!auth||auth.user&&!s.users.some(x=>x.user===auth.user&&x.salt===auth.version&&x.role===auth.role))fail('Entre novamente',401)
 if(master){
  if(action==='platform')return {companies:(test?Object.values(mem.stores):(await sql('SELECT data FROM ne_store')).map(x=>x.data)).map(masterView),audit:test?mem.audit:await sql('SELECT * FROM ne_audit ORDER BY id DESC LIMIT 100')}
  if(action==='company'){
   const {name,plan,due,status,monthly,grace}=b
   if(!str(name)||!['Implantação','Vigente','Em atraso','Encerrado'].includes(status)||!Number.isInteger(grace)||grace<0||grace>365||due&&!/^\d{4}-\d\d-\d\d$/.test(due))fail()
   s.name=str(name);s.contract={plan:str(plan),due:str(due),status,monthly:amount(monthly),grace}
   detail=JSON.stringify(s.contract)
  }else if(action==='pause'){
   const c=s.contract
   if(!s.paused&&!(c.status==='Encerrado'||c.status==='Em atraso'&&c.due&&Date.now()>Date.parse(c.due+'T23:59:59-03:00')+c.grace*86400000))fail('Confira o contrato e a tolerância')
   if(!str(b.reason))fail('Informe o motivo')
   s.paused=!s.paused;detail=(s.paused?'Suspensão ':'Reativação ')+str(b.reason)
  }else if(action==='payment'){
   if(!amount(b.value)||!str(b.ref)||s.payments.some(p=>p.ref===str(b.ref)))fail('Verifique valor e referência')
   s.payments.push({at:date(),value:b.value,ref:str(b.ref)});detail=str(b.ref)
  }else if(action==='user'){
   const user=str(b.user,60),salt=crypto.randomUUID()
   if(!user)fail()
   s.users=s.users.filter(x=>x.user!==user)
   if(!b.remove){
    if(!['admin','operator'].includes(b.role)||str(b.password,250).length<12)fail('Use pelo menos 12 caracteres')
    s.users.push({user,salt,hash:hash(str(b.password,250),salt),role:b.role})
   }
   detail=user+' '+(b.remove?'removido':b.role)
  }else fail('Sem permissão',403)
 }else if(action==='business'){
  return {...visible(s),role:auth.role,orders:test?mem.orders.filter(o=>o.slug===slug):await sql('SELECT id,data FROM ne_orders WHERE slug=$1 ORDER BY id DESC LIMIT 300',[slug]),views:test?mem.views[slug]||0:Number((await sql('SELECT n FROM ne_views WHERE slug=$1',[slug]))[0]?.n||0)}
 }else if(action==='status'){
  const order=test?mem.orders.find(o=>o.slug===slug&&o.id==b.id):(await sql('SELECT data FROM ne_orders WHERE slug=$1 AND id=$2',[slug,b.id]))[0]
  const prev=states.indexOf(order?.data.status)
  if(prev<0||prev>=4||![states[prev+1],states[5]].includes(b.status))fail('Transição inválida')
  order.data.status=b.status
  if(!test)await sql('UPDATE ne_orders SET data=$3 WHERE slug=$1 AND id=$2',[slug,b.id,order.data])
  detail=b.id+' '+b.status
 }else if(auth.role!=='admin')fail('Sem permissão',403)
 else if(action==='settings'){
  let whatsapp=str(b.whatsapp).replace(/\D/g,''),instagram=str(b.instagram).replace(/^@/,'')
  if(whatsapp.length===10||whatsapp.length===11)whatsapp='55'+whatsapp
  if(whatsapp&&!/^55\d{10,11}$/.test(whatsapp)||instagram&&!/^[\w.]{1,30}$/.test(instagram))fail('Confira WhatsApp e Instagram')
  s.settings={whatsapp,instagram,address:str(b.address),hours:str(b.hours),message:str(b.message),pickup:!!b.pickup,delivery:!!b.delivery,minimum:amount(b.minimum),fee:amount(b.fee)}
 }else if(action==='product'){
  let p=s.products.find(x=>x.id===b.id)
  if(b.id&&!p)fail()
  if(!p){p={id:crypto.randomUUID(),image:'/logo.webp'};s.products.push(p)}
  detail=p.id
  if(b.archive){p.archived=true;p.active=false}
  else{
   if(!str(b.name)||!str(b.category)||!/^#[a-f0-9]{6}$/i.test(b.color)||!Array.isArray(b.options)||b.options.length>15)fail()
   const options=b.options.map(o=>({volume:str(o.volume,40),price:amount(o.price)}))
   if(options.some(x=>!x.volume||!x.price)||new Set(options.map(x=>x.volume)).size!==options.length||b.active&&!options.length)fail('Confira volumes e preços')
   if(b.photo){
    if(!/^data:image\/(webp|jpeg|png);base64,[a-zA-Z0-9+/]+=*$/.test(b.photo))fail()
    const id=crypto.randomUUID()
    if(test)mem.photos[id]=b.photo
    else await sql('INSERT INTO ne_photo VALUES($1,$2,$3)',[id,slug,b.photo])
    p.image='/photo/'+id
   }
   Object.assign(p,{name:str(b.name,70),description:str(b.description,500),category:str(b.category,45),rank:Number(b.rank)||0,ingredients:str(b.ingredients,350),active:b.active===true,options,color:b.color})
  }
 }else fail('Sem permissão',403)
 const actor=auth.user||auth.role
 if(test){mem.stores[slug]=s;mem.audit.unshift({at:date(),slug,actor,action,detail})}
 else{
  await sql('UPDATE ne_store SET data=$2 WHERE slug=$1',[slug,s])
  await sql('INSERT INTO ne_audit(actor,action,slug,detail) VALUES($1,$2,$3,$4)',[actor,action,slug,detail])
 }
 return {ok:true}
}
// Keep cart, calculator and helpers in the same lexical scope and HTTP response.
const storefront='(function(){\n'+['common.js','pricing.js','app.js']
 .map(file=>fs.readFileSync(path.join(ROOT,file),'utf8')).join('\n;\n')+'\n})();'
async function handle(req,res){
 const p=new URL(req.url,'http://localhost').pathname
 if(p==='/app.js')return send(res,200,storefront,mime['.js'])
 if(p==='/health'){if(pool)await pool.query('SELECT 1');return send(res,200,{ok:true,database:test?'test':'ready',version:'experience-2'})}
 if(p.startsWith('/api/')){
  if(req.method!=='POST'||req.headers['content-type']!=='application/json'||req.headers['sec-fetch-site']==='cross-site'||req.headers.origin&&new URL(req.headers.origin).host!==req.headers.host)fail('Origem inválida',403)
  const action=p.slice(5),b=await body(req,action==='product'?3100000:40000)
  if(!b||typeof b!=='object')fail()
  const db=pool&&await pool.connect()
  try{
   await db?.query('BEGIN')
   const out=await api(req,action,b,db)
   await db?.query('COMMIT')
   if(out.token){cookie(res,out.token);delete out.token}
   if(action==='logout')clearCookie(res)
   return send(res,200,out)
  }catch(e){await db?.query('ROLLBACK');throw e}finally{db?.release()}
 }
 if(/^\/photo\/[a-f0-9-]{36}$/.test(p)){
  const id=p.slice(7),data=test?mem.photos[id]:(await pool.query('SELECT data FROM ne_photo WHERE id=$1',[id])).rows[0]?.data
  if(!data)fail('Imagem ausente',404)
  res.writeHead(200,{...security,'Content-Type':data.split(';')[0].slice(5)});return res.end(Buffer.from(data.split(',')[1],'base64'))
 }
 if(p==='/amanhecer.mp3'){
  const track=path.join(ROOT,'amanhecer.mp3'),size=fs.statSync(track).size
  const headers={...security,'Accept-Ranges':'bytes','Content-Type':'audio/mpeg','Cache-Control':'public,max-age=86400'}
  const part=/^bytes=([0-9]+)-([0-9]*)$/.exec(req.headers.range||'')
  const start=part?Number(part[1]):0,end=part?.[2]?Math.min(size-1,Number(part[2])):size-1
  if(start>end){res.writeHead(416,{'Content-Range':'bytes */'+size});return res.end()}
  if(part)headers['Content-Range']='bytes '+start+'-'+end+'/'+size
  res.writeHead(part?206:200,{...headers,'Content-Length':end-start+1})
  if(req.method==='HEAD')return res.end()
  return fs.createReadStream(track,{start,end}).pipe(res)
 }
 if(p==='/sitemap.xml')return send(res,200,'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://nativa-web-production.up.railway.app/</loc></url></urlset>','application/xml')
 if(p==='/robots.txt')return send(res,200,'User-agent: *\nAllow: /\nDisallow: /business\nDisallow: /master\nDisallow: /admin\nSitemap: https://nativa-web-production.up.railway.app/sitemap.xml','text/plain')
 const file=p==='/'?'index.html':['/business','/admin','/master'].includes(p)?'admin.html':p.slice(1)
 if(!/^(index\.html|admin\.html|styles\.css|app\.js|admin\.js|common\.js|pricing\.js|(?:logo|fruta-[0-3]|mata|rio|selva|1ee-[0-3]|2bf-[0-3]|c7f-[0-3])\.webp)$/.test(file)||!fs.existsSync(path.join(ROOT,file)))fail('Não encontrado',404)
 res.writeHead(200,{...security,'Content-Type':mime[path.extname(file)],'Cache-Control':file.endsWith('.webp')?'public,max-age=86400':'no-cache'})
 fs.createReadStream(path.join(ROOT,file)).pipe(res)
}
const server=http.createServer((req,res)=>handle(req,res).catch(e=>{if(!e.status)console.error('request failed',e.code||e.name);send(res,e.status||500,{error:e.status?e.message:'Serviço indisponível'})}))
async function configureContacts(){
 const whatsapp=process.env.NATIVA_WHATSAPP,instagram=process.env.NATIVA_INSTAGRAM
 if(!/^55[0-9]{10,11}$/.test(whatsapp||'')||!/^[-a-zA-Z0-9_.]{1,30}$/.test(instagram||''))return
 await pool.query(`
  UPDATE ne_store SET data=jsonb_set(
   jsonb_set(data,'{settings}',coalesce(data->'settings','{}'::jsonb) ||
    jsonb_build_object('whatsapp',coalesce(nullif(data#>>'{settings,whatsapp}',''),$1::text),
                       'instagram',coalesce(nullif(data#>>'{settings,instagram}',''),$2::text))),
   '{contactSetupV1}','true'::jsonb)
  WHERE slug='nativa' AND NOT (data ? 'contactSetupV1')
 `,[whatsapp,instagram])
}
function rollout(s){
 if(s.menuV2)return s
 const existing=s.products
 const products=demo.map(p=>{
  const old=existing.find(x=>x.id===p.id)
  return old?.active||old?.archived?old:{...p,...(old?.image?.startsWith('/photo/')?{image:old.image}:{})}
 })
 for(const p of existing)if(!products.some(x=>x.id===p.id))products.push(p.id==='n10'?{...p,archived:true,active:false}:p)
 return {...s,products,menuV2:true,settings:{minimum:0,pickup:false,...s.settings,delivery:true}}
}
function confirmLiters(store){
 if(store.menuV3)return store
 const products=store.products.map(p=>{
  if(!demo.some(d=>d.id===p.id)||p.options.some(o=>o.volume==='1 L'))return p
  return {...p,options:p.options.map(o=>o.volume==='Unidade'?{...o,volume:'1 L'}:o)}
 })
 return {...store,products,menuV3:true}
}
async function installMenu(){
 const db=await pool.connect()
 try{
  await db.query('BEGIN')
  const s=(await db.query("SELECT data FROM ne_store WHERE slug='nativa' FOR UPDATE")).rows[0].data
  if(!s.menuV3){
   await db.query("UPDATE ne_store SET data=$1 WHERE slug='nativa'",[confirmLiters(rollout(s))])
   await db.query("INSERT INTO ne_audit(actor,action,slug,detail) VALUES ('G Tech','menuV3','nativa','Garrafas de 1 L e misturas de dois sabores')")
  }
  await db.query('COMMIT')
 }catch(e){await db.query('ROLLBACK');throw e}finally{db.release()}
}
async function start(){
 if(!test){
  if(!pool)throw Error('DATABASE_URL obrigatória')
  pool.on('error',e=>console.error('pool',e.code))
  await pool.query(fs.readFileSync(path.join(ROOT,'001.sql'),'utf8'))
  await pool.query("INSERT INTO ne_store VALUES('nativa',$1) ON CONFLICT DO NOTHING",[initial('nativa')])
  await configureContacts();await installMenu()
 }
 setInterval(()=>rate.clear(),900000).unref()
 server.listen(PORT,'0.0.0.0')
}
if(require.main===module)start().catch(e=>{console.error('startup',e.code||e.name);process.exit(1)})
module.exports=server;server.rollout=rollout;server.confirmLiters=confirmLiters
