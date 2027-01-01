// Construction tools for the exterior panels. All dimensions are metres.
// A lamp uses the same curved stamping chart as the hood behind it. Individual
// shells, light pipes and optics have independent radii and depth sections.
import {K,pi,tau,clamp} from './surface.js'
const {rubber,black,dark,metal,slate,chrome,graphite,reflector,optic,projector,guide,cover,ruby,redCover,redGuide}=K
export const seq=(n,fn)=>Array.from({length:n+1},(_,j)=>fn(j/n,j))
export const mix=(a,b,t)=>a+(b-a)*t
export const slide=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)]
export const shift=(p,x=0,y=0,z=0)=>[p[0]+x,p[1]+y,p[2]+z]
export function cubic(a,b,c,d,t){
 const u=1-t,v=3*t*u
 return [0,1,2].map(k=>a[k]*u*u*u+b[k]*v*u+c[k]*v*t+d[k]*t*t*t)
}
export function lampAnchor(b,sign,p){
 const set=b.optics??(b.optics={})
 set[sign>0?'left':'right']=p
}
const polar=(f,a,r,z)=>f(Math.cos(a)*r,Math.sin(a)*r,z)
export function section(b,f,profile,color,forward=true,n=b.high?56:22,start=0,end=tau){
 const flip=(profile.at(-1)[0]<profile[0][0])===forward
 b.grid(seq(n,t=>{
  const a=mix(start,end,t)
  return profile.map(([r,d])=>polar(f,a,r,d))
 }),color,flip)
}
// Parabolic chrome bowl, emitter, stepped shield, projector and clear lens.
// Local axes may be warped by the body chart to keep the unit recessed.
export function projectorUnit(b,g,f,{back=-.021,scale=1,forward=true}={}){
 const n=b.high?44:16
 const sub=(profile,tone,shell=b,k=n)=>section(shell,f,profile.map(([r,z])=>[r,back+z*scale]),tone,forward,k)
 sub([[1.06,.004],[1.02,.033],[.97,.04],[.817,.04],[.786,.032],[.786,.007]],graphite)
 sub([[.951,.04],[.92,.043],[.864,.043],[.839,.039]],reflector)
 sub([[.812,.038],[.769,.035],[.694,.027],[.571,.017],[.39,.01],[.224,.006],[0,.004]],reflector)
 sub([[0,.007],[.238,.008],[.29,.014],[.299,.017]],projector)
 sub([[.681,.032],[.661,.036],[.623,.039],[.593,.039],[.566,.035]],black)
 sub([[.597,.036],[.527,.04],[.398,.045],[.241,.049],[.099,.051],[0,.052]],optic)
 sub([[.236,.05],[.196,.052],[0,.054]],projector)
 if(b.high){
  sub([[.698,.033],[.675,.04],[.648,.04],[.638,.039]],chrome)
  for(let j=0;j<15;j++){
   const a=tau*j/15
   section(b,f,[[.747,back+.0344*scale],[.659,back+.0262*scale]],j%3?metal:graphite,forward,2,a,a+.089)
  }
  sub([[.668,.041],[.578,.047],[.445,.052],[.294,.056],[.164,.058],[0,.059]],cover,g)
 }
}
// Round lighting unit with a common cut line and optical cavity. Its
// cardinal dimensions are specified by the vehicle, not by a decal.
export function roundUnit(b,g,f,{side=1,forward=true,truck=false,short=false}={}){
 const n=b.high?66:24
 const sub=(profile,col,target=b,k=n)=>section(target,f,profile,col,forward,k)
 sub([[1.088,-.003],[1.067,.003],[1.035,.007],[.984,.012],[.897,.011],[.813,-.016],[.81,-.03],[.21,-.032],[0,-.032]],black)
 sub([[1.038,.009],[1.023,.013],[1.006,.015],[.973,.015],[.953,.013],[.939,.006]],truck?graphite:forward?chrome:metal)
 sub([[.951,.007],[.924,.012],[.879,.014],[.839,.01],[.827,-.014],[.805,-.019]],forward?graphite:ruby)
 const turn=side>0?K.turnL:K.turnR
 if(forward){
  const line=[[.86,.013],[.845,.018],[.818,.02],[.776,.019],[.753,.015],[.753,.009]]
  const start=side>0?.29:pi+.29
  section(b,f,line,guide,true,n,start,start+tau-.612)
  section(b,f,line,turn,true,b.high?10:4,start-.588,start-.024)
  sub([[.717,-.008],[.689,.002],[.641,.004],[.617,-.004],[.512,-.011],[.29,-.016],[0,-.018]],slate)
  sub([[.706,-.003],[.69,.001],[.671,.002]],metal)
  const q=(u,v,d)=>f((truck?.491:.408)*u-.038*side,.526*v+.034,d)
  projectorUnit(b,g,q,{back:-.012,scale:.829})
  lampAnchor(b,side,q(0,0,.055))
  if(b.high){
   for(const sign of [-1,1]){
    const attach=t=>f(sign*(.462+.228*t),-.163+.089*t,-.002+.004*t)
    b.wire(seq(6,attach),.0044,black,6)
    const p=f(sign*.604,.092,.004)
    b.rod(shift(p,0,0,-.012),shift(p,0,0,.006),.0052,chrome,9)
   }
   for(let j=0;j<7;j++){
    const u=(j-3)*.084
    b.wire([f(u-.024,-.592,.008),f(u+.024,-.592,.008)],.0022,reflector,5)
   }
   if(truck)for(const k of [-1,1]){
    const q=t=>f(k*(.454+.496*t),-.137+.05*t,.016)
    b.wire(seq(8,q),.007,guide,8)
   }
  }
 }else{
  sub([[.856,.012],[.824,.017],[.738,.017],[.666,.009],[.638,-.009],[0,-.012]],ruby)
  sub([[.85,.013],[.836,.018],[.802,.023],[.769,.021],[.74,.017]],redGuide)
  sub([[.555,-.005],[.531,.009],[.506,.013],[.433,.013],[.394,.009],[.38,.005]],graphite)
  sub([[.429,.013],[.413,.016],[.39,.016],[.376,.012]],metal)
  const count=b.high?24:12
  for(let j=0;j<count;j++){
   const t=tau*j/count,m=j%3
   section(b,f,[[.671,.009],[.605,.013],[.579,.018]],m?redGuide:K.stop,false,2,t+.027,t+tau/count-.027)
  }
  sub([[.369,.007],[.314,.012],[.215,.014],[0,.015]],ruby)
  for(const h of [-1,0,1]){
   b.wire(seq(6,t=>f(mix(-.266,.266,t),h*.116,.018)),h===1?.0047:.004,h===1?turn:h===0?K.warm:K.stop,6)
  }
 }
 const lid=seq(b.high?11:5,t=>{
  const r=Math.sin(t*Math.PI/2)
  return [r*.968,.018+(forward?.039:.028)*Math.pow(1-r*r,.74)]
 })
 sub(lid,forward?cover:redCover,g)
 if(b.high){
  sub([[.945,.018],[.937,.022],[.916,.023]],forward?reflector:ruby)
  if(!short)for(let k=0;k<34;k++){
   const a=k*(tau/34)
   section(b,f,[[.91,.013],[.876,.015]],forward?metal:K.stop,forward,1,a,a+.077)
  }
 }
}
// A mirror shell has a rolled perimeter, separate face recess and gasket.
// The mounting strut intersects the actual sail panel at the foot of the A post.
export function mirrorPod(b,side,mount,center,{paint=K.paint,scale=1,sport=false}={}){
 const n=b.high?42:18
 const yaw=side*(sport?.168:.137),c=Math.cos(yaw),s=Math.sin(yaw)
 const xRadius=(sport?.128:.116)*scale,yRadius=(sport?.061:.071)*scale
 const pt=(u,v,d)=>{
  const x=xRadius*u,y=yRadius*v*(1-.118*u*side)+.011*side*u*scale
  return [center[0]+x*c+d*s,center[1]+y,center[2]+d*c-x*s]
 }
 const q=(p,a,r,d)=>{
  const x=Math.cos(a),y=Math.sin(a)
  return p(Math.sign(x)*Math.abs(x)**.746*r,Math.sign(y)*Math.abs(y)**.769*r,d*scale)
 }
 const shape=(profile,tone,start=0,end=tau,count=n)=>{
  b.grid(seq(count,t=>profile.map(([r,d])=>q(pt,mix(start,end,t),r,d))),tone)
 }
 const anchor=pt(-.39*side,-.435,.008)
 b.wire(seq(8,t=>cubic(mount,shift(mount,side*.045,.015,.013),shift(anchor,-side*.026,-.019,.01),anchor,t)),.021*scale,graphite,b.high?10:6)
 shape([[.825,-.047],[.957,-.042],[1.,-.024],[.996,-.008],[.961,.008],[.871,.024],[.753,.045],[.449,.063],[.041,.073],[0,.0731]],paint)
 shape([[1.,-.017],[1.017,-.026],[1.011,-.039],[.965,-.051],[.912,-.055],[.826,-.055],[.787,-.046]],black)
 shape([[.841,-.049],[.773,-.052],[.39,-.054],[0,-.055]],K.mirror)
 shape([[1.01,-.014],[1.014,-.007],[.993,-.001]],graphite,pi,tau)
 const pipe=seq(14,t=>pt(side*(.259+.732*t),-.107+.031*t,(.071*Math.sqrt(Math.max(.012,1-(.258+.74*t)**2))-.004)*scale))
 b.wire(pipe,.0057*scale,side>0?K.turnL:K.turnR,b.high?7:4)
 if(b.high)b.wire(pipe.map(p=>shift(p,0,-.006,.001)),.0024,chrome,5)
}

