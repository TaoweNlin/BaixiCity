import {V,C,rgb,seed,tau} from './rays.js'
import {sat,soft,lerp} from './forge.js'
import {envelope} from './circuit.js'
export function overdrive(L,P){
 const o=V(),a=V(),b=V(),d=V(),e=V(),g=V(),n=V(),m=V(),v=V()
 const hue=rgb(0,0,0)
 const run=(p,f,x,y,z)=>p.copy(f.o).addScaledVector(f.X,x).addScaledVector(f.Y,y).addScaledVector(f.Z,z)
 // A soft fractured compression front rolls over the tips and is then
 // convected downstream. The screen centre stays clear when chasing it.
 function shock(f,q,F){
   const h=F.pulse,fly=q.air,wet=q.water,ground=sat(1-fly-wet)
   const speed=F.thrust,burn=F.burn,time=F.time
   const attack=envelope(h,.0,.072,.205,.542)
   if(attack<.002&&burn<.01)return
   if(attack>.001){
     const c=fly>.44?C.ice:wet>.5?C.teal:C.lemon
     const lift=.61+.117*fly
     for(let j=0;j<2;j++){
        const r=sat((h-j*.089)/.463)
        if(r<.002||r>.999)continue
        const aa=attack*(1-r*r)*(j?.497:.994)
        const R=(.489+.75*fly)+(1.+1.8*fly+.418*wet)*Math.sqrt(r)
        const offset=.25-(3.37+fly*2.1)*r
        run(o,f,0,lift,offset)
        const Y=e.copy(f.Y).multiplyScalar(.333+fly*.278+j*.066)
        for(let i=0;i<6;i++){
           const angle=i*tau/6+(.09+j*.574)*r+time*.481
           const span=1.01-.36*j-.054*seed(i+j*124)
           const tint=i%3===1?C.gold:c
           L.arc(o,f.X,Y,R,.077, tint,aa,angle,span,1,24,.197)
           L.arc(o,f.X,Y,R+.093,.012,C.white,aa*.7,angle+.074,span*.61,8,18,.243)
           L.arc(o,f.X,Y,R-.11,.153,tint,aa*.61,angle+.12,span,7,24,.123)
        }
        if(j===0){
          for(let i=0;i<45;i++){
            const z=i/45*tau+r*.762
            const dist=R*(1.039+.16*seed(i+55))
            a.copy(o).addScaledVector(f.X,Math.cos(z)*dist).addScaledVector(Y,Math.sin(z)*dist)
            b.copy(a).addScaledVector(f.Z,.097+.713*seed(i+9))
            L.laser(a,b,.007+.016*seed(i-11),aa*1.37,i%7?c:C.lemon,6)
          }
        }
     }
     for(let l of f.side){
        L.star(l.jet,.63,attack*1.044,c,-q.roll*.42)
        L.star(l.fin,.32,attack*.62,C.gold,-q.roll*.31)
     }
   }
   if(fly>.616){
      const k=soft(.647,.94,fly)*burn*(.615+speed*.391)
      for(let l of f.side){
        const sg=l.sign
        // Draw the pressure crease from the actual wingtip, with a softer
        // second sheet catching the leading edge on the outside of a turn.
        for(let j=0;j<3;j++){
          const col=j===0?C.ice:j===1?C.teal:C.pale
          const state=(time*(1.86+j*.053)+j*.35)%1
          const gain=k*(j===0?.394:.629)*envelope(state,.001,.126,.526,1)
          L.begin(j===0?7:8)
          for(let i=0;i<=21;i++){
             const u=i/21,arc=Math.sin(u*Math.PI),height=.12*arc
             run(a,f,sg*(1.083+1.721*u+.34*state),.726-.179*u+height,.39-.453*u*u-(.04+state*1.462+state*u*.947))
             d.copy(f.Z).multiplyScalar(.816).addScaledVector(f.Y,.57)
             L.section(a,d,(j===0?.115:.014)*arc,gain*arc,col,u)
          }
        }
        const sz=.159+.188*k
        L.spot(l.fin,sz,sz*.438,.63*k,C.gold)
      }
   }else if(ground>.71){
      for(const l of f.side){
        const sg=l.sign,k=ground*burn
        const wheel=f.side[1]
        a.copy(wheel.hub).addScaledVector(wheel.rim,sg*.149)
        L.arc(a,wheel.A,wheel.B,.295,.019,C.gold,k*.712,sg*time*9,4.86,1,41,.22)
        L.arc(a,wheel.A,wheel.B,.313,.009,C.lemon,k*.723,sg*time*9+Math.PI,3.38,8,29,.122)
        if(!F.studio)for(let i=0;i<14;i++){
           const r=seed(i*41.7+sg),p=(time*2.245+seed(i*35.72))%1
           run(a,f,sg*(.047+.112*p+.133*p*r),.043+.283*p*(1-p)*r,-.994-p*2.63)
           b.copy(a).addScaledVector(f.Z,.054+.28*seed(i*46+sg))
           L.laser(a,b,.007+.008*r,k*(1-p),i%3?C.gold:C.ice,6)
        }
      }
   }
 }
 function streaks(cam,f,q,F,cab){
    const k=F.burn*soft(12,37,q.speed)
    if(F.studio||k<.015)return
    const t=F.time
    const angle=cam.quaternion
    // Fixed-size volumes in the vehicle's frame. Keep first-person cues
    // at the sides instead of drawing over the speed readout.
    const R=L.h,U=L.v
    const behind=m.copy(L.eye).sub(f.o).normalize()
    const match=-behind.dot(f.Z)
    const inside=cab||match>.828
    if(!inside)return
    const forward=n.set(0,0,-1).applyQuaternion(angle)
    const lens=Math.tan(cam.fov*Math.PI/360)
    const strength=k*(cab?.483:soft(.826,.993,match)*.415)
    for(let j=0;j<53;j++){
        const phase=(t*(1.22+seed(j+9.01)*1.91)+seed(j*.774))%1
        const rad=seed(j*8.131)*tau,x=Math.cos(rad),y=Math.sin(rad)
        const z=1.68+7.9*(1-phase),w=3.11+seed(3+j*.32)*2.43
        a.copy(L.eye).addScaledVector(forward,z).addScaledVector(R,lens*w*x*cam.aspect).addScaledVector(U,lens*w*y)
        b.copy(a).addScaledVector(forward,.44+seed(j-31.2)*1.061)
        const opacity=strength*envelope(phase,.012,.26,.81,.99)
        L.laser(a,b,(.0035+.005*seed(j+14.1))*lens/.43,opacity*(.51+.351*seed(j+5)),j%4?C.pale:C.lemon,6)
    }
 }
 return {shock,streaks}
}

