'use strict'
const zones={'Belém':1500,'Ananindeua':1500,'Marituba':2000,'Icoaraci':2000}
function quote(products,lines,delivery,zone){
 if(!Array.isArray(lines)||lines.length<1||lines.length>40)throw Error('Confira sua sacola.')
 const count=lines.reduce((n,x)=>n+x.qty,0)
 const tier=count>=20?1100:count>=15?1200:0
 let subtotal=0
 const items=lines.map(({id,volume,price,qty,mix})=>{
  const find=k=>products.find(p=>p.id===k&&p.active&&!p.archived)
  const p=find(id),o=p?.options.find(x=>x.volume===volume),other=mix&&find(mix)
  if(!o?.price||price!==o.price||!Number.isInteger(qty)||qty<1||qty>99||mix&&(!other||mix===id||!other.options.some(v=>v.volume===volume)))throw Error('Confira os sabores, preços e quantidades.')
  const unit=tier||(mix?1500:o.price)
  subtotal+=qty*unit
  return {id,name:p.name+(mix?' + '+other.name:''),volume,qty,price:unit}
 })

 const fee=!delivery||count>=3?0:Object.prototype.hasOwnProperty.call(zones,zone)?zones[zone]:null
 return {items,count,tier,subtotal,fee,total:fee===null?null:subtotal+fee}
}
if(typeof module!=='undefined')module.exports={quote,zones}
