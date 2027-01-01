import {C,V,seed,tau,rgb} from './rays.js'
import {soft,lerp,sat} from './forge.js'
import {envelope} from './circuit.js'
const seaY=-.811
const up=V(0,1,0)
// These impulses stay on the water where the lift fans started. The
// crown rises and falls under gravity while the two pressure rings spread.
export function hydro(L,P){
 const events=[]
 const a=V(),b=V(),c=V(),d=V(),n=V(),v=V(),o=V(),foam=rgb(.754,1.43,1.64)
 const wipe=()=>{events.length=0;last=null;issued=false;seen=0}
 let last=null,issued=false,seen=0
 function step(dt,f,q,F,s){
    if(F.studio||dt<=0)return
    for(const j of events)j.age+=dt
    while(events.length&&events[0].age>1.264)events.shift()
    if(last!==s.target||seen>s.t+.017){issued=false;last=s.target}
    seen=s.t
    if(s.source===s.target||issued||s.t>=1)return
    const source=s.start?.air??0,launch=s.target===2
    const leaving=launch&&s.t>.032&&s.t<.38&&source<.33
    const arriving=!launch&&s.t>.468&&source>.37&&q.height<.49
    const coast=q.onSea&&q.height<.87
    const touch=arriving&&q.height<.12&&s.target===0
    if(!(coast&&(arriving||leaving)||touch))return
    const center=f.o.clone();center.y=coast?seaY:f.o.y+.043
    const X=f.X.clone().setY(0).normalize(),Z=f.Z.clone().setY(0).normalize()
    events.push({o:center,X,Z,speed:Math.min(22,Math.abs(q.speed)),age:0,departure:launch,wet:coast})
    issued=true
    if(events.length>2)events.shift()
    return coast?'zxBreak':'zxTyre'
 }
 function atomize(event){
    const {X,Z,o:center,speed,age:t,wet,departure}=event
    const p=sat(t/(wet?1.21:.49)),k=envelope(p,0,.041,.261,1)
    if(k<.001)return
    const speedBias=Math.min(speed,18)*(.31-.13*p)*t
    o.copy(center).addScaledVector(Z,speedBias)
    if(!wet){
       for(let j=0;j<39;j++){
          const r=seed(j+7.27),phi=tau*seed(j*6.17)
          const len=.125+1.812*r*(1-(1-p)**1.841)
          a.copy(o).addScaledVector(X,len*Math.cos(phi)).addScaledVector(Z,(j%2?.937:-.937)+len*Math.sin(phi))
          b.copy(a).addScaledVector(X,.185*r*Math.cos(phi)).addScaledVector(Z,.212*r*Math.sin(phi))
          L.laser(a,b,.006+.008*(1-r),k*.835,C.lemon,6)
       }
       return
    }
    const radius=.577+5.423*(1-(1-p)**1.743)
    L.arc(o,X,Z,radius,.142,foam,.481*k,t*.65,tau,7,96)
    L.arc(o,X,Z,radius-.179,.029,C.teal,.712*k,-t,tau,1,94)
    P.arc(o,X,Z,radius-.216,.363,C.sea,.354*k,-t,tau,11,96)
    for(let i of [-1,1]){
       c.copy(o).addScaledVector(X,i*.91)
       L.arc(c,X,Z,.271+.654*radius,.051,C.ice,k*.74,0,tau,1,63)
       L.arc(c,X,Z,.343+.522*radius,.082,C.teal,k*.616,0,tau,7,68)
       for(let j=0;j<47;j++){
          const ang=(j+seed(j*.292)*.665)*tau/47
          const u=seed(i+j*1.71),h=seed(i-j*4.84),r=(.779+.224*h)
          const run=.326+(radius-.548)*.521*r
          const deflect=(.053+.143*u)*Math.sin(ang)
          v.copy(X).multiplyScalar(Math.cos(ang)).addScaledVector(Z,Math.sin(ang))
          a.copy(c).addScaledVector(v,run).addScaledVector(up,.001+.046*h)
          b.copy(a).addScaledVector(Z,.057*Math.cos(ang)).addScaledVector(X,-.059*Math.sin(ang))
          if(u>.1)L.spot(a,.153+.191*u,.03+.064*h,k*(.21+.454*u),foam,4,deflect)
          if(t>.93||u<.082)continue
          const l=sat((t-.049*u)*1.45)
          const height=Math.max(0,((departure?4.38:3.87)+2.13*u)*l-7.42*l*l)
          if(height<=.009)continue
          d.copy(a).addScaledVector(v,.215+.712*l)
          d.y+=height*(.479+.587*h)
          const sz=(1-.784*p)*(.018+.057*u)
          P.laser(a,d,sz*.791,.782*k,foam,6,sz*.953,.27*k)
          L.laser(a,d,sz,.872*k,C.pale,6,sz*.377,.442*k)
          L.spot(d,.054,.074,k*.644,C.pale)
          for(let w=0;w<3;w++){
             const toss=seed(w*.1317+j*2.51+i)
             b.copy(d).addScaledVector(v,(toss-.5)*.44)
             b.y+=.324*height*(.14+toss)
             const m=.006+.016*seed(w*53.153+j*1.621)
             L.spot(b,m*.814,m*(1.19+u),1.233*k,C.white,12,t*.7+ang)
          }
       }
    }
 }
 function stream(f,q,F){
   if(F.studio||q.water<.274||!q.onSea||q.speed<1.2||q.height>.29)return
   const v=soft(1.2,19.4,q.speed)*soft(.32,.88,q.water)*(1-soft(0,.29,q.height))
   const run=1.151+v*1.721+F.burn*1.55
   for(const h of f.side){
     const sg=h.sign
     for(let j=0;j<3;j++){
       L.begin(j===0?7:1)
       for(let i=0;i<=20;i++){
         const u=i/20,wave=.044*Math.sin(u*11-F.time*8+j*.91)
         const x=1.001+.853*u*u+j*.057+wave
         const along=.654-run*u
         a.copy(f.o).addScaledVector(f.X,x*sg).addScaledVector(f.Z,along)
         a.y=seaY+.028+.234*Math.sin(Math.PI*u)**2+wave*j-.049*j
         d.copy(f.X).multiplyScalar(sg*.727).addScaledVector(f.Y,.682)
         const size=j===0?.142:.018-.003*j
         const k=v*envelope(u,.03,.3,.552,1)
         L.section(a,d,size,j===2?k*.531:k*.962,j===0?C.teal:C.ice,u)
       }
     }
     L.star(h.bow,.188+.131*F.burn,v*.861,C.pale,.127*sg)
   }
 }
 function draw(f,q,F){
    for(let e of events)atomize(e)
    stream(f,q,F)
 }
 return {step,draw,wipe,get active(){return events.length>0}}
}