// A rounded rectangular lighting cassette. The supplied chart takes two
// in-plane UV coordinates and the depth measured from the outer sheet.
export function lightCassette(b,g,chart,{front=false,side=1,small=false,rows=5}={}){
 const n=b.high?52:20
 const legal=x=>Math.sign(x)*Math.abs(x)**.43
 const f=(x,y,d)=>chart(.5+.5*x,.5+.5*y,d)
 const shell=(path,colour,part=b)=>{
  part.grid(seq(n,t=>{
   const x=legal(Math.cos(t*tau)),y=legal(Math.sin(t*tau))
   return path.map(([r,z])=>f(x*r,y*r,z))
  }),colour)
 }
 const turn=side>0?K.turnL:K.turnR
 shell([[1.063,.001],[1.048,.008],[1.002,.016],[.921,.017],[.858,.014],[.81,.008],[.49,.006],[0,.004]],black)
 shell([[.985,.018],[.958,.021],[.943,.02],[.91,.017]],graphite)
 shell([[.869,.015],[.836,.021],[.742,.021],[.716,.012]],front?K.amber:ruby)
 if(!front)shell([[.826,.022],[.804,.026],[.755,.026],[.73,.022]],redGuide)
 const low=front?-.693:-.659
 for(let j=0;j<rows;j++){
  const a=low+(1.302/rows)*j
  const colour=front?turn:j===Math.floor(rows*.45)?K.warm:j===Math.floor(rows*.65)?turn:j%2?redGuide:K.stop
  const h=1.302/rows
  b.grid(seq(b.high?8:3,u=>{
   const x=.609*(u*2-1),c=.006*Math.sin(u*pi)
   return [[.0,.009],[.064,.017],[.321,.022],[.674,.021],[.743,.017],[.777,.009]].map(([v,d])=>f(x,a+h*v,d+c))
  }),colour)
  if(b.high)for(let k=0;k<4;k++){
   const x=mix(-.513,.504,k/3)
   b.wire([f(x,a+h*.19,.025),f(x,a+h*.596,.025)],small?.0014:.0021,colour,4)
  }
 }
 shell([[.934,.018],[.905,.023],[.708,.032],[.535,.035],[.234,.037],[0,.038]],front?cover:redCover,g)
}
export function gateSpare(b,x,y){
 const p=(x0,y0,z)=>[x+x0,y+y0,-2.166-z]
 const layer=(path,c)=>section(b,p,path,c,false,b.high?72:28)
 layer([[.257,.007],[.301,.001],[.348,.014],[.377,.028],[.392,.059],[.396,.11],[.396,.172],[.388,.203],[.37,.224],[.345,.238],[.311,.246],[.261,.228]],rubber)
 layer([[.349,.237],[.344,.246],[.335,.247],[.323,.242]],graphite)
 layer([[.32,.234],[.308,.245],[.301,.247],[.296,.24]],metal)
 layer([[.302,.232],[.292,.245],[.275,.251],[.239,.256],[.172,.259],[0,.26]],K.paint)
 layer([[.274,.253],[.27,.255],[.266,.255]],graphite)
 b.endSign('van',x,y,-2.43,.354,.132,-1)
 const rings=b.high?38:19
 for(let j=0;j<rings;j++){
  const a=j*tau/rings
  for(const s of [-1,1]){
   const pts=seq(3,t=>{
    const z=.126+t*.094*s
    const radius=.402-.018*t**4
    return [[-.061,-.017],[-.059,-.004],[-.054,0],[.051,0],[.06,-.005],[.06,-.017]].map(([k,r])=>{
     const angle=a+s*(.037*t+.004)+k
     return p((radius+r)*Math.cos(angle),(radius+r)*Math.sin(angle),z)
    })
   })
   b.grid(pts,K.tread);b.face(pts.at(-1),rubber)
  }
 }
 if(b.high)for(let j=0;j<8;j++){
  const a=(j+.5)*tau/8
  const z=p(.286*Math.cos(a),.286*Math.sin(a),.249)
  b.rod(z,shift(z,0,0,-.004),.0062,K.chrome,7)
 }
}

