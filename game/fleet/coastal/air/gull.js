import * as T from 'three'
import {Deck,both,pi,tau,seq,mix,shift} from '../tour/kit.js'
import {smooth} from './paths.js'

const ivory=0xfff6e4,white=0xf2f5ed,shadow=0xbac6cf,cloud=0xa5b7c5,grey=0x889cae,
 dark=0x344656,ink=0x182b3f,black=0x0a111d,bill=0xffad26,sole=0xcb6335
const c=Math.cos,s=Math.sin
function orb(b,p,w,h,d,tone,n=12,m=8){
 const o=new T.SphereGeometry(1,n,m)
 b.geo(o,...p,tone,null,[w,h,d]);o.dispose()
}
function oval(b,stations,n,tone){
 b.grid(stations.map(([z,y,w,h,u=0])=>seq(n,t=>[u+w*c(t*tau),y+h*s(t*tau),z])),tone)
}
function body(b){
 const profile=[
  [-.235,.029,.0001,.0001],[-.172,.019,.046,.038],[-.122,.006,.072,.061],
  [-.066,0,.088,.079],[-.031,-.003,.097,.086],[.027,-.002,.099,.092],
  [.061,.006,.093,.099],[.098,.019,.083,.092],[.126,.031,.067,.081],
  [.151,.033,.047,.059],[.163,.036,.026,.032],[.167,.036,.0001,.0001]
 ]
 const n=b.steps(23,11,6)
 oval(b,b.rich?profile:profile.filter((_,i)=>b.mid?i%2||i===0:[0,5,8,11].includes(i)),n,white)
 if(!b.far){
  const coat=profile.slice(1,7).map(([z,y,w,h],i)=>seq(9,t=>{
   const a=.113+(Math.PI-.226)*t
   return [(w+.0012)*c(a),y+(h+.0012)*s(a)+.001,z-.007]
  }))
  b.grid(coat,cloud)
 }
 const fan=(u,v)=>[u*(.049+.048*v),.022+.028*v+.012*(1-u*u),-.126-.166*v+.014*u*u]
 b.grid(seq(b.steps(6,3,1),v=>seq(b.steps(14,6,2),t=>fan(t*2-1,v))),white)
 if(b.rich)for(let j=0;j<8;j++){
  const u=(j+.5)/4-1
  b.grid(seq(6,t=>seq(4,w=>{
   const x=w*2-1,v=mix(.084,1.066-.029*Math.abs(u),t)
   return shift(fan(u+x*.133,v),0,.004*x*x-.002,-.006*(1-x*x)*v)
  })),j%2===0?ivory:0xe2e9ee)
 }
}
function head(b){
 const n=b.steps(18,9,6)
 // Local neck joint at (0,.041,.088), just above the breast. The cheek
 // volumes sweep through the head turn without exposing the neck joint.
 oval(b,b.rich?[
  [-.047,.014,.017,.017],[-.006,.022,.053,.051],[.032,.039,.061,.071],
  [.063,.054,.065,.072],[.09,.062,.062,.068],[.115,.065,.055,.056],
  [.132,.068,.039,.039],[.141,.067,.009,.009]
 ]:[[-.027,.021,.039,.029],[.059,.053,.066,.071],[.126,.067,.042,.046],[.141,.066,.016,.015]],n,ivory)
 const tip=[[.115,.054,.026,.017],[.143,.056,.021,.015],[.178,.052,.016,.013],
  [.203,.052,.011,.012],[.214,.046,.007,.008],[.218,.039,.003,.004]]
 oval(b,b.rich?tip:tip.filter((_,j)=>j===0||j===3||j===5),b.steps(12,6,3),bill)
 if(b.far)return
 for(const d of both){
  const at=(x,y,z)=>[x*d,y,z]
  const eye=at(.0591,.074,.089)
  if(b.rich){
   orb(b,eye,.007,.017,.017,0xd47e45,14,9)
   orb(b,shift(eye,.0019*d),.007,.014,.014,0xffd44a,14,9)
   orb(b,shift(eye,.0031*d),.007,.0109,.0106,black,14,9)
   orb(b,shift(eye,.0091*d,.004,.003),.0015,.0032,.0034,white,8,5)
   orb(b,at(.0185,.059,.153),.0024,.0029,.006,0x703819,8,5)
   orb(b,at(.0125,.047,.191),.0026,.0048,.0051,0xd23a16,8,5)
   b.tube([at(.023,.049,.129),at(.022,.047,.146),at(.016,.048,.177),at(.009,.045,.207)],.0011,0xa6531b,4)
   b.tube([at(.061,.084,.068),at(.059,.093,.087),at(.054,.092,.104)],.0017,shadow,4)
  }else b.pin(eye,.012,black,'x',d)
 }
}
function feet(b){
 for(const d of both){
  const p=(x,y,z)=>[d*(.013+x),y,z+.019*d]
  b.rod(p(.022,.072,-.021),p(.016,-.031,-.031),.0068,0xde7131,7,.0049)
  b.rod(p(.016,-.031,-.031),p(0,-.117,.001),.0048,0xe88b40,8)
  b.rod(p(.009,-.032,-.031),p(.023,-.032,-.031),.0085,sole,8)
  // Both webbed feet straddle the 72 mm handrail. The toes follow its
  // cylindrical section and the slight fore/aft stagger avoids overlap.
  const foot=(u,t)=>{
   const a=(.38+.752*u)*(.631+.369*t)
   return [d*.034*s(a),-.112-.034*(1-c(a))-.002*t,.001+.019*d+.047*t-.009*u*u]
  }
  b.grid(seq(4,t=>seq(8,u=>foot(2*u-1,t))),0xe87b39)
  for(const u of [-1,0,1]){
   const end=foot(u,1)
   b.tube([p(0,-.116,.001),foot(u,.364),end],.0028,0xf68e3b,6)
   b.rod(end,shift(end,0,-.005,.005),.002,sole,5,.0004)
  }
 }
}
function tucked(b){
 for(const d of both){
  // Closed scapular volume. Stagger the rows of coverts along the arm
  // rather than letting an open black sheet poke through the neck.
  const shell=(t,a,r=0)=>{
   const v=Math.max(.0001,s(pi*t))
   const height=.072*v**.693*(1.208-.519*t)
   const width=.049*v**.591*(.944+.063*t)
   const X=.074-.067*t**2.012
   return [d*(X+(width+r)*c(a)),.022+.061*t*t+(height+r)*s(a),.083-.404*t]
  }
  const sweep=(x,y,tone,n)=>{
   b.grid(seq(n,u=>seq(b.steps(18,8),v=>shell(mix(x,y,u),v*tau))),tone,d>0)
  }
  sweep(0,.693,cloud,b.steps(14,6))
  sweep(.693,1,ink,b.steps(8,4))
  if(!b.rich)continue
  // A narrow outer trailing margin follows the fold, then the staggered
  // tips track the long pencilled primary bars.
  for(const [from,to,k,n] of [[.493,.962,ink,5],[.331,.781,ivory,6],[.169,.61,grey,7],[.113,.477,cloud,7]]){
   for(let j=0;j<n;j++){
    const theta=-1.285+(j+.5)*2.606/n
    const f=c(theta)
    const paint=k===ink?j%2?ink:dark:k===grey?j%2?0x93a7ba:grey:k
    const vane=(u,v)=>{
     const h=v*2-1
     const end=to-(.132-.081*f)*h*h-.138*(1-f)
     const t=mix(from,end,u)
     const angle=theta+h*1.394/n-.117*(1-u)
     return shell(t,angle,.002+.0026*(1-h*h)+.004*u+.004*(1-from))
    }
    b.grid(seq(8,u=>seq(5,v=>vane(u,v))),paint,d>0)
   }
  }
  for(let j=0;j<3;j++){
   const a=-.638+j*.53
   const p=shell(.875+j*.014,a,.012)
   orb(b,p,.003,.0055,.009,ivory,8,5)
  }
 }
}
// Leading edge, wrist and trailing edge share the same chart. The primary
// feathers fall back in a shallow sweep as they approach the black tips.
const wrist=.302
const wingAt=(d,x,t,y=0)=>{
 const u=x/.673
 const taper=smooth((u-.528)/.487)
 const front=.037+.061*s(pi*u)-.217*taper
 const back=-.201-.057*s(2.23*u)+.085*taper
 const camber=.036*Math.sin(.119+pi*t*.93)*(1-.83*u)
 return [d*x,.026*s(pi*u)+camber-.033*t-.041*taper+y,mix(front,back,t)]
}
function wing(b,d,outer){
 const x0=outer?wrist-.041:0
 const x1=outer?.665:b.rich?wrist+.029:.669
 const point=(x,t,y=0)=>shift(wingAt(d,x,t,y),outer?-d*wrist:0,outer?-.032:0,outer?.071:0)
 const n=b.steps(13,9,4),m=b.steps(8,4,2)
 const cap=(x,z,t0,t1,y,tone)=>{
  b.grid(seq(n,u=>seq(m,v=>point(mix(x,z,u),mix(t0,t1,v),y))),tone,d>0)
 }
 cap(x0,x1,0,1,0,ivory)
 if(b.far){
  b.grid(seq(3,t=>[point(.504+t*.164,0,.005),point(.504+t*.164,.987,.005)]),ink,d>0)
  return
 }
 cap(x0,x1,.002,.701,.004,cloud)
 if(outer||!b.rich)cap(.506,x1,.003,1,.006,ink)
 if(!b.rich)return
 cap(x0,x1,.784,1,.005,grey)
 const begin=outer?.297:.008,end=outer?.657:.302,count=outer?8:9
 for(let j=0;j<count;j++){
  const a=(j+.41)/count,root=mix(begin,end,a)
  const span=(end-begin)/count
  const length=.179+(outer?.189*a:.092)
  const t=.26+.17*s(a*pi)
  const vane=(u,v,dy=0)=>{
   const side=(2*v-1)*span*.704
   const q=Math.min(.672,root+.017*u+side*(1-.117*u*u))
   return point(q,mix(t,1+length-.034*(v*2-1)**2,u),.007+.005*s(pi*v)+dy)
  }
  const tone=outer&&j>2?j%2?ink:dark:j%2?0xafc0cc:0xc2cdd6
  b.grid(seq(6,v=>seq(4,u=>vane(u,v))),tone,d>0)
  if(!outer||j>5){
   b.grid(seq(4,v=>[vane(.84,v,.003),vane(1,v,.003)]),ivory,d>0)
  }
  b.tube([vane(.07,.5,.001),vane(.803,.5,.001)],.0012,j%2?grey:cloud,4)
 }
}
function stamp(level,key,build){
 const b=new Deck(level)
 build(b)
 const g=b.geometry()
 g.name='海鸥 / '+key+' / '+level
 return g
}
function batch(root,material,level,count,key,build){
 const g=stamp(level,key,build)
 const m=new T.InstancedMesh(g,material,count)
 m.instanceMatrix.setUsage(T.DynamicDrawUsage)
 m.frustumCulled=false;m.userData.gi=false
 m.name=g.name;m.castShadow=level===0;m.receiveShadow=true;m.count=0;m.visible=false
 root.add(m)
 return m
}
export function flockLevel(root,material,level,maxBirds){
 const wings=[],all=[],rich=level===0
 const mesh=(key,build)=>{
  const m=batch(root,material,level,maxBirds,key,build)
  all.push(m);return m
 }
 const core=mesh('body',b=>{
  body(b)
  if(!rich){
   const start=b.p.length
   head(b)
   for(let i=start;i<b.p.length;i+=3){b.p[i+1]+=.066;b.p[i+2]+=.098}
  }
 })
 const neck=rich?mesh('head',head):null
 const legs=rich?mesh('feet',feet):null
 const folded=level<2?mesh('coverts',tucked):null
 for(const d of both){
  const arm=mesh('shoulder '+d,b=>wing(b,d,false))
  const tip=rich?mesh('wrist '+d,b=>wing(b,d,true)):null
  wings.push({d,arm,tip})
 }
 const v=new T.Vector3(),scale=new T.Vector3(),angles=new T.Euler()
 const q=new T.Quaternion()
 const base=new T.Matrix4(),m=new T.Matrix4(),a=new T.Matrix4()
 function place(mesh,parent,x,y,z,yaw,pitch,bank,X=1,Y=1,Z=1){
  v.set(x,y,z)
  q.setFromEuler(angles.set(pitch,yaw,bank,'YZX'))
  m.compose(v,q,scale.set(X,Y,Z)).premultiply(parent)
  mesh.setMatrixAt(mesh.count++,m)
 }
 function put(p,t){
  const {x,y,z,heading,pitch,roll,phase,span,fold,flap,alert}=p
  const hum=t*(15.92+.448*s(phase))+phase
  const breath=c(phase+.41*t)
  const beat=s(hum)+.105*s(2*hum)
  const lift=.024*flap*c(hum-.741)
  const wait=1-fold
  q.setFromEuler(angles.set(pitch+.046*flap*beat,heading,roll,'YXZ'))
  base.compose(v.set(x,y+lift,z),q,scale.setScalar(span))
  core.setMatrixAt(core.count++,base)
  if(neck){
   const peek=(.429*s(1.51*t+phase)+.236*s(3.437*t+phase)+.308*s(t*.673+phase))*wait
   const peck=smooth((breath-.644)*3.336)*wait*(1-alert)*.56
   place(neck,base,0,.066,.098,.721*peek,-.433*pitch+ .281*fold+peck-.24*alert,-.714*roll+.117*wait*s(.811*t+phase))
  }
  if(legs&&p.legs>.006){
   const release=1-p.legs
   place(legs,base,0,-.083+.036*release+(p.squat??0),-.018-.041*release,0,1.283*release,0,1,1,.997)
  }
  if(folded&&fold<.913){
   const fade=1-smooth((fold-.241)/.672)
   place(folded,base,0,.019*fold,.026*fold,0,0,0,fade**.42,fade**.61,.33+.67*fade)
  }
  if(fold<.022)return
  const sail=smooth(fold)
  const elbow=.119+.044*breath+.688*flap*beat+.121*(p.skim??0)
  const curl=-.193+.391*flap*s(hum-.617)-.228*flap*(1+c(hum))
  for(const {d,arm,tip} of wings){
   const rot=elbow*(rich?1:.983)+.93*(1-sail)
   place(arm,base,d*.066,.029,.033,d*(1.357*(1-sail)+.068*flap*c(hum)),-.892*(1-sail)+.063*flap*c(hum-.34),d*rot,
    .481+.519*sail,.414+.586*sail,.429+.571*sail)
   if(tip){
    a.copy(m)
    place(tip,a,d*wrist,.032,-.071,d*((1-sail)*1.493+.112*flap*c(hum-.841)),0,d*curl,.183+.817*sail,1,1)
   }
  }
 }
 return {all,put,start(){for(const m of all)m.count=0},finish(){
  for(const m of all){m.visible=m.count>0;if(m.visible)m.instanceMatrix.needsUpdate=true}
 },dispose(){
  for(const m of all){m.removeFromParent();m.geometry.dispose();m.dispose()}
 }}
}
