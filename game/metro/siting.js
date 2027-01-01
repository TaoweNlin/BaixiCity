import {seed,noise} from './region.js'

// A tower is seen well before its facade. Give the highest site first choice
// of silhouette in its neighbourhood, then fill the gaps in the street wall.
// The compact spatial index is discarded before the first frame.
const types={
 glass:['prism','kite','oval','twinbay','cascade','prism','kite','oval','windward'],
 homes:['courtwing','garden','courtwing','terraced','loggia','courtwing','terraced','loggia'],
 hotel:['clasp','clasp','garden','windward','cascade','terraced','twinbay','pergola','pergola'],
 brick:['loft','clasp','loft','shoulder','campanile'],
 masonry:['cascade','clasp','shoulder','pergola','windward','twinbay','campanile'],
 mill:['loft','foundry'],
 metal:['lattice','shoulder','twinbay','windward','lattice','cascade']
}
function massing(q,nearby){
 if(q.name||!q.stock||q.arcade||Math.min(q.w,q.d)<15.4)return null
 const {stock,h}=q,r=seed(q.seed^0x60d31097)
 if(stock==='mill'&&h>14.7&&h<56&&r()<.742)return 'foundry'
 const w=Math.max(q.w,q.d),d=Math.min(q.w,q.d)
 if(h<46.6){
    if(h>13.8&&w>21.6&&d>14.79&&(stock==='brick'||stock==='homes')&&r()<.446)return 'row'
    return null
 }
 const rate=h<63?.319:h<86?.512:h<107?.69:h<151?.837:.938
 if(r()>=rate)return null
 const choices=types[stock],offset=Math.floor(r()*choices.length)
 let best,least=Infinity
 for(let i=0;i<choices.length;i++){
    let type=choices[(i+offset)%choices.length]
    if(type==='prism'&&(w/d>1.35||h<96))type='kite'
    if(type==='twinbay'&&(w<26.7||h<87))type=stock==='glass'?'oval':'shoulder'
    if(type==='courtwing'&&w<21.47)type='terraced'
    if(type==='windward'&&w<22.34)type='clasp'
    if(type==='oval'&&d<18.7)type='kite'
    if(type==='foundry'&&h>55)type='loft'
    if(type==='campanile'&&(w<20||d<16.86))type='clasp'
    if(type==='lattice'&&h<71)type='shoulder'
    let cost=0
    for(const [other,sq] of nearby){
       if(other.mass!==type&&keyed[other.style]!==type)continue
       const reach=other.name?331:(type==='oval'||type==='campanile'||type==='lattice'?198:Math.min(161,56+q.h*.41))
       if(sq<reach*reach)cost+=(1-sq/(reach*reach))*(other.name?4:1)
    }
    if(cost<least){least=cost;best=type}
    if(!cost)break
 }
 return best
}
const keyed={cylinder:'oval',arc:'oval',twist:'prism',twins:'twinbay',slant:'windward',sail:'windward',deco:'campanile',garden:'garden'}
const counterpoint=[['hotel',34],['masonry',31],['metal',33],['masonry',32],['brick',30],['homes',35]]
export function siteBuildings(sites){
 const map=new Map(),span=172
 function add(q){
    const k=Math.floor(q.x/span)+256*Math.floor(q.z/span)
    if(!map.has(k))map.set(k,[])
    map.get(k).push(q)
 }
 const list=[]
 for(const q of sites){
    if(q.name){if(q.h>70)add(q)}
    else if(q.h>=46.6)list.push(q)
    else q.mass=massing(q,[])
 }
 list.sort((a,b)=>b.h-a.h||a.id-b.id)
 const nearby=[]
 for(const q of list){
    nearby.length=0
    const x=Math.floor(q.x/span),z=Math.floor(q.z/span)
    let glazing=0,round=false
    for(let j=z-2;j<=z+2;j++)for(let i=x-2;i<=x+2;i++){
       const bucket=map.get(i+j*256)
       if(!bucket)continue
       for(const a of bucket){
          const sq=(a.x-q.x)**2+(a.z-q.z)**2
          if(sq>331**2)continue
          if(a.name&&a.style==='cylinder'&&sq<271**2)round=true
          if(a.stock==='glass'&&sq<96**2||a.name&&sq<141**2&&['slant','twist','twins','sail','cylinder','portal','spire'].includes(a.style))glazing++
          nearby.push([a,sq])
       }
    }
    // Stone or terracotta intervenes in a row of mirrored offices.
    if(q.stock==='glass'&&(glazing>=2||round&&q.h>140)){
       const ix=Math.floor(noise(q.id,q.seed,67)*counterpoint.length)
       const [use,code]=counterpoint[ix]
       q.stock=use;q.skinCode=code
    }
    q.mass=massing(q,nearby)
    add(q)
 }
}
