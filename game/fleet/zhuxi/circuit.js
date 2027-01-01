import {V,C,rgb,seed,tau} from './rays.js'
import {soft,sat,lerp} from './forge.js'
export const envelope=(t,a,b,c,d)=>soft(a,b,t)*(1-soft(c,d,t))
// Bursts are evaluated at sequence time so the workshop can scrub the
// mechanism back and forth with exactly the same debris paths.
export function engrave(L,P){
 const a=V(),b=V(),e=V(),g=V(),z=V(),old=V(),n=V(),hit=V(),v=V()
 const color=rgb(0,0,0)
 function turn(p,o,A,B,r,angle){
   return p.copy(o).addScaledVector(A,r*Math.cos(angle)).addScaledVector(B,r*Math.sin(angle))
 }
 function dial(o,A,B,r,angle,k,cyan,full=false,teeth=34){
    if(k<.004)return
    const brass=cyan?C.gold:C.ice,edge=cyan?C.ice:C.lemon,beam=cyan?C.sea:C.amber
    P.arc(o,A,B,r,.048,C.ink,.45*k,angle,tau,11,49)
    L.arc(o,A,B,r,.045,edge,k*.68,angle,tau,1,55)
    L.arc(o,A,B,r*.841,.018,beam,k*.735,angle,tau,1,47)
    L.arc(o,A,B,r*1.083,.027,edge,k*.794,-angle,tau,9,66,0,teeth)
    const m=full?4:3
    for(let j=0;j<m;j++){
       const t=angle+j*tau/m
       L.arc(o,A,B,r*1.201,.013,brass,k*1.06,t,.892,8,11,.107)
       L.arc(o,A,B,r*1.228,.004,brass,k*.718,t+.39,.63,8,9,.116)
       L.arc(o,A,B,r*.739,.035,beam,k*.817,-t,.917,7,16,.163)
       turn(a,o,A,B,r*1.203,t+.916)
       L.spot(a,.083,.081,k*.75,brass)
       for(let i=0;i<2;i++){
         const u=t-.272+.103*i
         turn(a,o,A,B,r*1.145,u);turn(b,o,A,B,r*1.29,u+.061)
         L.laser(a,b,.012,k,brass,8)
       }
    }
 }
 function spray(o,X,Y,Z,life,count,power,id,tone=0,scale=1,bend=0){
   if(power<.002||life<0||life>1.28)return
   for(let i=0;i<count;i++){
     const key=id*127.22+i*9.376
     let t=(life-.218*seed(key+1.4))*(.99+.337*seed(key+.82))
     if(t<0||t>1)continue
     let arc=seed(key)*tau+t*bend
     const elevation=seed(key+2),v0=seed(key+3.31)
     const dist=.134+(1-(1-t)**1.84)*(.36+1.47*v0)
     const rad=dist*scale
     const rise=(.124+1.11*elevation)*scale
     const yaw=seed(key+9)*.6-.3
     v.copy(X).multiplyScalar(Math.cos(arc)).addScaledVector(Z,Math.sin(arc))
     a.copy(o).addScaledVector(v,rad).addScaledVector(Y,rise*t-1.06*t*t*scale)
     const lifeWeight=power*envelope(t,0,.065,.44,1)
     if(lifeWeight<.009)continue
     const size=(.004+.014*seed(key+5))*scale*(1-.677*t)
     const length=(.035+.31*seed(key+3.433))*(1-t*.7)*scale
     b.copy(a).addScaledVector(v,length).addScaledVector(Y,length*(rise/scale-.81*t+yaw))
     const cold=tone===1||tone===0&&i%4>0
     const col=cold?(i%5?C.ice:C.white):i%3?C.lemon:C.gold
     L.laser(a,b,size,lifeWeight*1.87,col,6)
     if(i%3===0){
        L.spot(b,size*5,size*4,lifeWeight*.539,col)
        L.spot(b,size*1.7,size*.88,lifeWeight*.976,col,12,arc+t*7)
     }
     if(i%11===1)L.star(a,size*(5+v0*3),lifeWeight*.788,col,arc+life)
   }
 }
 function filament(o,p,X,Y,Z,phase,span,k,sg,col,seed0=0){
    if(k<.008)return
    const dir=z.subVectors(p,o),r=Math.sqrt(dir.lengthSq())
    if(r<.1)return
    old.set(0,0,0);L.begin(1)
    for(let j=0;j<=21;j++){
       const t=j/21,u=4*t*(1-t)
       const w=t*12.7+phase+sg
       const amp=span*u
       a.copy(o).lerp(p,t).addScaledVector(Y,amp*(.43+.147*Math.sin(w+t*13.38)))
        .addScaledVector(X,sg*amp*(.681+.131*Math.cos(w*1.14)))
       const noise=seed(j*8.316+Math.floor(phase*1.67)*.467+seed0*164)
       a.addScaledVector(Z,u*(noise-.5)*.09).addScaledVector(Y,u*(noise-.5)*.107)
       const normal=L.face(a,dir,old);old.copy(normal)
       L.section(a,normal,.017+.016*u,k*(.437+.513*noise),col,t)
    }
 }
 function charge(f,F){
   const t=F.t,s=F.seq,landing=s.target===0
   const air=s.target===2,water=s.target===1
   const q=F.q,time=F.time,start=s.source===0
   const fold=landing?1-t:t,axisTime=landing?-t:t
   const wheel=(start||landing?1:.33)*envelope(fold,.005,.109,.407,.719)
   const duct=soft(.23,.732,q.air)
   const field=envelope(t,.027,.174,.789,.941)
   const peak=envelope(t,.786,.897,.911,1.059)
   const hitTime=t-.871
   const force=soft(.11,.76,q.air)
   for(let i=0;i<2;i++){
     const h=f.side[i],sg=h.sign
     if(wheel>.003){
       const radius=i?.338:.31
       for(const out of [-1,1]){
         e.copy(h.hub).addScaledVector(h.rim,(i?.145:.122)*out)
         const side=L.eye.clone().sub(e).dot(h.rim)*out
         const k=wheel*(side>-1?1:.56)
         dial(e,h.A,h.B,radius,sg*(axisTime*8.33+.712)*out,k,landing?false:i===0,false,40)
         turn(a,e,h.A,h.B,radius*1.206,out*(t*11.8+sg))
         L.star(a,.201,k*.997,C.lemon,.324*sg)
       }
       L.spot(h.hub,.61,.51,wheel*.446,landing?C.amber:C.ice)
       spray(h.hub,f.X,f.Y,f.Z,(fold-.086)/.539,29,wheel,32+i,-1,.81)
     }
     if(duct>.003){
       const pulse=duct*(.556*field+peak*.862)
       const twist=sg*(time*4.33+.224)
       const radial=.275
       const on=f.Y
       e.copy(h.fan)
       const steady=duct*(.209+.153*F.thrust+.514*F.burn)
       L.arc(e,f.X,f.Z,.304,.024,C.ice,steady,twist,tau,1,54)
       L.arc(e,f.X,f.Z,.258,.073,C.sea,steady*.64,twist,tau,1,42)
       for(let j=0;j<3;j++){
         L.arc(e,f.X,f.Z,.273,.017,C.ice,steady*1.46,twist+tau*j/3,1.38,8,16,.37)
       }
       if(pulse>.007){
         g.copy(e).addScaledVector(on,.027+.038*field)
         dial(g,f.X,f.Z,.339+.092*peak,-twist,pulse,true,true,55)
         L.star(e,.311,pulse*.871,C.ice,sg*.4)
       }
       if(F.thrust<.771){
         const vent=(1-soft(.15,.77,F.thrust))*duct
         for(let j=0;j<3;j++){
            const frac=(time*1.93+j/3)%1
            g.copy(e).addScaledVector(f.Y,-.376-frac*.916)
            if(!F.studio||g.y>-.03)L.arc(g,f.X,f.Z,.238+.213*frac,.024+frac*.016,C.teal,(1-frac)*vent*.536,twist+j,4.24,1,25,.176)
         }
       }
     }
     if(t>=1.192)continue
     // Charge jumps to the moving hinge. It never runs through the head.
     const where=air||s.source===2?h.fan:h.bow
     if(field>.001){
        e.copy(f.o).addScaledVector(f.X,.25*sg).addScaledVector(f.Z,.368).addScaledVector(f.Y,.784)
        g.copy(where)
        const a1=air||s.source===2?soft(.141,.516,q.air):soft(.157,.54,q.water)
        filament(e,g,f.X,f.Y,f.Z,t*18.67,.238,field*a1,sg,C.ice,i)
        if(force>.04){
           hit.copy(h.tip).lerp(h.bow,.318*(1-q.air))
           filament(g,hit,f.X,f.Y,f.Z,12.81*t,.293,field*force*.976,sg,C.gold,i+.43)
        }
        L.star(h.fin,.283,field*.927,C.gold,.191*sg)
        const leading=air?h.tip:water?h.bow:h.hub
        const opening=air?soft(.37,.79,t):water?soft(.21,.61,t):soft(.339,.653,t)
        L.star(leading,.386,field*opening*.98,water?C.ice:C.lemon,.226*sg)
     }
     const port=air?h.tip:water?h.bow:h.hub
     if(peak>.006){
        L.star(port,.639,peak*1.271,landing?C.lemon:C.ice,.214*sg)
        L.star(h.jet,.386,peak*.833,C.white,.068)
     }
     spray(port,f.X,f.Y,f.Z,(hitTime+.031)/.317,33,1.08,sg*63,landing?-1:0,.8,.254*sg)
     if(air)spray(h.fan,f.X,f.Y,f.Z,(t-.575)/.33,29,.997,sg*47,0,.83,.6*sg)
   }
 }
 return {charge,dial,spray,filament}
}
