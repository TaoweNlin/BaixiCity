import {sample} from './trousers.js'
import {tau,soft,mix,tint,blend,patch,join,list,pipe,bell} from './cut.js'

function belt(kit){
 const {lod,size}=kit
 const b=kit.part('Culottes belt')
 const band=(a,y,pad=0)=>{
    const rise=soft(351,371,y)
    const x=50.52+3.86*rise+pad
    return [x*Math.sin(a),y,13.55+(55.6+1.72*rise+pad)*Math.cos(a)]
 }
 const n=size(48,24,16)
 const rows=lod===0?[[352.4,-1,.52],[352.8,.38,.63],[353.7,.76,1.11],[355,.81,1.05],
    [363,.85,.96],[367,.82,.87],[368,.64,.59],[369,-.68,.52]]:
    lod===1?[[352.5,.27,.63],[354.4,.73,1.11],[367.4,.77,.97],[369,.23,.5]]:[[352,1.01,.95],[369,1.01,.84]]
 let prev
 for(const [y,d,k] of rows){
   const row=list(n,i=>b.v(...band(tau*i/n,y,d),tint(0x423c55,k),'hip'))
   if(prev)join(b,prev,row)
   prev=row
 }
 const metal=kit.part('Culottes brass buckle','metal')
 if(lod<2){
   const loops=kit.part('Culottes belt carriers')
   for(const a of [.605,-.56,Math.PI,Math.PI-.608,Math.PI+.61]){
     const m=size(6,3)
     patch(loops,size(6,3),m,(u,v)=>{
        const turn=2*u-1
        const height=.21+2.61*soft(0,.19,v)*soft(1,.84,v)-.83*turn**6
        const c=tint(0x5c5877,1-.48*turn**6-.27*soft(.73,1,v))
        return loops.v(...band(a+.075*turn,350+v*24,height),c,'hip')
     })
   }
 }
 const X=2.9,Y=361.5
 if(lod===2){
   patch(metal,1,1,(u,v)=>metal.v(X-10+20*u,Y-8+16*v,74,0xffbc58,'hip'))
   return
 }
 const buckle=t=>{
   const n=Math.floor(t*4)%4,d=t*4-n
   const a=n*Math.PI/2+Math.min(1,d/.52)*Math.PI/2
   const x=(n===0||n===3?7.57:-7.57)+2.43*Math.cos(a)
   const y=(n<2?4.81:-4.81)+2.43*Math.sin(a)
   if(d<.52)return [X+x,Y+y,73.36]
   const u=(d-.52)/.48
   return [X+x*(n%2?1:1-2*u),Y+y*(n%2?1-2*u:1),73.36]
 }
 pipe(metal,buckle,size(32,16),size(8,4),1.38,1.63,
  (u,v)=>blend(0xa46027,0xffdf86,.28+.63*Math.max(0,Math.sin(v))+.09*Math.cos(u*tau*4)),
  'hip',[0,0,1],true)
 pipe(metal,t=>[X-10+6.4*t,Y+.23*t,74.36],2,4,.66,.69,0xffdd89,'hip')
 if(!lod)for(const x of [-15.3,20.7]){
   const a=Math.asin(x/52)
   pipe(b,t=>band(a,Y,1+t*.32),1,8,1.03,.95,0x211c2e,'hip',[0,1,0])
 }
}

// Use the very same seams and skin functions on the flat panel, the
// turned seam allowance and the pocket. None are parented to a rigid box.
function stitching(kit){
 const {lod,size,F}=kit
 if(lod===2)return
 const b=kit.part(F?'Culottes seams':'Trouser panel seams','detail')
 const stitch=(s,route,n,r=.38,color=0x322e43,height=.63)=>{
   const at=t=>sample(F,s,...route(t),height)
   pipe(b,t=>at(t).p,n,size(4,3),r,r,color,t=>at(t).weights)
 }
 const first=F?370:450,last=F?452:476
 const fly=t=>[mix(first,last,t),0]
 stitch(1,fly,size(20,8),.49,0x292437)
 stitch(1,t=>[mix(first,last-5,t),3.26*(1-soft(.82,1,t))**.55],size(24,11),.34,0x322d45)
 if(!lod){
    stitch(1,t=>[mix(first,last-4,t),.32],17,.24,0x68657f)
    stitch(1,t=>[mix(first,last-15,t),40],18,.46,0x302c45)
 }
 for(const s of [-1,1]){
   if(F){
     stitch(s,t=>[mix(371,435,t),mix(10.4,18.5,t)+1.27*t*t],size(17,8),.41)
     if(!lod){
       stitch(s,t=>[mix(371,433,t),mix(10.82,18.92,t)+1.24*t*t],17,.29,0x7a7691)
       stitch(s,t=>[mix(372,551,t),20],28,.41)
       stitch(s,t=>[mix(370,541,t),6.93],23,.39,0x272438)
       stitch(s,t=>[mix(371,541,t),33.85],22,.31,0x312c44)
       stitch(s,t=>[534,40*t],51,.31,0x302e49)
     }
   }else{
     stitch(s,t=>[mix(447,829,t),20],size(56,27),.46,0x302e44,.79)
     for(const sign of [-1,1]){
       const u=t=>20+sign*(6.88-1.1*t-5.73*soft(.667,1,t))
       stitch(s,t=>[mix(448,574,t),u(t)],size(24,12),.41,0x29263d)
       if(!lod)stitch(s,t=>[mix(451,574,t),u(t)+sign*.37],24,.24,0x5a5976)
       stitch(s,t=>[641-47*(.5+.5*Math.cos(Math.PI*t)),20+sign*19.64*t],size(29,12),.42,0x242235)
       if(!lod)stitch(s,t=>[642.3-47*(.5+.5*Math.cos(Math.PI*t)),20+sign*19.64*t],29,.27,0x63617c)
     }
   }
 }
}

