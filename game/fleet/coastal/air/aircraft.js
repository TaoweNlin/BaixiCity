import * as T from 'three'
import {Deck,K,pi,hp,tau,both,seq,mix,shift,slide,arc,ice,ink,deep,turquoise,safety,cream,coral} from '../tour/kit.js'
import {materials} from '../../surface.js'
import {smooth} from './paths.js'
const {cos,sin}=Math
const {paint,accent,graphite,black,metal,inlay,chrome,marker,warm,front,stop,smoke}=K
const navy=0x124161,red=0xe95731,amber=0xffba41,glass=0x103956,teal=0x0b8085

// The short over-water leg parallels the quay. Both broad banked turns
// remain offshore. Cruise altitude increases towards the southern ridge.
const west=-541,east=826,leg=east-west,turn=173,edge=147,run=leg*2+tau*turn,airspeed=33.512
function lap(t,p){
 const u=((airspeed*t+575)%run+run)%run
 const mid=leg+pi*turn
 if(u<leg){
  const d=u/leg*pi
  p.x=west+u;p.z=edge+15*sin(d)**2
 }else if(u<mid){
  const a=(u-leg)/turn
  p.x=east+turn*sin(a);p.z=edge+turn*(1-cos(a))
 }else if(u<mid+leg){
  p.x=east-(u-mid);p.z=edge+2*turn
 }else{
  const a=(u-mid-leg)/turn
  p.x=west-turn*sin(a);p.z=edge+turn*(1+cos(a))
 }
 const d=(p.z-edge)/(turn*2)
 // The western ridge is taller than the south-facing front leg.
 const climb=smooth((west+263-p.x)/331)
 p.y=65+58*mix(smooth(d),1,.81*climb)+3.93*sin(t*tau*3/(run/airspeed))
}
function orbit(t,p){
 const u=t*.1044+1.402
 p.x=657.964+125.741*sin(u)
 p.z=185.41-48.273*cos(u)+6.14*sin(u*2.0)
 p.y=38.251+4.28*sin(3*u+.151)+2.736*cos(2*u)
}
const ahead={},behind={},after={},prior={}
export function airPose(time,plane=true,p={}){
 const f=plane?lap:orbit
 f(time,p);f(time+.37,ahead);f(time-.37,behind)
 f(time+1.11,after);f(time-1.11,prior)
 const dx=ahead.x-behind.x,dz=ahead.z-behind.z
 const speed=Math.hypot(dx,dz)/.74
 const yaw=Math.atan2(dx,dz)
 const next=Math.atan2(after.x-ahead.x,after.z-ahead.z)
 const prev=Math.atan2(behind.x-prior.x,behind.z-prior.z)
 const rate=Math.atan2(sin(next-prev),cos(next-prev))/1.48
 p.heading=yaw
 p.pitch=plane?-.064-Math.atan2(ahead.y-behind.y,speed*.74):.071+.024*sin(2.014*time)
 p.roll=-Math.atan(speed*rate/9.81)*(plane?1:.743)
 p.speed=speed
 return p
}

