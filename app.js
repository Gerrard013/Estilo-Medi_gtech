const intro=$('#intro'),dialog=$('dialog'),bag=$('#bag'),stage=$('#stage')
let timer,items=[],config={},index=0,cart=JSON.parse(localStorage.nativa||'[]'),draft={}
const ambience=$('#ambience'),sound=$('#sound')
let began=0,attempt=0
function labelSound(on){
 sound.setAttribute('aria-pressed',String(on))
 sound.textContent=on?'Silenciar':'Ativar som'
}
function stopSound(){
 attempt++;ambience.pause();labelSound(false)
}
function playForest(){
 const id=++attempt
 const sync=()=>{if(id===attempt&&!intro.hidden)ambience.currentTime=Math.min(6.15,(performance.now()-began)/1000)}
 if(ambience.readyState)sync()
 else ambience.addEventListener('loadedmetadata',sync,{once:true})
 ambience.play().then(()=>{if(id===attempt)labelSound(true)}).catch(()=>{if(id===attempt)labelSound(false)})
}
function closeOpening(){clearTimeout(timer);intro.hidden=true;stopSound()}
sound.onclick=()=>{
 if(ambience.paused){localStorage.forestSound='on';playForest()}
 else{localStorage.forestSound='off';stopSound()}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopSound()})
