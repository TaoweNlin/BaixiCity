// Shared prop bones keep a pedestrian at one skin draw (two with ink).
// Attachments are in metres and use their own orientation so the screen
// can tilt toward the eyes while the supporting wrist stays relaxed.
import {V,Q,ink,metal,lens} from './weave.js'
import {smoothstep as ramp,clamp,lerp,damp,TAU} from '@arcforge2/core'
const hidden=V(.0001,.0001,.0001),I=Q()
export function accessories(b){
 const phone='phone',cup='cup',dark=0x192137,white=0xfff6e3
 const {seed,accent,detail}=b.p
 const body=seed%3===1?0x1c364a:seed%3===2?0x715269:0x265869
 const start=b.fx.length
 b.box(phone,body,[0,0,0],[.0369,.076,.0058],null,0,.147,8,4)
 b.box(phone,0x86efec,[0,0,-.006],[.033,.071,.0011],null,lens,.14,8,4)
 if(detail){
   b.box(phone,dark,[.021,.053,.0067],[.012,.017,.002],null,0,.31,8,4)
   for(let i=0;i<2;i++)b.oval(phone,0x526f97,[.021,.047+i*.013,.0089],[.005,.005,.0016],null,metal,1,7,4,0)
   b.box(phone,accent,[0,0,.006],[.007,.007,.0011],Q(0,0,.7854),ink,.412,6,3)
   b.box(phone,dark,[0,.065,-.0076],[.01,.002,.001],null,ink,.41,6,3)
   for(let n=0;n<3;n++){
    const left=n===1
    b.box(phone,left?0x2c6f94:0xf9feff,[left?-.008:.01,.039-.024*n,-.0077],[left?.021:.017,.006,.00095],null,ink,.37,6,3)
   }
 }
 const band=(color,y,r,Y,R)=>b.loft(cup,color,[[y,r,r],[Y,R,R]],12)
 band(white,-.069,.03,.064,.042)
 const dye=seed%2?0xf77937:0x237466
 band(dye,-.039,.034,.029,.0401)
 band(dark,.06,.042,.066,.045)
 band(dark,.066,.045,.074,.041)
 b.oval(cup,dark,[0,.072,0],[.04,.005,.04],null,0,.415,10,4)
 if(detail){
   b.oval(cup,white,[0,-.006,.038],[.014,.015,.002],Q(-.078),ink,1,9,5,0)
   b.box(cup,dye,[0,-.006,.04],[.007,.006,.001],Q(0,0,.51),ink,.42,6,3)
   b.box(cup,0x856557,[0,.076,-.026],[.012,.003,.005],null,ink,.44,6,3)
 }
 for(let i=start+2;i<b.fx.length;i+=3)b.fx[i]=0
}
function device(w,s,point,q,hand,offset){
 return {weight:w,side:s,point,q,hand,offset,
    wrist:point.clone().sub(offset.clone().applyQuaternion(hand))}
}
export class StreetLife{
 constructor(p){
   this.p=p
   this.sign=p.commuter?1:p.seed%3===0?-1:1
   this.cup=0;this.phone=null;this.drink=null
   this.speaking=0;this.beat=0
 }
 sample(actor,input,time,dt,first){
   const p=this.p,w=actor.w,flag=w.talk+w.lean
   const requested=input.prop==='cup'?flag:0
   this.cup=first?requested:lerp(this.cup,requested,damp(12,dt))
   this.cup=Math.min(this.cup,flag)
   const scale=1/p.scale,side=this.sign,seed=p.seed
   const moment=input.clock??time
   const by=+(input.partner??(seed&1))&1
   const clock=((moment/5.37+.5*by)%1+1)%1
   const speaking=this.speaking=w.talk*ramp(0,.091,clock)*(1-ramp(.373,.493,clock))
   const pulse=this.beat=Math.sin((time+seed*.57)*5.08)
   const listen=Math.sin(TAU*clock*10)*ramp(.57,.647,clock)*(1-ramp(.741,.809,clock))
   const watch=Math.sin(.741*time+seed*1.54)
   const rail=this.railHeight=clamp((input.railHeight??1.04)*scale,.909,1.195)
   const z=this.railZ=clamp((input.railOffset??.32)*scale,.21,.412)
   this.lean=w.lean*clamp(.384+(z-.32)*.735+(1.07-rail)*.69,.245,.475)
   this.bank=w.phone*side*.016+w.lean*watch*.023+w.talk*(.017*watch+.028*speaking*pulse)
   this.twist=-side*w.phone*.072+w.talk*.087*Math.sin(time*1.94)+w.lean*watch*.051
   this.chin=w.phone*(.547+.026*Math.sin(2*time))+w.talk*(.057*listen+.029*speaking*pulse)+w.lean*(.068+.064*watch)
   this.look=w.phone*side*.198+w.talk*.057*Math.sin(time*.787)+w.lean*(.224*watch+.047*Math.sin(time*2.107))
   this.phone=this.drink=null
   if(w.phone>.0001){
     const twist=.036*watch,tilt=.361+.044*Math.cos(time*1.79)
     const q=Q(tilt,-side*.168+twist,.029*watch)
     const hand=Q(-1.982+twist,-side*.989,side*.103)
     const point=V(side*(.094+twist*.35),1.281+.012*watch+.014*(seed%3),.342+.014*Math.sin(.967*time))
     this.phone=device(w.phone,side,point,q,hand,V(-side*.038,-.089,.047))
   }
   if(this.cup>.0001){
     const y=lerp(1.139+.013*pulse,rail+.071,w.lean)
     const point=V(side*(.143+.019*watch),y,lerp(.289,z,w.lean))
     const hand=Q(-1.715,-side*.51,.044*side)
     this.drink=device(this.cup,side,point,Q(.032+.034*pulse,.119*side,.018*watch),hand,V(-side*.049,-.098,.002))
   }
 }
 handGoal(actor,s,wrist,pole,occupied,time){
   if(occupied)return null
   const w=actor.w,p=this.p,profile=this.sign===s
   const hold=profile?(w.phone>this.cup?this.phone:this.drink):null
   const motion=w.lean+this.speaking+(hold?.weight??0)
   if(motion<.0001)return null
   const data={}
   if(w.lean>.0001){
     const cross=profile&&(!this.drink||this.cup<.05)
     const rest=V(s*(cross?.071:.195+Math.sin(p.seed)*.019),this.railHeight+(cross?.046:.044),this.railZ+(cross?.038:.022))
     const q=cross?Q(-1.288,-s*.591,-s*.873):Q(-1.114,-s*.18,-s*1.285)
     data.rail=q
     wrist.lerp(rest,w.lean)
     pole.lerp(cross?V(.836*s,-.842,.357):V(.48*s,-1,-.12),w.lean)
   }
   if(this.speaking>.0001){
     const emphasis=profile?1:(this.drink?.weight>.1?.89:.29)
     const gesture=emphasis*this.speaking*(.84+.16*Math.sin(time*4.36+p.seed))
     const z=.284+.064*Math.sin(time*3.681)
     const x=.233+.054*Math.cos(time*4.052)
     const y=1.213+.081*this.beat+.027*Math.sin(time*6.39)
     wrist.lerp(V(s*x,y,z),gesture)
     pole.lerp(V(.476*s,-1,-.32),gesture)
     data.talk=Q(-1.758+.285*this.beat,-s*.465,s*1.118)
     data.amount=gesture
   }
   if(hold){
     wrist.lerp(hold.wrist,hold.weight)
     pole.lerp(V(.492*s,-.932,-.47),hold.weight)
     data.device=hold
   }
   return data
 }
 applyHand(actor,data,hand){
   if(!data)return
   if(data.rail)hand.slerp(data.rail,actor.w.lean)
   if(data.talk)hand.slerp(data.talk,data.amount)
   if(data.device)hand.slerp(data.device.hand,data.device.weight)
 }
 mount(actor,time){
    const {set,bones,child}=actor.rig
    for(const key of ['phone','cup']){
      const item=key==='phone'?this.phone:this.drink
      const selected=(key==='phone')===(actor.w.phone>this.cup)
      if(!item||!selected||item.weight<.256){
        set(key,bones.chest.pos,I,hidden)
        continue
      }
      const palm=bones['hand'+item.side]
      const point=item.offset.clone().applyQuaternion(palm.q).add(palm.pos)
      const q=palm.q.clone().multiply(item.hand.clone().invert()).multiply(item.q)
      const size=Math.max(.0001,ramp(.328,.872,item.weight))
      set(key,point,q,V(size,size,size))
    }
    if(actor.detail){
      const mouth=.035+this.speaking*(.753+.584*Math.sin(time*17.55))
      child('mouth',I,V(.844,mouth,.975))
    }
 }
}
