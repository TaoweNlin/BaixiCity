import {V,seed,tau} from '../fleet/zhuxi/rays.js'
import {Color} from 'three'
import {clamp} from '@arcforge2/core'

const white=new Color(.76,.96,1),ice=new Color(.06,.64,1),aqua=new Color(.023,.91,.89),orange=new Color(1,.28,.037)
const sat=t=>clamp(t,0,1)
export function makeRegistration(glow,light){
 const at=V(),end=V(),origin=V(),start=V(),axis=V(),dir=V(),orth=V(),depth=V(),across=V(),y=V(0,1,0)
 function call(state){
   const {prop,forming:f}=state
   if(!(f>0&&f<1)||!prop?.body||state.draw>.51)return
   const matrix=prop.root.matrixWorld
   prop.root.updateWorldMatrix(true,false)
   const vertices=prop.body.geometry.attributes.position
   const ramp=prop.range,max=ramp.max.z,min=ramp.min.z,len=max-min
   const t=f*1.20-.1
   const k=Math.sin(Math.PI*f)
   const short=state.id==='41',scale=short?.56:1
   const sn=Math.sin(state.heading||0),cs=Math.cos(state.heading||0)
   depth.set(-sn,0,-cs)
   across.set(cs,0,-sn)
   at.set(0,.034,min+len*t).applyMatrix4(matrix)
   light.emit(at,aqua,2.9*k*scale,1.11)
   // Paired segmented registration loops are perpendicular to the asset
   // axis. They advance with the exact material threshold used by the gun.
   const rx=(short?.058:.082)*(.64+.36*k),ry=(short?.128:.211)*(.65+.35*k)
   const count=16
   for(let j=0;j<count;j++){
     const v=tau*j/count+.21*f
     const z=min+len*t
     start.set(Math.cos(v)*rx,Math.sin(v)*ry+.014,z).applyMatrix4(matrix)
     end.set(Math.cos(v+.328)*rx,Math.sin(v+.328)*ry+.014,z).applyMatrix4(matrix)
     glow.prism(start,end,.0021,.002,j%4===0?orange:aqua,1.006*k,.85,.76)
     if(j%4===0){
       end.set(Math.cos(v)*rx,Math.sin(v)*ry+.014,z-.058*scale).applyMatrix4(matrix)
       glow.prism(start,end,.003,.0001,white,2.17*k,.09,.39)
     }
   }
   const samples=short?107:193
   for(let j=0;j<samples;j++){
     const i=j*29+78
     origin.fromBufferAttribute(vertices,Math.floor(seed(i+6)*vertices.count))
     const z=(origin.z-min)/len
     const startAt=(z-.6-.45*seed(i+1)),phase=sat((t-startAt)/(z-startAt+.069))
     if(phase===0||phase===1)continue
     const weight=Math.sin(phase*Math.PI)*k
     const outer=scale*(1-phase)*(1-.36*phase)
     const angle=seed(i+3)*tau+(1-phase)*1.4
     origin.applyMatrix4(matrix)
     dir.copy(depth).multiplyScalar(.082+.25*seed(i+24))
       .addScaledVector(across,Math.cos(angle)*(.19+.14*seed(i+23)))
       .addScaledVector(y,Math.sin(angle)*(.18+.12*seed(i+12)))
     at.copy(origin).addScaledVector(dir,outer)
     axis.copy(dir).normalize()
     const size=(.0021+.0063*seed(i+9))*Math.sqrt(weight)
     start.copy(at).addScaledVector(axis,-size)
     end.copy(at).addScaledVector(axis,size*(1.45+1.66*seed(i+13)))
     const col=j%11===0?orange:j%3===0?white:j%2===0?aqua:ice
     glow.prism(start,end,size,.6*size,col,2.35*weight,.42,.68,seed(i+10)*3+phase*1.6)
     if(j%3===0){
       start.copy(at).addScaledVector(dir,.119*weight)
       glow.prism(at,start,size*.43,.0005,col,1.31*weight,.016,.5)
     }
   }
 }
 function flyer(target,X,Y,Z,state){
   const {pos,model,stun,launch,index}=target,q=model.quaternion
   axis.copy(X).applyQuaternion(q);orth.copy(Y).applyQuaternion(q);depth.copy(Z).applyQuaternion(q)
   for(const sign of [-1,1]){
     start.copy(pos).addScaledVector(axis,sign*.579).addScaledVector(orth,-.122)
     end.copy(start).addScaledVector(orth,-.088-.013*Math.sin(state.clock*12+index))
     glow.prism(start,end,.042,.002,aqua,.82,.05,.61,.48)
     glow.prism(start,end,.021,.0005,white,1.15,.14,.78,1.27)
   }
   if(stun<=0&&launch<=0)return
   // Light only the physical seams on the turning shield.
   const init=launch>0,age=init?1-launch/.39:1-stun
   const power=(init?Math.sin(age*Math.PI)*.83:Math.sqrt(stun))
   const radius=init?.498:.337
   for(let j=0;j<24;j++){
    if((j+1)%6===0)continue
    const angle=j*tau/24+age*.42
    const r=radius*(init?1.17-.17*age:1)
    const o=init?.081:.123
    start.copy(pos).addScaledVector(axis,r*Math.cos(angle)).addScaledVector(orth,r*Math.sin(angle)).addScaledVector(depth,o)
    end.copy(pos).addScaledVector(axis,r*Math.cos(angle+.213)).addScaledVector(orth,r*Math.sin(angle+.213)).addScaledVector(depth,o)
    glow.prism(start,end,.011,.008,init?aqua:orange,power*1.38,.88,.5,age)
   }
 }
 return {call,flyer}
}
