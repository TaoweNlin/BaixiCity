import {Color,Vector3} from 'three'
import {seed} from '../fleet/zhuxi/rays.js'

const V=()=>new Vector3()
const Y=new Vector3(0,1,0),X=new Vector3(1,0,0)
const brass=new Color(1,.398,.074),steel=new Color(.087,.6,1)
const ice=new Color(.39,.94,1),bone=new Color(1,.878,.645)
const enamel=new Color(.211,.422,.59),edge=new Color(.676,.842,.967)
const contact={
 hit:{life:.129,count:5,size:.82,glint:1.06},
 crit:{life:.154,count:7,size:.95,glint:1.84},
 armor:{life:.173,count:9,size:.99,glint:1.75},
 break:{life:.279,count:16,size:1.23,glint:2.22},
 interrupt:{life:.298,count:16,size:1.18,glint:2.21},
 kill:{life:.211,count:10,size:1.07,glint:2.11}
}
export const duration=kind=>contact[kind]?.life||contact.hit.life

// Draw in the tangent frame of the real contact. The central hole avoids
// covering the hit location; close and magnified views get narrower flecks.
export function actorContact(glow,flakes,emit,cam){
 const a=V(),b=V(),axis=V(),x=V(),y=V(),tip=V(),bend=V()
 return function draw(o){
   const {pos,n,signal,age,head}=o
   const spec=contact[signal]||contact.hit
   const aligned=signal==='armor',crack=signal==='break'||signal==='interrupt'
   const bright=aligned||crack
   x.crossVectors(Math.abs(n.y)>.965?X:Y,n).normalize()
   y.crossVectors(n,x).normalize()
   const depth=cam.position.distanceTo(pos)
   const pixel=Math.max(.0006,Math.tan(cam.fov*Math.PI/360)*depth/405)
   const width=Math.min(.014,pixel*1.23)*(head?.81:1)
   const span=Math.min(1,Math.max(.45,pixel*176))*spec.size
   const zone=(head?.071:.029)*span
   const tint=bright?ice:signal==='crit'||signal==='kill'?brass:bone
   if(!head&&bright&&age<.064){
     tip.copy(pos).addScaledVector(n,.085)
     emit(tip,tint,(crack?2.05:.91)*(1-age/.064)**2,.55)
   }
   for(let j=0;j<spec.count;j++){
     const k=o.key+43*j,life=age/(spec.life*(.62+.38*seed(k+7)))
     if(life>=1)continue
     const angle=j*2.399963+seed(k)*.69+o.key*.031
     // Two shallow fans peel off the outside of a plate. Fabric strikes
     // carry short, low-energy flecks in the direction of the incoming ray.
     const vx=Math.cos(angle),vy=Math.sin(angle)*(head?.48:.84)
     axis.copy(x).multiplyScalar(vx).addScaledVector(y,vy)
     if(head&&Math.abs(vx)<.44)axis.addScaledVector(x,vx>0?.53:-.53)
     axis.addScaledVector(n,.17+.39*seed(k+1)).normalize()
     const drive=(.8+1.77*seed(k+2))*span
     const travel=zone+drive*(.011+(1-Math.exp(-age*6))/6)
     const streak=drive*(.013+.029*seed(k+3))*(1-life)
     a.copy(pos).addScaledVector(axis,travel)
     a.y-=age*age*(crack?4.07:2.4)
     b.copy(a).addScaledVector(axis,streak)
     const power=spec.glint*(1-life)**1.73
     const radius=width*(.57+.54*seed(k+9))*(1-life*.52)
     if(signal!=='hit'||j%2===0){
       glow.prism(a,b,radius,.0001,bright&&j%3===0?steel:tint,power,.099,.65,angle)
       if(crack&&j%2===0){
         bend.copy(b).addScaledVector(y,(seed(k+8)-.5)*streak*.8).addScaledVector(axis,streak*.38)
         glow.prism(b,bend,radius*.59,.00014,j%4?bone:ice,power*.87,.089)
       }
     }
     if(crack&&j%3===0||!bright&&j%2){
       const w=Math.max(.001,radius)*(crack?1.37:.76)*(1-life*.62)
       tip.copy(a).addScaledVector(x,w*1.52).addScaledVector(y,w*(2*seed(k+4)-1)).addScaledVector(n,w*.84)
       flakes.prism(a,tip,w,.18*w,crack?j%2?enamel:edge:bone,.28,.68,.37,angle+15*age,n,1-life)
     }
   }
 }
}
