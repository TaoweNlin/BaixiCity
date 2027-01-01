import {Batch,K,hp,tau,pi,clamp} from './surface.js';
import {sheetMetal} from './form.js';
import {compactCanopy} from './canopy.js';
import {mirrorPod,lightCassette} from './detail.js';
import {fleetSizes} from './anchors.js';
const {paint,accent,black,dark,slate,metal,rim,chrome,milk,front,marker,stop,turnL,turnR,rubber,warm,teal}=K;
const mix=(a,b,t)=>a+(b-a)*t;
const ramp=(x,a,b)=>clamp((x-a)/(b-a),0,1);
const series=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n,i));
// A body is built around two true arch openings. Distinct roof, glazing,
// windscreen and sill sections share their outer boundary exactly.
export function car(b,windows,kind,variant){
 const van=kind==='van',taxi=kind==='taxi',far=b.far,glass=far?b:windows;
 const {w,h,l}=fleetSizes[kind],X=w*.5,Z=l*.5;
 const R=van?.371:taxi?.332:.32,A=van?1.593:taxi?1.418:1.239;
 const wheels=[-A,A],arch=R+(van?.079:.065),base=van?.215:.161;
 // Hood, windscreen lower corners, roof perimeter. The cargo box takes the
 // rear three fifths of the van, the saloon keeps a short independent trunk.
 const cabin=van?[.623,.731,1.722,2.191,2.16]:taxi?[-1.756,-.962,.312,1.226,1.363]:[-1.633,-1.306,.599,1.298,1.481];
 const [tail,rd,fd,nose,H]=cabin;
 const edgeWidth=X-(van?.124:.188);
 const {belt,width,ledge,endP,sidePoint,sideAt}=sheetMetal(b,{X,Z,R,A,arch,base,w,l,van,taxi,tail,nose,variant,g:windows});
 const roofWidth=z=>edgeWidth+.034*Math.sin(pi*ramp(z,rd,fd));
 const roofH=z=>H+.024*Math.sin(pi*ramp(z,rd,fd));
 const axles=wheels.map((z,i)=>({z,r:R,w:van?.234:.212,x:X-.111,front:i===1}));
 b.box(0,.245,0,w-.51,.134,l-.413,black);
 b.box(0,.319,0,w-.285,.194,2*(A-arch),dark);
 // Glazing. Border pieces stay on the surface so adjacent framing and glass
 // do not expose sky when the player looks down from the station stairs.
 const pane=(u,t,s)=>{
   const low=mix(tail,nose,u),high=mix(rd,fd,u);
   return [s*(mix(ledge(low),roofWidth(high),t)+.026*Math.sin(t*pi)),mix(belt(low),roofH(high)-.048,t),mix(low,high,t)]
 };
 const screen=(u,t,s)=>{
   const x=u*2-1,z=s>0?nose:tail,high=s>0?fd:rd;
   const p=endP(x,z,s);
   return [x*(mix(ledge(z),edgeWidth,t)+.026*Math.sin(t*pi)),mix(p[1],H-.048,t),mix(p[2],high,t)+s*.067*(1-x*x)*Math.sin(t*pi)]
 };
 if(!van){
  compactCanopy(b,glass,{W:X,suv:false,sedan:taxi,wagon:!taxi,variant,tail,nose,back:rd,fore:fd,roof:H+.056,cap:.149,top:belt,flank:ledge,lower:(s,x)=>endP(x,s>0?nose:tail,s)})
 }else{
 b.loft([[rd-.036,edgeWidth-.068,H-.051,H-.017,.015],[rd+.029,edgeWidth+.016,H-.061,H+.01,.027],
  [mix(rd,fd,.35),edgeWidth+.044,H-.043,H+.058,.047],[mix(rd,fd,.72),edgeWidth+.041,H-.043,H+.059,.046],
  [fd-.022,edgeWidth+.024,H-.059,H+.017,.026],[fd+.048,edgeWidth-.042,H-.053,H-.012,.016]],van?paint:slate,far?1:3);
 for(const s of [-1,1]){
  glass.grid(series(far?2:b.high?25:9,t=>series(far?3:b.high?27:9,u=>pane(u,t,s))),far?K.smoke:dark,s===1)
  b.wire(series(far?3:8,u=>pane(u,0,s)),.035,black,5)
  b.wire(series(6,u=>pane(u,1,s)),.036,dark,5)
  for(const u of [0,1]){
   const major=series(far?2:b.high?24:9,t=>pane(u,t,s));
   if(!far&&u===1){
    b.grid(series(b.high?23:10,t=>series(b.high?13:5,k=>{
     const side=pane(1-.086*k,t,s)
     const front=screen((s+1)*.5-.028*s*(1-k),t,1)
     return [mix(front[0],side[0],k)+s*(.011+.021*Math.sin(pi*k)),side[1],mix(front[2],side[2],k)+.016*(1-k)]
    })),paint)
   }
   b.wire(major,u===1?.024:.052,u===1?dark:paint,b.high?13:7)
  }
  if(!van||s>0){
   glass.grid(series(far?2:b.high?26:10,t=>series(far?3:b.high?36:13,u=>screen(u,t,s))),far?K.smoke:dark,s<0);
   b.wire(series(far?3:9,u=>screen(u,1,s)),.034,black,5);
   b.wire(series(far?3:9,u=>screen(u,0,s)),.03,dark,5)
  }
 }
 if(!far)for(const s of [-1,1]){
  const mz=nose-.276,my=belt(mz)+.109;
  mirrorPod(b,s,[s*(X-.099),my-.079,mz-.041],[s*(X+.073),my+.011,mz],{paint,scale:1.188})
 }
 }
 if(far){
  if(van){
   b.loft([[-Z+.073,X-.046,.909,h-.098,.06],[-Z+.181,X-.011,.909,h-.028,.08],[.718,X-.015,1,h-.064,.08]],paint,1);
   b.box(0,1.606,-Z+.029,1.749,1.277,.091,metal)
   b.box(0,h,.293,.776,.067,.501,dark)
   for(const sign of [-1,1]){
    b.box(.432*sign,1.61,-Z-.015,.831,1.21,.036,paint)
    b.box(.357*sign,1.551,-Z-.049,.032,1.019,.034,metal)
    b.box(.714*sign,h-.004,-.762,.061,.046,2.95,slate)
    b.box(.902*sign,1.28,-Z-.049,.108,.57,.025,black)
    b.box(.902*sign,1.28,-Z-.065,.071,.491,.019,stop)
    b.box(.141*sign,1.356,-Z-.044,.144,.063,.02,slate)
   }
   b.endSign('van',-.407,1.808,-Z-.091,.527,.189,-1)
   b.endSign('caution',0,.915,-Z-.074,1.633,.078,-1);
   b.box(0,2.258,-Z-.008,.604,.057,.042,stop);
  }
  if(taxi)b.box(0,H+.137,-.29,.459,.178,.226,milk);
  for(const s of [-1,1]){
   if(van){
    b.box(s*(X+.073),belt(nose-.276)+.12,nose-.276,.254,.135,.167,paint)
    b.rod([s*(X-.099),belt(nose-.276)+.03,nose-.317],[s*(X+.073),belt(nose-.276)+.12,nose-.276],.025,dark)
    b.box(s*(X+.007),1.677,-.856,.014,.827,2.573,variant?teal:dark);
    b.sideSign(variant?'service':'freight',s*(X+.016),1.712,-.905,2.381,.687);
    b.box(s*(X+.014),.887,-.902,.014,.128,2.587,accent)
    b.sideSign('caution',s*(X+.015),1.169,-1.919,.411,.105)
    b.sideSign('rail',s*(X+.013),1.169,.061,.438,.128)
    for(const z of [.461,-2.226])b.box(s*(X+.02),1.596,z,.035,1.086,.035,metal)
   }else if(taxi){
    b.box(s*X,.584,0,.023,.194,1.621,dark)
    b.sideSign('fare',s*(X+.014),.586,.302,.734,.17);
    for(let i=0;i<11;i++)b.box(s*(X+.014),.548+.078*(i%2),-.723+i*.058,.019,.066,.062,milk)
    b.endSign('taxi',0,H+.133,-.29+s*.114,.398,.122,s,true);
   }else{
    b.wire(series(7,t=>[.593*s,H+.039+.051*(1-(2*t-1)**6),mix(rd+.229,fd-.191,t)]),.019,metal,5)
    for(const z of [rd+.283,fd-.247])b.box(.593*s,H+.012,z,.046,.099,.082,dark)
   }
  }
  if(!van){
   b.box(0,H+.079,rd+.323,.075,.079,.179,slate)
   b.rod([0,H+.112,rd+.269],[0,H+.212,rd+.185],.007,black)
  }
  return {axles}
 }
 // Windshield wipers, instrument panel and steering wheel.
 const frontSeat=van?1.161:taxi?-.086:.039,seatY=van?.845:taxi?.472:.513;
 const dashZ=nose-.166,dashY=belt(nose)-.038;
 b.box(0,dashY,dashZ,w-.293,.169,.401,slate,.046);
 b.box(0,dashY+.056,dashZ-.192,.32,.157,.044,black,.014,[-.197,0,0]);
 b.endSign('speed',0,dashY+.054,dashZ-.225,.254,.083,-1,true);
 b.ring(.375,dashY-.012,dashZ-.284,.164,.017,black,[.46,0,0],20,5);
 b.rod([.375,dashY-.019,dashZ-.284],[.375,dashY-.05,dashZ],.044,slate);
 if(van)for(const n of [0,1]){
  const x=.09+n*.43;
  const blade=series(4,j=>{const p=screen(x+j*.359,.082+j*.046,1);p[2]+=.017;return p});
  b.wire(blade,.009,rubber,4);
  b.rod(screen(x+.277,.007,1),blade[2],.008,dark,4)
 }
 for(const s of [-1,1]){
  for(const z of van?[frontSeat]:[frontSeat,taxi?-.708:-.782]){
   b.box(s*.362,seatY+.19,z,.46,.542,.139,slate,.059,[-.111,0,0]);
   b.box(s*.362,seatY+.533,z-.037,.277,.198,.146,dark,.062);
   b.box(s*.362,seatY,z+.18,.451,.144,.393,slate,.06);
   b.box(s*.362,seatY+.305,z+.079,.275,.058,.028,metal,.013)
  }
 }
 if(!far)driver(b,frontSeat,seatY,dashZ,dashY,variant,van);
 if(van)cargo(b,windows,variant,X,Z,h);
 else passenger(b,taxi,variant,X,Z,H,rd,fd);
 return {axles}
}


