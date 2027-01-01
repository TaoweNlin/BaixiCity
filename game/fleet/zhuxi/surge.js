import {C,V,rgb,tau,seed} from './rays.js'
import {lerp,sat,soft} from './forge.js'
import {envelope} from './circuit.js'
const side=V(1,0,0),up=V(0,1,0),forward=V(0,0,1)
// The two long strokes wind in from the axles, then peel away from the
// sides like the split tail. They are drawn in the aircraft frame. Their
// displaced wake and the little broken pieces below use the flight history.
export function breakwater(L,P,kit){
 const A=V(),B=V(),E=V(),D=V(),a=V(),b=V(),c=V(),d=V(),n=V(),v=V(),tip=V(),tint=rgb(0,0,0)
 const vertex=(o,f,x,y,z)=>o.copy(f.o).addScaledVector(f.X,x).addScaledVector(f.Y,y).addScaledVector(f.Z,z)
 function pulse(center,X,Z,k,r,col,gold,angle,flat=false){
   if(k<.003)return
   const y=flat?.4:1
   P.arc(center,X,Z,r-.048,.143,C.ink,.271*k,angle,tau,11,80)
   L.arc(center,X,Z,r,.032+.014*k,col,k*.973,angle,tau,1,92)
   L.arc(center,X,Z,r-.042,.144*y,col,k*.496,-angle,tau,7,80)
   L.arc(center,X,Z,r+.085,.008,gold,k*.837,-angle,tau,8,90)
   for(let j=0;j<6;j++){
      let start=angle+j*tau/6
      if(j%2===0)L.arc(center,X,Z,r*.891,.045,gold,k*.68,start,.387,8,15,.257)
      L.arc(center,X,Z,r+.142,.057,col,k*.828,-start,.647,9,26,.119,12)
      L.arc(center,X,Z,r+.173,.0124,gold,k,start-.8,.293,8,13,.229)
      L.arc(center,X,Z,r-.176-j%2*.06,.0158,col,k*.64,start,1.13,8,24,.152)
   }
 }
 function eddy(f,t,k,sg,hot,winged){
   // A blade and its detached hairlines. Opacity and radius both fall
   // off towards the tip, keeping the mechanical silhouette readable.
   const gate=1-soft(.712,1,t)
   const spin=soft(.05,.823,t)*5.82-.761
   const span=lerp(.883,winged?2.318:1.54,soft(.107,.839,t))
   const p=1.33+.23*Math.sin(t*5)
   for(let i=0;i<3;i++){
      const broad=i===0,accent=i===2
      const offset=[0,-.073,.089,.187][i],parts=36
      const g=broad?P:L
      const reach=i===3?.851:i===2?.61:1
      const color=accent?C.gold:hot?C.lemon:C.ice
      g.begin(broad?11:accent?8:i===3?1:7)
      for(let j=0;j<=parts;j++){
         const u=j/parts
         const theta=spin-(1-u)*(3.741+.21*sg)*reach-i*.037
         const y=Math.sin(theta),x=Math.cos(theta)
         const opacity=soft(.012,.44,u)*(1-soft(.875,1,u))
         const r=span*(.742+.32*u)+offset
         const h=(.42+.232*t)+.358*Math.sin(theta*.752+.6)+i*.028+.087*Math.sin(t*13.+sg)
         vertex(a,f,sg*x*r,h,sg*y*(p+.39*u+offset))
         // Tangent across the slash is deliberately canted.
         d.copy(f.X).multiplyScalar(sg*x*.652).addScaledVector(f.Z,sg*y*.862).addScaledVector(f.Y,.643).normalize()
         const width=[.137,.136,.014,.019][i]*(.063+.951*opacity)
         const alpha=[.54,.94,.96,.774][i]*k*Math.min(1,opacity*2.9)
         tint.copy(broad?C.ink:color).lerp(broad?C.blue:accent?C.lemon:C.pale,soft(.54,.929,u))
         g.section(a,d,width,alpha,tint,u)
         if(i===1&&j===32)tip.copy(a)
      }
   }
   L.star(tip,.275,k*.941,hot?C.lemon:C.ice,.27)
   for(let j=0;j<14;j++){
      const w=seed(j+23*sg)
      const theta=spin-.23-w*2.731
      const z=Math.sin(theta),x=Math.cos(theta)
      const r=span*(.969+.286*seed(j*31.107))+.216*w
      const h=.38+.242*t+.375*Math.sin(.79*theta+.64)+.334*seed(j*41.43)
      vertex(a,f,sg*x*r,h,sg*z*(p+.44))
      b.copy(a).addScaledVector(f.X,-sg*z*.143).addScaledVector(f.Z,sg*x*.131).addScaledVector(f.Y,.047)
      L.laser(a,b,.006+.012*seed(8.1+j),k*(1-w*.79),j%4===1?C.lemon:C.white,6)
   }
 }
 function petals(f,F,sg,k){
   const t=F.t,air=F.seq.target===2,coast=F.seq.target===1
   const r=soft(.27,.846,t),time=F.time
   if(k<.001)return
   const start=sg>0?f.side[0]:f.side[1]
   const width=air?2.776:coast?1.645:1.233
   // A short fan of nested vanes, swept back from the mechanical blade.
   for(let i=0;i<4;i++){
      const prog=sat((t-.282-i*.029)*2.31)
      const hx=soft(.01,.421,prog)*(1-soft(.828,1.2,prog))
      if(hx<.02)continue
      const end=width*(.59+.51*r)-i*.169
      const z0=.3-i*.24,y0=.575-i*.071
      const dir=.213+i*.193
      for(let b=0;b<3;b++){
        const piece=b===0?P:L
        piece.begin(b===0?11:b===1?7:1)
        for(let j=0;j<=15;j++){
          const u=j/15,hx1=Math.sin(Math.PI*u)
          const x=sg*(.426+u*(end-.426)+.174*hx1)
          const y=y0+u*(.51+.42*prog)+.114*i*hx1+.039*b
          const z=z0-u*u*(.46+dir)+hx1*.15
          vertex(a,f,x,y,z)
          n.copy(f.Y).multiplyScalar(.58).addScaledVector(f.Z,.819)
          const size=(b===2?.023:.095)*Math.min(1,hx1*1.22)
          const col=b===0?C.ink:i===0&&b===2?C.gold:b===1?C.blue:C.ice
          if(b===2)a.addScaledVector(n,-.086*hx1)
          piece.section(a,n,size,hx*k*(b===0?.482:b===1?.687:1.19),col,u)
        }
      }
   }
 }
 function draw(f,q,F){
    const s=F.seq,t=F.t
    if(t>1.22||s.source===s.target)return
    const air=s.target===2,water=s.target===1,road=s.target===0
    const col=road?C.lemon:water?C.teal:C.ice,metal=road?C.ice:C.gold
    const p0=envelope(t,.01,.136,.195,.43)
    const flow=envelope(t,.135,.358,.635,.854)
    const push=envelope(t,.371,.568,.708,.884)
    const hit=envelope(t,.815,.891,.94,1.19)
    const rel=sat((t-.825)/.371)
    const away=F.studio?0:q.height
    if(p0>.01){
       const u=soft(.015,.393,t)
       E.copy(f.o)
       E.y=F.studio?.018:q.onSea?-.804:Math.max(f.o.y-5.86,f.o.y-away)+.062
       const waveHeight=F.studio?1:1-soft(1.685,5.8,away)
       if(waveHeight>.01)pulse(E,side,forward,p0*waveHeight,.811+u*1.567,col,metal,1.04*t,true)
       vertex(D,f,0,.677,-.36)
       L.spot(D,1.77,.137,.221*p0,col,4,.09)
       for(let i of [1,-1]){
          vertex(c,f,.223*i,.69,1.063)
          L.star(c,.394,p0*.87,col,.091)
       }
    }
    if(flow>.004){
       eddy(f,t,flow*.949,1,road,air)
       eddy(f,t,flow*.949,-1,road,air)
    }
    if(push>.01)for(let i of [1,-1])petals(f,F,i,push*(.761+.239*F.burn))
    if(hit>.002){
       vertex(D,f,0,.393-.154*rel,-.115)
       const r=lerp(air?1.41:.91,air?3.44:2.414,1-(1-rel)**2)
       pulse(D,f.X,f.Z,hit*(water&&q.onSea?.592:.873),r,col,metal,t*2.9)
       for(const i of [1,-1]){
         vertex(b,f,i*(air?1.34:water?.887:.518),.515,-.2)
         L.spot(b,.884,.167,.353*hit,col)
       }
       if(!road&&!(q.onSea&&water)){
          E.copy(f.o);E.y=F.studio?.027:q.onSea?-.788:f.o.y-away+.063
          const strength=hit*(1-soft(.29,1.4,away))
          if(strength>.002){
             L.arc(E,side,forward,r*.874,.154,col,strength,0,tau,7,101)
             L.arc(E,side,forward,r*.72,.024,C.ice,strength*.87,.49,tau,8,78)
             kit.spray(E,side,up,forward,rel,80,strength,76,1,1.495,.213)
          }
       }
    }
 }
 return draw
}

