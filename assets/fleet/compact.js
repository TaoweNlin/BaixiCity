import {bonnet} from './panels.js'
import {K,pi,hp,tau,clamp} from './surface.js';
import {driver} from './motors.js';
import {fleetSizes} from './anchors.js';
import {roundUnit,lightCassette,gateSpare} from './detail.js';
import {compactCanopy} from './canopy.js';

// Distinct traffic silhouettes share the panel sampling code. The short
// runabout has a deep wrap screen, the high-riding 4x4 uses almost flat
// glazing and a separate tail-mounted spare.
const {paint,accent,black,dark,slate,metal,rim,chrome,milk,warm,front,stop,turnL,turnR,rubber,smoke}=K;
const ends=[-1,1],seq=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n,i));
const mix=(x,y,t)=>x+(y-x)*t,sm=t=>t*t*(3-2*t),norm=(x,a,b)=>clamp((x-a)/(b-a),0,1);
const wire=(b,p,c=dark,r=.015,n=5)=>b.wire(p,r,c,n);
const rod=(b,a,d,c,r=.017,n=6)=>b.rod(a,d,r,c,n);
const shift=(p,x=0,y=0,z=0)=>[p[0]+x,p[1]+y,p[2]+z];
const styles={
 // Dashboard, wheel station, floor height, half-widths, axle spacing.
 suv:{r:.413,tire:.261,hub:.838,arch:.481,base:.25,A:1.4275,belt:1.173,roof:1.857,
  tail:-1.992,nose:1.071,back:-1.871,fore:.721,xRear:1.998,xFront:2.187,zRear:2.169,zFront:2.397,cap:.099,seatY:.712,seatZ:-.095},
 mini:{r:.295,tire:.187,hub:.724,arch:.348,base:.135,A:1.15,belt:.906,roof:1.466,
  tail:-1.428,nose:.911,back:-1.111,fore:.324,xRear:1.532,xFront:1.528,zRear:1.754,zFront:1.759,cap:.137,seatY:.482,seatZ:-.177}
};
export function compact(b,g,kind,variant){
 const suv=kind==='suv',far=b.far,glass=far?b:g,W=fleetSizes[kind].w*.5;
 const {r,tire,hub,arch,base,A,belt,roof,tail,nose,back,fore,xRear,xFront,zRear,zFront,cap,seatY,seatZ}=styles[kind];
 const top=z=>belt+(suv?.016:.043)*Math.sin(pi*norm(z,-xRear,xFront))
  -(suv?.091:.164)*sm(norm(z,suv?.93:.661,xFront))-(suv?.018:.06)*sm(norm(z,suv?-1.443:-1.262,-xRear));
 const width=z=>W-(suv?.052:.018)-(suv?.003:.021)*Math.cos(pi*norm(z,-A,A)-hp)-(suv?.012:.026)*(z/2)**4;
 const flank=(z,t)=>{
  const a=1-t;
  if(far)return width(z)-(suv?.018:.034)*a**6-(suv?.042:.067)*t**7+(suv?.009:.013)*Math.exp(-(((t-.718)*11)**2));
  const bend=Math.max(0,(t-(suv?.884:.793))/(suv?.116:.207));
  const fold=1-Math.sqrt(Math.max(0,1-bend*bend));
  const y=mix(base,top(z),t)
  const gap=Math.hypot(Math.abs(z)-A,Math.max(0,y-r))-arch
  const bulge=Math.exp(-((gap/(suv?.092:.119))**2))*(1-sm(norm(t,.71,.944)))
  const indent=Math.exp(-(((t-.387)*5.7)**2))*Math.exp(-((z/.69)**4))
  const chine=Math.exp(-(((t-.724)*13)**2))
  return width(z)-(suv?.021:.038)*a**5-(suv?.062:.109)*fold+
   (suv?.006:.009)*chine+(suv?.014:.019)*bulge-(suv?.006:.018)*indent-.005*Math.sin(pi*t)
 };
 const side=(s,z,t,d=0)=>[s*(flank(z,t)+d),mix(base,top(z),t),z];
 const point=(s,z,y,d=0)=>side(s,z,clamp((y-base)/(top(z)-base),0,1),d);
 const floor=z=>{
  const q=Math.abs(Math.abs(z)-A);
  if(q>=arch+.0001)return base;
  return r+Math.sqrt(Math.max(0,arch**2-q*q))
 };
 const zset=[-xRear,xFront,tail,nose,...seq(far?6:b.high?49:25,t=>mix(-xRear,xFront,t))];
 for(const s of ends){
  for(const k of ends)zset.push(s*A+k*(arch+.014));
  zset.push(...seq(far?6:b.high?42:23,t=>s*A+arch*Math.cos(pi*t)))
 }
 const zs=zset.filter(z=>z>=-xRear&&z<=xFront).sort((a,d)=>a-d).filter((z,i,a)=>!i||z-a[i-1]>.0004);
 const ts=far?[0,.46,.77,1]:b.high?[0,.021,.059,.118,.186,.259,.336,.41,.487,.581,.627,.668,.697,.718,.741,.762,.786,.819,.847,.88,.904,.928,.947,.965,.978,.987,.994,.998,.99979,1]:[0,.046,.096,.229,.427,.583,.677,.727,.788,.829,.889,.93,.962,.987,.998,1];
 b.box(0,base+.069,0,(hub-.18)*2,.172,suv?4.12:3.071,black);
 for(const s of ends){
  b.grid(zs.map(z=>{
   const f=(floor(z)-base)/(top(z)-base);
   return ts.map(t=>side(s,z,far?mix(f,1,t):t+f*(1-t)**1.227))
  }),paint,s<0);
  b.grid(zs.map(z=>[point(s,z,floor(z)),[s*(hub-.176),floor(z),z]]),rubber,s===1);
  b.grid(zs.map(z=>[[s*(hub-.188),base,z],[s*(hub-.188),top(z)-.011,z],side(s,z,1)]),dark,s===1);
  const sill=A-arch-.018;
  b.box(s*(W-.073),base+.063,0,.114,.128,2*sill,K.graphite,.021);
  if(suv)b.box(s*(W-.041),base+.022,0,.091,.047,2*sill,metal);
  for(const a of [-A,A]){
   const p=(t,d,k)=>point(s,a+(arch+k)*Math.cos(pi*t),r+(arch+k)*Math.sin(pi*t),d);
   const lip=suv?.061:.019;
   if(far)b.grid(seq(8,t=>[p(t,.002,lip),p(t,suv?.042:.025,lip*.71),p(t,lip,.003),p(t,lip-.014,-.019),p(t,-.062,-.021)]),suv?slate:black,s<0);
   else{
    const cross=suv?[[.002,.072],[.021,.071],[.038,.062],[.047,.048],[.055,.027],[.058,.011],[.052,-.003],[.032,-.009],[-.056,-.009]]:[[.001,.039],[.007,.033],[.014,.023],[.017,.012],[.016,.005],[.01,-.002],[-.023,-.004],[-.068,-.004]]
    const sections=seq(b.high?54:23,t=>cross.map(([d,k])=>p(t,d,k)))
    const endSlice=(sign,y)=>cross.map(([d,k])=>point(s,a+sign*(arch+k),y,d))
    sections.unshift(endSlice(1,base+.012),endSlice(1,r-.019))
    sections.push(endSlice(-1,r-.019),endSlice(-1,base+.012))
    const split=suv?6:5;
    b.grid(sections.map(q=>q.slice(0,split+1)),suv?K.graphite:paint,s<0)
    b.grid(sections.map(q=>q.slice(split)),black,s<0)
    if(b.high)wire(b,sections.map(row=>shift(row[suv?4:5],s*.001)),suv?metal:slate,.0028,5)
   }
   if(far)for(const k of ends)b.box(s*(W-.041),(base+r)*.5,a+k*arch,.083,r-base+.026,lip+.028,dark);
   if(!far&&suv)for(let j=0;j<6;j++){
    const q=p((j+.5)/6,.055,.021);
    rod(b,q,shift(q,.008*s),chrome,.012,6)
   }
  }
  // Rocker panels, door shuts, side rubbing mouldings and pull handles.
  const zLo=suv?-1.122:-.933,zHi=suv?.884:.669;
  if(far){
   for(const z of suv?[zLo,-.168,zHi]:[zLo,zHi])b.grid([.112,.441,.77,.93,1].map(t=>{
    const v=mix(clamp(z,-sill+.023,sill-.023),z,t*t)
    return [side(s,v-.0048,t,.008),side(s,v+.0048,t,.008)]
   }),K.graphite)
   for(const z of suv?[-.908,-.019]:[-.71])b.box(...side(s,z,suv?.81:.782,.014),.029,.038,.163,suv?K.graphite:metal)
   if(!suv)b.sideSign('arrow',point(s,-.432,.476,.011)[0],.476,-.432,.218,.066);
  }else{
   b.grid(seq(14,t=>{
    const z=mix(-sill+.025,sill-.025,t);
    return [side(s,z,.145,.008),side(s,z,suv?.224:.166,.008)]
   }),suv?slate:chrome,s===1);
   for(const z of suv?[zLo,-.168,zHi]:[zLo,zHi]){
    const cut=seq(b.high?51:21,u=>{
      const t=Math.sin(u*hp)
      const f=.112+.888*t
      const v=side(s,mix(clamp(z,-sill+.023,sill-.023),z,t**2),f,.0045)
      v[1]+=.0028*t**9;return v
     })
     wire(b,cut,black,.0035,b.high?6:4)
   }
   for(const z of suv?[-.908,-.019]:[-.71]){
    const h=suv?.81:.782,x=side(s,z,h,.014);
    wire(b,seq(5,t=>side(s,z-.081+.162*t,h,.012)),black,suv?.022:.018,6);
    rod(b,shift(x,.011*s,.007,-.059),shift(x,.011*s,.007,.059),suv?slate:chrome,suv?.015:.011,6)
   }
   if(suv){
    b.box((W-.014)*s,base+.134,0,.042,.087,1.637,slate);
    for(let j=-6;j<=6;j++)b.box(s*(W-.029),base+.066,.128*j,.058,.015,.019,dark);
    b.box(s*(W-.044),.931,1.204,.029,.126,.235,slate,.014);
    for(let j=0;j<4;j++)b.box(s*(W-.025),.924,1.13+j*.045,.011,.085,.014,metal,0,[-.19,0,0])
   }else{
    b.sideSign('arrow',point(s,-.432,.476,.006)[0],.476,-.432,.218,.066);
    b.box(s*(W-.046),.184,0,.047,.036,1.438,accent)
   }
  }
 }
 {
  const lower=(s,x)=>{
   const z=s>0?nose:tail,v=1-x*x;
   return [x*flank(z,1),top(z)+v*(suv?.024:.041),z+s*v*(suv?.044:.071)]
  }
  compactCanopy(b,glass,{W,suv,variant,tail,nose,back,fore,roof,cap,top,flank,lower})
  for(const s of ends)endsPanel(b,s,{g,suv,far,variant,base,edge:s>0?xFront:-xRear,zMax:s>0?zFront:zRear,origin:s>0?nose:tail,flank,lower,top,ts})
 }
 if(!far){
  const dash=nose-.154,y=top(nose)-.02;
  b.box(0,y,dash,2*W-.318,.162,.39,slate,.035);
  b.box(0,y+.072,dash-.186,.388,.149,.049,black,.021);
  b.endSign('speed',0,y+.068,dash-.213,.333,.109,-1,true);
  b.ring(.375,y-.012,dash-.284,.149,.016,dark,[.46,0,0],18,5);
  rod(b,[.375,y-.019,dash-.284],[.375,y-.05,dash],slate,.038,8);
  for(const s of ends)for(const z of [seatZ,suv?-.955:-.825]){
   b.box(s*.362,seatY+.161,z,.434,.528,.128,slate,.051,[-.099,0,0]);
   b.box(s*.362,seatY+.521,z-.037,.258,.193,.14,dark,.061);
   b.box(s*.362,seatY,z+.179,.436,.134,.388,slate,.041)
  }
  driver(b,seatZ,seatY,dash,y,variant,false);
 }
 return {axles:[{x:hub,r,w:tire,z:-A},{x:hub,r,w:tire,z:A,front:true}]}
}
const NAVY=0x0f233a;
function endsPanel(b,s,{g,suv,far,variant,base,edge,zMax,origin,flank,lower,top,ts}){
 const forward=s>0,h=top(edge)-base,E=Math.abs(edge),Z=zMax-E;
 let lastT,w,z
 const p=(u,t,d=0)=>{
  if(t!==lastT){
    lastT=t;w=flank(edge,t)
    const upper=norm(t,suv?.861:.795,1),roll=1-Math.sqrt(Math.max(0,1-upper*upper))
    z=Z-(far?(suv?.031:.069)*t**8:(suv?.084:.119)*roll+.017*t**5)-(suv?.033:.074)*(1-t)**5
  }
  const f=Math.max(0,1-u*u),x=u*(w+d);
  return [x,base+h*t+t*(suv?.018:.028)*f,s*(E+z*f**(suv?.284:.429)+Math.sqrt(f)*d)]
 };
 const controlHood=(u,t,d=0)=>{
  const z=mix(origin,edge,t),x=u*flank(z,1),a=lower(s,u),e=p(u,1);
  const crest=(1-u*u)*(mix(suv?.024:.041,suv?.018:.028,t)+Math.sin(t*pi)*(suv?.009:.031));
  return [x,top(z)+crest+d,z+(1-t)*(a[2]-origin)+(e[2]-edge)*t**2.14]
 };
 const samples=far?14:b.high?94:44,curve=x=>Math.sin((x*2-1)*hp);
 const lensX=suv?.742:forward?.692:.716,lensY=suv?.615:forward?.697:.629;
 const rx=suv?.141:forward?.178:.134,ry=suv?.132:forward?.122:.147
 const inset=(u,t)=>{
  if(far||suv&&!forward)return 0
  const arc=Math.hypot((Math.abs(u)-lensX)/rx,(t-lensY)*h/ry)
  return -.052*(1-sm(norm(arc,.76,1.079)))
 }
 const ys=far?ts:[...ts,...seq(b.high?43:19,t=>.297+t*.585)].sort((a,b)=>a-b).filter((y,k,a)=>!k||y>a[k-1]+.0001)
 b.grid(ys.map(t=>seq(samples,x=>p(curve(x),t,inset(curve(x),t)))),paint,s<0);
 const hood=bonnet(b,controlHood,paint,forward,'compact')||controlHood
 if(hood===controlHood)b.grid(seq(far?3:b.high?28:12,t=>seq(far?14:b.high?54:28,x=>hood(curve(x),t))),paint,forward);
 const strip=(a,c,lo,hi,col,d=.014)=>{
  b.grid(seq(far?9:22,t=>{
   const x=mix(a,c,t);return [p(x,lo,d),p(x,hi,d)]
  }),col,forward)
 };
 const badge=(q,t,y,d=.032)=>p(q,t+y/h,d);
 const lens=(x,y,a,bh,outer,inside,emit)=>{
  if(!far){
   const side=Math.sign(x)
   roundUnit(b,g,(dx,dy,d)=>badge(lensX*side+rx*dx,lensY,ry*dy,d),{side,forward,truck:suv});return
  }
  return lowLens(lensX*Math.sign(x),lensY,rx,ry,outer,inside,emit)
 }
 const lowLens=(x,y,rx,ry,outer,inside,emit)=>{
  const ring=(t,k,d)=>badge(x+rx*Math.cos(t*tau)*k,y,ry*Math.sin(t*tau)*k,d);
  const shell=(a,d,k,m,c)=>b.grid(seq(far?10:24,t=>[ring(t,a,k),ring(t,d,m)]),c,forward);
  shell(1.082,.958,.006,.03,outer);
  shell(.966,.846,.031,.037,slate);
  shell(.855,.686,.038,.04,emit);
  shell(.692,.238,.041,.052,forward?K.optic:inside);
  shell(.242,0,.053,.054,inside);

 };
 if(suv){
  strip(-.986,.986,.016,.278,slate,.018);
  strip(-.699,.699,.008,.091,metal,.026);
  if(forward){
   strip(far?-.88:-.579,far?.88:.579,.398,.822,dark,.02);
   strip(-.544,.544,.457,.786,slate,.024);
   if(far){
    strip(-.854,.854,.812,.849,metal,.023)
    for(let j=-4;j<=4;j++)strip(j*.11-.028,j*.11+.028,.463,.782,black,.038)
    b.endSign('deck',0,.773,2.447,.219,.087,1,true)
   }else{
    strip(-.854,.854,.812,.849,metal,.023);
    strip(-.84,.84,.371,.404,metal,.019);
    for(let j=0;j<9;j++)strip(-.533,.533,.465+j*.036,.476+j*.036,K.graphite,.03);
    for(let j=-4;j<=4;j++){
     const x=.11*j;
     b.box(x,.773,2.415-.084*x*x,.057,.241,.041,black,.021,[0,.12*x,0]);
     b.box(x-.026,.773,2.432-.082*x*x,.009,.198,.011,metal,0,[0,.12*x,0])
    }
    b.box(0,.77,2.437,.224,.084,.013,dark);
    b.endSign('deck',0,.773,2.447,.219,.087,1,true)
   }
   for(const q of ends){
    lens(.729*q,.615,.147,.131,black,NAVY,front);
    if(!far){

     b.grid(seq(b.high?23:11,u=>seq(b.high?22:12,v=>{
      const x=q*mix(.566,.885,u),t=mix(.399+.026*u*u,.821-.017*u*u,v)
      return p(x,t,.009+inset(x,t))
     })),dark)
     lightCassette(b,g,(u,v,d)=>p(q*mix(.911,.971,u),mix(.441,.786,v),d),{side:q,front:true,rows:8,small:true})
     strip(.679*q,.851*q,.102,.213,black,.024);
     wire(b,seq(8,t=>p(q*(.703+.107*t),.152,.032)),warm,.013);
     const pt=p(.491*q,.128,.053);
     b.ring(...pt,.039,.013,accent,[0,0,0],12,4);
     wire(b,seq(9,t=>hood(q*(.63+.093*t),t,.005)),slate,.0047);
     wire(b,seq(9,t=>hood(q*.434,t,.012)),paint,.014)
    }
   }
   const v=p(0,.163,.024);b.box(0,v[1],v[2],.437,.148,.042,dark);
   b.endSign('private',0,v[1],v[2]+.024,.416,.112,1)
  }else{
   for(const q of ends){
    if(far){
     strip(q*.737,q*.919,.319,.918,black,.021);
     strip(q*.783,q*.876,.384,.861,stop,.024)
    }else{
     lightCassette(b,g,(u,v,d)=>p(q*mix(.721,.919,u),mix(.305,.911,v),d),{side:q,rows:8})
     const lower=p(q*.674,.536,.023)
     b.box(...lower,.067,.124,.032,K.graphite,.007)
     for(const h of [-.037,.037])b.rod(shift(lower,0,h,-.011),shift(lower,0,h,-.024),.008,metal,8)
    }
   }
   // A recognisable, full-diameter spare on the rear swing gate.
   const X=-.072,Y=.945;
   const disc=(r,z,depth,col,n=24)=>rod(b,[X,Y,z],[X,Y,z-depth],col,r,n);
   if(far){
    disc(.396,-2.172,.232,rubber);disc(.331,-2.391,.025,metal);disc(.297,-2.417,.008,paint)
    b.endSign('deck',X,Y,-2.428,.33,.121,-1)
    b.endSign('private',.36,.399,-2.21,.406,.11,-1)
   }else{
    gateSpare(b,X,Y)
    const v=p(.36,.166,.027);
    b.box(.36,v[1],v[2],.476,.138,.053,black);
    b.endSign('private',.36,v[1],v[2]-.031,.402,.109,-1);
    b.box(.508,.937,-2.177,.201,.051,.053,dark,.018);

    for(const q of ends){
     wire(b,seq(9,t=>p(.643*q,.312+.657*t,.007)),black,.0054);
     b.box(.681*q,.358,-2.197,.203,.102,.067,dark,.018);
     b.box(.681*q,.367,-2.23,.117,.023,.015,stop)
    }

   }
  }
 }else{
  strip(-.937,.937,.011,.098,dark);
  if(forward){
   for(const q of ends){
    if(far){
     strip(.693*q,.853*q,.233,.371,K.graphite,.013)
     strip(.702*q,.846*q,.311,.339,q===1?turnL:turnR,.018)
    }
    lens(q*.713,.693,.188,.113,chrome,dark,front);
    if(!far){
     const vent=(t,r,d)=>p(q*(.647+.234*t),.173+.218*r+.031*t+.037*(1-r)*t,d)
     b.grid(seq(12,u=>seq(4,r=>vent(u,r,.006))),K.graphite,q>0)
     for(const m of [0,1])wire(b,seq(14,t=>vent(t,m,.011)),slate,.0048)
     for(let m=0;m<3;m++)wire(b,seq(11,t=>vent(.076+.848*t,.24+.199*m,.012)),metal,.0033)
     wire(b,seq(16,t=>vent(.053+.88*t,.791,.014)),q===1?turnL:turnR,.0058,b.high?8:4);
     wire(b,seq(24,t=>hood(q*(.643-.109*t+.036*Math.sin(pi*t)),.029+.819*t,.003)),black,.0027,5)
    }
   }
   b.grid(seq(far?8:20,t=>{
    const x=(2*t-1)*.621,high=.409-.164*x*x;
    return [p(x,.126+.311*x*x,.017),p(x,high,.017)]
   }),black,forward);
   if(!far){
    wire(b,seq(18,t=>p(mix(-.622,.622,t),.126+.311*mix(-.622,.622,t)**2,.025)),chrome,.008);
    for(const q of ends){
     for(let j=0;j<4;j++)wire(b,seq(4,t=>p(q*(.336+.203*t),.228+j*.039+.023*t,.024)),metal,.0045);
     wire(b,seq(11,t=>p(q*(.101+.367*t),.68-.045*t,.017)),chrome,.008)
    }
    wire(b,seq(45,t=>hood((t*2-1)*.534,.885-.037*(t*2-1)**8,.002)),black,.0027);
    const a=p(0,.674,.014);rod(b,p(0,.674,.0004),a,chrome,.052,b.high?36:16);rod(b,a,shift(a,0,0,.005),dark,.043,b.high?34:13);b.endSign('deck',0,a[1],a[2]+.007,.104,.037,1,true)
   }
  }else{
   for(const q of ends){
    lens(q*.757,.637,.111,.144,black,0x500919,stop);
    if(!far){

     wire(b,seq(13,t=>p(q*(.691+.2*t),.261-.021*t,.017)),stop,.008)
    }
   }
   strip(-.533,.533,.167,.394,slate,.011);
   if(!far){
    const lip=(u,a,d)=>p(u*.86,.135+.148*u*u+a,d)
    b.grid(seq(25,t=>[lip(t*2-1,-.046,.008),lip(t*2-1,.013,.017),lip(t*2-1,.069,.003)]),K.graphite)
    wire(b,seq(25,t=>lip(t*2-1,-.036,.019)),metal,.0047)
    for(const s of ends){
     const seam=(t)=>p(s*(.548-.087*t+.022*Math.sin(t*pi)),.445+.553*t,.003)
     wire(b,seq(b.high?29:12,t=>seam(Math.sin(t*hp))),black,.0032)
     wire(b,seq(13,q=>hood(s*(.461+.154*q),1-q,.003)),black,.0032)
    }
   }
   {
    b.endSign('cycle',0,p(0,.742)[1],p(0,.742,.019)[2],.281,.072,-1);
    wire(b,seq(14,t=>p(mix(-.661,.661,t),.919-.028*mix(-.661,.661,t)**2,.017)),slate,.005);
    wire(b,seq(15,t=>p(mix(-.608,.608,t),.477,.018)),chrome,.009)
   }
  }
  {
   const a=p(0,.256,.024);
   b.box(0,a[1],a[2],.427,.137,.026,black);
   b.endSign('private',0,a[1],a[2]+s*.016,.388,.113,s)
  }
 }
}
