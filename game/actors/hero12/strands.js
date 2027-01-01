import {replaceGroom} from './relay03/head-runtime.js'
import {Vector3,Quaternion,BufferAttribute} from 'three'
import {createHairRig} from '@arcforge2/animation'
import groom from '../qinglan/data/azure-hair.json' with {type:'json'}
import {smoothstep as ease} from '@arcforge2/core'

// Retain the root pins and length constraints. The inner bundle bears
// more weight than the side wisps or the narrow orange ribbon.
const spec=structuredClone(groom)
Object.assign(spec.chains.main,{flex:.92,follow:1.034,fall:.55})
Object.assign(spec.chains.right,{flex:1.28,follow:.83,fall:.51})
Object.assign(spec.chains.left,{flex:1.16,follow:.92,fall:.47})
Object.assign(spec.chains.bow,{flex:1.39,follow:.76,fall:.4})
for(const lock of Object.values(spec.loose)){
 const front=lock.kind==='fore'
 lock.flex*=front?1.32:1.054
 lock.cone*=front?1.27:1.04
 lock.drag*=front?.95:1.07
}
const lateral=new Vector3(1,0,0),vertical=new Vector3(0,1,0),gust=new Quaternion()
export class CityHair extends createHairRig(spec){
 constructor(){
   super()
   this.airflow=0;this.guides=[];this.corrections=new Map()
   this.locks.forEach(({names,axis},k)=>names.forEach((name,j)=>{
     const q=new Quaternion()
     const t=j/(names.length-1),arch=ease(.06,.44,t)*(1-.48*ease(.68,1,t))
     this.guides.push({q,axis:axis[j],rest:axis[j].clone(),k,t,arch})
     this.corrections.set(name,q)
   }))
 }
 bindTemples(g,sk){
   this.temples=templeContacts(g,sk)
 }
 animate(pose,a,clock,dt,menu,set){
   const wind=a.flightWind
   const stream=wind?ease(2.1,33,Math.abs(wind.forward)):0
   const target=wind?Math.max(.126,stream*(1.24+.42*wind.pressure)+.261*wind.dive):(a.runMix||0)*(.88+.12*(a.relay?.sprint||0))
   this.airflow+=(target-this.airflow)*(1-Math.exp(-dt*10))
   const beat=wind?clock*(5.92+6.64*wind.pressure):(a.runningCycle||0)*Math.PI*4
   for(const {q,axis,rest,k,t,arch} of this.guides){
     const wave=Math.sin(beat-3.1*t-.5*k)
     const lift=this.airflow*arch*(.645+.096*wave+.054*(k-1))
     q.setFromAxisAngle(lateral,lift)
     if(wind){
        const drift=wind.cross*.56+.276*wind.side+.115*wind.pressure*Math.sin(clock*11.9-4.84*t+k*.606)
        q.premultiply(gust.setFromAxisAngle(vertical,drift*arch))
     }
     axis.copy(rest).applyQuaternion(q)
   }
   // The spring solver builds the target from the lifted guide. Transform
   // the original bind axis into that guide before applying the solved arc.
   const ears=this.temples?.(pose,dt)
   super.animate(pose,a,clock,dt,menu,(name,p,q)=>{
      const offset=this.corrections.get(name)
      const fit=ears?.get(name)
      if(fit&&fit.active){
        // Move each complete chain about its pinned root. Keep the
        // angular springs intact so unloaded locks can fall back naturally.
        fit.point.copy(p).sub(fit.pin).applyQuaternion(fit.turn).add(fit.pin)
        set(name,fit.point,fit.rot.copy(q).premultiply(fit.turn))
      }else set(name,p,offset?q.multiply(offset):q)
   })
 }
}

export function haircut(g){
 const w=g.attributes.skinWeight
 if(w.normalized&&w.array instanceof Uint8Array)g.setAttribute('skinWeight',new BufferAttribute(Uint16Array.from(w.array,x=>x*257),4,true))
 replaceGroom(g)
}


