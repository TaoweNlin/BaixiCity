// Paint and raised wayfinding tiles are compiled in the metric street frame.
import verge from '../verges.json' with {type:'json'}
import {drawing,frame,paved} from '../plan.js'
import {curbGrade} from '../periphery.js'
import {Build} from '../../library/kit.js'
import {Skin} from '../shell.js'
const arrows=[[-.166,-1.982],[.166,-1.982],[.166,.337],[.691,.14],[0,2.317],[-.691,.14],[-.166,.337]]
const rect=(a,b,w,h)=>[[a-w*.5,b-h*.5],[a+w*.5,b-h*.5],[a+w*.5,b+h*.5],[a-w*.5,b+h*.5]]
export function lines(t){
 const cells=new Map(),ways=new Map()
 const add=(x,z)=>{
    const ix=Math.floor(x/188),j=Math.floor(z/188),id=ix+j*1024
    if(!cells.has(id))cells.set(id,{x:ix*188+94,z:j*188+94,arrows:new Skin(),guide:new Skin(),stops:new Skin(),metal:new Skin()})
    return cells.get(id)
 }
 for(const [idx,s,dir,style]of verge.arrows){
   const line=drawing.ways[idx]
   if(!ways.has(idx))ways.set(idx,frame(line.points))
   const f=ways.get(idx),w=paved(line)
   const p=f.at(s),cell=add(p.x,p.z)
   const poly=(shape,shift=0,tag='arrows',h=-.032)=>{
      const points=shape.map(([x,z])=>{
        const a=f.at(s+dir*z,dir*(shift-x))
        return [a.x,a.z]
      })
      cell[tag].lid(points,(x,z)=>curbGrade(x,z)+h)
   }
   if(style===0){
      poly(rect(0,0,w*.441,.296),w*.254,'stops')
      poly(rect(0,-.47,w*.448,.065),w*.252,'stops')
      poly(rect(0,.118,.402,.874),w*.5-.375,'metal',-.027)
      for(const k of [-1,0,1])poly(rect(0,.118+.202*k,.384,.051),w*.5-.375,'stops',-.013)
   }else{
      const two=style===2&&w>=11.871
      if(two){
        poly(arrows,w*.134)
        poly(arrows,w*.366)
        const turn=[[-.031,-.671],[.344,-.292],[.522,-.291],[.536,-.641],[1.146,-.14],[.538,.456],[.537,.061],[.256,.078],[-.051,-.188]]
        poly(turn,w*.134,'arrows',-.027)
      }else if(w>6.984)poly(arrows,w*.25)
   }
 }
 for(const [x,z,X,Z]of verge.guides){
   const len=Math.hypot(X-x,Z-z)
   if(len<.02)continue
   const a=(Z-z)*.161/len,b=(x-X)*.161/len
   const q=add(x,z)
   q.guide.lid([[x-a,z-b],[x+a,z+b],[X+a,Z+b],[X-a,Z-b]],(x,z)=>curbGrade(x,z)+.016)
 }
 for(const [k,q]of cells){
   const b=new Build()
   q.arrows.put(b,0xf2f6f9,'paint')
   q.guide.put(b,0xd6ab5c,'tactile')
   q.stops.put(b,0xe3eff5,'paint')
   q.metal.put(b,0x324050,'grate')
   const m=b.finish({name:'白汐 · 行驶方向 '+k,shadows:false})
   m.root.traverse(o=>{if(o.isMesh)o.receiveShadow=true})
   t.fixed(q.x,q.z,155,m,381)
 }
}
