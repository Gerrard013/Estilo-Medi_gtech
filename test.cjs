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
 assert.equal(p.active,true)
 await call('business',{},'',401)
 const a=await call('login',{password:process.env.ADMIN_PASSWORD}),m=await call('login',{master:true,password:process.env.MASTER_PASSWORD})
 await call('platform',{},a,403)
 const b={items:[{id:p.id,qty:2,price:500,volume:'teste'}],total:2500,mode:'Entrega',name:'Teste',phone:'00000000000',zone:'Belém',street:'Teste',number:'1',district:'Teste'}
 await call('settings',{delivery:true,fee:100,minimum:0,whatsapp:'00000000000'},a)
 assert.equal((await call('shop')).settings.whatsapp,'5500000000000')
 const mix={...b,items:[{...line(2,1),mix:menu[3].id}],total:3000}
 await call('order',{...mix,total:2900},'',400)
 const text=decodeURIComponent((await call('order',mix)).url)
 assert.match(text,/Caju \+ Graviola · 1 L · R[$] 15,00/)
 assert.match(text,/Total: R[$] 30,00/)
 await call('order',b,'',400)
 Object.assign(p,{active:true,ingredients:'teste',options:[{volume:'teste',price:500}]})
 await call('product',p,a)
 await call('order',{...b,total:1},'',400)
 const order=await call('order',b)
 assert.match(decodeURIComponent(order.url),/25,00/)
 assert.equal((await call('business',{},a)).orders[0].data.status,'Recebido')
 await call('status',{id:order.id,status:'Confirmado'},a)
 await call('product',{...p,id:'',photo:'data:image/png;base64,AAAA'},a)
 assert.equal((await call('shop')).products.length,16)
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

const menu=require('./catalog'),{quote}=require('./pricing')
const line=(i,qty)=>({id:menu[i].id,...menu[i].options[0],qty})
test('15 sabores e 7 premium, migração idempotente',()=>{
 assert.equal(menu.length,15)
 assert.deepEqual(menu.filter(p=>p.options[0].price===1500).map(p=>p.name).sort(),['Abacaxi com hortelã','Cupuaçu','Laranja','Limonada suíça','Manga','Morango','Taperebá'])
 const s=server.rollout({products:[{id:'n10',active:false}],settings:{whatsapp:'teste'}})
 assert.equal(s.products.filter(p=>p.active).length,15)
 s.settings.delivery=false
 assert.equal(server.rollout(s).settings.delivery,false)
 assert.equal(s.settings.whatsapp,'teste')
})
test('frete, atacado, endereços e preços rejeitados',()=>{
 for(const zone of ['Belém','Ananindeua','Marituba','Icoaraci']){
  for(const n of [1,2,3,14,15,19,20,21]){
   const list=n===1?[line(0,1)]:[line(0,1),line(2,n-1)]
   const q=quote(menu,list,true,zone)
   assert.equal(q.fee,n>=3?0:['Belém','Ananindeua'].includes(zone)?1500:2000)
   assert.equal(q.subtotal,n>=20?n*1100:n>=15?n*1200:1500+1400*(n-1))
  }
 }
 assert.throws(()=>quote(menu,[{...line(0,1),price:1}],false))
 assert.throws(()=>quote(menu,[{...line(0,1),mix:menu[0].id}],false))
 for(const n of [1,2,3,14,15,19,20]){
  const q=quote(menu,[{...line(2,n),mix:menu[3].id}],true,'Belém')
  assert.equal(q.total,n*(n>=20?1100:n>=15?1200:1500)+(n>=3?0:1500))
  assert.equal(q.items[0].name,'Caju + Graviola')
  assert.equal(q.items[0].volume,'1 L')
 }
 assert.equal(quote(menu,[line(2,1),{...line(2,2),mix:menu[3].id}],true,'Marituba').total,4400)
})
test('migração de volume sem alterar estoque, preço ou produtos personalizados',()=>{
 assert.ok(menu.every(p=>p.options[0].volume==='1 L'))
 const old={menuV2:true,products:[{id:'n1',options:[{volume:'Unidade',price:1500}]},{id:'custom',options:[{volume:'Unidade',price:2000}]}]}
 const result=server.confirmLiters(old)
 assert.deepEqual(result.products[0].options,[{volume:'1 L',price:1500}])
 assert.deepEqual(result.products[1],old.products[1])
 assert.equal(server.confirmLiters(result),result)
})

test('loja abre e mistura sem depender de globals ou de uma segunda requisição de preços',async t=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));t.after(()=>server.close())
 const origin='http://127.0.0.1:'+server.address().port
 const html=await (await fetch(origin)).text()
 const scripts=[...html.matchAll(/<script defer src="([^"]+)"/g)]
 assert.equal(scripts.length,1)
 const r=await fetch(origin+scripts[0][1])
 assert.equal(r.status,200)
 assert.match(r.headers.get('content-type'),/javascript/)
 const code=await r.text()
 const vm=require('node:vm'),fs=require('node:fs')
 const harness=fs.readFileSync(__dirname+'/cart-test.cjs','utf8')
 const ctx=vm.createContext({menu})
 vm.runInContext(harness+'\n;'+code,ctx)
 await new Promise(resolve=>setImmediate(resolve))
 assert.equal(vm.runInContext('checkCart()',ctx),true)
})
