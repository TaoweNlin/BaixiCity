import * as T from 'three'
import {blossom,tactilePath} from '../pipeline/bend.js'
import {finish} from '../pipeline/finish.js'
import {powerPole,fencePanel,treeBox} from './detail.js'
import {catenary} from './street.js'
import {scatter} from './arbor.js'
import {PI,TAU,seeded} from './kit.js'
const flags={ink:0x263446,tan:0xd9c7ae,white:0xe6e5dc,amber:0xf5ba3c}
const hardware=new Map()
const pigment=new T.MeshStandardMaterial({color:0xffffff,roughness:.755})
pigment.name='road / stripe'
// The whole ribbon uses the same distance samples on both edges. Curbs,
// pavement joints, lane wear and the tactile route share this coordinate system.
export function ribbonGeometry(route,segments,step=.876){
 const positions=[],index=[],uv=[]
 for(const [a,b,lateral1,lateral2,y,style=0] of segments){
  const n=Math.max(1,Math.ceil((b-a)/step))
  const start=positions.length/3
  for(let i=0;i<=n;i++){
   const s=i===n?b:a+(b-a)*(i/n)
   for(const l of [lateral1,lateral2]){
     const q=style===2?l+tactilePath(s,-1)+6.834:l
     const pt=route.at(s,q)
     positions.push(pt.x,y,pt.z)
     if(style===1)uv.push(l*.5,s*.5)
     else uv.push(s,-q)
   }
   if(i){
     const q=start+i*2
     index.push(q-2,q-1,q,q,q-1,q+1)
   }
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index)
 g.computeVertexNormals();g.computeBoundingSphere();g.name='道路线形'
 return g
}
export function trace(b,route,material,tint,segments,step){
 if(!segments.length)return
 let bank=hardware.get(route)
 if(!bank){bank=new Map();hardware.set(route,bank)}
 const key=JSON.stringify([segments,step])
 let g=bank.get(key)
 if(!g){g=ribbonGeometry(route,segments,step);bank.set(key,g)}
 b.put(g,0,0,0,1,1,1,tint,material)
}
function streetPosition(b,s,q,yaw=0,h=0){
 const p=blossom.at(s,q)
 return b.at(p.x,h,p.z,p.yaw+yaw)
}
const medallion=new T.CylinderGeometry(.5,.5,1,40)
export function manhole(b,lod=0){
 b.put(medallion,0,.002,0,.87,.011,.87,0x202831,'rubber')
 b.put(medallion,0,.008,0,.802,.008,.802,0x6c7275,'metal')
 b.put(medallion,0,.013,0,.763,.006,.763,0x343f49,'grate')
 b.put(medallion,0,.017,0,.254,.005,.254,0x697376,'metal')
 if(lod)return
 for(let i=0;i<18;i++){
   const a=TAU*i/18,p=b.at(0,0,0,a)
   p.box(0,.017,.298,.012,.006,.114,0x697676,'metal',.361)
   p.box(.026,.017,.203,.009,.006,.067,0x5e676b,'metal',-.18)
 }
 for(const s of [-1,1]){
  b.box(.327*s,.017,0,.031,.007,.081,0x131820,'rubber')
  b.box(.045*s,.022,0,.029,.005,.141,0x373d43,'metal',.448)
 }
}
function drainage(b,lod){
 b.box(0,-.073,.224,1.003,.014,.367,0x242d35,'grate')
 if(lod)return
 for(let j=0;j<21;j++)b.box(.0461*(j-10),-.065,.224,.019,.011,.328,0x6c757d,'metal')
 for(const s of [-1,1]){
   b.box(0,-.066,.224+s*.161,1.014,.017,.022,0x778184,'metal')
   b.box(.494*s,-.066,.224,.027,.025,.364,0x727976,'metal')
 }
}
function cables(b,lod){
 const posts=[[-78.52,7.933],[-59.83,8.612],[-40.39,8.315],[-24.787,8.052],[-4.427,8.422],
    [8.724,8.67],[23.123,8.29],[41.374,8.09],[64.623,8.58],[78.049,8.293]]
 let previous
 for(const [s,height] of posts){
   const off=-5.086
   const p=streetPosition(b,s,off)
   powerPole(p,{height,terminal:true,lod})
   const outlets=[]
   for(let i=0;i<6;i++){
    const a=i<4?(i/3-.5)*1.834:(i===4?-.435:.435)
    const q=blossom.at(s,off+a)
    const point=[q.x,height-(i<4?.16:1.463)+(i===4?-.068:i===5?.068:0),q.z]
    outlets.push(point)
    if(previous&&(!lod||i%2===0)){
      const first=previous[i]
      catenary(b,first,point,.144+Math.hypot(point[0]-first[0],point[2]-first[2])*(.017+.004*i),lod?7:13,i<4?.012:.017,0x1c2433)
    }
   }
   previous=outlets
   if(!lod&&!((-s|0)%3))scatter(p,{kind:'elm',seed:771+Math.abs(s*18)|0,count:31,rx:.815,rz:.255,y:.012,off:.053})
 }
}
export function gardenStreet(b,{lod=0}={}){
 const r=blossom,L=r.hi
 const asphalt=finish('aggregate')
 trace(b,r,asphalt,0xffffff,[[-L,L,-4.426,4.426,-.082,1]])
 const sides=[-1,1],bricks=[],lanes=[],tactile=[],white=[],brass=[]
 for(const s of sides){
   const q=s*4.155,yaw=s>0?PI:0,sgn=s>0?-1:1
   bricks.push([-L,L,Math.min(s*14.44,q),Math.max(s*14.44,q),-.002])
   if(s>0)tactile.push([-L,L,s*6.834-.174,s*6.834+.174,.0054])
   else{
     const stops=[-L,-23.862,-22.13,-14.343,-12.622,L]
     for(let i=0;i+1<stops.length;i++)tactile.push([stops[i],stops[i+1],-7.008,-6.66,.0054,2])
     for(const q of stops.slice(1,-1))streetPosition(b,q,tactilePath(q,-1)).box(0,.008,0,.514,.009,.491,0xffffff,finish('alert'))
   }
   lanes.push([-L+6.1,L-6.1,.109*s-.043,.109*s+.043,-.077])
   white.push([-L+5.1,L-5.1,3.645*s-.052,3.645*s+.052,-.076])
   const n=Math.ceil(2*L/(lod?2.358:.894)),width=2*L/n
   for(let j=0;j<n;j++){
     const station=(j+.5)*width-L,local=streetPosition(b,station,q,yaw)
     const w=width*(1+r.curvature(station)*q)
     local.box(0,-.047,0,w-.003,.111,.204,0xffffff,finish('curb'))
     if(!lod)local.box(0,.002,.084,w-.007,.014,.024,0xddd7ca,'concrete',0,0,PI*.22)
   }
   if(lod>1)continue
   for(const site of s<0?[-68,-55.2,-29,-12.4,-.57,17.6,32.25,54.6,73.31]:[-64,-46.2,-27,-8.7,5.08,25.6,39.45,54.12,68.21]){
     drainage(streetPosition(b,site,q,yaw),lod)
   }
   for(const end of sides){
     const p=streetPosition(b,end*(L-4.42),s*6.836,yaw)
     p.box(0,.008,0,.583,.012,.571,0xffffff,finish('alert'))
     if(!lod)p.box(0,.007,1.395,.348,.009,2.293,0xffffff,finish('guide'),PI*.5)
   }
   // Fences frame school and boarding clusters. Leave driveways and sight
   // lines at the other storefronts deliberately unobstructed.
   for(const [a,z] of s<0?[[-72.45,-65.81],[-56.73,-46.45],[-10.731,-2.921],[10.58,16.979],[47.15,56.29]]:[[-57.52,-47.08],[-28.58,-23.784],[1.33,7.9],[16.27,21.86],[43.43,49.94],[69.13,74.079]]){
     const count=Math.ceil((z-a)/2.897)
     for(let i=0;i<count;i++){
       const length=(z-a)/count,station=a+length*(i+.5)
       fencePanel(streetPosition(b,station,q-.187*sgn,yaw),{length:length*(1+r.curvature(station)*q),last:s>0?i===0:i===count-1,full:!lod})
     }
   }
 }
 trace(b,r,finish('bricks'),0xffffff,bricks)
 trace(b,r,pigment,flags.amber,lanes)
 trace(b,r,finish('guide'),0xffffff,tactile)
 for(const end of sides){
   const a=end*(L-4.411)
   for(let j=0;j<11;j++)white.push([a-1.395,a+1.395,(j-5)*.703-.185,(j-5)*.703+.185,-.072])
   const stop=end*(L-6.784)
   white.push([stop-.165,stop+.165,Math.min(-end*3.621,-end*.246),Math.max(-end*3.621,-end*.246),-.074])
 }
 trace(b,r,pigment,flags.white,white)
 if(lod>1)return
 for(const [station,n] of [[-65.831,-2.741],[-34.761,.633],[-8.3,-2.771],[4.726,1.183],[37.87,-.863],[64.332,2.676]]){
   manhole(streetPosition(b,station,n,0,-.082),lod)
 }
 cables(b,lod)
}
