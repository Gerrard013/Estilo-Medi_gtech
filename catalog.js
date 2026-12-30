const names='Laranja Taperebá Acerola Maracujá Abacaxi Manga Cupuaçu Goiaba Graviola Caju Limão Melancia'.split(' ')
const descriptions=[
'Doçura de laranja madura e um toque cítrico que desperta o paladar.',
'O perfume do taperebá chega primeiro. Depois, a acidez marcante dessa fruta da Amazônia.',
'Vermelho intenso e um azedinho que fica na memória.',
'Aroma tropical e acidez viva, com um final delicado.',
'O equilíbrio entre o doce da polpa e o frescor ácido do abacaxi.',
'Dourada, perfumada e com a doçura da manga madura.',
'Perfume de floresta e o contraste entre a polpa cremosa e a acidez do cupuaçu.',
'Um rosa delicado com o aroma familiar da goiaba madura.',
'Polpa clara, textura aveludada e um leve toque ácido.',
'Um sabor que vai do doce ao adstringente, com o perfume inconfundível do caju.',
'Frescor direto, com a acidez vibrante do limão.',
'Leve e delicada, com a doçura fresca da melancia.']
module.exports=names.map((name,i)=>({id:'n'+i,name,description:descriptions[i],category:[1,6,8].includes(i)?'Amazônicos':[0,10].includes(i)?'Cítricos':'Tropicais',color:'#'+('ffb348 ffca55 ff7867 ffdd62 e0ed76 f7af55 f6dfbd ffa598 c7ec98 ff955c bcef73 ff8181'.split(' ')[i]),image:'/'+['1ee','c7f','2bf'][i>>2]+'-'+i%4+'.webp',rank:i,active:false,options:[],ingredients:''}))

const base=module.exports
const extras=[
 ['Morango','Vermelho vivo, perfume de fruta madura e um toque de acidez.','#ff8596'],
 ['Muruci','Aroma marcante e sabor amazônico em uma polpa dourada.','#ffd257'],
 ['Abacaxi com hortelã','A doçura do abacaxi encontra o frescor das folhas de hortelã.','#caec81'],
 ['Limonada suíça','Cítrica e cremosa, com o frescor do limão.','#d1ec96']
].map(([name,description,color],i)=>({id:'n'+(12+i),name,description,color,image:'/fruta-'+i+'.webp'}))
const premium=[6,5,1,12,0,14,15]
module.exports=[1,5,9,8,6,12,3,7,4,0,11,13,2,14,15].map((i,rank)=>{
 const p=base.concat(extras)[i],special=premium.includes(i)
 return {...p,rank,category:special?'Premium':'Tradicionais',active:true,ingredients:'',options:[{volume:'Unidade',price:special?1500:1400}]}
})
