// Public realm catalogue shared with the original street. All occupied
// volumes and action points are recorded once, outside the detail switch.
import {PI,Build,disposeBuilt} from '../../library/kit.js'
import {staged} from '../../pipeline/approach.js'
import {treeGrill,planter,hydrant} from '../../library/detail.js'
import {arbor,scatter} from '../../library/arbor.js'
import {bin,streetlight,bench,vending,bollard} from '../../library/street.js'
import {garland,patioTable} from '../../library/veranda.js'
import {market} from '../../library/market/index.js'
import {buildStreetside} from '../../actors/streetside/index.js'
import {billboard} from './fixtures.js'
import {newReleases} from './editions.js'
import {buckets,bikePost} from '../../../assets/street/sidewalk.js'
import {label} from './print.js'
const steel=0x283945,gold=0xd59952,warm=0xffd580
function garden(b,{seed,lod,kind,size}){
    treeGrill(b,{lod})
    arbor(b,{seed,kind,size,lod:lod?2:0,pit:false})
    if(!lod)scatter(b,{kind,seed,count:kind==='cherry'?194:78,rx:3.47,rz:1.43,y:.022,off:.216})
}
function luminaire(q,{lod,p,seed}){
 const h=4.931+.276*Math.sin(seed)
 streetlight(q,{flag:false,height:h,color:warm})
 if(!p||lod)return
 const banner=q.at(0,h-1.574,.079,PI*.5)
 for(let j of [-1,1]){
    banner.rod(.465,j*.764,0,.021,1.033,gold,'metal',0,PI/2)
    const t=banner.at(.506,0,.041*j,j>0?0:PI)
    label(t,p,'poster',0,0,0,.832,1.499)
 }
}
const kinds={
  tree:garden,flowers:buckets,
  menu:(b,{p,lod,size})=>billboard(b,p,size,lod),
  books:(b,o)=>market(b,{...o,kind:'books'}),
  citrus:(b,o)=>{
    const from=b.points.length
    market(b,{...o,kind:'citrus'})
    for(const anchor of b.points.slice(from))if(anchor.action==='drink'){
       anchor.name='juice';anchor.vendor='冰橘汽水车'
    }
  },
  leaves:(b,o)=>planter(b,{...o,w:o.size}),
  cycleSign:(b,o)=>bikePost(b,o.lod),
  water:b=>hydrant(b),bin:b=>bin(b),vending:b=>vending(b),post:b=>bollard(b),
  lamp:luminaire,
  seat:(b,o)=>bench(b,{shade:o.seed,interact:o.kind!=='guest'}),
  table:(b,o)=>patioTable(b,{...o,shade:o.kind!=='open',chairs:2}),
  issue:(b,o)=>newReleases(b,o.seed,o.lod),
  public:(b,o)=>buildStreetside(b,o),
  bulbs:(b,{size,seed,lod,height})=>{
     const H=height||4.232
     garland(b,{width:size,seed,start:H,end:H+.24,flags:false,sag:.579,lod})
     for(let s of [-1,1]){
       const pole=b.at(s*size*.5,0,0)
       pole.rod(0,(H+.231)*.5,0,.047,H+.323,steel,'metal')
       pole.rod(0,.272,0,.081,.551,steel,'metal')
       pole.put('ball',0,H+.411,0,.167,.167,.167,gold,'brass')
       pole.solid(0,0,.153,.153,H+.44,0,'lamp')
     }
  }
}
export function streetScenes(town,id,places,profile){
 const groups=new Map()
 for(const [i,[type,x,z,degrees=0,value=null,size,theme]]of places.entries()){
    const cellX=Math.floor(x/36),cellZ=Math.floor(z/36)
    const group=cellX+'_'+cellZ
    if(!groups.has(group))groups.set(group,{x:(cellX+.5)*36,z:(cellZ+.5)*36,items:[]})
    const p=typeof value==='string'&&value.startsWith('@')?profile(value.slice(1)):null
    if((type==='menu'||type==='lamp'&&value)&&!p)throw Error('未登记店铺 '+value)
    if(!kinds[type])throw Error('未登记的街具 '+type)
    const item={type,x,z,yaw:degrees*PI/180,kind:p?null:value,seed:theme||141+i,size,p}
    groups.get(group).items.push(item)
 }
 for(const [group,{x,z,items}]of groups){
    const make=staged(function* (lod){
       const b=Build.buffered()
       let finished=false
       try{
         for(const item of items){
            const q=b.at(item.x,.012,item.z,item.yaw)
            kinds[item.type](q,{...item,lod})
            yield
         }
         const result=yield* b.finishSteps({name:id+' · 街景 / '+group+' / '+lod})
         result.root.afSurvey=true
         finished=true
         return result
       }finally{if(!finished)disposeBuilt(b.root)}
    })
    const owned=town.cells.add({id:'avenue.'+id+'.'+group,x,z,y:3,radius:31.64,
       base:1,reach:214,high:49,mid:123,make})
    town.store(owned)
 }
}