// A swept multi-projector headlight with an optical chart attached to the
// fender. The bezels, baffles and projectors are all behind the outer lens.
export function matrixLamp(b,g,f,side,{count=3,recessed=false,radius=.067,vertical=.247,stagger=.051}={}){
 const n=b.high?43:17
 const h=(u,v,d)=>{
  const fade=Math.min(1,u*11,(1-u)*11,v*8,(1-v)*8)
  return f(u,v,d+(recessed?-.022*Math.max(0,fade):.011))
 }
 b.grid(seq(n,u=>[0,.022,.079,.124,.231,.43,.743,.892,.952,1].map(v=>h(u,v,.004))),black,side>0)
 const seam=(u,v,d)=>f(u,v,d)
 for(const edge of [0,1]){
  const sign=edge?-1:1
  b.grid(seq(n,t=>[[.0,.002],[.023,.008],[.053,.011],[.079,.008],[.097,.003]].map(([r,d])=>seam(t,edge+sign*r,d))),graphite)
  b.wire(seq(n,t=>seam(t,edge,.004)),.0032,black,b.high?7:4)
 }
 for(const edge of [0,1]){
  const sign=edge?-1:1
  b.grid(seq(11,t=>[[0,.003],[.011,.011],[.023,.009],[.038,.001]].map(([k,d])=>seam(edge+k*sign,t,d))),graphite)
 }
 const inset=recessed?-.012:.012
 const scale=recessed?.739:.563
 for(let j=0;j<count;j++){
  const tc=.137+j*(count===3?.19:.279)
  const vc=.423+.021*j
  const chamber=(x,y,d)=>f(tc+radius*x,vc+vertical*y-stagger*x,d)
  projectorUnit(b,g,chamber,{back:inset,scale})
  if(j===1)lampAnchor(b,side,chamber(0,0,.066))
 }
 const bulb=(a,c,y,r,tone,d=.032)=>{
  b.grid(seq(n,t=>{
   const u=mix(a,c,t),curve=y(t)
   return [[-1,.0],[-.726,.004],[-.531,.005],[.48,.005],[.826,.004],[1,.0]].map(([v,z])=>f(u,curve+r*v,d+z))
  }),tone)
 }
 bulb(.046,.949,t=>.801+.059*t-.077*(2*t-1)**8,.063,guide,.028)
 bulb(.469,.925,t=>.153+.133*t,.042,guide,.026)
 bulb(.677,.921,t=>.392+.153*t,.052,side>0?K.turnL:K.turnR,.027)
 if(b.high){
  for(let j=0;j<8;j++){
   const t=.632+.039*j
   b.wire([f(t,.342,.02),f(t+.012,.584,.019)],.0012,chrome,4)
  }
  b.wire(seq(n,t=>f(.067+.836*t,.711+.062*t,.018)),.0023,reflector,5)
 }
 g.grid(seq(n,t=>seq(b.high?16:7,v=>{
  const lens=Math.max(0,Math.sin(pi*v))**.663
  return f(t,v,.012+.046*lens*(.631+.369*Math.sin(pi*t)))
 })),cover,side>0)
}
export function bladeTail(b,g,f,side,count=9){
 const n=b.high?42:18
 b.grid(seq(n,t=>seq(5,v=>f(t,v,.018))),ruby,side===1)
 b.wire(seq(n,t=>f(t,.024,.023)),.0042,graphite,b.high?7:4)
 b.wire(seq(n,t=>f(t,.098,.028)),.0039,redGuide,b.high?7:4)
 for(let j=0;j<count;j++){
  const x=.058+.822*j/count
  const width=.609/count
  const lens=(u,v,d)=>f(x+u*width,.226+.589*v,d)
  b.grid(seq(b.high?8:3,v=>[[0,.019],[.053,.025],[.159,.029],[.621,.03],[.823,.027],[.989,.019]].map(([u,d])=>lens(u,v,d))),j%2?K.stop:redGuide)
  if(b.high)for(const t of [.247,.49,.763])b.wire([lens(.11,t,.0317),lens(.779,t,.0317)],.00155,ruby,4)
 }
 b.wire(seq(12,t=>f(.915,.22+.639*t,.029)),.0061,side>0?K.turnL:K.turnR,b.high?8:5)
 g.grid(seq(n,t=>seq(b.high?11:5,v=>f(t,v,.019+.021*(1-(2*v-1)**2)))),redCover,side>0)
}
