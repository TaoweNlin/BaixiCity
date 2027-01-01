import {createPigeons} from '../fleet/research/pigeons/index.js'
import * as T from 'three'
import {createFountain,fountainSpec} from '../shops/research/fountain/index.js'
import {contour} from '../shops/research/fountain/site.js'
import {Build,atPoint,PI,TAU,drawOnce,decalText} from '../library/kit.js'
import {finish} from '../pipeline/finish.js'
const origin={x:519.323,z:64.743,yaw:.112}
const brass=0xc9a37c,slate=0x517575
// Sweep a kerf and stone bands around the actual cross-section, including
// the four straight spans. Keep the local ground plane clear for footsteps.
function bands(name,lo,hi){
 const g=new T.BufferGeometry(),p=[],uv=[],idx=[]
 const steps=112
 for(let k=0;k<=steps;k++){
   for(const off of [lo,hi]){
      const q=contour(k/steps,-off)
      p.push(q.x,0,q.z)
      uv.push(q.x,q.z)
   }
   const a=k*2
   if(k<steps)idx.push(a,a+1,a+2,a+1,a+3,a+2)
 }
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();g.name=name
 return g
}
function piazza(t){
 const b=new Build(),q=b.at(t.x,0,t.z,t.yaw)
 const stone=finish('granite')
 for(const [i,[start,end,c,kind]] of [
   [-.072,.573,0xa2bab7,stone],[.573,.607,brass,'brass'],[.607,1.645,0xd3cabc,stone],
   [1.645,1.719,slate,'ceramic'],[1.719,1.783,brass,'brass'],[1.783,1.952,0x578788,'ceramic'],
   [1.952,2.021,0x263e4a,'metal'],[2.021,2.173,0x94a7a4,stone]
 ].entries()){
   q.put(bands('喷泉广场 / '+i,start,end),0,.004,0,1,1,1,c,kind)
 }
 for(let k=0;k<4;k++){
   for(let i=0;i<23;i++){
     const u=(2*k+i/23)*.125,p=contour(u,-1.131)
     q.box(p.x,.0048,p.z,.012,.002,1.987,0x475b5c,'stone',p.a)
     if(i%2===0){
       const s=contour(u,-1.847)
       q.box(s.x,.0058,s.z,.096,.003,.096,0xe3d4a9,'brass',p.a+PI*.25)
     }
   }
   const n=k%2?6:19
   for(let j=0;j<n;j++){
     const p=contour((2*k+1+j/n)*.125,-1.111)
     q.box(p.x,.0048,p.z,.012,.002,2.033,0x6f7573,'stone',p.a)
   }
 }
 for(const side of [0,PI]){
   const o=q.at(0,0,0,side)
   const plate=drawOnce('orbital / plaza',768,192,(g,w,h)=>{
     g.fillStyle='#234551';g.fillRect(0,0,w,h)
     g.lineWidth=8;g.strokeStyle='#dfb876';g.strokeRect(6,6,w-12,h-12)
     decalText(g,'海 风 广 场',384,76,92,'#ffedc1',676,850,'Microsoft YaHei')
     decalText(g,'O R B I T     •     B A Y    P L A Z A',384,146,31,'#d1e5dc',702,700,'Arial')
   },{unlit:false})
   o.plane(0,.009,7.533,2.442,.611,0xffffff,plate,0,-PI*.5)
 }
 return b.finish({name:'海风广场 · 同心石带'})
}
export function publicSquare(town){
 const {x,z,yaw}=origin
 const make=lod=>{
   const asset=createFountain({lod,seed:71})
   asset.root.position.set(x,0,z);asset.root.rotation.y=yaw
   for(const p of [...asset.colliders,...asset.anchors]){
     const item=atPoint(x,0,z,yaw,p)
     Object.assign(p,item)
     if(p.name==='bench')p.square=true
   }
   return asset
 }
 const source=town.cells.add({id:'site.orbit',x,z,y:3,radius:13.752,reach:363,high:58,mid:164,base:2,make,
   run:(item,dt,clock,viewer,night,distance)=>{if(distance<155)item.update(dt,{clock,night})}})
 town.store(source)
 town.fixed(x,z,14.38,piazza(origin),187)
 town.map.push({shape:'rect',kind:'water',x,z,w:fountainSpec.w,d:fountainSpec.d,yaw})
 const flocks=[]
 for(const [x,z,count,radius,seed] of [[507.861,75.812,11,3.583,11],[519.735,-42.29,8,2.734,102],[578.061,73.603,9,3.113,71]]){
    const birds=createPigeons({count,radius,seed})
    birds.root.position.set(x,.011,z)
    const actor={x:128,y:0,z:0}
    const run=(v,dt,clock,viewer,night)=>{
      actor.x=viewer.x-x;actor.z=viewer.z-z;actor.y=viewer.y||0
      v.update(dt,{clock,night,player:actor})
    }
    town.fixed(x,z,radius+4,birds,62,run)
    flocks.push({x,z,radius,birds})
 }
 return {...origin,flocks,seats:source.anchors.filter(a=>a.name==='bench')}
}