const templeSamples=new WeakMap()
function templeContacts(g,sk){
 const {position,skinIndex}=g.attributes
 let bank=templeSamples.get(g)
 if(!bank){
   const root=sk.boneInverses[sk.bones.findIndex(b=>b.name==='Head')]
   bank=[]
   const names=sk.bones.map(b=>b.name)
   for(const key of ['TempleR','TempleL','CrownTip']){
     // A sparse set of actual hair vertices, in the head's rest frame.
     const base=new Vector3(...spec.front[key]).multiplyScalar(.001)
     const samples=[]
     const part=names.map(n=>n===key||n.startsWith(key+'_Fall'))
     let count=0
     for(let i=0;i<position.count;i++){
       if(!part[skinIndex.getX(i)]||count++%35!==0)continue
       samples.push(new Vector3().fromBufferAttribute(position,i).applyMatrix4(root).sub(base))
     }
     bank.push({key,base,samples,sign:key==='TempleL'?1:-1})
   }
   templeSamples.set(g,bank)
 }
 const names=new Map(),sample=new Vector3(),root=new Vector3(),inv=new Quaternion(),rel=new Quaternion(),angle=new Quaternion()
 const parts=bank.map(data=>{
   const {key,sign}=data
   const axis=key==='CrownTip'?new Vector3(0,0,1):new Vector3(.79,.14*sign,.71*sign).normalize()
   const tucked=key==='CrownTip'?axis:new Vector3(.45,.29*sign,-.891*sign).normalize()
   const fit={...data,axis,tucked,standing:axis,amplitude:0,pin:new Vector3(),turn:new Quaternion(),point:new Vector3(),rot:new Quaternion()}
   for(const b of sk.bones)if(b.name===key||b.name.startsWith(key+'_Fall'))names.set(b.name,fit)
   return fit
 })
 function overlap(part,boxes,arc){
   angle.setFromAxisAngle(part.axis,arc).premultiply(rel)
   let score=0
   for(const pt of part.samples){
     sample.copy(pt).applyQuaternion(angle).add(root)
     const {x,y,z}=sample
     if(Math.abs(x)>.07||z<-.374||z>.72||y<-.183||y>.214)continue
     let depth=0
     for(let j=0;j<boxes.length;j+=6){
       const dz=boxes[j+5]+.015-Math.abs(z-boxes[j+2])
       if(dz<=depth)continue
       const dx=boxes[j+3]+.015-Math.abs(x-boxes[j])
       if(dx<=depth)continue
       const dy=boxes[j+4]+.015-Math.abs(y-boxes[j+1])
       if(dy>depth)depth=Math.min(dx,dy,dz)
     }
     score+=depth*depth
   }
   return score
 }
 return (pose,dt)=>{
   const obj=pose.coverWeapon
   let any=false
   if(obj){
     inv.copy(obj.q).invert()
     rel.copy(inv).multiply(pose.headQ)
   }
   for(const part of parts){
     let target=0
     part.active=false
     if(obj&&obj.weight>.01){
       part.axis=obj.lower?part.tucked:part.standing
       part.pin.copy(part.base).applyQuaternion(pose.headQ).add(pose.head)
       root.subVectors(part.pin,obj.pos).applyQuaternion(inv)
       const loss=overlap(part,obj.boxes,0)
       if(loss>1e-6){
          let best=loss+.00042*part.amplitude**2
          for(const arc of [.11,.22,.33,.44,.55]){
            const score=overlap(part,obj.boxes,arc)+.00019*arc**2+.00042*(arc-part.amplitude)**2
            if(score<best){target=arc*obj.weight;best=score}
          }
       }
     }
     const now=part.amplitude
     if(!obj){part.amplitude=0;continue}
     const amp=part.amplitude=now+(target-now)*(1-Math.exp(-dt*(target>now?42:13)))
     if(amp<.0008||obj.weight<.01)continue
     part.turn.copy(pose.headQ).multiply(angle.setFromAxisAngle(part.axis,amp)).multiply(angle.copy(pose.headQ).invert())
     part.active=any=true
   }
   return any?names:null
 }
}
