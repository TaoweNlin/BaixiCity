import {bonnet,roofSkin,doorSkin} from './panels.js'
import {Batch,K,clamp,pi,hp,tau} from './surface.js';
import {doorLiner,centerTunnel,bucketSeat} from './cockpit/door.js';
import {windscreenDress,parkedWiper} from './cockpit/windshield.js';
import {gtDashboard} from './cockpit/dash.js';
import {gtWheel} from './cockpit/gt-wheel.js';
import {driverAnchors} from './anchors.js';
import {mirrorPod,matrixLamp,bladeTail,cubic,shift} from './detail.js';

// Two-door fastback. +X is driver's side. Shared functions parameterise
// the doors, apertures, fenders, glass and lights in one metric coordinate
// system. A real opening remains in the body after the door swings out.
const {paint,accent,black,dark,slate,metal,rim,chrome,front,stop,marker,warm,rubber,turnL,turnR}=K;
const carbon=0x151f2b,seatLeather=0x222d40,alcantara=0x303949,seam=0xbc6545,red=0x9e1528;
const R=.344,A=1.359,arch=.404,J=1.922,base=.119,cut=.262,tail=-1.649,nose=.723,rear=-.644;
const ends=[-1,1],mix=(a,b,t)=>a+(b-a)*t,range=(a,b,t)=>clamp((t-a)/(b-a),0,1);
const seq=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n,i));
const bump=(x,m,w)=>Math.exp(-(((x-m)/w)**2));
const curve=t=>t*t*(3-2*t);
const sinU=t=>Math.sin((t*2-1)*hp);
function belt(z){
 const t=range(-J,J,z);
 return .985-.132*t+.044*bump(z,-1.309,.487)-.051*bump(z,.793,.748)
  -.126*curve(range(1.362,2.026,z))-.039*curve(range(-1.68,-2.01,z))
}
function width(z){
 return .922+.046*bump(z,-1.351,.61)+.034*bump(z,1.386,.51)
  +.014*bump(z,-.448,.56)-.034*(z/J)**10
}
function section(z,t){
 const f=range(.726,1,t),arc=1-Math.sqrt(Math.max(0,1-f*f))
 const roll=.081*(.494*t**8+.506*arc)+.044*(1-t)**4
 const cutaway=.027*bump(t,.467,.171)*bump(z,-.06,.797)
 const height=mix(base,belt(z),t)
 const distance=Math.hypot(Math.abs(z)-A,Math.max(0,height-R))-arch
 const fender=.009*bump(distance,.046,.139)*(1-curve(range(.79,.983,t)))
 return width(z)-roll+.009*bump(t,.781,.071)-cutaway+fender
}
const rail=z=>section(z,1);
const side=(s,z,t,d=0)=>[s*(section(z,t)+d),mix(base,belt(z),t),z];
const at=(s,z,y,d=0)=>side(s,z,clamp((y-base)/(belt(z)-base),0,1),d);
const floor=z=>Math.abs(Math.abs(z)-A)>arch+.00001?base:R+Math.sqrt(Math.max(0,arch**2-(Math.abs(z)-A)**2));
const band=(b,n,fn,col,rev=false)=>b.grid(seq(n,fn),col,rev);
const dot=(b,a,d,tone,r=.013,n=6)=>b.rod(a,d,r,tone,n);
const wire=(b,p,tone,r=.008,n=5)=>b.wire(p,r,tone,n);
const thru=(p,a,b)=>[p[0]+a,p[1],p[2]+b];
const metalT=[0,.047,.105,.181,.244,.348,.465,.613,.741,.79,.831,.872,.955,.978,1];
const fineT=[0,.023,.05,.093,.136,.173,.223,.31,.384,.439,.482,.536,.601,.647,.712,.754,.778,.796,.826,.866,.912,.944,.965,.98,.991,.997,.9997,1]
function flank(b,s,lo,hi,far){
 const zs=[lo,hi];
 for(const axle of [-A,A]){
  zs.push(axle-arch-.017,axle+arch+.017,...seq(far?8:b.high?51:25,t=>axle+arch*Math.cos(pi*t)))
 }
 zs.push(...seq(far?5:b.high?38:14,t=>mix(lo,hi,t)));
 const zset=zs.filter(z=>z>=lo&&z<=hi).sort((a,b)=>a-b).filter((v,i,s)=>i===0||v-s[i-1]>.003);
 const ts=far?[0,.3,.72,.88,1]:b.high?fineT:metalT;
 b.grid(zset.map(z=>{
  const f=(floor(z)-base)/(belt(z)-base);
  return ts.map(t=>side(s,z,f+(1-f)*t))
 }),paint,s<0);
 b.grid(zset.map(z=>[at(s,z,floor(z)),[s*.672,floor(z),z]]),black,s===1);
 b.grid(zset.map(z=>[[s*.674,.148,z],[s*.674,belt(z)-.02,z],side(s,z,1)]),carbon,s===1);
 if(far)return;
 // A pressed return on each arch catches light at grazing angles and
 // encloses the black liner. Six millimetre panel seams stay on the skin.
 const a=lo<rear?-A:A;
 function loop(t,d,offset){
  return at(s,a+(arch+offset)*Math.cos(t*pi),R+(arch+offset)*Math.sin(t*pi),d)
 }
 const apron=[[.001,.056],[.004,.037],[.012,.021],[.017,.012],[.019,.006],[.016,-.001],[.009,-.008],[.006,-.014],[-.093,-.019]]
 const rows=seq(b.high?71:35,t=>apron.map(([d,k])=>loop(t,d,k)))
 const drop=(k,t)=>apron.map(([d,y])=>{
  const f=Math.sin(t*hp)
  return at(s,a+(arch+y)*k,mix(base+.004,R,t),mix(.002,d,f))
 })
 rows.unshift(drop(1,0),drop(1,.569),drop(1,.887))
 rows.push(drop(-1,.887),drop(-1,.569),drop(-1,0))
 b.grid(rows.map(q=>q.slice(0,7)),paint,s<0)
 b.grid(rows.map(q=>q.slice(6)),rubber,s<0)
 wire(b,rows.map(q=>thru(q[6],s*.0017,0)),slate,.0029,5)

 if(a<0){
  const intake=(t,k,d=0)=>{
   const z=mix(-.929,-.68,t)+.026*(1-k)+.019*t*t*k;
   const low=.331+.253*t,high=.731-.122*t*t;
   return at(s,z,mix(low,high,k),d)
  };
  band(b,14,t=>seq(5,k=>intake(t,k,.007)),carbon,s===1);
  band(b,14,t=>[intake(t,0,.012),intake(t,.092,.016)],slate,s===1);
  wire(b,seq(15,t=>intake(t,1,.012)),carbon,.008);
  for(let i=0;i<3;i++)wire(b,seq(7,t=>intake(.057+.668*t,.232+.236*i,.016)),metal,.004,4);
  if(s<0){
   const p=at(s,-1.476,.862,.008);
   dot(b,p,thru(p,-.006,0),slate,.071,28);
   dot(b,thru(p,-.006,0),thru(p,-.007,0),paint,.067,28)
  }
 }else{
  const slit=(t,y,d)=>at(s,mix(.794,.963,t),.584+.137*t+.028*y,d);
  band(b,14,t=>[-1,-.827,.78,1].map((y,i)=>slit(t,y*(.391+.604*Math.sin(pi*t)),i===0||i===3?.003:.008)),K.graphite);
  wire(b,seq(14,t=>slit(t,-.011,.011)),metal,.0036,5)
 }
}
function roofPoint(z,u,offset=0){
 const t=range(-.804,.056,z),v=1-u*u;
 return [u*(.659+.016*Math.sin(pi*t)),1.29+.019*Math.sin(t*pi)+v*.06+offset,z+v*mix(-.093,.083,t)]
}
function screenFoot(s,u){
 const v=1-u*u,z=s>0?nose:tail;
 return [rail(z)*u,belt(z)+v*(s>0?.043:.027),z+s*v*(s>0?.089:.068)]
}
function screen(s,u,t){
 const a=screenFoot(s,u),d=roofPoint(s>0?.056:-.804,u),k=Math.sin(t*pi);
 return [mix(a[0],d[0],t)+u*k*.031,mix(a[1],d[1],t)+k*.041,mix(a[2],d[2],t)+s*k*.041*(1-u*u)]
}
function canopy(b,g,far){
 const n=far?5:b.high?41:18;
 if(!roofSkin(b,(u,t)=>roofPoint(mix(-.804,.056,t),u),carbon))band(b,far?4:b.high?24:12,t=>seq(n,u=>roofPoint(mix(-.804,.056,t),u*2-1)),carbon,true);
 for(const s of ends){
  const m=far?4:b.high?23:10;
  band(g,m,t=>seq(n,u=>screen(s,u*2-1,t)),far?K.smoke:K.windscreen,s<0);
  for(const t of [0,1])wire(b,seq(n,u=>screen(s,u*2-1,t)),black,t?.019:.024);
  // Both pillars and cant rail share one continuous skin. Curved ends
  // turn into the scuttle and shoulder, avoiding open circular tube caps.
  const f=seq(m,t=>roofPoint(mix(-.804,.056,t),s));
  const spine=[...seq(m,t=>screen(-1,s,t)).slice(0,-1),...f,...seq(m,t=>screen(1,s,1-t)).slice(1)];
  const pad=([x,y,z],d,h)=>[x+s*d,y+h,z];
  const blend=spine.map((p,i)=>{
   if(i!==m&&i!==2*m)return p;
   return p.map((v,k)=>v*.687+.1565*(spine[i-1][k]+spine[i+1][k]))
  });
  wire(b,blend,black,.026,b.high?14:7);
  const skin=blend.map((p,i)=>{
   const w=Math.min(1,.462+.273*Math.min(i,blend.length-i-1)),y=1-w;
   return [pad(p,-.021,.013),pad(p,-.011,.028),pad(p,.021,.031-.023*y),
    pad(p,.033,.024-.029*y),pad(p,.036,.008-.038*y),pad(p,.031,-.014-.048*y),pad(p,.021,-.022-.052*y)]
  });
  b.grid(skin,paint,s>0);b.face(skin[0],paint);b.face(skin.at(-1),paint);
  if(!far){
   wire(b,f.map(([x,y,z])=>[x-.018*s,y-.022,z]),rubber,.014);
   wire(b,f.map(([x,y,z])=>[x-.06*s,y+.012,z]),metal,.004);
   parkedWiper(b,screen,s)
  }
 }
 if(far)return;
 b.loft([[-.813,.051,1.33,1.369,.013],[-.761,.055,1.327,1.372,.016],[-.635,.021,1.321,1.368,.01]],black,2);
 // Inner roof lining avoids seeing the back of the reflective roof finish.
 band(b,6,t=>seq(10,u=>roofPoint(mix(-.811,.064,t),u*2-1,-.028)),dark);
 windscreenDress(b,screen,roofPoint)
}
function glassEdge(s,u,t){
 const rz=mix(rear,nose,u),rz1=mix(-.589,.056,u);
 const a=side(s,rz,1),d=roofPoint(rz1,s),k=Math.sin(t*pi);
 return [mix(a[0],d[0],t)+s*k*.031,mix(a[1],d[1],t)+k*.041,mix(rz,rz1,t)]
}
function quarter(b,g,s,far){
 const p=(u,t)=>{
  const z=mix(tail,rear,u),hi=mix(-.804,-.589,u),a=side(s,z,1),d=roofPoint(hi,s),k=Math.sin(t*pi);
  return [mix(a[0],d[0],t)+s*k*.031,mix(a[1],d[1],t)+k*.041,mix(z,hi,t)]
 };
 const n=far?4:b.high?22:10;
 band(g,n,t=>seq(n,u=>p(u,t)),far?K.smoke:dark,s===1);
 const crown=(u,t)=>{
  const [x,y,z]=p(u,t),k=Math.sin(pi*t);
  return [x+s*(.009+.012*k),y+.002+.007*k,z]
 };
 band(b,n,t=>seq(5,u=>crown(u*(.389-.117*t),t)),paint,s<0);
 const edge=seq(n,t=>p(1,t));
 wire(b,edge,carbon,.028,7);
 wire(b,seq(n,u=>p(u,0)),black,.021);
 if(!far){
  wire(b,seq(n,t=>crown(.389-.117*t,t)),black,.014);
  wire(b,seq(n,u=>p(u,0)).map(([x,y,z])=>[x,y-.018,z]),metal,.007);
  b.face([[s*.696,.617,-.69],[s*.693,.968,-.638],[s*.713,.979,-1.574],[s*.705,.466,-1.494]],slate)
 }
}
function doorShape(b,g,s,far){
 const n=far?5:b.high?36:16;
 const tlist=far?[0,.31,.771,1]:b.high?fineT:[0,.032,.121,.278,.466,.583,.712,.759,.825,.921,.977,1];
 const point=(u,t,d=0)=>{
  const z=mix(rear+.003,nose-.003,u),y=mix(cut+.003,belt(z),t);return at(s,z,y,d)
 };
 if(!doorSkin(b,s,point,paint))b.grid(seq(n,u=>tlist.map(t=>point(u,t))),paint,s<0);
 band(g,far?3:b.high?22:9,t=>seq(far?4:b.high?31:10,u=>glassEdge(s,u,t)),far?K.smoke:K.windscreen,s===1);
 wire(b,seq(n,u=>point(u,1)),black,.022);
 const y=belt(.498);
 if(far){
  b.rod([s*.853,y+.034,.541],[s*.972,y+.082,.481],.028,NAVY,7);
  b.loft([[.399,.091,y+.044,y+.113,.021,s*.997],[.43,.121,y+.031,y+.14,.048,s*1.001],
   [.497,.118,y+.03,y+.139,.042,s*1.003],[.569,.07,y+.057,y+.119,.031,s*.973]],paint,2);
  return
 }
 mirrorPod(b,s,[s*.853,y+.034,.541],[s*.998,y+.082,.482],{sport:true,paint})
 if(b.high){
  const sail=(t)=>glassEdge(s,.848+.116*t,.018+.153*t)
  b.grid(seq(17,t=>[sail(t),glassEdge(s,.964,.018+.153*t)]),carbon)
 }
 // Thin folded returns give the open door real depth on all four edges.
 const inner=(u,t)=>{
  const p=point(u,t);return [s*mix(.799,Math.abs(p[0])-.053,t**3),p[1],p[2]]
 };
 for(const u of [0,1]){
  wire(b,tlist.map(t=>point(u,t,.003)),black,.0055);
  b.grid(tlist.map(t=>[point(u,t),inner(u,t)]),carbon,u===1)
 }
 for(const t of [0,1])band(b,n,u=>[point(u,t),inner(u,t)],black,t===1);
 b.grid(seq(n,u=>tlist.map(t=>inner(u,t))),seatLeather,s>0);
 wire(b,seq(n,u=>point(u,0,.004)),black,.0058);
 wire(b,seq(n,u=>point(u,1)).map(([x,y,z])=>[x+s*.016,y-.019,z]),rim,.0064);
 const crease=seq(n,u=>point(u,.78,.009));
 wire(b,crease,paint,.0076);
 const plate=seq(8,t=>at(s,mix(-.579,-.389,t),.836+.01*t,.009));
 wire(b,plate,black,.017,6);
 const h=driverAnchors.door.outer;
 wire(b,[plate[0],[h[0]*s,h[1],h[2]-.067],[h[0]*s,h[1],h[2]+.067],plate.at(-1)],chrome,.0096,6);
 doorLiner(b,s,inner)
}
const NAVY=0x101d31;
function endPanels(b,g,s,far,variant){
 const f=s>0,edge=J*s;
 const turn=.0035,stepZ=edge-s*turn,slopeY=(belt(edge)-belt(stepZ))/turn;
 const p=(x,t,d=0)=>{
  const u=Math.max(0,1-x*x),r=Math.sqrt(u);
  const recess=(f?.032:.047)*bump(t,f?.224:.328,.145)*Math.exp(-((x/.491)**6));
  const fraction=range(f?.793:.829,1,t)
  const rolled=1-Math.sqrt(Math.max(0,1-fraction*fraction))
  const z=.369-(f?.119:.087)*(.321*t**7+.679*rolled)-.066*(1-t)**5+.011*bump(t,.49,.076)-recess;
  const sweep=z*u**.427,blend=sweep*Math.exp(-((sweep/.169)**2));
  const side=section(edge,t),rollX=(side-section(stepZ,t))/turn;
  return [x*(side+blend*rollX+d),mix(base,belt(edge),t)+t*u*(f?-.014:.028)+blend*slopeY*t,s*(J+sweep+d*r)]
 };
 const controlHood=(x,t,d=0)=>{
  const u=1-x*x,z=mix(f?nose:tail,edge,t),pt=screenFoot(s,x),a=p(x,1),v=curve(t);
  const crown=f?.043*(1-v)-.014*v:.027+.001*v;
  const crease=f?(.044*bump(Math.abs(x),.741,.154)-.032*bump(Math.abs(x),.522,.222))*Math.sin(pi*t):.019*Math.sin(pi*t);
  const joinX=a[0]-x*rail(edge),joinY=a[1]-belt(edge)-u*(f?-.014:.028);
  return [x*rail(z)+v*joinX,belt(z)+u*crown+u*crease+d+v*joinY,z+(pt[2]-(f?nose:tail))*(1-t)+(a[2]-edge)*t**2.3]
 };
 const recessLamp=(u,t)=>{
  if(!f||far)return 0
  const x=Math.abs(u),q=range(.469,.964,x)
  const end=curve(range(.786,1,q)),stem=curve(range(0,.113,q))
  const lo=.484+.135*q+.094*end+.025*(1-stem)
  const hi=.694+.179*q-.057*end-.033*(1-stem)
  const trim=curve(range(.447,.493,x))*(1-curve(range(.922,.976,x)))
  return -.047*trim*curve(range(lo-.031,lo+.026,t))*(1-curve(range(hi-.042,hi+.014,t)))
 }
 const rows=far?[0,.211,.541,.804,1]:b.high?fineT:metalT
 const stamps=f&&!far?[...rows,...seq(b.high?27:12,t=>.463+.436*t)].sort((a,b)=>a-b):rows
 b.grid(stamps.map(t=>seq(far?16:b.high?106:56,u=>{
  const x=sinU(u);return p(x,t,recessLamp(x,t))
 })),paint,s<0);
 const hood=bonnet(b,controlHood,paint,f,'sport')||controlHood
 if(hood===controlHood)band(b,far?5:b.high?38:18,t=>seq(far?14:b.high?67:34,u=>hood(sinU(u),t)),paint,f);
 band(b,1,t=>seq(20,u=>t?p(sinU(u),0):[sinU(u)*section(edge,0),base+.002,edge]),black,s<0);
 const path=(a,d,n,fn)=>seq(n,t=>fn(mix(a,d,t),t));
 const strip=(a,d,low,high,c,push=.016,n=24)=>{
  b.grid(path(a,d,far?7:n,(x,t)=>seq(far?1:4,u=>p(x,mix(low(x,t),high(x,t),u),push))),c,f)
 };
 const row=(a,d,lo,hi,c,push=.016)=>strip(a,d,()=>lo,()=>hi,c,push);
 const trace=(a,d,fn,c,r=.009,push=.022,n=20)=>wire(b,path(a,d,n,(x,t)=>p(x,fn(x,t),push)),c,r);
 strip(-.967,.967,x=>.003+.026*x*x,x=>.051+.088*x*x,carbon,.017);
 if(far){
  row(-.802,.802,.123,.339,dark);
  if(!f){
   row(-.908,.908,.603,.786,black);
   for(const x of [-.503,.503])b.box(x,.993,-2.024,.051,.093,.181,carbon)
   band(b,9,t=>{
    const x=mix(-1,1,t)
    return [[x*.777,1.037+.026*x*x,-1.978-.059*(1-x*x)],[x*.777,1.076+.026*x*x,-2.095-.059*(1-x*x)]]
   },carbon)
  }
  const plate=p(0,f?.255:.329,.026);
  b.endSign('gtPlate',0,plate[1],plate[2]+s*.019,.406,.11,s);
  for(const q of ends)row(.496*q,.967*q,.659,.743,f?front:stop,.03);
  return
 }
 // Twin intake blades meet the central valance. Every inset is
 // re-sampled on the curved bumper, including the plate recess rim.
 if(f){
  const mouth=x=>.433-.066*x*x-.061*(Math.abs(x)/.641)**6;
  strip(-.641,.641,x=>.086+.052*x*x,mouth,dark,.014,36);
  trace(-.605,.605,x=>mouth(x),black,.009,.022);
  if(b.high){
   for(const q of ends)for(let j=0;j<5;j++)for(let k=0;k<8;k++){
    const x=q*(.277+k*.042+.021*(j%2)),y=.136+j*.055+.028*x*x
    if(y+.032>=mouth(x)||Math.abs(x)>.61)continue
    const hex=seq(6,t=>{
     const a=t*tau+pi/6
     return [[1,.017],[.924,.029],[.784,.028],[.767,.017]].map(([r,d])=>p(x+.024*r*Math.cos(a),y+.036*r*Math.sin(a),d))
    })
    b.grid(hex,K.graphite)
   }
  }else for(let j=0;j<4;j++)trace(-.605,.605,x=>.141+.06*j+.025*x*x,metal,.004,.022)
  strip(-.461,.461,x=>.497+.051*x*x,x=>.601+.034*x*x,black,.006);
  trace(-.463,.463,x=>.598+.034*x*x,metal,.004,.012)
 }else{
  const bridge=x=>.733+.067*x*x-.059*x**12;
  strip(-.978,.978,x=>.531+.023*x*x+.07*x**10,bridge,black,.013,48);
  trace(-.971,.971,x=>bridge(x)+.003,carbon,.009,.019,38);
  trace(-.954,.954,x=>bridge(x)-.041,stop,.006,.024,38);
  const lip=x=>.197+.132*curve(range(.226,.747,Math.abs(x)))+.043*x*x-.043*(x**10);
  strip(-.946,.946,x=>.051+.036*x*x,lip,carbon,.014,44);
  trace(-.946,.946,lip,slate,.009,.022,36);
  band(b,32,t=>seq(6,u=>{
   const w=mix(.469,.258,u);
   return p((2*t-1)*w,mix(.161,.446,u),.013)
  }),dark,false);
  trace(-.257,.257,x=>.446,slate,.006,.019,15);
  for(const q of ends){
   for(let j=0;j<4;j++){
    const x=q*(.101+j*.108),v=lip(x);
    band(b,5,t=>[p(x-.011,t*(v-.127)+.029,.019),p(x+.002,t*(v-.127)+.022,.059),p(x+.017,t*(v-.127)+.034,.022)],black,q===1)
   }
   trace(.258*q,.395*q,(x,t)=>.446-.183*t,slate,.005,.019,12)
  }
 }
 for(const q of ends){
  const v=(a,t,z)=>p(q*a,t,z);
  if(f){
   const lens=(t,u,d)=>{
    const edge=curve(range(.78,1,t)),toe=curve(range(0,.081,t));
    const x=.447+.522*t+.036*(1-u)*(1-t);
    const lo=.493+.131*t+.094*edge+.024*(1-toe);
    const hi=.671+.174*t-.049*edge-.034*(1-toe);
    return v(x,mix(lo,hi,u),d)
   };
   matrixLamp(b,g,lens,q,{count:3,recessed:true,radius:.067,vertical:.24,stagger:.058})
   const duct=(t,u,d)=>{
    const x=mix(.709-.113*u,.939-.014*u,t);
    return v(x,mix(.129+.041*t,.433-.101*t*t,u),d)
   };
   band(b,12,t=>seq(4,u=>duct(t,u,.016)),carbon,q===1);
   wire(b,seq(15,t=>duct(t,1,.024)),metal,.007);
   for(let j=0;j<3;j++){
    const y=.208+.24*j
    b.grid(seq(b.high?19:8,t=>{
     const a=.066+.816*t
     return [[-.038,.019],[-.021,.034],[.009,.036],[.034,.027],[.038,.016]].map(([z,d])=>duct(a,y+z,d))
    }),K.graphite)
    wire(b,seq(8,t=>duct(.107+.702*t,y+.01,.036)),slate,.0026)
   }
   wire(b,seq(13,t=>duct(.903,.137+.691*t,.023)),K.guide,.0048);
   wire(b,seq(20,t=>hood(q*(.554+.181*t),.956*t,.004)),slate,.0031,4);
   band(b,10,t=>{
    const z=.239+t*.368;
    return [hood(q*(.688+.047*t),z,.003),hood(q*(.743+.042*t),z,.003)]
   },carbon,q===1);
   for(let i=0;i<4;i++){
    const t=.288+.072*i;
    dot(b,hood(q*(.668+.123*t),t,.011),hood(q*(.717+.114*t),t,.011),metal,.005,4)
   }
  }else{
   // Two tapered optic arrays sit beneath a continuous rear light bar.
   const arrow=(t,h,d)=>{
    const x=.441+.499*t+.031*h;
    const y=.561+.086*t*t+(.072+.045*Math.sin(t*pi)-.026*t)*h;
    return v(x,y,d)
   };
   bladeTail(b,g,arrow,q,10)
   const turnLine=seq(13,t=>{
    const x=.954+.046*Math.sin(t*hp)
    return v(x,.692+.067*x*x-.059*x**12,.024-.016*t)
   })
   const h=turnLine.at(-1)[1]
   turnLine.push(...seq(8,t=>at(q,mix(-J,-1.773,t),h+.031*t,.007)).slice(1))
   wire(b,turnLine,K.redGuide,.0057);
   wire(b,seq(14,t=>hood(q*(.713+.046*t),.956*t,.003)),dark,.0031);
   // Brushed metal, rolled exhaust lips and inset carbon inner walls.
   const tip=(t,k,d)=>v(.737+.127*k*Math.cos(t*tau),.206+.061*k*Math.sin(t*tau),d);
   band(b,b.high?52:24,t=>[tip(t,1,.015),tip(t,1,.049),tip(t,.964,.064),tip(t,.821,.064),tip(t,.763,.05)],metal,q<0);
   band(b,b.high?52:24,t=>[tip(t,.957,.065),tip(t,.871,.066)],rim,q<0);
   band(b,b.high?52:24,t=>[tip(t,.791,.057),tip(t,.732,.019),tip(t,0,.019)],black,q<0);
   trace(.651*q,.872*q,(x,t)=>.411+.011*t,dark,.014,.019);
   trace(.663*q,.864*q,(x,t)=>.411+.011*t,stop,.006,.029)
  }
 }
 const span=f?.735:.759;
 wire(b,seq(37,u=>hood(sinU(u)*span,.956+.011*Math.sin(pi*u),.003)),black,.0036);
 const badge=p(0,f?.552:.618,.02);
 if(f){
  b.rod(p(0,.552,.004),p(0,.552,.028),.043,slate,6);
  b.endSign('deck',0,badge[1],badge[2]+.012,.147,.056,1,true)
 }else{
  b.endSign('gt',0,badge[1]-.008,badge[2]-.005,.346,.059,-1,true);
  // Carbon fibre ducktail with a slight curved blade across the rear.
  for(const x of [-.503,.503])b.box(x,.993,-2.024,.051,.093,.181,carbon,.017,[-.28,0,0]);
  const wing=(u,t)=>{
   const x=mix(-1,1,u);return [x*.777,1.037+.026*x*x+.039*t,-1.978-.117*t-.059*(1-x*x)]
  };
  const foil=seq(b.high?41:17,t=>[
   [0,0],[.006,.008],[.036,.013],[.146,.017],[.329,.017],[.653,.014],[.941,.011],[1,.009],
   [1,.003],[.947,-.002],[.494,-.006],[.118,-.008],[.024,-.005],[0,0]
  ].map(([q,y])=>shift(wing(t,q),0,y,0)))
  b.grid(foil,carbon)
  for(const i of [0,foil.length-1])b.face(foil[i].slice(0,-1),K.graphite)
  wire(b,seq(33,t=>shift(wing(t,1),0,.003,-.002)),K.graphite,.0033);
  wire(b,seq(17,t=>{
   const p=screen(-1,(t-.5)*.871,.046);return [p[0],p[1]+.004,p[2]-.006]
  }),stop,.007)
 }
 const plate=p(0,f?.255:.329,.026);
 b.box(0,plate[1],plate[2],.456,.151,.033,black,.013);
 b.endSign('gtPlate',0,plate[1],plate[2]+s*.019,.406,.11,s)
}
function cabin(b,g){
 b.box(0,.157,0,1.529,.046,1.942,dark);
 b.box(0,.303,-.773,.235,.316,.348,carbon,.043);
 b.box(0,.347,-.013,.248,.176,1.077,seatLeather,.049);
 b.box(0,.452,-.239,.235,.119,.456,carbon,.047);
 centerTunnel(b)
 for(const s of ends){
  const x=.407*s;
  bucketSeat(b,x,s)
  // Footwell mat, speaker, seat rail and belt buckle.
  b.box(s*.742,.446,.662,.129,.391,.166,K.dashboard,.019);
  b.box(s*.717,.441,.531,.112,.302,.212,K.dashboard,.027);
  b.box(x,.184,.391,.49,.013,.528,rubber);
  b.box(.168*s,.376,-.217,.036,.109,.069,black,.011);
  b.box(.168*s,.432,-.217,.03,.009,.051,red);
  b.box(.297*s,.731,.512,.286,.047,.054,black,.013);
  for(let j=0;j<4;j++)b.box(s*(.208+.06*j),.733,.482,.009,.033,.009,metal)
 }
 gtDashboard(b,g);
 for(const p of [driverAnchors.feet.left,driverAnchors.feet.right,driverAnchors.brake]){
  const [x,y,z]=p;
  b.box(x,y-.011,z,.074,.018,.143,slate,.008,[-.478,0,0]);
  for(let i=-1;i<=1;i++)b.box(x,y+.027*i,z+.045*i,.059,.009,.013,metal,0,[-.478,0,0])
 }
 b.box(0,.812,-1.115,1.351,.158,.816,seatLeather,.046);
 b.box(0,.704,-.897,1.491,.352,.323,dark,.036)
}
export function coupe(b,g,variant){
 const far=b.far,driver=far?b:new Batch(false,false,b.detail),doorPane=far?b:new Batch(false,true,b.detail),glass=far?b:g;
 b.box(0,.133,0,1.345,.076,3.763,black);
 b.box(0,.382,1.331,1.366,.426,1.015,carbon,.094);
 b.box(0,.414,-1.423,1.366,.504,.984,dark,.078);
 canopy(b,glass,far);
 for(const s of ends){
  flank(b,s,-J,rear,far);flank(b,s,nose,J,far);
  quarter(b,glass,s,far);
  doorShape(s>0?driver:b,s>0?doorPane:glass,s,far);
  b.box(s*.803,.195,0,.213,.127,1.924,carbon,.026);
  b.box(s*.866,.263,.017,.098,.018,1.541,metal,.008);
  b.box(s*.909,.144,0,.059,.066,1.907,black,.014);
  b.box(s*.931,.147,0,.021,.015,1.723,accent);
  if(!far)b.sideSign('gt',s*.922,.215,-.361,.341,.044);
  endPanels(b,g,s,far,variant)
 }
 if(!far)cabin(b,g);
 return {axles:[{x:.81,r:R,w:.239,z:-A},{x:.81,r:R,w:.239,z:A,front:true}],
  driver:far?null:{leaf:driver,glass:doorPane,wheel:gtWheel(b.detail)}}
}
