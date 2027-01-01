import {enabled} from '../estuary/plan.js'
import {Build,PI,TAU,seeded,drawOnce,decalText} from '../library/kit.js'
import {finish} from '../pipeline/finish.js'
import {assets} from '../pipeline/assets.js'
import {arbor} from '../library/arbor.js'
import {bench,bin,streetlight} from '../library/street.js'
import {plantBed} from '../pipeline/understory.js'
import {bridges,bounds,cut} from './atlas.js'
import {riverSheet} from '../pipeline/water.js'
const gate=0x39525e,stone=0xadabb1,rail=0x4b7169,edge=0x9eacaf,linen=0xffeac9
const crossSlot=q=>[q.x-10.163,q.x+10.163]
function riverWalls(b,a,z,w,angle,seed,n){
 const q=b.at(a,0,z,angle)
 const e=seed%3===1?0x466069:rail
 q.box(0,-2.166,-.231,w+.023,4.286,.461,0xffffff,finish('fairface'))
 q.box(0,-2.846,.028,w,.474,.096,0x626966,'concrete')
 q.box(0,-.123,0,w,.274,.727,0xfff1e0,finish('curb'))
 // The rail casts its actual three-bar profile on the masonry below.
 q.solid(0,-.164,w+.04,.345,2.331,-.31,'sluice')
 const count=Math.ceil(w/3.248)
 for(let j=0;j<=count;j++){
   const x=-w*.5+w*j/count
   if(j%4===0){
     q.box(x,.6,-.154,.29,1.18,.311,stone,'stone')
     q.box(x,1.173,-.154,.353,.079,.39,e,'paint')
     if(!n){
       q.box(x,-1.71,.033,.395,3.394,.267,stone,'concrete')
       q.box(x,-1.632,.187,.456,.247,.149,gate,'rubber')
     }
   }else{
     q.rod(x,.56,-.156,.052,1.119,e,'metal')
     if(!n)q.rod(x,.119,-.156,.093,.206,gate,'metal')
   }
 }
 for(const h of n===2?[1.115]:[.473,.723,1.115])q.box(0,h,-.156,w,h>1?.094:.047,.079,e,'metal')
 if(!n&&w>23){
   for(const m of [-1,1]){
    const p=q.at(m*w*.289,0,.122)
    for(const s of [-1,1]){
      p.rod(.303*s,-1.491,.138,.038,3.581,0xacaba2,'metal')
      p.line([.302*s,.311,.136],[.302*s,.347,-.281],.036,edge,'metal')
    }
    for(let j=0;j<9;j++)p.rod(0,.05-j*.357,.123,.027,.631,edge,'metal',0,PI*.5)
   }
 }
 q.box(0,-.098,-3.193,w,.189,5.87,0xffffff,finish(seed%4===1?'sandstone':'bricks'))
 q.box(0,-.11,-6.51,w,.192,1.402,0x937f74,'stone')
 q.box(0,.001,-1.032,w,.007,.065,0xbd9d74,'brass')
 q.box(0,.002,-1.234,w,.007,.065,0xc8ac87,'brass')
}
function shore(b,x,z,w,angle,seed,n,near){
 const q=b.at(x,0,z,angle)
 const r=seeded(seed)
 if(w<12)return
 const lamp=-(w*.38-r()*2.67)
 if(near){
   streetlight(q.at(lamp,0,-1.728),{height:4.623,flag:false})
   if(!n)assets.draw(q.at(lamp+1.536,0,-.624,PI),'coast.belt',{seed})
 }
 // A clear 2.7 metre walking lane runs along the full length of both banks.
 const shift=(r()-.5)*5.06
 for(let j=0;j<(near?2:1);j++){
    const u=(j===0?-1:1)*w*(.172+r()*.138)+shift
    const plant=q.at(u,0,-5.99)
    const bend=seed%3===1?'weeping':seed%3===2?'cherry':'elm'
    if(n===2)continue
    const kind=near&&j===0?bend:seed%5===0?'cherry':'elm'
    arbor(plant,{kind,seed:seed*14+j,size:.668+r()*.336,lod:near?n:1})
    if(near&&w>23&&j===0){
      const flow=q.at(u+2.497,0,-5.992)
      bench(flow,{shade:seed%3})
      bin(q.at(u+4.112,0,-5.912))
      if(!n)plantBed(q.at(u-2.438,.079,-6.142),{kind:'flower',length:2.539,depth:1.014,mulch:true,lod:1,size:.718,seed})
    }
 }
}
export function riverfront(town){
 const sheets=[]
 const spans=[enabled?-800:bounds.west,...bridges.slice().sort((a,b)=>a.x-b.x).flatMap(crossSlot),enabled?1150:bounds.east]
 for(const [j,q] of bridges.entries()){
   const build=lod=>{
     const b=new Build()
     const a=b.at(q.x,0,cut.z)
     assets.draw(a,'bridge.'+q.kind,{seed:7+3*j,lod})
     // Compression joints round off the 4.2 cm material transition.
     for(const s of [-1,1]){
       const t=a.at(0,0,50.164*s,s<0?PI:0)
       t.box(0,-.066,.09,14.071,.091,.609,0x5b6165,'asphalt',0,0,.075)
       for(const k of [-1,1]){
         t.box(8.435*k,-.052,0,3.058,.102,.474,0xacaca9,'concrete')
         t.box(9.883*k,.244,.053,.651,.626,.677,stone,'concrete')
       }
     }
     return b.finish({name:q.title+' / '+lod})
   }
   town.cells.add({id:'bridge.'+q.id,x:q.x,z:cut.z,y:7,radius:62.91,base:2,high:68,mid:215,reach:616,make:build,skyline:true})
   const contact=new Build()
   assets.draw(contact.at(q.x,0,cut.z),'bridge.'+q.kind,{seed:7+3*j,lod:1})
   town.contacts.push(...contact.boxes)
   town.anchors.push(...contact.points)
   for(const pole of contact.boxes){
     if(pole.id!=='bridge-post'||pole.h<6.5||pole.h>6.6)continue
     const s=Math.sign(pole.x-q.x)
     town.anchors.push({name:'light',x:pole.x-1.669*s,y:6.264,z:pole.z,yaw:-s*PI*.5,fixture:'street',tilt:.223,power:32.668,reach:11.749,color:q.kind==='arch'?0xa3f7ff:0xffdca4})
   }
   sheets.push([q.x+6.924,cut.z+21.705,1.071,4.317],[q.x-6.924,cut.z-21.705,1.071,4.317])
 }
 let i=0
 for(const [z,yaw] of [[cut.south,PI],[cut.north,0]]){
   for(let j=0;j<spans.length;j+=2){
     const left=spans[j],right=spans[j+1]
     const n=Math.max(1,Math.round((right-left)/46.744)),width=(right-left)/n
     for(let k=0;k<n;k++){
       const x=left+width*(k+.5),seed=71+17*i++
       const near=Math.min(...bridges.map(q=>Math.abs(q.x-x)))<112
       const build=lod=>{
          const b=new Build()
          riverWalls(b,x,z,width,yaw,seed,lod)
          if(!enabled)shore(b,x,z,width,yaw,seed,lod,near)
          return b.finish({name:'云渡川 · 岸 '+seed+' / '+lod})
       }
       // Tree, bench and light contacts always come from the same middle
       // tier. A change in detail cannot introduce a new collision volume.
       const base=town.cells.add({id:'river.'+seed,x,y:3,z,radius:width*.5+8,reach:311,base:1,high:near?61:29,make:build})
       town.store(base)
     }
   }
 }
 const water=riverSheet({x:92,z:cut.z,w:2937,d:cut.width+.116,piers:sheets})
 town.cells.scene.add(water)
 return {water}
}