// Indexed loft for the aircraft shell. Side windows, metallic trim and
// paint follow the same station profile so the windscreen is not a box.
const lines=[
 [-5.161,.436,.039,.089],[-4.891,.432,.099,.126],[-4.398,.409,.152,.193],
 [-3.816,.369,.208,.255],[-3.069,.317,.291,.351],[-2.186,.198,.429,.474],
 [-1.683,.116,.538,.613],[-1.217,.051,.649,.699],[-.728,.006,.736,.782],
 [.151,0,.794,.814],[1.323,0,.802,.818],[1.671,-.007,.783,.806],
 [1.962,-.047,.741,.777],[2.352,-.128,.706,.657],[2.648,-.193,.676,.558],
 [3.183,-.193,.632,.512],[3.773,-.172,.567,.464],[4.019,-.151,.51,.432],[4.157,-.142,.376,.327]
]
function surface(z,a,d=0){
 let j=0
 while(lines[j+1][0]<z&&j<lines.length-2)j++
 const l=lines[j],r=lines[j+1]
 const u=(z-l[0])/(r[0]-l[0])
 const m=mix(l[1],r[1],u),w=mix(l[2],r[2],u),h=mix(l[3],r[3],u)
 const shape=x=>Math.sign(x)*Math.abs(x)**.783
 return [shape(cos(a))*(w+d),m+shape(sin(a))*(h+d),z]
}
function body(b){
 const n=b.steps(32,16,12)
 b.grid(lines.map(([z])=>seq(n,t=>surface(z,t*tau))),ice)
 for(const d of both){
  const q=(z,a,l=.016)=>surface(z,d>0?a:pi-a,l)
  const stripe=(start,end,tone,height=.017)=>b.grid(lines.map(([z])=>[q(z,start,height),q(z,end,height)]),tone)
  stripe(-1.57,-.292,paint)
  stripe(-.21,-.107,navy)
  stripe(-.091,-.046,turquoise)
  if(!b.far){
   b.rod(q(-4.922,-.249),q(-4.386,-.248),.021,chrome,8)
   b.sideSign('transit',d*.775,-.296,.103,1.087,.254)
  }
  const fixed=(a,z,t)=>q(z,a,.025+.015*sin(pi*t))
  for(const [l,r] of [[-1.083,-.456],[-.327,.336],[.466,1.098],[1.222,1.927]]){
   const pane=(u,t)=>{
    const edge=.037*(1-Math.sin(pi*t))
    return fixed(.031+.793*t,mix(l+edge,r-edge-.146*t,u),t)
   }
   b.grid(seq(b.steps(6,3,2),t=>seq(b.steps(6,3,2),u=>pane(u,t))),glass,d>0)
   if(!b.far)for(const j of [0,1]){
    b.tube(seq(6,t=>pane(j,t)),.021,navy,5)
    b.tube(seq(5,u=>pane(u,j)),.018,metal,5)
   }
  }
  if(b.far)continue
  for(const z of [.396,1.158,1.968]){
   b.tube(seq(13,t=>q(z-.147*t,mix(-.663,.846,t))),.009,navy,5)
  }
  b.tube(seq(6,t=>q(.364+t*1.473,-.652)),.009,navy,5)
  b.rod(q(1.462,-.091,.041),q(1.647,-.091,.041),.027,inlay,8)
  b.rod(q(.019,-.971),[d*1.477,-1.137,.587],.036,metal,7)
  b.rod(q(1.813,-.871),[d*1.422,-1.127,1.764],.042,inlay,7)
  b.box(.997*d,-.728,.961,.368,.051,.806,graphite)
 }
 const screen=(u,t)=>{
  const z=2.641-.696*t-.142*Math.abs(2*u-1)
  return surface(z,mix(.048,pi-.048,u),.027)
 }
 for(const j of [0,.5])b.grid(seq(b.steps(8,3,2),t=>seq(b.steps(13,5,4),u=>screen(j+u*.5,t))),smoke)
 for(const u of [0,.5,1])b.tube(seq(5,t=>screen(u,t)),.032,ice,b.steps(8,4,4))
 for(const t of [0,1])b.tube(seq(b.steps(18,9,7),u=>screen(u,t)),.042,deep,b.steps(7,5,4))
 b.rod([0,-.144,4.105],[0,-.144,4.228],.364,black,b.steps(23,12,8))
 b.rod([0,-.144,4.218],[0,-.144,4.35],.191,inlay,b.steps(17,8,6))
 b.rod([0,-.144,4.337],[0,-.144,4.607],.196,paint,b.steps(19,9,7),.031)
 for(const d of both){
  b.rod([d*.376,-.13,3.957],[d*.376,-.13,4.137],.116,ink,9)
  b.rod([d*.376,-.13,4.122],[d*.376,-.13,4.163],.077,front,7)
  if(!b.far){
   for(let j=0;j<6;j++)b.tube(seq(5,t=>surface(3.017+j*.104,(d>0?0:pi)+d*(-.267+.531*t),.027)),.021,ink,5)
   b.rod([d*.466,-.449,3.54],[d*.481,-.693,3.276],.073,inlay,9)
  }
 }
}
function wings(b){
 // Rounded airfoil sections and tapered swept tips shared by wing and tail.
 const n=b.steps(22,10,6)
 for(const d of both){
  for(const rear of [false,true]){
   const reach=rear?2.606:7.227
   const p=(u,t,k=0)=>{
    const a=t*tau
    const tip=smooth((u-.897)/.106)
    const mid=rear?-4.25-.303*u:1.069-.291*u*u
    const chord=(rear?.549:1.071)*(1-.197*u)*(1-.428*tip)
    const h=(rear?.068:.152)*(1-.187*u)*(1-.319*tip)
    const camber=(rear?.061:.074)*Math.sin(t*pi)
    return [d*reach*u,(rear?.568:.844)+.264*u+h*(sin(a)+camber)+k,
     mid+chord*cos(a)]
   }
   const profile=q=>seq(n,t=>p(q,t))
   const rows=rear?[0,.288,.716,.812,.911,.967,1]:[0,.121,.471,.687,.797,.821,.947,.986,1]
   for(let j=0;j<rows.length-1;j++){
    const tone=j===rows.length-2?navy:j===rows.length-4?paint:rear?ice:cream
    b.grid([profile(rows[j]),profile(rows[j+1])],tone,d<0)
   }
   b.face(profile(1).slice(0,-1),navy)
   if(b.far)continue
   for(const t of [.341,.663]){
    b.tube(seq(11,v=>p(.145+.814*v,t)),.009,metal,5)
   }
   for(const u of [.486,.72,.902]){
    b.tube(seq(12,t=>p(u,.338+.318*t,-.009)),.012,inlay,5)
   }
   if(!rear){
    b.tube(seq(12,v=>p(.148+v*.838,.001)),.043,paint,7)
    b.tube(seq(12,v=>p(.246+v*.691,.538,-.01)),.018,teal,6)
   }
  }
  b.rod([d*.555,-.466,.244],[d*4.069,.872,.587],.053,ice,b.steps(9,6,4))
  b.rod([d*.547,-.481,1.49],[d*4.069,.877,1.394],.053,ice,b.steps(9,6,4))
  b.rod([d*6.986,1.116,1.06],[d*7.221,1.112,1.084],.081,d>0?stop:marker,7)
 }
 const fin=[
  [-5.169,.549],[-5.498,2.497],[-5.051,2.633],[-4.66,2.608],
  [-3.676,1.244],[-2.992,.768],[-2.628,.559]
 ]
 for(const d of both){
  const chart=fin.map(([z,y])=>[.058*d,y,z])
  b.face(chart,paint)
  b.face([[-5.127,.683],[-5.319,2.441],[-5.042,2.46],[-4.709,1.158]].map(([z,y])=>[d*.063,y,z]),navy)
  b.face([[-4.637,1.325],[-4.14,1.467],[-4.306,1.717],[-4.827,1.581]].map(([z,y])=>[d*.067,y,z]),ice)
 }
 b.grid(fin.map(([z,y])=>[[-.058,y,z],[.058,y,z]]),ice)
 b.post(0,2.579,-5.117,.071,.134,stop,8)
}
function floats(b){
 for(const d of both){
  const profile=[[-3.369,.093,.137,.039],[-3.002,.139,.163,.009],[-2.021,.224,.247,0],
   [-.531,.288,.307,-.022],[.137,.305,.361,-.031],[1.612,.302,.353,.017],[2.372,.271,.312,.102],
   [2.926,.219,.212,.239],[3.335,.127,.141,.324],[3.467,.026,.046,.366]]
  const chart=([z,r,h,y],u,k=0)=>[d*1.449+(r+k)*cos(u),-1.607+y+(h+k)*sin(u),z]
  b.grid(profile.map(p=>seq(b.steps(16,8,6),t=>chart(p,t*tau))),ice)
  for(const j of [1,-1]){
   b.grid(profile.map(p=>seq(b.steps(6,3,2),t=>chart(p,-hp+1.366*j*t,.014))),navy)
   b.grid(profile.map(p=>[chart(p,-.117*j+(j<0?pi:0),.017),chart(p,.224*j+(j<0?pi:0),.017)]),paint)
  }
  for(const z of [-.88,1.876]){
   b.rod([d*.433,-.573,z],[d*1.436,-1.363,z-.169],.063,ink,b.steps(10,5,4))
   b.rod([d*.533,-.543,z],[d*1.436,-1.371,z+.567],.041,metal,b.steps(9,5,4))
  }
  if(b.far)continue
  b.box(d*1.449,-1.818,-3.297,.067,.574,.372,paint,.019)
  b.post(d*1.453,-1.676,-3.314,.023,.449,metal,9)
  b.box(d*1.449,-1.253,.257,.284,.035,2.417,graphite)
  for(const z of [-.62,1.132])b.rod([d*1.449,-1.279,z],[d*1.449,-1.183,z],.036,chrome,7)
 }
 for(const z of [-1.049,1.721])b.rod([-1.443,-1.417,z],[1.443,-1.417,z],.058,metal,b.steps(11,6,4))
}
function blades(b,plane=true){
 const n=plane?3:4
 for(let j=0;j<n;j++){
  const a=j*tau/n
  const ring=(r,w,h)=>{
   const point=(t,k=0)=>{
    const u=r*cos(a)-t*sin(a),v=r*sin(a)+t*cos(a)
    return plane?[u,v,k+.156*t]:[u,k+.186*t,v]
   }
   return [point(-w),point(0,h),point(w),point(0,-h),point(-w)]
  }
  const f=plane?1:.383
  const blade=[[.13,.048],[.392,.121],[.617,.158],[1.117,.094],[1.343,.056],[1.452,.026],[1.464,.001]]
   .map(([r,w])=>ring(r*f,w*f,.029*f))
  for(let k=1;k<blade.length;k++)b.grid([blade[k-1],blade[k]],k===5?amber:k===6?ice:graphite)
 }
}