function cargo(b,g,variant,X,Z,H){
 const lid=H-.024;
 b.loft([[-Z+.049,X-.035,.931,lid-.089,.068],[-Z+.154,X-.012,.881,lid,.132],
  [.647,X-.014,.705,lid,.147],[.776,X-.055,1.932,lid-.03,.088],[1.227,X-.142,2.114,lid-.207,.036]],paint,2);
 b.box(0,1.606,-Z+.029,1.749,1.277,.091,metal,.027);
 for(const s of [-1,1]){
  const x=s*(X-.0099);
  b.box(.432*s,1.61,-Z-.015,.831,1.21,.036,paint,.014);
  b.box(.357*s,1.551,-Z-.049,.032,1.019,.034,metal);
  for(const y of [1.16,1.514,1.924]){
   b.box(s*.806,y,-Z-.049,.128,.075,.032,rim);
   b.box(s*.357,y,-Z-.078,.055,.051,.022,black)
  }
  b.box(s*.14,1.356,-Z-.044,.144,.063,.02,slate,.008);
  lightCassette(b,g,(u,v,d)=>[s*(.852+.083*u),1.016+.547*v,-Z-.027-d],{side:s,rows:9})
  if(b.high){
   for(const h of [1.16,1.514,1.924]){
    const x=.811*s
    b.rod([x,h-.046,-Z-.068],[x,h+.047,-Z-.068],.0188,metal,13)
    for(const side of [-1,1])b.rod([x+.043*side,h,-Z-.053],[x+.043*side,h,-Z-.072],.008,chrome,8)
   }
   for(const z of [.44,-2.21])for(let j=0;j<7;j++){
    const y=1.151+j*.147
    b.rod([s*(X+.024),y,z],[s*(X+.045),y,z],.0064,chrome,7)
   }
   b.wire([[.358*s,1.318,-Z-.062],[.358*s,1.318,-Z-.098],[.174*s,1.318,-Z-.098]],.0127,chrome,9)
  }
  b.box(x,1.613,-.864,.013,1.031,2.707,milk,.005);
  const edge=s*(X+.007);
  b.box(edge,1.677,-.856,.014,.827,2.573,variant?teal:dark);
  b.sideSign(variant?'service':'freight',s*(X+.016),1.712,-.905,2.381,.687);
  b.sideSign('caution',s*(X+.015),1.169,-1.919,.411,.105);
  b.sideSign('rail',s*(X+.013),1.169,.061,.438,.128);
  b.box(s*(X+.007),1.027,-.844,.032,.081,2.857,metal);
  b.box(s*(X+.014),.887,-.902,.014,.128,2.587,accent);
  b.box(s*(X+.02),1.596,.461,.035,1.086,.035,metal);
  b.box(s*(X+.02),1.596,-2.226,.035,1.086,.035,metal);
  b.box(s*(X+.03),1.399,.344,.018,.189,.047,dark);
  b.box(.714*s,lid+.02,-.762,.061,.046,2.95,slate,.018);
  b.box(.785*s,lid-.112,-Z+.061,.191,.031,.051,stop);
  b.box(s*.81,H-.251,1.409,.052,.065,.201,marker);
  b.wire([[.785*s,1.061,2.15],[.89*s,1.16,2.047],[1.012*s,1.278,1.883]],.021,dark);
 }
 for(let i=0;i<6;i++)b.box(-.532+.212*i,lid+.013,-.796,.028,.022,2.804,rim);
 b.box(0,lid+.024,.293,.776,.067,.501,dark,.029);
 for(let j=0;j<6;j++)b.box(0,lid+.059,.113+.064*j,.624,.015,.027,metal);
 b.endSign('van',-.407,1.808,-Z-.091,.527,.189,-1);
 b.endSign('caution',0,.915,-Z-.074,1.633,.078,-1);
 b.box(0,2.258,-Z-.008,.604,.057,.042,stop,.017)
}
function passenger(b,taxi,variant,X,Z,H,rd,fd){
 if(taxi){
  b.box(0,H+.061,-.29,.537,.042,.253,black,.016);
  b.box(0,H+.139,-.29,.494,.141,.219,warm,.038);
  for(const s of [-1,1]){
   b.endSign('taxi',0,H+.133,-.29+s*.112,.398,.122,s,true);
   b.box(s*X,.584,0,.023,.194,1.621,dark,.01);
   b.sideSign('fare',s*(X+.014),.586,.302,.734,.17);
   for(let i=0;i<11;i++)
    b.box(s*(X+.014),.548+.078*(i%2),-.723+i*.058,.019,.066,.062,milk)
  }
 }else{

  for(const s of [-1,1]){
   b.box(.593*s,H+.042,rd+.283,.048,.065,.081,dark,.02);
   b.box(.593*s,H+.042,fd-.247,.048,.065,.081,dark,.02);
   b.wire(series(b.high?29:12,t=>[.593*s,H+.039+.051*(1-(2*t-1)**6),mix(rd+.229,fd-.191,t)]),.019,metal,b.high?11:6);
   if(variant){
    const x=s*(X+.008);
    b.flank(x-.008*s,x,[[.315,-.571],[.364,-.72],[.442,-.782],[.379,-.569],[.344,.36]],accent);
    b.sideSign('arrow',s*(X+.011),.413,-.614,.248,.077)
   }
  }
  b.box(0,.989,-Z+.288,.331,.029,.069,black,.009);

 }
 b.box(0,H+.079,rd+.323,.075,.079,.179,slate,.025);
 b.rod([0,H+.112,rd+.269],[0,H+.212,rd+.185],.007,black);
}


