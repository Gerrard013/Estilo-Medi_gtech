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
 if(!dialog.open)dialog.showModal();dialog.scrollTop=0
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
 const option=p.options[0]
 $('article').innerHTML=`<div><small>${esc(p.category)}　 /　 Nativa</small>
 <h1 class="${p.name.length>11?'long':''}">${esc(p.name)}</h1>
 <p>${esc(p.description)}</p>
 ${p.ingredients?'<details><summary>Ingredientes</summary>'+esc(p.ingredients)+'</details>':''}
 <div class="offer"><strong>${money(option.price)}</strong> / ${esc(option.volume.toLowerCase())}</div>
 <button class="terms">Frete grátis a partir de 3 · Ver atacado ↗</button>
 <div class="row"><button class="primary" id="choose">${ready?'Adicionar à sacola　＋':'Explorar sabores　↗'}</button><button class="round" aria-label="Compartilhar" id="share"><svg width="21" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 15V2M6 8l6-6 6 6M4 12v9h16v-9"/></svg></button></div>
 <div class="actions">${ready?'<button id="mix">Misturar sabores</button>':''}${contact(p.name)}</div>
 <div class="caption">Imagem ilustrativa${ready?'':' · Consulte a disponibilidade'}</div></div>`
 $('.terms').onclick=()=>modal('Entrega e atacado',terms)
 $('#choose').onclick=ready?()=>customize(p,false):catalog
 if($('#mix'))$('#mix').onclick=()=>customize(p,true)
 $('#share').onclick=async()=>{try{if(navigator.share)await navigator.share({title:'Nativa · '+p.name,url:location.href});else{await navigator.clipboard.writeText(location.href);alert('Link copiado')}}catch(e){if(e.name!=='AbortError')prompt('Copiar link',location.href)}}
}
function catalog(){
 modal('Nossos sabores','<input id="search" type="search" placeholder="Buscar sabor" aria-label="Buscar sabor"><select aria-label="Categoria" id="category"><option value="">Todas as categorias</option>'+[...new Set(items.map(x=>x.category))].map(c=>'<option>'+esc(c)+'</option>').join('')+'</select><div id="list"></div>')
 const norm=x=>x.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
 function filter(){
  $('#list').innerHTML=items.map((x,i)=>(!$('#category').value||x.category===$('#category').value)&&norm(x.name).includes(norm($('#search').value))?'<button data-i="'+i+'">'+photo(x)+esc(x.name)+(x.active?' · '+money(x.options[0].price):' · Prévia')+'</button>':'').join('')||'Nenhum sabor encontrado.'
  document.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{dialog.close();show(+b.dataset.i);scrollTo(0,0)})
 }
 $('#search').oninput=$('#category').onchange=filter;filter()
}
const terms='<div class="notice">A partir de 3 unidades, o frete é grátis em todas as regiões atendidas.</div><p>Para 1 ou 2 unidades</p><p>Belém e Ananindeua · R$ 15<br>Marituba e Icoaraci · R$ 20</p><h3>Atacado para revenda</h3><p>15 a 19 unidades · R$ 12 cada<br>20 ou mais · R$ 11 cada</p><p>Os sabores podem variar. Misturas de dois sabores na mesma garrafa têm preço sob consulta.</p>'
function customize(p,mixed){
 const partners=items.filter(x=>x.id!==p.id&&x.active)
 const suggested={n3:'n5',n5:'n3',n2:'n12',n12:'n2'}
 modal(mixed?'Misture dois sabores':esc(p.name),`
 <div class="summary">${photo(p)}<div><strong>${esc(p.name)}</strong><br>${mixed?'Uma garrafa com dois sabores':esc(p.category)}</div></div>
 <form id="selection">
 <label>${mixed?'Segundo sabor':'Combinação'}<select name="mix">${mixed?'<option value="" disabled selected>Escolha outro sabor</option>':'<option value="">Só '+esc(p.name)+'</option>'}${partners.map(x=>'<option value="'+x.id+'" '+(mixed&&suggested[p.id]===x.id?'selected':'')+'>'+esc(x.name)+'</option>').join('')}</select></label>
 <label>Opção<select name="volume">${p.options.map((o,i)=>'<option value="'+i+'">'+esc(o.volume)+'</option>').join('')}</select></label>
 <label>Quantidade<input required type="number" name="qty" value="1" min="1" max="99" inputmode="numeric"></label>
 <div id="estimate" class="notice" aria-live="polite"></div>
 <button class="wide">Adicionar à sacola</button></form>`)
 const f=$('#selection')
 f.elements.mix.required=mixed
 function selection(){
  const d=data(f)
  return {...p.options[+d.volume],id:p.id,qty:+d.qty,mix:d.mix||''}
 }
 function preview(){
  const x=selection()
  if(mixed&&!x.mix){$('#estimate').textContent='Escolha o segundo sabor.';return}
  try{
   const q=quote(items,[...cart,x],true,'')
   $('#estimate').textContent=q.pending?'Mistura sob consulta. A Nativa confirma o valor pelo WhatsApp antes do pedido.':'Nesta seleção · '+money(q.items.at(-1).price*x.qty)+(q.tier?' com preço de atacado':'')
  }catch(e){$('#estimate').textContent=e.message}
 }
 f.oninput=preview;preview()
 f.onsubmit=e=>{
  e.preventDefault()
  const x=selection(),line=cart.find(y=>y.id===x.id&&y.volume===x.volume&&(y.mix||'')===x.mix)
  if(line&&line.qty+x.qty>99)return alert('Limite de 99 por combinação.')
  try{quote(items,[...cart,x],true,'')}catch(error){return alert(error.message)}
  if(line)line.qty+=x.qty;else cart.push(x)
  save();bag.animate([{scale:1.2},{scale:1}],350);basket()
 }
}
function incentive(q){
 return q.pending&&q.count>=3?'Frete grátis · Mistura sob consulta':q.tier?'Atacado aplicado · '+money(q.tier)+' por unidade':q.count>=3?'Frete grátis nas regiões atendidas':'Falta'+(q.count===1?'m 2 unidades':' 1 unidade')+' para o frete grátis'
}
function basket(){
 if(!cart.length){modal('Sua sacola','<p>Escolha um sabor para começar.</p>'+contact()+'<button id="browse">Ver sabores</button>');$('#browse').onclick=catalog;return}
 const q=quote(items,cart,true,'')
 modal('Sua sacola',`<div class="notice">${incentive(q)}</div>`+q.items.map((x,i)=>`
 <div class="line"><strong>${esc(x.name)}</strong> · ${esc(x.volume)}
 <div class="row"><button aria-label="Diminuir" data-minus="${i}">−</button>
 <input class="amount" aria-label="Quantidade de ${esc(x.name)}" type="number" inputmode="numeric" min="1" max="99" value="${x.qty}" data-qty="${i}">
 <button aria-label="Aumentar" data-plus="${i}">+</button>
 <b>${x.price?money(x.price*x.qty):'A consultar'}</b></div>
 <button class="plain" data-del="${i}">Remover</button></div>`).join('')+`
 <p>${q.count} un. · ${q.pending?'Mistura sob consulta':'Subtotal '+money(q.subtotal)}</p>
 <button id="more" class="plain">＋ Escolher mais sabores</button>
 <button id="proceed" class="wide">Informar endereço →</button>
 <details><summary>Entrega e preço de atacado</summary>${terms}</details>`)
 $('#more').onclick=catalog;$('#proceed').onclick=checkoutForm
 function change(i,qty){
  if(!Number.isInteger(qty)||qty<0||qty>99)return basket()
  cart[i].qty=qty;cart=cart.filter(x=>x.qty);save();basket()
 }
 dialog.querySelectorAll('[data-qty]').forEach(b=>b.onchange=()=>change(b.dataset.qty,+b.value||1))
 dialog.querySelectorAll('[data-minus],[data-plus],[data-del]').forEach(b=>b.onclick=()=>{
  const [key,i]=Object.entries(b.dataset)[0]
  change(i,key==='del'?0:cart[i].qty+(key==='minus'?-1:1))
 })
}
function checkoutForm(){
 modal('Seus dados',`<button id="back" class="plain">← Voltar à sacola</button>
 <form id="checkout" autocomplete="on">
 <label>Nome<input required name="name" autocomplete="name" maxlength="80"></label>
 <label>WhatsApp com DDD<input required type="tel" autocomplete="tel" name="phone" maxlength="20"></label>
 <label>Como receber<select name="mode">${config.delivery?'<option>Entrega</option>':''}${config.pickup?'<option>Retirada</option>':''}</select></label>
 <fieldset id="address">
 <label>Região de entrega<select name="zone" required><option value="">Escolha a região</option>${Object.entries(zones).map(([z,fee])=>'<option value="'+z+'">'+z+' · '+(cart.reduce((n,x)=>n+x.qty,0)>=3?'Grátis':money(fee))+'</option>').join('')}</select></label>
 <label>Rua ou avenida<input required name="street" autocomplete="address-line1" maxlength="110"></label>
 <div class="pair"><label>Número<input required name="number" maxlength="16" placeholder="Nº ou s/n"></label><label>Bairro<input required name="district" autocomplete="address-level3" maxlength="70"></label></div>
 <label>Complemento ou referência (opcional)<input name="extra" autocomplete="address-line2" maxlength="100"></label>
 </fieldset>
 <label>Observações (opcional)<textarea name="notes" rows="2" maxlength="300"></textarea></label>
 <div id="total" class="notice" aria-live="polite"></div>
 <p>Confira os dados antes de continuar. A Nativa confirma pelo WhatsApp.</p>
 <button class="wide" id="sendOrder"></button></form>`)
 const f=$('#checkout'),btn=$('#sendOrder')
 for(const [key,v] of Object.entries(draft))if(f.elements[key])f.elements[key].value=v
 $('#back').onclick=basket
 function calc(){
  const delivery=f.elements.mode.value==='Entrega'
  $('#address').hidden=$('#address').disabled=!delivery
  const q=quote(items,cart,delivery,f.elements.zone.value)
  const fee=q.fee===null?'Selecione a região':q.fee?money(q.fee):'Grátis'
  const below=!q.pending&&q.subtotal<config.minimum
  $('#total').innerHTML=(q.tier&&!q.pending?'Atacado · '+money(q.tier)+' cada<br>':'')+(q.pending?'Mistura sob consulta':'Subtotal · '+money(q.subtotal))+(delivery?'<br>Frete · '+fee:'')+(q.total!==null?'<br><strong>Total · '+money(q.total)+'</strong>':'')+(below?'<br>Mínimo '+money(config.minimum):'')
  btn.textContent=q.pending?'Pedir orçamento no WhatsApp':'Registrar e abrir WhatsApp'
  btn.disabled=below||!f.elements.mode.value
  return q
 }
 f.oninput=()=>{draft={...draft,...data(f)};calc()};calc()
 f.onsubmit=async e=>{
  e.preventDefault()
  const q=calc(),d=data(f)
  if(btn.disabled||!f.reportValidity())return
  if(!/^\d{10,13}$/.test(d.phone.replace(/\D/g,'')))return alert('Confira o telefone com DDD.')
  if(q.pending){
   const msg=['Olá, Nativa! Quero um orçamento para',...q.items.map(x=>x.qty+' × '+x.name+' · '+x.volume),d.mode,d.zone,d.district,d.street,d.number,d.extra,d.notes,d.name,d.phone].filter(Boolean).join('\n')
   location.assign('https://wa.me/'+config.whatsapp+'?text='+encodeURIComponent(msg));return
  }
  btn.disabled=true
  try{
   const r=await api('order',{...d,items:cart,total:q.total})
   cart=[];draft={};save()
   modal('Pedido nº '+r.id,'<p>Recebido e aguardando confirmação. Envie a mensagem para a loja.</p><a rel="noreferrer" href="'+esc(r.url)+'">Abrir WhatsApp</a>')
   location.assign(r.url)
  }finally{btn.disabled=false}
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
 cart=cart.filter(x=>(!x.mix||items.some(p=>p.id===x.mix&&p.active))&&items.some(p=>p.active&&p.id===x.id&&p.options.some(o=>o.volume===x.volume&&o.price===x.price)));save()
 $('footer').innerHTML=[config.message,config.address,config.hours].filter(Boolean).map(esc).join(' · ')+contact()+(config.instagram?' <a href="https://instagram.com/'+config.instagram+'">Instagram</a>':'')+'<span>Nativa Sucos Naturais · G Tech Innovation &amp; Solutions</span>'
 api('visit').catch(()=>{})
}).catch(e=>$('article').textContent=e.message)