window.addEventListener('pagehide',stopSound)
function opening(){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches||navigator.connection?.saveData||navigator.connection?.effectiveType?.includes('2g'))return
 sessionStorage.seen=1;intro.hidden=false
 began=performance.now()
 if(localStorage.forestSound!=='off')playForest()
 intro.querySelectorAll('i').forEach(x=>x.remove())
 for(let i=0;i<48;i++){
  const l=document.createElement('i')
  l.style.cssText='--x:'+(Math.cos(i)*66)+'vw;--y:'+(Math.sin(i)*70)+'vh;animation-delay:'+(Math.random()+.5)+'s;scale:'+(i%3?.28:1)
  intro.prepend(l)
 }
 clearTimeout(timer);timer=setTimeout(closeOpening,6250)
}
if(!sessionStorage.seen)opening()
$('#skip').onclick=closeOpening
$('#brand').onclick=opening
function save(){localStorage.nativa=JSON.stringify(cart);bag.querySelector('b').textContent=cart.reduce((a,x)=>a+x.qty,0)}
function modal(title,body){
 dialog.innerHTML='<div class="row">'+logo+'<button aria-label="Fechar" class="round">×</button></div><h2>'+title+'</h2>'+body
 dialog.querySelector('button').onclick=()=>dialog.close()
 if(!dialog.open)dialog.showModal()
}
function contact(flavor=''){
 if(!config.whatsapp)return ''
 const message=flavor?'Olá, Nativa! Gostaria de saber se o suco de '+flavor+' está disponível. Quais são os volumes e preços?':'Olá, Nativa! Gostaria de saber mais sobre os sabores e como fazer um pedido.'
 return '<a class="wa" target="_blank" rel="noopener noreferrer" href="https://wa.me/'+config.whatsapp+'?text='+encodeURIComponent(message)+'"><svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 21l1.4-5A9.5 9.5 0 1 1 8 19.8Z"/><path fill="currentColor" stroke="none" d="M8 6.8q-2 1.6-.5 4.5t5 4.7q3.9 1.7 4.8-1.3l.1-.9-3-1.5-1.4 1.5q-2.4-1.2-3.2-3.2l1.1-1.3-1.2-2.8z"/></svg>Chamar no WhatsApp</a>'
}
function show(i){
 if(!items.length)return
 index=(i+items.length)%items.length
 const p=items[index],art=$('#art'),old=art.lastElementChild
 if(old){old.classList.add('old');setTimeout(()=>old.remove(),670)}
 art.insertAdjacentHTML('beforeend',photo(p))
 document.body.style.setProperty('--accent',p.color)
 history.replaceState(null,'','#'+p.id)
 $('#counter').textContent=String(index+1).padStart(2,'0')+' / '+items.length
 $('progress').max=items.length;$('progress').value=index+1
 const ready=p.active&&config.whatsapp&&(config.delivery||config.pickup)
 $('article').innerHTML='<div><small>'+esc(p.category)+'　 /　 Nativa</small><h1>'+esc(p.name)+'</h1><p>'+esc(p.description)+'</p>'+(p.active?'<details><summary>Ingredientes</summary>'+esc(p.ingredients)+'</details><select aria-label="Volume" id="volume">'+p.options.map((x,j)=>'<option value="'+j+'">'+esc(x.volume)+' · '+money(x.price)+'</option>').join('')+'</select>':'')+'<div class="row"><button class="primary" id="choose">'+(ready?'Adicionar à sacola　＋':'Explorar sabores　↗')+'</button><button class="round" aria-label="Compartilhar" id="share"><svg width="21" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 15V2M6 8l6-6 6 6M4 12v9h16v-9"/></svg></button></div>'+contact(p.name)+(!ready?'<div style="margin-top:12px;font-size:13px">' + (config.whatsapp?'Consulte a disponibilidade':'Pedidos indisponíveis')+(!p.active?' · Imagem ilustrativa':'')+'</div>':'')+'</div>'
 $('#choose').onclick=ready?()=>{
  const o=p.options[$('#volume').value],line=cart.find(x=>x.id===p.id&&x.volume===o.volume)
  if(line)line.qty=Math.min(99,line.qty+1);else cart.push({...o,id:p.id,qty:1})
  save();bag.animate([{scale:1.2},{scale:1}],350);basket()
 }:catalog
 $('#share').onclick=async()=>{try{if(navigator.share)await navigator.share({title:'Nativa · '+p.name,url:location.href});else{await navigator.clipboard.writeText(location.href);alert('Link copiado')}}catch(e){if(e.name!=='AbortError')prompt('Copiar link',location.href)}}
}
function catalog(){
 modal('Nossos sabores','<input id="search" type="search" placeholder="Buscar sabor" aria-label="Buscar sabor"><select aria-label="Categoria" id="category"><option value="">Todas as categorias</option>'+[...new Set(items.map(x=>x.category))].map(c=>'<option>'+esc(c)+'</option>').join('')+'</select><div id="list"></div>')
 const norm=x=>x.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
 function filter(){
  $('#list').innerHTML=items.map((x,i)=>(!$('#category').value||x.category===$('#category').value)&&norm(x.name).includes(norm($('#search').value))?'<button data-i="'+i+'">'+photo(x)+esc(x.name)+(x.active?'':' · Prévia')+'</button>':'').join('')||'Nenhum sabor encontrado.'
  document.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{dialog.close();show(+b.dataset.i);scrollTo(0,0)})
 }
 $('#search').oninput=$('#category').onchange=filter;filter()
}
function basket(){
 if(!cart.length){modal('Sua sacola','<p>Escolha um sabor para começar.</p>'+contact()+'<button id="browse">Ver sabores</button>');$('#browse').onclick=catalog;return}
 const subtotal=cart.reduce((a,x)=>a+x.qty*x.price,0)
 modal('Sua sacola',cart.map((x,i)=>'<hr><strong>'+esc(items.find(p=>p.id===x.id)?.name||'Indisponível')+' · '+esc(x.volume)+'</strong><div class="row"><button data-minus="'+i+'">−</button>'+x.qty+'<button data-plus="'+i+'">+</button>'+money(x.qty*x.price)+'<button data-del="'+i+'">Remover</button></div>').join('')+'<hr><form id="checkout"><label>Nome<input name="name" required maxlength="80"></label><label>Telefone<input name="phone" required type="tel"></label><label>Modalidade<select name="mode">'+(config.pickup?'<option>Retirada</option>':'')+(config.delivery?'<option>Entrega</option>':'')+'</select></label><label id="address">Endereço<input name="address"></label><label>Observações<textarea name="notes" maxlength="300"></textarea></label><p id="total"></p><p>Usamos seus dados para atender o pedido. A loja confirma pelo WhatsApp.</p><button>Registrar e abrir WhatsApp</button></form>'+contact())
 const f=$('#checkout')
 for(const [k,v] of Object.entries(draft))f.elements[k].value=v
 let total
 function calc(){
  const d=f.elements.mode.value==='Entrega',fee=d?config.fee:0
  $('#address').hidden=!d;f.elements.address.required=d
  total=subtotal+fee
  $('#total').textContent='Subtotal '+money(subtotal)+' · Taxa '+money(fee)+' · Total '+money(total)+(subtotal<config.minimum?' · Mínimo '+money(config.minimum):'')
  f.querySelector('button').disabled=subtotal<config.minimum||!f.elements.mode.value
 }
 f.oninput=()=>{draft=data(f);calc()};calc()
 dialog.querySelectorAll('[data-minus],[data-plus],[data-del]').forEach(b=>b.onclick=()=>{
  const [key,i]=Object.entries(b.dataset)[0],x=cart[i]
  x.qty=key==='del'?0:Math.min(99,x.qty+(key==='minus'?-1:1));cart=cart.filter(x=>x.qty);save();basket()
 })
 f.onsubmit=async e=>{
  e.preventDefault();f.querySelector('button').disabled=true
  try{
   const r=await api('order',{...data(f),items:cart,total})
   cart=[];draft={};save()
   modal('Pedido nº '+r.id,'<p>Recebido e aguardando confirmação. Envie a mensagem para a loja.</p><a rel="noreferrer" href="'+esc(r.url)+'">Abrir WhatsApp</a>')
   location.assign(r.url)
  }finally{calc()}
 }
}
bag.onclick=basket;$('#menu').onclick=catalog;$('#next').onclick=()=>show(index+1);$('#prev').onclick=()=>show(index-1)
let start,last=0
stage.ontouchstart=e=>start=e.touches[0]
stage.ontouchend=e=>{if(!start)return;const t=e.changedTouches[0],x=start.clientX-t.clientX;if(Math.abs(x)>45&&Math.abs(x)>Math.abs(start.clientY-t.clientY))show(index+Math.sign(x))}
stage.onwheel=e=>{if(Math.abs(e.deltaY)>28&&!e.ctrlKey&&Date.now()-last>750&&innerWidth>780&&e.target.closest('#art')){last=Date.now();show(index+Math.sign(e.deltaY))}}
stage.onpointermove=e=>{if(e.pointerType==='mouse'&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&$('#art .photo'))$('#art').lastElementChild.style.translate=(e.clientX/innerWidth-.5)*12+'px '+(e.clientY/innerHeight-.5)*10+'px'}
document.onkeydown=e=>{if(!dialog.open&&e.target.tagName!=='SELECT'&&['ArrowLeft','ArrowRight'].includes(e.key))show(index+(e.key==='ArrowLeft'?-1:1))}
api('shop').then(s=>{
 items=s.products.sort((a,b)=>a.rank-b.rank);config=s.settings
 if(!items.length)$('article').textContent='Coleção em atualização'
 show(Math.max(0,items.findIndex(p=>'#'+p.id===location.hash)))
 cart=cart.filter(x=>items.some(p=>p.active&&p.id===x.id&&p.options.some(o=>o.volume===x.volume&&o.price===x.price)));save()
 $('footer').innerHTML=[config.message,config.address,config.hours].filter(Boolean).map(esc).join(' · ')+contact()+(config.instagram?' <a href="https://instagram.com/'+config.instagram+'">Instagram</a>':'')+'<span>Nativa Sucos Naturais · G Tech Innovation &amp; Solutions</span>'
 api('visit').catch(()=>{})
}).catch(e=>$('article').textContent=e.message)
