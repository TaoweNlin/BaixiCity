// The clubhouse looks out across the ferry berths. Two asymmetric
// foresails share a datum at the penthouse roof and flare out over the
// teak terrace, with a taller spinnaker on the open-water side.
import {Walk,P,T,cos,sin,scale,blend,plus,lerp,pearl,satin,stone,tube,white,navy,bronze} from './form.js'
import {lobby,entrance,glassrail,parasol,lounger} from './concourse.js'
import {cutGlass,letters,door} from './retail.js'
import {foliage,terracePalm} from './sail.js'

const sea=0x0398bc,clubBlue=0x124e87,amber=0xffad39
const floor=4.756,upper=8.421
const inset=([x,y,z],k=1)=>[-1.662+(x+1.662)*(.646*k),y,54.47+(z-54.47)*(.579*k)]

function bladeWing(m,w,from,to,lift,flag){
 const {lod}=m
 const width=to-from
 const count=lod===2?7:lod?14:32
 const ribs=lod===2?1:lod?3:6
 const fabric=m.page(),trim=m.page(satin)
 const station=(u,v,h=0)=>{
   const s=from+width*u
   const root=w.pos(s,0,upper+.043)
   const mid=inset(root)
   const edge=w.pos(s,.823+.412*sin(P*u),upper)
   const y=upper+.048+v*(lift*(u-.43)*1.054-.437*sin(T*.5*u)+.397)
          +.362*sin(v*P)*sin(P*u)
   const p=blend(mid,edge,v)
   p[1]=y+h
   return p
 }
 for(let i=0;i<count;i++){
    const a=i/count,b=(i+1)/count
    for(let j=0;j<ribs;j++){
       const u=j/ribs,v=(j+1)/ribs
       const tint=j===ribs-1&&lod!==2?flag:(i%7===3?0xe3f4f4:white)
       fabric.quad(station(a,v),station(b,v),station(b,u),station(a,u),tint)
       if(lod<2)fabric.quad(station(a,u,-.132),station(b,u,-.132),station(b,v,-.132),station(a,v,-.132),
          j===ribs-1?flag:0xffe5bc)
       if(i===0||i===count-1){
          const t=i?1:0
          const l=station(t,u,-.132),r=station(t,v,-.132),p=station(t,u),q=station(t,v)
          if(!i)trim.quad(l,r,q,p,white)
          else trim.quad(r,l,p,q,white)
       }
       if(!lod&&i%2===0)m.pipe(station(a,u,-.142),station(a,v,-.142),.039,white,pearl,4)
    }
    const l=station(a,1,-.132),r=station(b,1,-.132)
    trim.quad(l,r,station(b,1),station(a,1),white)
    if(lod===0){
       m.pipe(l,r,.064,white,pearl,5)
       m.pipe(station(a,.878,-.175),station(b,.878,-.175),.027,0xffe0a1,tube,4)
    }
 }
 if(lod===2)return
 for(let j=0;j<4;j++){
    const t=(j+.464)/4
    const toe=w.pos(from+t*width,-.736,floor)
    const top=station(t,.831,-.119)
    m.pipe(toe,top,.131,white,pearl,lod?4:6,.074)
    if(!lod){
      const hinge=blend(toe,top,.718)
      for(const k of [-1,1])m.pipe(hinge,station(t+.076*k,.644,-.123),.079,white,pearl,5,.041)
      m.pipe(toe,blend(toe,top,.111),.174,bronze,satin,6)
    }
 }
}
function buoy(m,w,s,y){
 const f=w.base(m.b,s,.196,y)
 f.box(0,0,.028,1.704,1.868,.142,clubBlue,'coat')
 f.put('ring',0,0,.201,1.54,1.54,3.21,white,'coat')
 const pos=(t,d)=>w.pos(s+.716*cos(t),d,y+.716*sin(t))
 for(let i=0;i<28;i++){
    const mid=i%7===0||i%7===1
    m.pipe(pos(i*T/28,.428),pos((i+1)*T/28,.428),.103,mid?0xff6229:white,pearl,6)
 }
}
function saloon(m,w,h){
 const {b,lod}=m
 const loft=new Walk(w.loop.map(([x,z])=>{
   const p=inset([x,0,z]);return [p[0],p[2]]
 }))
 cutGlass(m,loft,0,floor,upper,1,1.637,0x4ba0c3)
 const step=loft.L/23
 const front=loft.nearest(-2.328,65)
 if(lod<2){
    const terrace=loft.base(b,front,.055,floor)
    door(terrace,2.219,0,navy,amber,2.831,lod)
    for(let i=0;i<23;i++){
       const s=(i+.346)*step
       if(Math.abs(loft.delta(s,front))<1.49)continue
       const q=loft.base(b,s,.088,floor)
       q.box(0,1.818,0,.118,3.62,.222,white,'coat')
       if(!lod)q.box(.117,1.814,.054,.078,3.612,.253,0xd6a263,'metal')
    }
 }
 loft.profile(m.page(),[[0,upper-.386],[.551,upper-.386,0xa7bfc9],[.551,upper,white],[0,upper,white]])
 m.cap(loft.loop,upper,0xe7e1cd)
 const roof=new Walk(scale(loft.loop,-1.795,53.354,.607,.449))
 cutGlass(m,roof,0,upper,upper+.849,1,1.337,0x349ccd)
 const cover=m.page()
 const loop=roof.offset(.279)
 cover.loft(loop,loop,upper+.827,upper+1.093,white)
 cover.cap(loop,upper+1.093,white)
 if(lod===2)return
 const crown=upper+1.093
 for(let j=0;j<7;j++){
   b.box(-4.618+j*.954,crown+.167,53.775,.857,.318,3.813,j%2?0x279fc5:0x248ab2,'glass',-.04,0,.03)
 }
 // The shaded planting strip sits clear of the skylight and rigging.
 if(!lod){
    for(const [i,r]of [.02,.047,.096,.128,.156,.199,.313,.351,.394,.433,.573,.596,.633,.675,.713,.843,.893,.944].entries()){
      const s=loft.L*r,d=-.789-.262*sin(i*.827)**2
      const tub=loft.base(b,s,d,upper)
      const wide=i<2||i===10||i===11?.365:.393+.163*cos(i*.738)**2
      tub.rod(0,.242,0,wide,.457,i%2?0xe7d2a7:white,'stone')
      const stem=loft.pos(s,d,upper+.412)
      foliage(m,...stem,1.25+.26*sin(i),.826+.24*sin(1.642*i),i+14)
      if(i===3||i===7||i===13||i===17)terracePalm(m,...stem,1.93+.13*cos(i),i*.87)
    }
    for(let i=0;i<4;i++){
       const x=-7.324+i*2.51
       lounger(b.at(x,floor,66.123,-.126),i%2?0x31aac5:0xffbe48)
    }
    for(let j=0;j<3;j++)lounger(b.at(-12.033,floor,50.765+2.286*j,-P*.5),j%2?0xe1f2e3:0x438ac5)
 }
}
export function club(m){
 const {h,b,lod}=m,w=new Walk(h.outline)
 const s=lobby(m,w,floor,0x447caa,amber,white,32.97,2.493)
 entrance(m,w,s,0,2.175,'游艇会',amber,3.658)
 entrance(m,w,32.97,0,2.37,'会员接待',sea,3.584)
 m.cap(w.loop,floor,0xd8aa7c)
 glassrail(m,w,0,w.L,floor,.084,clubBlue,1.137)
 if(lod<2){
   const sign=w.base(b,13.086,.157,0)
   sign.box(0,3.763,.097,8.634,1.025,.266,clubBlue,'coat')
   sign.box(0,3.181,.219,8.418,.068,.277,amber,'lit')
   letters(sign,'白汐湾游艇会',0,3.744,.318,6.883,.682,white,.137,lod)
   if(!lod){
      buoy(m,w,37.435,2.295)
      buoy(m,w,58.698,2.306)
   }
 }
 saloon(m,w,h)
 bladeWing(m,w,4.113,31.216,2.927,sea)
 bladeWing(m,w,31.547,58.864,3.451,amber)
}
