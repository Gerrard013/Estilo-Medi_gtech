const $=q=>document.querySelector(q),esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),money=n=>(n/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}),logo='<img class="logo" src="/logo.webp" alt="Nativa Sucos Naturais">'
async function api(path,data={}){
 const r=await fetch('/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
 const v=await r.json()
 if(!r.ok)throw Error(v.error||'Tente novamente')
 return v
}
function photo(p){
 const x=p.image.startsWith('/1ee')||p.image.startsWith('/fruta')?51:50
 return '<div class="photo"><img alt="'+esc(p.name)+'" src="'+esc(p.image)+'">'+(p.image.startsWith('/photo/')||p.image==='/logo.webp'?'':'<img alt="" class="seal" style="left:'+x+'%" src="/logo.webp">')+'</div>'
}
const data=f=>Object.fromEntries(new FormData(f))
window.addEventListener('unhandledrejection',e=>alert(e.reason.message))
