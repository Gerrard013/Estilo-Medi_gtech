const {test}=require('node:test'),assert=require('node:assert/strict'),random=()=>require('crypto').randomUUID()
delete process.env.DATABASE_URL
Object.assign(process.env,{NODE_ENV:'test',SESSION_SECRET:random(),ADMIN_PASSWORD:random(),MASTER_PASSWORD:random()})
const server=require('./server')
test('catálogo, comercial, pedido, empresas, auditoria e permissões',async t=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));t.after(()=>server.close())
 async function call(action,data={},cookie='',status=200){
 const r=await fetch('http://127.0.0.1:'+server.address().port+'/api/'+action,{method:'POST',headers:{'content-type':'application/json',cookie},body:JSON.stringify(data)})
 const out=await r.json()
 assert.equal(r.status,status,action+' '+out.error)
 return r.headers.get('set-cookie')?.split(';')[0]||out
 }
 const p=(await call('shop')).products[0]
 assert.equal(p.active,false)
 await call('business',{},'',401)
 const a=await call('login',{password:process.env.ADMIN_PASSWORD}),m=await call('login',{master:true,password:process.env.MASTER_PASSWORD})
 await call('platform',{},a,403)
 const b={items:[{id:p.id,qty:2,price:500,volume:'teste'}],total:1100,mode:'Entrega',name:'Teste',phone:'00000000000',address:'Teste'}
 await call('settings',{delivery:true,fee:100,minimum:0,whatsapp:'00000000000'},a)
 assert.equal((await call('shop')).settings.whatsapp,'5500000000000')
 await call('order',b,'',400)
 Object.assign(p,{active:true,ingredients:'teste',options:[{volume:'teste',price:500}]})
 await call('product',p,a)
 await call('order',{...b,total:1},'',400)
 const order=await call('order',b)
 assert.match(decodeURIComponent(order.url),/11,00/)
 assert.equal((await call('business',{},a)).orders[0].data.status,'Recebido')
 await call('status',{id:order.id,status:'Confirmado'},a)
 await call('product',{...p,id:'',photo:'data:image/png;base64,AAAA'},a)
 assert.equal((await call('shop')).products.length,13)
 await call('product',{...p,active:false},a)
 await call('order',b,'',400)
 const c={slug:'teste',name:'teste',monthly:100,grace:1,status:'Vigente'}
 await call('company',c,m)
 const u={slug:c.slug,user:'operador',role:'operator',password:random()}
 await call('user',u,m)
 const op=await call('login',u)
 assert.equal((await call('business',{},op)).orders.length,0)
 await call('product',p,op,403)
 await call('pause',{...c,reason:'teste'},m,400)
 await call('company',{...c,status:'Encerrado'},m)
 await call('pause',{...c,reason:'teste'},m)
 await call('business',{},op,503)
 await call('pause',{...c,reason:'teste'},m)
 assert.ok((await call('platform',{},m)).audit.length>=8)
 assert.equal(await call('logout',{},a),'nativa_session=')
})
