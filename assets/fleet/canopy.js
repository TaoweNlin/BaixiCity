import {roofSkin} from './panels.js'
import {K,pi,hp} from './surface.js'
import {seq,mix,slide,shift,cubic,mirrorPod} from './detail.js'

const {paint,black,dark,slate,graphite,chrome,metal,rubber,smoke}=K
const sides=[-1,1]
// The roof edge, three-dimensional corner pillars and windshield seals
// use the same parametric boundary. No cylindrical rods at A and C.
export function compactCanopy(b,g,{W,suv,variant,tail,nose,back,fore,roof,cap,top,flank,lower,sedan=false,wagon=false}){
 const high=b.high,n=b.far?10:high?36:17,m=b.far?5:high?22:10
 const tone=suv||sedan||wagon?graphite:variant?K.milk:0x15263b
 const skin=(u,v)=>{
  const z=mix(back,fore,v),a=2*v-1
  const edge=(1-u*u),crown=Math.sin(pi*v)
  const w=W-cap-(suv?.042:.066)+(suv?.016:.019)*crown-(suv?.018:.039)*a**6
  const h=roof-(suv?.051:.073)+(suv?.015:.021)*crown
  return [w*u,h+edge*(suv?.034:.052),z+(suv?.056:.089)*a*edge]
 }
 const collar=(x,y,t)=>{
  const base=skin(x,y)
  const nx=x**7,nz=(2*y-1)**7,k=Math.hypot(nx,nz)||1
  const r=(suv?.031:.046)*Math.sin(t*hp)
  return shift(base,r*nx/k,-(suv?.036:.049)*(1-Math.cos(t*hp)),r*nz/k)
 }
 const roofEdge=(x,y)=>collar(x,y,1)
 if(!roofSkin(b,skin,tone))b.grid(seq(m,v=>seq(n,x=>skin(2*x-1,v))),tone,true)
 // Connected rounded roof returns and the rubber channel below the hem.
 for(const s of sides)for(const side of [false,true]){
  const edge=(q,t)=>side?collar(s,q,t):collar(2*q-1,s>0?1:0,t)
  b.grid(seq(n,u=>seq(b.far?2:high?8:4,t=>edge(u,t))),tone,side?s>0:s<0)
  if(b.far)continue
  b.grid(seq(n,u=>{
   const p=edge(u,1),dx=side?s:0,dz=side?0:s
   return [p,shift(p,0,-.009),shift(p,-.022*dx,-.023,-.022*dz)]
  }),black,side?s>0:s<0)
 }
 if(!suv){
  const panel=(x,v)=>shift(skin(x*(.762-.055*(2*v-1)**8),.134+.733*v),0,b.far?.007:.003)
  b.grid(seq(m,v=>seq(n,u=>panel(2*u-1,v))),smoke,true)
  if(!b.far)for(const s of sides){
   b.wire(seq(m,v=>panel(s,v)),.004,black,5)
   b.wire(seq(n,x=>panel(2*x-1,s>0?1:0)),.004,black,5)
  }
  if(!b.far)b.wire(seq(n,x=>panel(2*x-1,.638)),.006,slate,5)
 }
 const screen=(end,x,t)=>{
  const a=lower(end,x),c=roofEdge(x,end>0?1:0)
  const bend=Math.sin(pi*t)
  return shift(slide(a,c,t),x*bend*(suv?.013:.037),bend*(suv?.008:.02),
   end*(1-.82*x*x)*bend*(suv?.023:.056))
 }
 const side=(sign,u,t)=>{
  const z=mix(tail,nose,u)
  const a=[sign*flank(z,1),top(z),z],c=roofEdge(sign,u)
  return shift(slide(a,c,t),sign*Math.sin(pi*t)*(suv?.013:.037),Math.sin(pi*t)*(suv?.008:.02),0)
 }
 for(const sign of sides){
  const edge0=suv?.074:sedan?.152:.104,edge1=suv?.961:.955
  const pane=(q,t)=>side(sign,mix(edge0,edge1,q),t)
  g.grid(seq(m,t=>seq(n,q=>pane(q,t))),b.far?smoke:dark,sign>0)
  if(!b.far)for(const v of [0,1]){
   const line=seq(n,u=>pane(u,v))
   b.wire(line,v?.012:.014,black,high?8:5)
   if(!v)b.wire(line.map(p=>shift(p,sign*.007,.007)),.0052,suv?metal:chrome,6)
  }
  // Vertical laminations sit in an actual return, with an exterior black
  // frit and an inner support. Sail panels taper towards the roof.
  const posts=suv?[[.291,.343],[.581,.626]]:sedan?[[.482,.519]]:wagon?[[.219,.245],[.479,.514]]:[[.248,.293]]
  for(const [lo,hi] of posts){
   if(b.far){
    b.grid(seq(m,t=>[lo,hi].map(u=>shift(side(sign,u,t),.013*sign))),black,sign>0)
    continue
   }
   b.grid(seq(m,t=>{
    const extra=.009*(1-t)
    return [[lo-extra,.001],[lo,.009],[lo+.004,.013],[hi-.004,.013],[hi,.008],[hi+extra,.001]]
      .map(([q,x])=>shift(side(sign,q,t),sign*x))
   }),black,sign>0)
   b.grid(seq(m,t=>[shift(side(sign,lo,t),-sign*.026),shift(side(sign,hi,t),-sign*.026)]),graphite,sign>0)
   if(high)b.wire(seq(m,t=>shift(side(sign,hi-.006,t),sign*.012)),.0027,slate,5)
  }
  const limit=suv?.926:.906
  const width=(s,t)=>s>0?.949:limit
  const paneEnd=(x,t)=>screen(sign,x*width(sign,t),t)
  g.grid(seq(m,t=>seq(n,u=>paneEnd(2*u-1,t))),b.far?smoke:dark,sign<0)
  if(!b.far)for(const k of [0,1])b.wire(seq(n,q=>paneEnd(q*2-1,k)),k?.012:.016,black,high?9:6)
  for(const shoulder of sides){
   const rear=sign<0
   const start=rear?edge0:edge1
   const post=(q,t,offset=0)=>{
    const p0=side(shoulder,start,t),p1=side(shoulder,rear?.007:.992,t)
    const p2=screen(sign,shoulder*.995,t),p3=paneEnd(shoulder,t)
    const curve=cubic(p0,p1,p2,p3,q)
    const lift=Math.sin(q*pi)
    const bell=(rear?.016:.01)*lift+.004+offset
    return shift(curve,shoulder*bell*(1-q),-.009*(1-t)**4+.004*t**4,sign*bell*q)
   }
   const swatch=rear?paint:black
   if(b.far){
    b.grid(seq(m,t=>seq(3,q=>post(q,t))),swatch,sign*shoulder>0)
    continue
   }
   b.grid(seq(m,t=>seq(high?16:7,q=>post(q,t))),swatch,sign*shoulder>0)
   // Fold the pillar lips behind the glass and close the lower corners.
   for(const q of [0,1]){
    const seal=seq(m,t=>post(q,t,.001))
    b.wire(seal,.007,black,high?7:5)
    b.grid(seq(m,t=>[post(q,t),post(q,t,-.023)]),black)
   }
   for(const t of [0,1]){
    const a=post(0,t),c=post(1,t)
    b.grid(seq(high?16:7,q=>[post(q,t),shift(slide(a,c,q),0,t?.004:-.018)]),swatch)
   }
   if(high&&rear)b.wire(seq(m,t=>post(.84,t,.0026)),.0025,graphite,4)
  }
  const z=nose-(suv?.238:.287),base=side(sign,.916,.068)
  if(b.far){
   const center=[sign*(W+.066),top(z)+(suv?.146:.125),z]
   b.rod(base,center,.023,graphite,6)
   b.box(...center,suv?.269:.214,suv?.144:.118,.139,suv?graphite:sedan||wagon?paint:tone)
   b.box(center[0],center[1],z-.071,suv?.241:.185,suv?.12:.096,.01,K.mirror)
   if(suv){
    b.box(sign*.732,roof+.073,-.575,.053,.05,2.457,metal)
    for(const t of [.042,.481,.96])b.box(sign*.732,roof+.011,mix(back+.074,fore-.074,t),.069,.124,.129,graphite)
    if(variant)b.box(0,roof+.095,-.58+sign*.678,1.607,.056,.099,black)
   }
   continue
  }
  mirrorPod(b,sign,base,[sign*(W+.066),top(z)+(suv?.146:.125),z],{paint:suv?graphite:sedan||wagon?paint:tone,scale:suv?1.19:sedan||wagon?1.016:.913})
  const blade=t=>shift(screen(1,sign*.404-.288+.591*t,.048+.059*t),0,.007,.012)
  b.wire(seq(high?15:7,blade),.0069,rubber,6)
  b.wire([shift(screen(1,.419*sign,.013),0,.009,.01),shift(blade(.54),0,.004,.008)],.0084,graphite,7)
  if(high){
   b.wire(seq(10,u=>shift(blade(.188+.683*u),0,.005,.005)),.0037,metal,5)
   const pivot=blade(.501)
   b.rod(shift(pivot,0,-.014,.007),shift(pivot,0,.006,.009),.0132,black,12)
  }
  if(suv){
   const z0=back+.074,z1=fore-.074
   const rail=t=>[sign*.732,roof+.049+.026*Math.sin(pi*t),mix(z0,z1,t)]
   b.wire(seq(high?24:11,rail),.029,metal,high?14:8)
   for(const t of [.042,.481,.96]){
    const p=rail(t)
    b.box(p[0],p[1]-.053,p[2],.073,.132,.13,graphite,.021)
   }
   if(variant)b.box(0,roof+.095,-.58+sign*.678,1.607,.056,.099,black,.022)
  }
 }
 if(sedan)return
 // Roof extension tapers to a recessed high-mounted LED light guide.
 const lip=(u,d,y)=>shift(roofEdge(u*.949,0),0,.021+y+.022*(1-u*u),-d*(1-.289*u*u))
 if(b.far){
  b.grid(seq(n,t=>[[-.06,-.026],[.103,.025],[.184,.008],[.177,-.014],[-.05,-.026]].map(([d,y])=>lip(t*2-1,d,y))),tone)
  b.grid(seq(6,t=>[lip(t-.5,.187,.003),lip(t-.5,.187,-.012)]),K.redGuide)
  return
 }
 const profile=[[-.056,-.039],[-.061,-.016],[-.034,.004],[.021,.021],[.125,.028],[.166,.022],[.185,.008],[.184,-.005],[.17,-.019],[.032,-.026],[-.056,-.039]]
 b.grid(seq(n,t=>profile.map(([d,y])=>lip(2*t-1,d,y))),tone)
 for(const s of sides)b.face(profile.slice(0,-1).map(([d,y])=>lip(s,d,y)),tone)
 b.wire(seq(22,t=>lip(t-.5,.187,-.004)),.0086,K.redGuide,high?9:5)
 if(high){
  const wiper=q=>shift(screen(-1,.476-.814*q,.112+.078*q),0,.005,-.012)
  b.wire(seq(20,wiper),.0076,black,7)
  b.wire([shift(screen(-1,.254,.034),0,.003,-.014),shift(wiper(.437),0,.006,-.009)],.011,graphite,7)
 }
}