function pocket(kit){
 const {size,lod}=kit
 const pouch=kit.part('Cargo bellows pocket')
 const cloth=(u,v,flap,z)=>{
    const y=flap?514.2+3.1*u+26.3*v:520+2.25*u+76.7*v
    const a=mix(flap?8.33:8.79,flap?28.25:27.83,u)+.32*v
    return sample(false,-1,y,a,z)
 }
 const fill=(flap,u,v)=>{
    const edge=Math.min(u,1-u,v,1-v)
    const trim=soft(0,.091,edge)
    const gather=bell((u-.33)/.035)*.76
    const peak=flap?7.56+1.93*v:3.52+1.05*v
    return .35+peak*soft(0,.084,edge)-gather*trim
 }
 for(const flap of [false,true]){
    const edge=[0,.024,.064,.105,.277,.321,.361,.456,.596,.72,.868,.932,.973,1]
    const U=lod===0?edge:lod===1?[0,.08,.317,.47,.7,.926,1]:[0,.094,.314,.496,.713,.907,1]
    const V=lod===0?[0,.028,.069,.11,.24,.41,.58,.76,.87,.932,.974,1]:lod===1?[0,.094,.28,.7,.905,1]:[0,.091,.49,.911,1]
    patch(pouch,U.length-1,V.length-1,(a,t,i,j)=>{
      const u=U[i],v=V[j]
      const pad=lod===2?1.51+fill(flap,u,v):fill(flap,u,v)
      const {p,weights}=cloth(u,v,flap,pad)
      const edge=Math.min(u,1-u,v,1-v)
      const dye=flap?0x504f68:0x484760
      const light=.53+.47*soft(0,.105,edge)
      const shade=flap?1-.22*v:1-.48*soft(.48,.26,v)-.15*bell((u-.32)/.038)
      return pouch.v(...p,tint(dye,lod<2?light*shade:1-.32*v),weights)
    },true)
 }
 const pull=kit.part('Cargo pull tab')
 const tag=(u,v)=>sample(false,-1,538.1+15.9*v,13.48+2.16*u+.27*v,6.64+.66*v)
 patch(pull,size(4,2,1),size(5,2,1),(u,v)=>{
    const {p,weights}=tag(u,v)
    return pull.v(...p,tint(0xffbd40,.95+.13*bell((u-.4)/.23)-.24*soft(.19,0,v)),weights)
 },true)
 if(lod===0){
   const seam=kit.part('Cargo pocket piping','detail')
   const trim=(flap,path,n,width,c)=>{
     const at=t=>{
       const [u,v]=path(t)
       return cloth(u,v,flap,fill(flap,u,v)+.64)
     }
     pipe(seam,t=>at(t).p,n,4,width,width,c,t=>at(t).weights)
   }
   for(const flap of [false,true]){
     trim(flap,t=>[mix(.07,.93,t),.928],24,.59,0x252338)
     for(const x of [.071,.93]){
       trim(flap,t=>[x,mix(.08,.93,t)],14,.48,0x302c41)
     }
   }
   trim(true,t=>[mix(.09,.91,t),.098],18,.4,0x736e8a)
   trim(false,t=>[.322,mix(.32,.924,t)],12,.47,0x302d44)
 }
}
export function trimmings(kit){
 if(kit.F)belt(kit)
 else pocket(kit)
 stitching(kit)
}
