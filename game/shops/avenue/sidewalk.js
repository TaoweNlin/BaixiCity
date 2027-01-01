// One station along the carriageway drives kerbs, drain inlets, paving,
// tactile strips, service lids, railings and the electrical distribution.
import {Build,PI,TAU} from '../../library/kit.js'
import {catenary} from '../../library/street.js'
import {fencePanel,powerPole} from '../../library/detail.js'
import {manhole,trace} from '../../library/curve-road.js'
import {finish} from '../../pipeline/finish.js'
import {frame,paved} from '../../estuary/plan.js'
const dark=0x243743
const cuts=(a,b,l,r,y)=>[a,b,Math.min(l,r),Math.max(l,r),y]
export function streetFrame(route){
 const f=frame(route.points),w=paved(route)/2
 const theta=q=>q.yaw-PI*.5
 function along(b,s,t,y=0,turn=0){
    const q=f.at(s,t)
    return b.at(q.x,y,q.z,theta(q)+turn)
 }
 function locate(v,axis=0){
   for(const {x,z,u,v:t,len,s}of f.lines){
     const start=axis===0?x:z,d=axis===0?u:t
     if(Math.abs(d)<.0001)continue
     const q=(v-start)/d
     if(q>=-.001&&q<len+.001)return s+q
   }
   throw Error('超出道路里程 '+route.name+' '+v)
 }
 return {...f,theta,along,w,locate,route}
}
function gutter(b,lod){
 b.box(0,-.045,.241,.9,.016,.376,0x182432,'grate')
 if(lod)return
 for(let i=-9;i<=9;i++)b.box(.045*i,-.034,.241,.018,.013,.333,0x687379,'metal')
 for(let j of [-1,1]){
    b.box(0,-.031,.241+.164*j,.922,.017,.037,0x91919a,'metal')
    b.box(.448*j,-.028,.241,.039,.017,.336,0x91919a,'metal')
 }
}
function surface(b,f,spans,taps,lod){
 const paving=[],groove=[],brass=[],drain=[],flank=[]
 const d=f.w
 for(let [a,c,side,outer,guide]of spans){
   const L=c-a
   paving.push(cuts(a,c,(d+.089)*side,outer*side,.009))
   groove.push(cuts(a+.072,c-.072,(d+.278)*side,(d+.461)*side,.014))
   brass.push(cuts(a+.112,c-.112,(outer-.178)*side,(outer-.133)*side,.015))
   flank.push(cuts(a,c,(d+.006)*side,(d+.105)*side,.021))
   drain.push(cuts(a,c,(d-.379)*side,(d-.012)*side,-.046))
   const steps=Math.ceil(L/.918)
   for(let j=0;j<steps;j++){
      const s=a+(j+.5)*L/steps
      const q=f.along(b,s,side*(d+.05))
      q.box(0,-.016,0,L/steps-.009,.083,.192,0xf6f2ed,finish('curb'))
      if(!lod)q.box(L/steps*.5,.025,0,.012,.008,.187,0x776e69,'concrete')
   }
   for(let i=a+5.172;i<c-1;i+=13.445)gutter(f.along(b,i,side*(d-.012),0,side>0?PI:0),lod)
   const from=a+.517,to=c-.517
   if(guide){
     const pad=[[from,to,guide*side-.171,guide*side+.171,.021]]
     trace(b,f,finish('guide'),0xffffff,pad)
     for(const s of [from,to])f.along(b,s,side*guide).box(0,.021,0,.547,.013,.554,0xffffff,finish('alert'))
   }
   for(let i=a+.072;i<c;i+=6.224){
      const width=outer-d-.559
      f.along(b,i,side*(d+.467+width*.5)).box(0,.014,0,.047,.005,width,0xc5a88c,'stone')
   }
 }
 trace(b,f,finish('bricks'),0xffffff,paving)
 trace(b,f,finish('granite'),0xd9d1c9,groove)
 trace(b,f,finish('curb'),0xffffff,flank)
 trace(b,f,finish('patina'),0xbda897,brass)
 trace(b,f,finish('aggregate'),0xa0afb7,drain)
 for(const [s,off]of taps){
    const q=f.along(b,s,off,-.053)
    manhole(q,lod)
 }
}
function rails(b,f,segments,lod){
 for(const [a,c,side]of segments){
    const n=Math.ceil((c-a)/2.9),length=(c-a)/n
    for(let j=0;j<n;j++){
       const p=f.at(a+j*length,side*(f.w+.216)),q=f.at(a+(j+1)*length,side*(f.w+.216))
       fencePanel(b.at((p.x+q.x)/2,.012,(p.z+q.z)/2,Math.atan2(p.z-q.z,q.x-p.x)),{
        length:Math.hypot(q.x-p.x,q.z-p.z),last:j===n-1,full:!lod})
    }
 }
}
function poles(b,f,items,lod){
 let prev
 for(const [s,d,h]of items){
   const q=f.along(b,s,d,.007)
   powerPole(q,{height:h,terminal:true,lod})
   const outs=[]
   for(let i=0;i<6;i++){
      const k=i<4?i*.611-.917:i===4?-.435:.435
      const p=f.at(s,d+k)
      const pt=[p.x,h+.007-(i<4?.16:1.463)+(i===4?-.068:i===5?.068:0),p.z]
      if(prev&&(!lod||!(i%2)))catenary(b,prev[i],pt,.314+i*.071,15,.015,0x142032)
      outs.push(pt)
   }
   prev=outs
 }
}
// A single address record can use X, Z or measured station coordinates.
export function publicWay(town,road,{axis=0,spans,rails:bars=[],poles:runs=[],taps=[]}){
 const f=streetFrame(road),s=v=>axis<0?v:f.locate(v,axis)
 const lengths=A=>A.map(([a,b,...etc])=>[s(a),s(b),...etc])
 const stations=A=>A.map(([a,...etc])=>[s(a),...etc])
 const list=lengths(spans),fixtures=lengths(bars),pits=stations(taps)
 const wires=runs.map(stations)
 const make=lod=>{
   const b=new Build()
   surface(b,f,list,pits,lod)
   rails(b,f,fixtures,lod)
   for(let batch of wires)poles(b,f,batch,lod)
   const roadbed=b.finish({name:road.name+' · 导向铺装 / '+lod})
   roadbed.root.afSurvey=true
   return roadbed
 }
 const a=Math.min(...list.map(q=>q[0])),z=Math.max(...list.map(q=>q[1]))
 const at=f.at((a+z)*.5)
 town.store(town.cells.add({id:'avenue.road.'+road.id,x:at.x,y:3,z:at.z,radius:(z-a)*.5+12,high:51,mid:134,reach:316,base:1,make}))
}
