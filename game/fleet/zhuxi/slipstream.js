import {soft,lerp,sat,U} from './forge.js'
import {V,C,rgb,seed,tau} from './rays.js'
const pos=(joint,x=0,y=0,z=0,out=V())=>{
 joint.updateWorldMatrix(true,false)
 return out.set(x*U,-y*U,z*U).applyMatrix4(joint.matrixWorld)
}
const axis=(o,x,y,z,out=V())=>out.set(x,y,z).transformDirection(o.matrixWorld)
const fresh=()=>({o:V(),X:V(),Y:V(),Z:V(),side:[1,-1].map(sign=>({sign,jet:V(),tip:V(),fin:V(),fan:V(),pump:V(),bow:V(),aft:V(),hub:V(),A:V(),B:V(),rim:V(),edge:V()}))})
// Keep the actual hinge transforms, including bank, nose pitch, slide,
// cant and the two independent links in each engine nozzle.
export function stations(b,p=fresh()){
 const o=b.root
 pos(o,0,0,0,p.o)
 axis(o,1,0,0,p.X);axis(o,0,1,0,p.Y);axis(o,0,0,1,p.Z)
 for(let i=0;i<2;i++){
    const d=p.side[i],w=b.wheels[i].hub,jet=b.jets[i].ext
    pos(jet,13.73,0,0,d.jet)
    axis(jet,1,0,0,d.aft)
    pos(b.fins[i],1182-899,100-235,76-69,d.fin)
    pos(b.wings.pair[i].flap,39,1,490,d.tip)
    pos(b.wings.pair[i].flap,-88,-19,478,d.edge)
    pos(b.wings.pair[i].case,0,-81,0,d.fan)
    pos(b.sea.keel,626,-16,86*d.sign,d.pump)
    pos(b.sea.halves[i].bow,-484,-29,7,d.bow)
    pos(w,0,0,0,d.hub)
    axis(w,1,0,0,d.A);axis(w,0,1,0,d.B);axis(w,0,0,1,d.rim)
 }
 return p
}
const curvePoint=()=>({p:V(),A:V(),B:V(),w:0,power:0,v:0,u:0,d:0})
const row=()=>({o:V(),X:V(),Y:V(),Z:V(),wave:0,jets:[V(),V()],caps:[V(),V()],t:0})
export function airflow(beam,paint,studio=false){
 const capacity=94,hist=Array.from({length:capacity},row),track=Array.from({length:capacity},curvePoint),rail=Array.from({length:191},curvePoint)
 const a=V(),b=V(),d=V(),side=V(),old=V(),hot=rgb(0,0,0),cold=rgb(0,0,0)
 let head=0,n=0,t=0,lastEmission=-10
 function clear(){n=0;head=0;t=0;lastEmission=-10}
 const get=j=>hist[(head+capacity-j)%capacity]
 function append(f,q,dt){
    if(dt<=0||studio)return
    t+=dt
    const {air,power}=q
    if(n>0&&f.o.distanceToSquared(get(0).o)>Math.max(16,(dt*106)**2))n=0
    if(air>.48&&q.speed>.89)lastEmission=t
    if(t-lastEmission>1.43){n=0;return}
    head=(head+1)%capacity
    let h=hist[head]
    h.t=t;h.o.copy(f.o);h.X.copy(f.X);h.Y.copy(f.Y);h.Z.copy(f.Z)
    h.wave=soft(.48,.894,air)*soft(.8,10,q.speed)
    h.power=power
    for(let i=0;i<2;i++){
       h.jets[i].copy(f.side[i].jet)
       h.caps[i].copy(f.side[i].tip)
    }
    n=Math.min(n+1,capacity)
    while(n&&t-get(n-1).t>1.42)n--
 }
 function path(i,tip,f,q,F){
   const inst=f.side[i],sg=inst.sign,v=F.thrust,boost=F.burn
   let total=0,k=0,prior=null
   const m=studio?46:n
   const life=studio?1:tip?1.29:1.115
   const length=tip?3.433:3.54
   for(let j=0;j<m;j++){
     const x=studio?f:get(j),age=studio?j/(m-1):t-x.t,r=age/life
     if(r>1)break
     const flow=studio?soft(.534,.96,q.air):x.wave
     const pp=track[k],p=pp.p
     const pt=studio?(tip?inst.tip:inst.jet):(tip?x.caps[i]:x.jets[i])
     if(!studio&&j>0&&prior&&pt.distanceToSquared(prior)>8.55)break
     p.copy(pt)
     const pw=studio?q.power:x.power
     // Cold wake spreads very slowly; the first metre stays on the nozzle axis.
     if(studio)p.addScaledVector(x.Z,-r*length)
     else p.addScaledVector(x.Z,-age*(tip?1.91:6.32))
     const flight=F.time,phase=flight*5.6-r*(studio?11:23)+sg*.56
     const drift=(tip?.18:.256)*Math.sin(phase)
     const turbulence=r*(.21+.69*r)
     p.addScaledVector(x.Y,turbulence*(drift+.119*Math.sin(phase*1.52)-.247))
     const arc=sg*((tip?.13:.49)*(1-Math.exp(-r*6.12))+turbulence*(.162*Math.sin(phase*.944)+.39*r))
     p.addScaledVector(x.X,arc)
     if(!tip)p.addScaledVector(x.Y,-.133*(1-Math.exp(-r*21)))
     if(k)total+=p.distanceTo(track[k-1].p)
     pp.u=r;pp.d=total;pp.v=flow;pp.power=pw
     pp.A.copy(x.X);pp.B.copy(x.Y)
     prior=pt;k++
   }
   if(k<2||total<.14)return
   // Subdivide the near field by metres. Even at 260 km/h the coils do not
   // facet, reverse winding or slide along the bend when a point expires.
   let cut=0
   for(let j=0;j<k;j++){
      const q0=track[j],q1=track[Math.max(0,j-1)]
      const n=j===0?1:q0.d>14?1:Math.min(8,Math.max(1,Math.ceil((q0.d-q1.d)/(q0.d<5?.169:.41))))
      for(let i=1;i<=n&&cut<rail.length;i++){
         const t=i/n,g=rail[cut++]
         g.d=lerp(q1.d,q0.d,t);g.u=lerp(q1.u,q0.u,t);g.power=lerp(q1.power,q0.power,t);g.v=lerp(q1.v,q0.v,t)
         g.A.lerpVectors(q1.A,q0.A,t);g.B.lerpVectors(q1.B,q0.B,t);g.p.lerpVectors(q1.p,q0.p,t)
         const curl=(g.d*1.338-F.time*5.25)+sg*1.253
         const freq=.644*g.d-F.time*3.77
         g.p.addScaledVector(g.A,(Math.cos(curl)*.042+Math.sin(freq)*.073)*soft(0,6,g.d)*sg)
         g.p.addScaledVector(g.B,(Math.sin(curl)*.061+Math.cos(freq)*.086)*soft(0,7,g.d))
      }
   }
   k=cut
   const travel=F.time*(tip?2.25:2.894)
   const flare=F.burn
   const reachScale=studio?1:(.53+.47*soft(1.4,31,q.speed))
   const normalLength=studio?(tip?2.163:3.435):(tip?4.66:12.96)*reachScale
   const distanceLimit=normalLength+flare*(studio?1.04:74.44)
   const opacity=(tip?.52:.645)+(tip?.48:.355)*flare
   let sw=(tip?.067:.142)*(.738+.262*flare)
   function thread(shift,heave,w,amount,kind,colors,span=1,pigment=false,flutter=0,delay=0){
      const sheet=pigment?paint:beam
      sheet.begin(kind)
      old.set(0,0,0)
      for(let j=0;j<k;j++){
        const o=rail[j],r=o.u,heat=o.power,life=r/span
        const pos=a.copy(o.p)
        const reach=o.d/total
        if(life>1.08||o.d>distanceLimit+1.32)break
        const mix=soft(.086,tip?1.7:2.89,o.d),tt=(o.d*.328+r*3.61)-travel
        const turn=Math.sin(tt*2.5+sg*1.4+shift*4)*flutter
        pos.addScaledVector(o.A,sg*(shift+turn)*mix)
        pos.addScaledVector(o.B,(heave+Math.cos(tt*1.85+sg)*flutter)*mix)
        const wv=.78+.19*Math.sin(tt*6.42+shift*16)+.09*Math.sin(r*53+sg*2)
        const pulse=soft(.0,.084,r)
        const swell=.38+.62*Math.exp(-o.d*.271)
        const width=w*sw*(.83+.818*heat+v*.22)*(.72+mix*.388+.45*r)*(1-.707*soft(.431,1,life))*(.55+.48*swell)
        const pressure=(tip?.415:.496)+.38*heat+.11*boost
        const fade=(1-soft(.096,1,life))*soft(delay*21,.762+delay*21,o.d+(delay?0:.219))*(1-soft(.22,1,o.d/distanceLimit))*opacity
        const whorl=kind===1?(.224+.776*soft(.13,.98,wv)):1
        const strength=o.v*fade*amount*pressure*(.57+.445*wv)*whorl*(pigment?1:swell)
        d.subVectors(rail[Math.min(j+1,k-1)].p,rail[Math.max(j-1,0)].p)
        const dx=sheet.face(pos,d,old);old.copy(dx)
        const start=soft(.15,tip?3.64:5.8,o.d),end=soft(.036,.665,life+.194*soft(4,16,o.d))
        const c=hot.copy(colors[0]).lerp(colors[1],start).lerp(colors[2],end)
        sheet.section(pos,dx,width*(1-pulse*.157*(1-wv)),strength,c,o.d*.644+4.79*r-travel)
      }
   }
   if(tip){
      thread(0,0,2.58,.63,11,[C.flame,C.deep,C.ink],.856,true)
      thread(0,0,1.16,.871,2,[C.lemon,C.gold,C.coral],.88)
      thread(-.19,.119,.437,.293+1.497*flare,1,[C.ice,C.sea,C.blue],1,false,.105)
      thread(.105,-.045,.27,.47+.86*flare,1,[C.pale,C.gold,C.coral],.739,false,.08,.029)
      if(boost>.11)thread(.278,.149,.49,1.52*boost,1,[C.ice,C.sea,C.plum],.646,false,.102,.036)
   }else{
      thread(0,0,1.911,.813,11,[C.ink,C.deep,C.ink],.919,true)
      thread(0,0,1.223,.985,2,[C.ice,C.sea,C.blue])
      thread(0,0,3.63,.311,0,[C.sea,C.blue,C.plum],.811)
      thread(.163,.145,.275,.732+.981*flare,1,[C.white,C.ice,C.blue],.89,false,.128)
      thread(-.128,-.134,.18,.504+.562*flare,1,[C.teal,C.sea,C.deep],.749,false,.065,.017)
      if(boost>.08)thread(.28,-.228,.249,boost*1.64,1,[C.pale,C.teal,C.sea],1,false,.169,.048)
   }
   // Advected flecks are distributed in distance, never in screen space.
   const bits=studio?23:tip?53:69
   for(let j=0;j<bits;j++){
      if(j%3!==0&&F.burn<.26)continue
      const l=326*sg+j*6.173+(tip?128:9.321),cycle=(F.time*(.69+seed(l)*.74)+seed(l+1))%1
      const index=cycle*(k-1),ii=Math.min(k-2,Math.floor(index))
      const o=rail[ii],end=rail[ii+1],r=o.u
      const fade=o.v*(1-soft(.095,.816,r))*soft(.0,.887,o.d)*(1-soft(.1,1,o.d/distanceLimit))*(.434+.566*flare)
      if(fade<.01)continue
      const spread=(.123+.211*soft(.001,3,o.d)+.87*r)*(tip?1.111:1.31)
      a.copy(o.p).lerp(end.p,index-ii).addScaledVector(o.A,(seed(l+2)-.5)*2.01*spread).addScaledVector(o.B,(seed(l+3)-.5)*1.522*spread)
      const col=tip?(j%4?C.lemon:C.ice):(j%4?C.ice:C.white)
      const size=.007+.013*seed(l+4),brightness=(.824+seed(l+5)*1.682)*fade
      b.subVectors(end.p,o.p).normalize().multiplyScalar((studio?.16:.354)*(.24+.98*seed(l+.36))).add(a)
      beam.laser(a,b,size,brightness,col,6)
      if(j%6===1)beam.spot(a,size*4.61,size*4.61,.773*brightness,col,5,F.time*2)
   }
 }
 function jet(i,f,q,F){
    const l=f.side[i],sg=l.sign
    const speed=F.thrust,B=F.burn,time=F.time
    const air=soft(.21,.92,q.air),sea=soft(.52,1,q.water)*(.117+speed*.444+.233*B)
    const energy=air+sea
    if(energy<.005)return
    const length=(.209+q.power*.56+.374*speed+.881*B)*(.979+.02*Math.sin(time*32+sg))*(air+.65*sea)
    const scale=energy*(.576+q.power*.353+.517*B)
    const hotSpot=l.jet
    const fire=sea>air?C.teal:C.ice
    beam.spot(hotSpot,.407,.351,.71*scale,fire)
    beam.spot(hotSpot,.73,.052,.36*scale,C.pale,4,-q.roll*.58)
    beam.spot(hotSpot,.151,.143,1.59*scale,C.white)
    for(let fwd of [false,true]){
       const paper=fwd?beam:paint
       paper.begin(fwd?3:11)
       old.set(0,0,0)
       for(let j=0;j<=22;j++){
          const r=j/22
          a.copy(l.jet).addScaledVector(l.aft,length*r)
          a.addScaledVector(f.X,sg*.021*r*r)
          const edge=paper.face(a,l.aft,old);old.copy(edge)
          const w=(.118+.028*B)*(.884+.32*Math.sin(Math.PI*Math.sqrt(r))-.573*r*r)*(fwd?1:1.19)
          const k=(1-soft(.207,1,r))*(fwd?.688:.71)
          cold.copy(fwd?C.pale:C.sea).lerp(fwd?fire:C.ink,soft(0,.42,r)).lerp(fwd?C.blue:C.deep,r*r)
          paper.section(a,edge,w,k*scale,cold,r*(3.41+speed*1.36)-time*.87)
       }
    }
    for(let j=0;j<3;j++){
       let u=(time*2.21+j/3)%1
       a.copy(l.jet).addScaledVector(l.aft,length*(u*.863+.043))
       beam.arc(a,f.X,f.Y,.077+.039*u,.012,fire,.41*scale*(1-u),-.6+u*4,4.9,8,13,.11)
    }
    if(air>.03){
        const cap=l.tip
        beam.star(cap,.226+.124*B,(.54+.531*speed)*air,C.gold,.117*sg-.15*q.roll)
        beam.spot(l.fan,.304,.208,.28*air,C.sea)
        if(speed>.026){
          const L=.17+.451*speed+.794*B
          b.copy(cap).addScaledVector(f.Z,-L)
          beam.laser(cap,b,.051+.037*B,.87*speed,C.lemon,1,.008,0)
        }
    }
 }
 function draw(f,q,F){
    for(let i=0;i<2;i++){
       jet(i,f,q,F)
       if(!studio&&n<2||studio&&q.air<.47)continue
       path(i,false,f,q,F);path(i,true,f,q,F)
    }
 }
 return {append,draw,clear,count:()=>n}
}

