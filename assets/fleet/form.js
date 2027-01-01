import {bonnet} from './panels.js'
import {K,clamp,hp,pi} from './surface.js';
import {matrixLamp,bladeTail} from './detail.js';
const {paint,accent,black,dark,slate,metal,rim,chrome,milk,front,marker,stop,turnL,turnR,rubber,warm}=K;
const mix=(a,b,t)=>a+(b-a)*t;
const ramp=(x,a,b)=>clamp((x-a)/(b-a),0,1);
const series=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n,i));
const smooth=t=>t*t*(3-2*t);
const rounded=u=>Math.sin(u*hp);
const pos=x=>Math.max(0,x);
// Sectional body curves are shared by the panels, weatherstrips and the light
// modules. Distances are in metres, not based on the apparent size of the car.
export function sheetMetal(b,{X,Z,R,A,arch,base,w,l,van,taxi,tail,nose,variant,g}){
 const far=b.far,hatch=!van&&!taxi;
 const J=Z-(van?.315:taxi?.397:.333);
 const top=z=>{
  const bow=van?.049:taxi?.192:.212,s=smooth(ramp(z,van?1.7:.49,J));
  const crown=Math.sin(pi*ramp(z,-J,J));
  return (van?1.143:taxi?.978:.987)+crown*.03-(van?.02:.065)*ramp(z,-J,J)-bow*s*.66
 };
 const width=z=>X-(van?.006:.022)*Math.exp(-((z/(A-.48))**2))-.019*(z/J)**6;
 const px=(z,t)=>{
  const u=1-t,ang=ramp(t,van?.891:.804,1)
  const roll=(van?.059:hatch?.092:.102)*(.266*t**7+.734*(1-Math.sqrt(Math.max(0,1-ang*ang))))
  const region=Math.hypot(Math.abs(z)-A,Math.max(0,mix(base,top(z),t)-R))-arch
  const flare=(van?.009:.014)*Math.exp(-((region/.093)**2))*(1-smooth(ramp(t,.692,.958)))
  const sculpture=(van?.002:.015)*Math.exp(-((z/.804)**4)-((t-.431)/.143)**2)
  return width(z)-.043*u**7-roll+.009*Math.exp(-(((t-.768)*14)**2))+flare-sculpture
 };
 // Every point in a bonnet section shares the same longitudinal station.
 const shoulders=new Map()
 const ledge=z=>{
    let x=shoulders.get(z)
    if(x===undefined){x=px(z,1);shoulders.set(z,x)}
    return x
 };
 const belt=z=>top(z);
 const endP=(u,z,s)=>[u*ledge(z),top(z)+.027*(1-u*u),z+s*.051*(1-u*u)];
 const sidePoint=(s,z,t,d=0)=>[s*(px(z,t)+d),mix(base,top(z),t),z];
 const sideAt=(s,z,y,d=0)=>sidePoint(s,z,clamp((y-base)/(top(z)-base),0,1),d);
 const arc=(z)=>Math.abs(Math.abs(z)-A);
 const lip=(z)=>arc(z)>arch+.000001?base:R+Math.sqrt(pos(arch**2-arc(z)**2));
 const zs=new Set([-J,-A-arch-.025,-A+arch+.021,A-arch-.021,A+arch+.025,J,0]);
 for(const z of [tail,nose])if(Math.abs(z)<J)zs.add(z);
 for(const s of [-1,1])for(const u of series(far?5:b.high?42:17,u=>u))zs.add(A*s+arch*Math.cos(u*pi));
 for(const z of series(far?4:b.high?42:14,u=>(u-.5)*2*J))zs.add(z);
 const profile=[...zs].filter(z=>Math.abs(z)<=J+.00001).sort((a,b)=>a-b).filter((z,i,a)=>i===0||z-a[i-1]>.001);
 const ts=far?[0,.33,.8,1]:b.high?[0,.029,.062,.126,.184,.247,.308,.381,.459,.548,.637,.679,.694,.732,.754,.781,.806,.85,.88,.91,.932,.954,.974,.988,.997,.9998,1]:[0,.054,.155,.38,.605,.69,.741,.78,.839,.91,.963,1];
 const fraction=(z,y)=>(y-base)/(top(z)-base);
 // Sweep the shoulder in horizontal strips. Clipping only the lower station
 // of each strip keeps the reflection straight over the two wheel cutouts.
 for(const s of [1,-1]){
  b.grid(profile.map(z=>{
   const bottom=fraction(z,lip(z));
   return ts.map(t=>sidePoint(s,z,t+bottom*Math.pow(1-t,1.163)))
  }),paint,s<0);
  b.grid(profile.map(z=>[sideAt(s,z,lip(z)),[s*(width(z)-.195),lip(z)+.009,z]]),black,s===1);
  b.grid(profile.map(z=>[[s*ledge(z),top(z),z],[s*(ledge(z)-.085),.279,z]]),dark,s===1);
  b.grid(profile.map(z=>[[s*(ledge(z)-.085),.279,z],[0,.278,z]]),dark,s<0);
  const sill=A-arch-.021;
  b.box(s*(X-.053),base+.049,0,.088,.147,2*sill,black,.017);
  if(far){
   const cut=van?[.858,1.838]:[-1.081,-.23,.742]
   for(const z of cut){
    b.grid([.18,.363,.777,.944,1].map(t=>{
     const pz=mix(clamp(z,-sill+.038,sill-.032),z,t*t)
     return [sidePoint(s,pz-.005,t,.012),sidePoint(s,pz+.005,t,.012)]
    }),K.graphite)
   }
   for(const z of van?[.962]:[-.813,-.097])b.box(...sidePoint(s,z,.78,.012),.023,.035,.153,K.graphite)
   for(const c of [-A,A])b.grid(series(9,t=>{
    const p=(rx,d)=>sideAt(s,c+rx*Math.cos(pi*t),R+rx*Math.sin(pi*t),d)
    return [p(arch+.032,.01),p(arch+.014,.022),p(arch-.007,.009)]
   }),van?K.graphite:paint,s<0)
   if(!van)for(const z of [-.74,.74])b.box(s*(X-.036),.255,z,.043,.043,.165,hatch?accent:metal)
   continue
  }
  const ribbon=(l,r,n,fn,col,dd=.007)=>{
   b.grid(series(n,t=>{
    const z=mix(l,r,t),[y,z1]=fn(t,z);
    return [sideAt(s,z,y,dd),sideAt(s,z,z1,dd)]
   }),col,s<0)
  };
  ribbon(-sill,sill,12,t=>[base+.049,base+.061+.08*t**4],variant&&!taxi?accent:metal,.016);
  ribbon(-sill,sill,12,t=>[base+.088,base+.097+.048*(1-t)**4],slate,.011);
  for(const center of [-A,A]){
   const arcPt=(f,t,offset)=>{
    const z=center+(arch+offset)*Math.cos(pi*t);
    const h=R+(arch+offset)*Math.sin(pi*t);
    return sideAt(s,z,h,f)
   };
   const lip=[[.001,.051],[.006,.038],[.017,.025],[.022,.014],[.021,.001],[.013,-.012],[-.054,-.014]]
   const arcRows=series(b.high?53:25,t=>lip.map(([d,k])=>arcPt(d,t,k)))
   for(const k of [-1,1]){
    const end=y=>lip.map(([d,f])=>sideAt(s,center+k*(arch+f),y,d))
    if(k===1)arcRows.unshift(end(base),end(R-.034))
    else arcRows.push(end(R-.034),end(base))
   }
   b.grid(arcRows.map(row=>row.slice(0,5)),van?K.graphite:paint,s<0)
   b.grid(arcRows.map(row=>row.slice(4)),dark,s<0)
   b.wire(arcRows.map(row=>row[4]),.0035,hatch?metal:slate,5)
   b.box(s*(X-.124),base+.034,center-arch,.173,.106,.024,dark)
  }
  const limits=van?[.858,1.838]:[-1.081,-.23,.742];
  for(const [i,z] of limits.entries()){
   const door=[];
   for(const t of series(b.high?34:18,t=>Math.sin(t*hp))){
    const y=base+.111+t*(top(z)-base-.112);
    const pz=mix(clamp(z,-sill+.038,sill-.032),z,t*t);
    const p=sideAt(s,pz,y,.008);door.push(p)
   }
   b.wire(door,.0053,black,4)
  }
  if(!van){
   ribbon(-sill+.042,sill-.025,18,(t,z)=>[base+.106,base+.115+.001*t],dark,.008);
   b.grid(series(24,t=>{
    const z=mix(-sill+.019,sill-.018,t)
    return [sidePoint(s,z,.761,.004),sidePoint(s,z,.769,.0045)]
   }),variant?metal:chrome,s<0)
  }
  for(const z of van?[1.003]:[-.912,-.056]){
   const y=top(z)-.124,x=s*(Math.abs(sideAt(s,z,y)[0])+.016);
   b.box(x,y,z,.021,.049,.207,dark,.009);
   b.box(x+s*.016,y+.001,z,.017,.021,.161,chrome,.007)
  }
  if(!van&&s===1){
   const flap=(t,r,d)=>{
    const a=2*pi*t
    return sideAt(s,-1.488+.072*r*Math.cos(a),.763+.066*r*Math.sin(a),d)
   }
   b.grid(series(b.high?37:17,t=>[flap(t,1.06,.002),flap(t,.951,.005),flap(t,.879,.003)]),black)
   b.grid(series(b.high?37:17,t=>[flap(t,.969,.005),flap(t,.911,.007),flap(t,.482,.006),flap(t,0,.007)]),paint)
  }
 }
 // Nose and trunk wrap continuously into the side panels, forming broad
 // elliptical corners with a recessed valance at the bottom.
 for(const s of [1,-1]){
  const forward=s>0,edge=s*J,origin=forward?nose:tail;
  const inner=edge-.003*s,dsy=(top(edge)-top(inner))/.003;
  // The wrap is sampled across each row with one height. Reuse both
  // sides of the finite difference without quantizing that parameter.
  const rim=top(edge)
  let lastT,w,dw,zp
  const p=(u,t,d=0)=>{
   if(t!==lastT){
     lastT=t;w=px(edge,t);dw=w-px(inner,t)
     const aTop=ramp(t,van?.871:.807,1),flank=pos(t-.71)
     zp=Z-J-(.042*(1-t)**5+.026*flank+.066*(1-Math.sqrt(Math.max(0,1-aTop*aTop)))+.016)
   }
   const v=pos(1-u*u),a=Math.sqrt(v)
   const y=mix(base,rim,t)+(forward&&hatch?-.025:forward?.016:.012)*v*t;
   const sweep=zp*v**(van?.31:taxi?.432:.387),join=sweep*Math.exp(-((sweep/.143)**2));
   return [u*(w+d+join*dw/.003),y+dsy*t*join,s*(J+sweep+d*a)]
  };
  const left=van?.601:hatch?.383:.328,right=van?.938:.978
  const lineTop=t=>forward?(van?.727+.079*t:hatch?.794+.044*t:.741+.16*t):.729+.117*t
  const lineBottom=t=>forward?(van?.429+.055*t:hatch?.515+.074*t:.547+.188*t):.54+.069*t
  const cavity=(x,t)=>{
   if(!forward||far)return 0
   const u=ramp(Math.abs(x),left,right)
   const z=ramp(t,lineBottom(u),lineTop(u))
   const cut=smooth(ramp(u,0,.072))*(1-smooth(ramp(u,.94,1)))
   return -.047*cut*smooth(ramp(z,.0,.112))*(1-smooth(ramp(z,.873,1)))
  }
  const rows=forward&&!far?[...ts,...series(b.high?27:13,t=>.382+.546*t)].sort((a,b)=>a-b):ts
  b.grid(rows.map(t=>series(far?12:b.high?94:42,u=>{
   const x=rounded(2*u-1)
   return p(x,t,cavity(x,t))
  })),paint,s<0);
  b.grid([0,1].map(t=>series(14,u=>{const x=2*u-1;return t?p(x,0):[px(edge,0)*x,base+.003,s*J]})),black,s<0);
  if(forward||!van){
   const controlHood=(u,t,dy=0)=>{
    const z=mix(origin,edge,t),cap=p(u,1),start=endP(u,origin,s);
    const f=(1-u*u);
    const crease=Math.exp(-((Math.abs(u)-.804)**2)/.0074);
    const archHeight=(forward?.046:.024)*Math.sin(pi*t);
    return [u*ledge(z)+(cap[0]-u*ledge(edge))*smooth(t),top(z)+mix(start[1]-top(origin),cap[1]-top(edge),t)+archHeight*f*(1+.71*crease)+dy,z+(start[2]-origin)*(1-t)+(cap[2]-edge)*t**2.23]
   };
   const hood=bonnet(b,controlHood,paint,forward,'town')||controlHood
   if(hood===controlHood)b.grid(series(far?4:b.high?27:12,t=>series(far?8:b.high?51:24,u=>hood(rounded(2*u-1),t))),paint,forward);
   if(!far){
    const cap=van?.928:.881;
    for(const sd of [-1,1]){
     b.wire(series(11,t=>hood(sd*mix(cap,.829,t),.027+.914*t,.002)),.0047,slate,4);
     if(forward&&!van)b.wire(series(9,t=>hood(sd*(.77-.202*t),.041+.731*t,.003)),.0043,variant?metal:chrome,4)
    }
    b.wire(series(19,u=>hood((u-.5)*1.657,.941,.003)),.0053,slate,4)
   }
  }
  const band=(u0,u1,lo,hi,d,col,n=10)=>{
   const fn=(x,t,i)=>typeof x==='number'?x:x(t,i);
   b.grid(series(far?4:n,t=>{
    const x=mix(u0,u1,t);
    return [p(x,fn(lo,t,x),d),p(x,fn(hi,t,x),d)]
   }),col,s*(u1-u0)>0)
  };
  const stripe=(x0,x1,y,size,d,col,n=12)=>band(x0,x1,(t,x)=>y(t,x)-size,(t,x)=>y(t,x)+size,d,col,n);
  // Dark fascia with continuous coloured lip and a separate lower diffuser.
  band(-.982,.982,t=>.021+.048*Math.sin(t*pi),t=>.23+.097*Math.sin(t*pi),.011,slate,30);
  stripe(-.985,.985,(t,x)=>.039+.075*x*x,.012,.017,far?metal:black,30);
  stripe(-.79,.79,(t,x)=>.106+.027*x*x,.008,.019,taxi?chrome:variant?accent:metal,20);
  if(forward){
   if(!van){
    band(-left-.009,left+.009,(t,x)=>.561+.068*x*x,(t,x)=>.787+.046*x*x,.012,hatch?dark:slate,22);
    stripe(-left,left,(t,x)=>.739+.047*x*x,.011,.019,hatch?marker:front,22)
   }else{
    stripe(-.602,.602,()=>.792,.035,.015,dark,18);
    stripe(-.602,.602,()=>.79,.007,.023,chrome,18)
   }
   const lowerMouth=x=>.12+.099*x*x
   const upperMouth=x=>(van?.441:.392)-.178*x*x-.088*(x/.617)**8
   band(-.616,.616,(t,x)=>lowerMouth(x),(t,x)=>upperMouth(x),.016,black,29)
   if(!far)for(const sign of [-1,1]){
    b.wire(series(22,t=>{
     const x=sign*(.098+.513*t)
     return p(x,upperMouth(x),.022)
    }),.0054,K.graphite,6)
   }
   if(!far){
    for(let j=-8;j<=8;j++){
     const x=j*.068
     const fin=series(6,t=>{
      const y=mix(lowerMouth(x)+.011,upperMouth(x)-.013,t)
      return [p(x-.009,y,.017),p(x-.004,y,.03),p(x+.003,y,.032),p(x+.008,y,.018)]
     })
     b.grid(fin,K.graphite)
     if(b.high)b.wire(fin.map(row=>row[2]),.0019,metal,4)
    }
    for(let j=1;j<5;j++){
     b.grid(series(38,t=>{
      const x=mix(-.579,.579,t)
      const y=mix(lowerMouth(x),upperMouth(x),j/5)
      return [p(x,y-.005,.019),p(x,y+.006,.019)]
     }),slate)
    }
    const badge=p(0,van?.718:.669,.029);
    b.rod(badge,[0,badge[1],badge[2]+.019],.059,metal,6);
    b.rod([0,badge[1],badge[2]+.019],[0,badge[1],badge[2]+.025],.046,dark,6);
    b.endSign('deck',0,badge[1],badge[2]+.026,.139,.047,1,true);
    for(const sd of [-1,1]){
     const inlet=(t,k,d)=>p(sd*(.632+.274*t+.041*(k-.5)),mix(.128+.076*t,.354+.051*t,k),d)
     b.grid(series(16,t=>series(6,k=>inlet(t,k,.015))),dark)
     for(let j=0;j<3;j++){
      b.grid(series(14,t=>{const u=.068+.862*t,v=.246+.22*j;return [inlet(u,v-.04,.018),inlet(u,v,.028),inlet(u,v+.036,.021)]}),j===2?metal:K.graphite)
     }
     b.wire(series(14,t=>inlet(.126+.711*t,.213,.031)),.0049,K.guide,6)
    }
   }
  }else{
   band(-.898,.898,(t,x)=>.532+.121*x*x,(t,x)=>.735+.072*x*x,.012,black,26);
   stripe(-.857,.857,(t,x)=>.703+.07*x*x,.017,.022,stop,26);
   if(!far){
    b.endSign('van',0,p(0,.617)[1],p(0,.617,.024)[2],.178,.057,-1);
    for(let k=-6;k<=6;k++){
     if(Math.abs(k)<3)continue;
     band(k*.092-.016,k*.092+.016,.179,.315,.02,metal,1)
    }
   }
  }
  for(const side of [-1,1]){
   const light=side>0?turnL:turnR;
   const L=forward?(van?.601:hatch?.383:.328):.362;
   const U=forward?(van?.938:.978):.968;
   const topLine=t=>forward?(van?.727+.079*t:hatch?.794+.044*t:.741+.16*t):.729+.117*t;
   const lower=t=>forward?(van?.429+.055*t:hatch?.515+.074*t:.547+.188*t):.54+.069*t;
   const bow=t=>Math.sqrt(pos(1-(t*2-1)**2));
   const loc=(t,f,d)=>{
    const middle=.5*(topLine(t)+lower(t)),offset=(topLine(t)-lower(t))*(f-.5);
    return p(side*mix(L,U,t),middle+offset*(.66+.34*bow(t)),d)
   };
   const layer=(from,to,lo,hi,d,col,n=far?4:12)=>{
    b.grid(series(n,v=>{const t=mix(from,to,v);return [loc(t,lo,d),loc(t,hi,d)]}),col,s*side>0)
   };
   if(far){
    layer(0,1,-.11,1.08,.018,metal)
    layer(.015,.982,-.029,.986,.022,black)
    layer(.067,.923,.72,.87,.029,forward?front:stop)
    layer(.22,.82,.153,.52,.031,forward?front:stop)
    layer(.878,.944,.208,.494,.032,light,2)
    continue
   }
   if(forward){
    matrixLamp(b,g,loc,side,{count:van?2:3,recessed:true,radius:van?.114:taxi?.054:.063,vertical:van?.167:taxi?.27:.238,stagger:.036})
   }else{
    bladeTail(b,g,loc,side,van?7:9)
    stripe(.705*side,.952*side,t=>.298+.132*t,.024,.018,stop)
   }
  }
  {
   const pos=p(0,forward?.299:.374,.038);
   b.box(0,pos[1],pos[2],.47,.148,.026,dark,.012);
   b.endSign(taxi?'plateB':van?'plate':'private',0,pos[1],pos[2]+s*.015,.425,.116,s);
   if(!forward)for(const sd of [-1,1])b.box(sd*.177,pos[1]+.078,pos[2],.047,.009,.028,warm);

  }
 }
 return {profile,belt,width,ledge,endP,sidePoint,sideAt}
}
