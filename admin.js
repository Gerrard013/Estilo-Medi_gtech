const master=location.pathname==='/master',root=$('#panel'),modal=$('dialog'),title=master?'G Tech Master':'Nativa Business'
const field=(name,label,value='',type='text',attr='')=>'<label>'+label+'<input name="'+name+'" type="'+type+'" value="'+esc(value)+'" '+attr+'></label>'
const check=(k,label,v)=>field(k,label,'yes','checkbox',v?'checked':'')
const select=(k,label,v,list)=>'<label>'+label+'<select name="'+k+'">'+list.map(x=>'<option '+(x===v?'selected':'')+'>'+esc(x)+'</option>').join('')+'</select></label>'
const cash=(k,label,v)=>field(k,label+' (R$)',(v||0)/100,'number','step=".01" min="0"')
const cents=x=>Math.round(Number(String(x).replace(',','.'))*100)
const states=['Recebido','Confirmado','Em preparação','Pronto','Entregue','Cancelado']
let state
function login(){
 root.innerHTML='<form class="card login">'+logo+'<h2>'+title+'</h2>'+(master?'':field('slug','Empresa','nativa')+field('user','Usuário ou deixe vazio para a titular'))+field('password','Senha','','password','required autocomplete="current-password"')+'<button>Entrar</button></form>'
 $('form').onsubmit=async e=>{e.preventDefault();await api('login',{...data(e.target),master});await load()}
}
async function load(){
 state=await api(master?'platform':'business')
 root.innerHTML='<div class="row">'+logo+'<button id="exit">Sair</button></div><h1>'+title+'</h1><p>'+esc(state.name||'Gestão de empresas e contratos')+'</p><section></section>'
 $('#exit').onclick=async()=>{await api('logout');login()}
 if(master)platform();else business()
}
const metrics=m=>'<div class="grid">'+Object.entries(m).map(([k,v])=>'<div class="card">'+k+'<strong class="metric">'+v+'</strong></div>').join('')+'</div>'
async function apply(action,body){
 await api(action,body);modal.close();await load()
}
function edit(title,html,submit){
 modal.innerHTML='<div class="row"><h2>'+esc(title)+'</h2><button class="round" aria-label="Fechar">×</button></div><form>'+html+'<button>Salvar</button></form>'
 modal.querySelector('button').onclick=()=>modal.close()
 const f=modal.querySelector('form')
 f.onsubmit=async e=>{e.preventDefault();const btn=f.querySelector('button');btn.disabled=true;try{await submit(data(f))}finally{btn.disabled=false}}
 modal.showModal();return f
}
function business(){
 const {products:p,orders:o,settings:a,views,role}=state,active=p.filter(x=>x.active).length,done=o.filter(x=>x.data.status==='Entregue')
 $('section').innerHTML=metrics({'Produtos':p.length,'Ativos':active,'Inativos':p.length-active,'Visualizações':views,'Pedidos recentes (até 300)':o.length,'Pendentes':o.filter(x=>states.indexOf(x.data.status)<4).length,'Entregues':done.length,'Valor entregue':money(done.reduce((s,x)=>s+x.data.total,0))})+'<div class="card"><div class="row"><h2>Pedidos</h2><button id="refresh">Atualizar</button></div>'+o.map(({id,data:d})=>{
 const i=states.indexOf(d.status)
 return '<details><summary>#'+id+' · '+esc(d.name)+' · '+money(d.total)+' · '+d.status+'</summary><p>'+esc([new Date(d.at).toLocaleString('pt-BR'),d.phone,d.mode,d.address,d.notes].join(' · '))+'</p>'+d.items.map(x=>esc(x.qty+' × '+x.name+' '+x.volume+' · '+money(x.qty*x.price))).join('<br>')+'<p>Taxa '+money(d.fee)+'</p>'+(i<4?'<button data-order="'+id+'">'+states[i+1]+'</button> <button data-order="'+id+'">Cancelado</button>':'')+'</details>'
 }).join('')+'</div>'
 if(role==='admin')$('section').insertAdjacentHTML('beforeend','<div class="card"><div class="row"><h2>Sabores</h2><button id="settings">Loja e entrega</button><button id="create">Novo produto</button></div>'+p.sort((a,b)=>a.rank-b.rank).map((x,i)=>'<hr><div class="row">'+photo(x)+'<strong>'+esc(x.name)+'</strong>'+(x.active?'Ativo':'Inativo')+'<button data-edit="'+i+'">Editar</button><button data-archive="'+i+'">Arquivar</button></div>').join('')+'</div>')
 $('#refresh').onclick=load
 root.querySelectorAll('[data-order]').forEach(b=>b.onclick=()=>confirm('Alterar para '+b.textContent+'?')&&apply('status',{id:b.dataset.order,status:b.textContent}))
 if(role!=='admin')return
 if(!a.whatsapp){const note=document.createElement('p');note.textContent='Para mostrar o botão Chamar no WhatsApp em cada sabor, cadastre o número comercial em Loja e entrega.';$('#settings').parentNode.after(note)}
 $('#settings').onclick=()=>edit('Loja e entrega',field('whatsapp','WhatsApp comercial com DDD (Brasil)',a.whatsapp)+field('instagram','Instagram sem link',a.instagram)+field('hours','Horários',a.hours)+field('address','Endereço',a.address)+field('message','Mensagem',a.message)+check('pickup','Permitir retirada ',a.pickup)+check('delivery','Permitir entrega ',a.delivery)+'<p>Frete de 1 a 2 unidades · Belém e Ananindeua R$ 15, Marituba e Icoaraci R$ 20. Grátis a partir de 3. Atacado de 15 a 19 por R$ 12 cada e de 20 em diante por R$ 11 cada.</p>'+cash('minimum','Pedido mínimo',a.minimum),d=>apply('settings',{...d,fee:a.fee||0,minimum:cents(d.minimum)}))
 $('#create').onclick=()=>product({options:[],image:'/logo.webp',rank:p.length})
 root.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>product(p[b.dataset.edit]))
 root.querySelectorAll('[data-archive]').forEach(b=>b.onclick=()=>confirm('Retirar da vitrine?')&&apply('product',{id:p[b.dataset.archive].id,archive:true}))
}
function product(p){
 let image=''
 const f=edit(p.name||'Novo sabor',field('name','Nome',p.name,'text','required')+field('category','Categoria',p.category,'text','required')+field('description','Descrição',p.description)+field('ingredients','Ingredientes (opcional)',p.ingredients)+field('rank','Ordem',p.rank,'number')+field('color','Cor de destaque',p.color||'#f49a25','color')+'<label>Volumes e preços em reais, um por linha (volume = preço)<textarea name="options">'+esc(p.options.map(x=>x.volume+' = '+x.price/100).join('\n'))+'</textarea></label><label>Foto de destaque até 2 MB<input id="file" type="file" accept="image/webp,image/png,image/jpeg"></label>'+check('active','Aprovo a foto, composição e venda ',p.active)+'<div id="preview"></div>',d=>apply('product',{...d,id:p.id,active:!!d.active,photo:image,options:d.options.trim()?d.options.trim().split('\n').map(row=>{const [volume,price]=row.split('=');return {volume,price:cents(price)}}):[]}))
 function preview(){
  const v=data(f)
  $('#preview').innerHTML=photo({name:v.name,image:image||p.image}).replace(/<img alt="" class="seal"[^>]*>/,x=>image?'':x)+'<h3>'+esc(v.name)+'</h3>'+esc(v.description)+'<p>'+esc(v.options)+'</p>'
  $('#preview').style.borderBottom='6px solid '+v.color
 }
 f.oninput=preview;preview()
 $('#file').onchange=()=>{
  const file=$('#file').files[0]
  if(!file)return
  if(file.size>2000000){alert('Limite de 2 MB');return}
  const r=new FileReader();r.onload=()=>{image=r.result;preview()};r.readAsDataURL(file)
 }
}
function platform(){
 const {companies:c,audit}=state
 $('section').innerHTML=metrics({'Empresas':c.length,'Suspensas':c.filter(s=>s.paused).length,'Produtos ativos':c.reduce((n,x)=>n+x.count,0)})+'<p><button id="new">Cadastrar empresa</button></p>'+c.map((s,i)=>'<div class="card" data-company="'+i+'"><h2>'+esc(s.name)+'</h2><p>'+esc([s.slug,s.paused?'Suspensa':'Ativa',s.contract.status,s.contract.plan,s.contract.due,money(s.contract.monthly||0)].join(' · '))+'</p><div class="row"><button>Contrato</button><button>Usuário</button><button>Registrar pagamento</button><button>'+(s.paused?'Reativar':'Suspender')+'</button></div><details><summary>Acessos e pagamentos</summary>'+s.users.map(x=>esc(x.user+' · '+x.role)).join('<br>')+'<hr>'+s.payments.map(x=>esc(x.at+' · '+money(x.value)+' · '+x.ref)).join('<br>')+'</details></div>').join('')+'<div class="card"><h2>Auditoria</h2>'+audit.map(x=>'<p>'+esc([x.at,x.slug,x.actor,x.action,x.detail].join(' · '))+'</p>').join('')+'</div>'
 $('#new').onclick=()=>company({contract:{}})
 document.querySelectorAll('[data-company]').forEach(card=>{
  const s=c[card.dataset.company],slug=s.slug,[a,b,d,e]=card.querySelectorAll('button')
  a.onclick=()=>company(s)
  b.onclick=()=>edit('Gerenciar acesso',field('user','Usuário novo ou existente')+select('role','Permissão','operator',['operator','admin'])+field('password','Nova senha (mínimo 12)','','password')+check('remove','Revogar acesso ',false),v=>apply('user',{...v,slug}))
  d.onclick=()=>edit('Pagamento recebido',cash('value','Valor')+field('ref','Referência do comprovante'),v=>apply('payment',{slug,ref:v.ref,value:cents(v.value)}))
  e.onclick=()=>{const reason=prompt(e.textContent+' · informe o motivo contratual');if(reason)apply('pause',{slug,reason})}
 })
}
function company(s){
 const c=s.contract
 edit('Empresa e contrato',field('slug','Identificador',s.slug,'text',s.slug?'readonly':'required pattern="[a-z0-9-]+"')+field('name','Nome',s.name)+field('plan','Plano',c.plan)+cash('monthly','Mensalidade',c.monthly)+field('due','Vencimento',c.due,'date')+field('grace','Tolerância em dias',c.grace||0,'number')+select('status','Situação',c.status,['Implantação','Vigente','Em atraso','Encerrado']),v=>apply('company',{...v,monthly:cents(v.monthly),grace:+v.grace}))
}
load().catch(login)