export function driver(b,z0,y0,dash,dy,variant,van,seatX){
 const x=seatX??.362,begin=b.i.length
 const z=z0+.162,y=y0+(van?.685:.643);
 const skin=variant?0xe7b790:0xc79372,hair=variant?0x312838:0x1a2635,coat=van?0x386569:variant?0x24456a:0x63413c;
 const volume=(rows,tone,n=12)=>{
  const contour=(p,q)=>Math.min(rows.length-1,Math.max(0,p+q))
  const rings=b.high?series((rows.length-1)*3,t=>{
   const f=t*(rows.length-1),k=Math.min(rows.length-2,Math.floor(f)),u=f-k
   return rows[k].map((a,i)=>{
    const h=q=>rows[contour(k,q)][i]
    return a+.5*u*((h(1)-h(-1))+u*((2*h(-1)-5*a+4*h(1)-h(2))+u*(-h(-1)+3*a-3*h(1)+h(2))))
   })
  }):rows
  b.grid(rings.map(([dy,rx,rz,dz])=>series(b.high?2*n:n,t=>[x+rx*Math.cos(t*tau),y+dy,z+dz+rz*Math.sin(t*tau)])),tone,true)
 };
 volume([[-.612,.112,.124,0],[-.487,.17,.13,-.01],[-.339,.15,.112,-.018],[-.243,.191,.095,-.021],[-.191,.153,.072,-.016],[-.162,.079,.056,-.021]],coat,10);
 b.rod([x,y-.191,z-.029],[x,y-.048,z+.012],.054,skin,9);
 volume([[-.119,.012,.03,.067],[-.105,.052,.062,.042],[-.067,.087,.086,.025],[.019,.092,.099,.018],[.077,.087,.095,.015],[.109,.052,.068,.007]],skin,16);
 // Swept hairline, sideburns, ears and separate sunglasses on the courier.
 const cap=[];
 for(const [h,w,d] of [[-.035,.101,.104],[.025,.109,.119],[.087,.103,.112],[.129,.078,.093],[.149,.046,.055],[.151,.001,.001]]){
  cap.push(series(b.high?35:15,t=>{
   const a=t*tau,k=Math.max(0,Math.sin(a));
   const lift=k*(h<0?.087:h<.05?.046:0);
   return [x+w*Math.cos(a)-.018*h,y+h+lift,z-.014+d*Math.sin(a)+k*.026]
  }))
 }
 b.grid(cap,hair,true);
 b.face([[x-.012,y-.05,z+.105],[x,y+.003,z+.114],[x+.012,y-.044,z+.108],[x,y-.043,z+.13]],skin);
 b.rod([x-.018,y-.071,z+.112],[x+.018,y-.071,z+.112],.0038,0x774c4a,5);
 for(const sd of [-1,1]){
  const X=v=>x+v*sd;
  b.rod([X(.08),y-.02,z],[X(.099),y-.017,z+.006],.021,skin,b.high?15:7);
  if(b.high)b.wire([[X(.093),y+.046,z+.058],[X(.093),y+.019,z+.059],[X(.092),y-.039,z+.048]],.0072,hair,8);
  b.face([[X(.014),y+.012,z+.117],[X(.062),y+.016,z+.096],[X(.052),y+.009,z+.106],[X(.012),y+.004,z+.118]],hair);
  if(van){
   b.box(X(.042),y-.012,z+.106,.071,.036,.019,0x172132,.009,[0,sd*.32,0]);
   b.rod([x-.017,y-.009,z+.115],[x+.017,y-.009,z+.115],.003,dark,5)
  }else{
   b.rod([X(.021),y-.014,z+.117],[X(.054),y-.011,z+.109],.0047,0x211d23,9)
   if(b.high){
    b.rod([X(.037),y-.017,z+.105],[X(.037),y-.016,z+.117],.0075,0x302430,11)
    b.rod([X(.034),y-.014,z+.115],[X(.034),y-.014,z+.118],.0022,0xfffbef,5)
   }
  }
  const arm=[X(.149),y-.231,z-.013],elbow=[X(.207),y-.405,z+.245],wrist=[x+.015+sd*.127,dy-.021,dash-.35];
  b.rod(arm,elbow,.067,coat,9,.046);
  b.rod(elbow,wrist,.041,coat,8,.03);
  b.rod(wrist,[x+.015+sd*.124,dy-.004,dash-.27],.031,skin,7,.041);
  b.rod([X(.147),y-.23,z-.02],[X(.098),y-.199,z-.026],.069,coat,8)
 }
 b.wire([[x+.176,y-.166,z-.057],[x+.137,y-.239,z+.055],[x-.1,y-.432,z+.107],[x-.153,y-.594,z+.086]],.018,dark,5);
 if(van){
  b.rod([x,y+.087,z],[x,y+.151,z-.023],.117,0x25464b,13,.059);
  b.box(x,y+.07,z+.089,.189,.019,.133,0x172b37,.008,[-.117,0,0])
 }
 // A custom coach seat adds the driver's lower body separately. Only
 // standard seats contain the complete occupant inside this span.
 if(seatX===undefined)b.driverSpan=[begin,b.i.length]
}
