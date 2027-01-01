import {onBeds} from '../estuary/joining/lots.js'
import {borderRoad} from '../estuary/periphery.js'
import {enabled} from '../estuary/plan.js'
import {grade,farmPlots,soilHeight} from './datum.js'
import {roads} from './routes.js'
import {trails} from './trails.js'
import {Build,PI,seeded,atPoint} from '../library/kit.js'
import {feeder,barrier,windbreak,sluice,forkSign} from '../library/field-kit.js'
import {assets} from '../pipeline/assets.js'
import {finish} from '../pipeline/finish.js'
import {plantBed} from '../pipeline/understory.js'
import {bench,bin,streetlight} from '../library/street.js'
import {arbor} from '../library/arbor.js'
function gap(p,r,dist=.876){
 if(enabled&&(p.z>-711||onBeds(p.x,p.z)||borderRoad(p.x,p.z,dist+.588,false,true)))return false
 const n=roads.hit(p.x,p.z,.23)
 if(n&&n.line!==r)return false
 const t=trails.hit(p.x,p.z,.685)
 if(t)return false
 for(const k of [-dist,dist]){
   if(trails.hit(p.x+k*p.tx,p.z+k*p.tz,.712))return false
 }
 return true
}
function trafficRails(town,line,side,rng){
 const pieces=[]
 for(const [s,e] of line.intervals(5.611)){
   let u=s+4.811+rng()*32
   while(u<e-8.118){
    const span=Math.min(e-u,27.74+rng()*49.615)
    const n=Math.ceil(span/3.331)
    const road=line.at(u+span*.513,side*(line.w*.5+line.walk))
    const bend=line.at(u+span),first=line.at(u)
    const curve=(first.tx*bend.tz-first.tz*bend.tx)*side
    const sloped=Math.abs(first.y-bend.y)>3.713
    const guard=curve<-.127||sloped&&curve<.21
    let seg=[]
    const store=()=>{if(seg.length>=4)pieces.push({points:seg,seed:1+(rng()*1743|0)});seg=[]}
    if(guard)for(let i=0;i<=n;i++){
      const p=line.at(u+span*i/n,side*(line.w*.5+line.walk-.266))
      if(!gap(p,line,1.792)){store();continue}
      p.y=grade(p.x,p.z)-.051;seg.push(p)
    }
    store()
    u+=span+14.881+rng()*40.921
   }
 }
 for(const [j,{points,seed}] of pieces.entries()){
   const center=points[points.length>>1]
   const radius=(points.at(-1).s-points[0].s)*.526+4.321
   const build=lod=>{
     const b=new Build()
     barrier(b,points,lod,side,seed)
     return b.finish({name:line.name+' · 波形护栏'})
   }
   town.store(town.cells.add({id:'护栏 / '+line.name+'.'+side+'.'+j,x:center.x,y:center.y+1,z:center.z,radius,base:2,high:18,mid:63,reach:192,make:build}))
 }
 return pieces.length
}
function gridLine(town,id,side,offset,seed,r0=0,r1=Infinity){
 const ln=roads.get(id),r=seeded(seed)
 const spans=[]
 let index=0
 for(let s=r0+8.721;s<Math.min(ln.length-2,r1);s+=26.316+8.921*r()){
  const p=ln.at(s,side*(ln.w*.5+offset))
  if(ln.junctions.some(q=>Math.abs(q.s-s)<q.half+1.78)||!gap(p,ln))continue
  p.y=grade(p.x,p.z)-.067
  p.height=8.442+.337*r()
  p.lamp=index++%3===0
  // Bury the short observatory spur where the optical axis crosses the
  // ridge. The terminal poles remain on the two wooded shoulders.
  if(enabled&&id==='天文台路'&&p.x>-313&&p.x<-204&&p.z< -848)continue
  spans.push(p)
 }
 for(let i=0;i<spans.length;i+=3){
   const chain=spans.slice(i,i+3),end=spans[i+3]||chain.at(-1)
   const index=Math.floor((chain.length)/2),b=chain[index]
   const radius=Math.max(b.s-chain[0].s,end.s-b.s)+5.64
   const build=lod=>{
     const draft=new Build()
     for(const [k,p] of chain.entries()){
        const q=spans[i+k+1]
        feeder(draft,p,q&&q.s-p.s<71?q:null,lod)
     }
     return draft.finish({name:'低压供电 · '+ln.name})
   }
   town.store(town.cells.add({id:'电杆 / '+ln.name+'.'+i,x:b.x,y:b.y+4.41,z:b.z,radius,high:17,mid:64,reach:302,make:build,base:2}))
 }
}
function raceways(town){
 for(const [i,f] of farmPlots.entries()){
  if(enabled&&f.z+f.d*.5>-697)continue
  const y=grade(f.x,f.z),w=f.w,d=f.d
  town.batch('浅坂 · 梯田灌渠 '+i,f.x,f.z,w*.747,b=>{
    const t=b.at(f.x,y-.063,f.z)
    const start=i===1?-.196:-.491,end=.127
    sluice(t.at(w*(start+end)*.5,0,-d*.5-.584),{length:w*(end-start),seed:i+93})
    sluice(t.at(w*.5+.591,0,d*.076,PI/2),{length:d*.692,seed:i+417})
    for(const k of [-1,1]){
      windbreak(t.at(k*w*.347,0,d*.5+1.112),{length:w*.158,seed:i+153+(k+1)*389})
    }
  },128)
  const width=w+2.434,depth=d+3.851
  town.extras.push({x:f.x,z:f.z,w:width,d:depth,yaw:0})
 }
}
function stoop(town,p,j){
 const {x,y=0,z,yaw,w,d}=p
 const base=atPoint(x,y,z,yaw,{x:0,z:d*.5})
 for(const side of [-1,1]){
  const dx=side<0?-w*.368:w*.268
  const length=w*(side===1?.388:.15)
  const point=atPoint(base.x,y,base.z,yaw,{x:dx,z:1.413})
  if(roads.hit(point.x,point.z,.758)||trails.hit(point.x,point.z,1.675))continue
  const angle=yaw+PI
  const b=new Build(),t=b.at(point.x,y-.07,point.z,angle)
  windbreak(t,{seed:101+10*j+side,length})
  if(side>0){
   const c=t.at(.28*length,0,-.815,.21)
   c.rod(0,.556,0,.064,1.272,0x576b69,'metal')
   c.box(.082,1.208,0,.491,.366,.371,j%2===1?0xcf5749:0x578578,'coat')
   c.box(.082,1.291,-.19,.266,.054,.023,0x292e39,'rubber')
   c.box(.082,1.202,-.19,.158,.074,.028,0xe7cfac,'paint')
   c.box(.082,1.399,0,.532,.052,.411,0x293d45,'coat')
  }
  town.fixed(point.x,point.z,length*.7,b.finish({name:'瓦院木篱'}),127)
 }
}
export function rural(town){
 const roll=seeded(76671)
 let n=0
 for(const r of roads.roads){
  if(r.type!=='rural')continue
  for(const side of [-1,1])n+=trafficRails(town,r,side,roll)
 }
 for(const row of [['浅坂田间路',-1,1.575,411,0,546],['榆树坡',1,1.691,441],['云岭支线',1,1.675,75],['天文台路',1,1.47,97],['望海公路',-1,1.88,27,43,411],['花田路',1,1.647,71],['风塔沿线',1,1.917,95]])gridLine(town,...row)
 for(const [j,p] of town.blocks.filter(p=>p.asset==='habitat.hamlet').entries())stoop(town,p,j)
 raceways(town)
 return {barriers:n}
}
