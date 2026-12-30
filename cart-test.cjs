// Lightweight DOM doubles for the storefront event handlers.
const noop=()=>{}, nodes={}, fields={qty:'1',mix:'',volume:'0'}
const selectNode=key=>nodes[key]||(nodes[key]={
 querySelector:selectNode,querySelectorAll:()=>[],insertAdjacentHTML:noop,
 style:{setProperty:noop},showModal:noop,elements:{mix:{}}
})
const document={querySelector:selectNode,addEventListener:noop,body:selectNode('body')}
const window={addEventListener:noop},localStorage={},sessionStorage={seen:true}
const history={replaceState:noop},location={hash:''}
const fetch=async()=>({ok:true,json:async()=>({products:menu,settings:{whatsapp:'test',delivery:true}})})
function FormData(){return Object.entries(fields)}
function alert(s){throw Error(s)}
Object.hasOwn=undefined
Array.prototype.at=undefined
function checkCart(){
 const f=selectNode('#selection')
 selectNode('#choose').onclick()
 f.onsubmit({preventDefault:noop})
 selectNode('#mix').onclick()
 fields.mix='n6';fields.qty='2'
 f.onchange()
 if(!selectNode('#estimate').textContent.includes('30,00'))throw Error(selectNode('#estimate').textContent)
 f.onsubmit({preventDefault:noop})
 const cart=JSON.parse(localStorage.nativa),view=selectNode('dialog').innerHTML
 return cart.length===2&&cart[0].qty===1&&cart[1].qty===2&&view.includes('Taperebá + Cupuaçu')&&view.includes('45,00')&&view.includes('Frete grátis')
}