// A compact harbour inspection aircraft. Four guarded, counter-rotating
// fans mount to a crossed carbon fibre frame around a stabilised lens.
const fans=[[-1.291,.123,-1.104],[-1.291,.123,1.104],[1.291,.123,-1.104],[1.291,.123,1.104]]
function patrol(b){
 const n=b.steps(36,17,10)
 b.loft([
  [-1.793,.147,.042,.279,.087],[-1.274,.274,-.119,.378,.147],[-.641,.482,-.312,.493,.121],
  [.614,.523,-.342,.48,.147],[1.127,.419,-.303,.397,.144],[1.494,.207,-.117,.219,.136]
 ],paint,b.steps(4,2,1))
 b.loft([
  [-1.719,.131,.161,.292,.051],[-.642,.403,.423,.539,.053],
  [.421,.399,.429,.571,.071],[1.143,.326,.319,.474,.051],[1.501,.176,.176,.236,.019]
 ],ice,b.steps(3,2,1))
 b.box(0,-.314,.131,.809,.212,1.684,graphite,.117)
 b.box(0,-.035,1.371,.586,.153,.351,ink,.063)
 b.box(0,-.032,1.549,.402,.057,.039,front,.011)
 for(const p of fans){
  const [x,y,z]=p,dx=Math.sign(x),dz=Math.sign(z)
  const hub=(r,h,u)=>[x+r*cos(u),y+h,z+r*sin(u)]
  const course=(a,c,patch,tone,n)=>b.grid(seq(n,u=>patch.map(([r,h])=>hub(r,h,mix(a,c,u)))),tone)
  const ring=(patch,tone)=>course(0,tau,patch,tone,n)
  b.rod([dx*.258,.091,dz*.492],p,.077,graphite,b.steps(10,6,5))
  b.rod([dx*.362,.064,dz*.253],shift(p,-dx*.482,0,-dz*.417),.039,metal,b.steps(8,5,4))
  ring([[.583,.077],[.618,.126],[.693,.12],[.721,.064]],ice)
  ring([[.721,.064],[.719,-.058],[.691,-.102]],paint)
  ring([[.691,-.102],[.614,-.115],[.583,-.062],[.583,.077]],ink)
  b.post(x,y-.059,z,.125,.184,black,b.steps(14,9,6))
  b.post(x,y+.118,z,.083,.057,inlay,b.steps(12,8,6))
  for(let j=0;j<4;j++){
   const a=.141+j*hp
   b.rod(hub(.102,-.054,a),hub(.592,-.032,a),.018,metal,5)
  }
  const center=dx>0?0:pi
  course(center-.204,center+.204,[[.722,.08],[.731,.047],[.727,-.039]],dz>0?front:stop,b.steps(11,5,3))
  if(!b.far){
   for(let j=0;j<6;j++){
    const a=j*tau/6
    b.pin(hub(.661,.129,a),.018,metal,'y',1)
   }
   ring([[.667,.127],[.699,.119]],navy)
   course(center-.425,center-.234,[[.612,.127],[.693,.123]],turquoise,5)
  }
 }
 for(const d of both){
  b.tube([[d*.497,-.643,-1.009],[d*.501,-.696,-.738],[d*.501,-.696,.692],[d*.496,-.617,.924]],.044,ink,7)
  b.tube([[d*.492,-.691,-.629],[d*.328,-.264,-.364],[d*.329,-.244,.228],[d*.496,-.695,.495]],.043,inlay,7)
  b.box(d*.521,-.019,.137,.035,.327,1.122,deep,.031)
  if(!b.far){
   b.sideSign('transit',d*.545,-.016,.108,.973,.256)
   b.rod([d*.164,.445,-.792],[d*.304,.881,-1.159],.021,metal,8)
   b.post(d*.304,.852,-1.159,.024,.174,black,8)
  }
 }
 // Belly gimbal.
 b.box(0,-.319,.874,.469,.231,.357,black,.046)
 b.rod([-.229,-.457,.928],[.229,-.457,.928],.191,ink,b.steps(15,8,6))
 b.rod([0,-.475,1.052],[0,-.475,1.181],.164,metal,b.steps(18,8,6))
 b.rod([0,-.475,1.179],[0,-.475,1.189],.133,smoke,b.steps(21,9,7))
 if(!b.far){
  arc(b,'z',[0,-.475,1.193],.084,.008,marker,23,5)
  b.pin([.043,-.415,1.199],.017,ice,'z',1)
 }
 b.post(0,.542,-.363,.069,.084,stop,11)
}
function geo(level,name,build){
 const b=new Deck(level)
 build(b)
 const g=b.geometry();g.name=name
 return g
}
function airframe(plane){
 const name=plane?'白汐湾 / 水上通勤机':'白汐港 / 巡检飞行器'
 const root=new T.Group()
 root.name=name;root.userData.gi=false
 const f=materials(plane?0xf4672e:0xee751e,0x0f6a79)
 f.shell.name='BX / marine enamel'
 const parts=[0,2].map(level=>{
  const shape=geo(level,name+' / '+level,b=>{
   if(plane){body(b);wings(b);floats(b)}
   else patrol(b)
  })
  const node=new T.Mesh(shape,f.shell)
  node.name=shape.name;node.userData.gi=false;node.visible=false
  root.add(node);return node
 })
 const fan=geo(1,name+' / 叶片',b=>blades(b,plane))
 const rotor=plane?new T.Mesh(fan,f.shell):new T.InstancedMesh(fan,f.shell,fans.length)
 rotor.name=fan.name;rotor.userData.gi=false
 if(plane)rotor.position.set(0,-.144,4.318)
 else{rotor.frustumCulled=false;rotor.instanceMatrix.setUsage(T.DynamicDrawUsage)}
 root.add(rotor)
 const m=new T.Matrix4(),p={}
 function update(t,camera,night,grade){
  airPose(t,plane,p)
  const d=Math.hypot(camera.x-p.x,(camera.y??0)-p.y,camera.z-p.z)
  const scale=grade==='low'?.717:grade==='medium'?.894:1
  root.visible=d<(plane?923:468)*scale
  if(!root.visible)return
  root.position.set(p.x,p.y,p.z)
  root.rotation.set(p.pitch,p.heading,p.roll,'YXZ')
  const rich=d<(plane?192:123)*scale
  parts[0].visible=rich;parts[1].visible=!rich
  f.data.lamps.value.set(night?1:0,0,0,0)
  f.data.glow.value=night?1.21:.474
  rotor.visible=d<(plane?362:169)*scale
  if(rotor.visible){
   if(plane)rotor.rotation.z=t*71.233%tau
   else{
    for(let i=0;i<fans.length;i++){
     const a=i*1.392+t*(i===1||i===2?-87.513:87.513)
     const [x,y,z]=fans[i]
     rotor.setMatrixAt(i,m.makeRotationY(a%tau).setPosition(x,y+.062,z))
    }
    rotor.instanceMatrix.needsUpdate=true
   }
  }
 }
 function dispose(){
  root.removeFromParent()
  for(const o of parts)o.geometry.dispose()
  fan.dispose()
  if(rotor.isInstancedMesh)rotor.dispose()
  f.release()
 }
 return {root,update,dispose}
}
export function aviation(parent){
 const fleet=[airframe(true),airframe(false)]
 for(const m of fleet)parent.add(m.root)
 return {update(t,camera,night,grade){
  for(const m of fleet)m.update(t,camera,night,grade)
 },dispose(){for(const m of fleet)m.dispose()}}
}
