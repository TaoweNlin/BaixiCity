import {borderRoad} from '../estuary/periphery.js'
import {enabled} from '../estuary/plan.js'
import * as T from 'three'
import {profile,seed,PI,cos,sin,max,min,hypot,abs,lerp} from './region.js'
import {under} from './decks.js'
import {MeshBook} from './mesh.js'
const ice=0xc1e6ff,amber=0xff9b41,ink=0x203042,ivory=0xe4e0d3
const mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k]
function bank(v,x,d){
 const q=profile(x)
 return new T.Vector3(x,30.3+4.78*sin(x*.00316+.47*v)+2.33*sin(x*.00941),q.z+v*(q.width+d))
}
export function pathOf(east){
 const a=east?1068:-3451,b=east?4825:-934
 const pts=[]
 const n=Math.ceil((b-a)/73)
 const sweep=s=>{
    const x=s>0?b:a,low=bank(-s,x,27),high=bank(s,x,27)
    const v=low.clone().lerp(high,.5)
    for(let j=1;j<15;j++){
       const q=j*PI/15
       const p=v.clone()
       p.x+=s*sin(q)*(s<0&&east?91:143)
       p.y+=.85*sin(2*q)
       p.z-=s*(abs(high.z-low.z)*.5)*cos(q)
       pts.push(p)
    }
 }
 for(const side of [-1,1]){
   for(let j=0;j<=n;j++){
      const x=lerp(a,b,side===-1?j/n:1-j/n)
      pts.push(bank(side,x,27+6*sin(x*.0091)+4.3*cos(x*.0143)))
   }
   sweep(-side)
 }
 const spline=new T.CatmullRomCurve3(pts,true,'centripetal')
 spline.arcLengthDivisions=2801
 const length=spline.getLength()
 const intervals=Math.ceil(length/5.62)
 const path=spline.getSpacedPoints(intervals)
 const tangents=[]
 for(let i=0;i<intervals;i++)tangents.push(path[(i+1)%intervals].clone().sub(path[(i+intervals-1)%intervals]).normalize())
 // Adjacent coordinates and slopes form a fixed affine interval. Preserve
 // double precision and the exact evaluation order of the spline sample.
 const spans=new Float64Array(12*intervals)
 for(let i=0,k=0;i<intervals;i++,k+=12){
   const p=path[i],q=path[i+1],a=tangents[i],b=tangents[i+1===intervals?0:i+1]
   spans[k]=a.x;spans[k+1]=b.x-a.x
   spans[k+2]=a.y;spans[k+3]=b.y-a.y
   spans[k+4]=a.z;spans[k+5]=b.z-a.z
   spans[k+6]=p.x;spans[k+7]=q.x-p.x
   spans[k+8]=p.y;spans[k+9]=q.y-p.y
   spans[k+10]=p.z;spans[k+11]=q.z-p.z
 }
 const sample=(s,r=0,h=0)=>{
   const p=s/length-Math.floor(s/length),u=p*intervals
   const i=Math.floor(u),m=u-i
   const pos=path[i].clone().lerp(path[i+1],m)
   const t=tangents[i].clone().lerp(tangents[(i+1)%intervals],m).normalize()
   return {x:pos.x+t.z*r,y:pos.y+h,z:pos.z-t.x*r,yaw:Math.atan2(t.x,t.z),pitch:-Math.asin(t.y),tx:t.x,tz:t.z}
 }
 // The same analytic YXZ transform as sample -> Euler -> quaternion.
 // Its Z column is already the unit lane tangent. Spatial offsets use
 // the unflipped road direction, even on the opposite carriageway.
 function write(out,j,s,r,dir){
   const ratio=s/length,at=(ratio-Math.floor(ratio))*intervals,i=Math.floor(at),m=at-i
   const k=i*12
   const x=spans[k]+spans[k+1]*m,y=spans[k+2]+spans[k+3]*m,z=spans[k+4]+spans[k+5]*m
   const inv=1/Math.sqrt(x*x+y*y+z*z),tx=x*inv,ty=y*inv,tz=z*inv
   const flat=Math.sqrt(tx*tx+tz*tz)
   const sine=tx/flat,cosine=tz/flat
   out[j]=dir*cosine;out[j+1]=0;out[j+2]=-dir*sine;out[j+3]=0
   out[j+4]=-ty*sine;out[j+5]=flat;out[j+6]=-ty*cosine;out[j+7]=0
   out[j+8]=tx*dir;out[j+9]=ty*dir;out[j+10]=tz*dir;out[j+11]=0
   out[j+12]=spans[k+6]+spans[k+7]*m+tz*r
   out[j+13]=spans[k+8]+spans[k+9]*m+.012
   out[j+14]=spans[k+10]+spans[k+11]*m-tx*r;out[j+15]=1
 }
 return {length,intervals,sample,write}
}
function guideway(route,b,town,side){
 const {length,intervals:N,sample}=route,step=length/N
 const at=(i,r,h)=>{const p=sample(i*step,r,h);return [p.x,p.y,p.z]}
 const color=side===1?0xff9068:0x58c8f1
 for(let i=0;i<N;i++){
   // Positive lateral points to the left in the local eastbound frame.
   const span=(x,y,z,w,c,code=-1,flip=false)=>{
      const a=at(i,x,y),d=at(i+1,x,y),e=at(i+1,z,w),f=at(i,z,w)
      if(code===-5){
         b.quad(d,e,f,a,c,code)
         const at=b.uv.length-7,phase=(i+3)%7
         b.uv[at]=b.uv[at+2]=-5.4+.8*(phase+1)/7
         b.uv[at+4]=b.uv[at+6]=-5.4+.8*phase/7
      }
      else if(!flip)b.quad(a,d,e,f,c,code)
      else b.quad(f,e,d,a,c,code)
   }
   span(-9.12,0,9.12,0,0x3c4751,-5)
   span(7.73,-2.86,-7.73,-2.86,0x415564)
   for(const s of [-1,1]){
      span(s*9.12,1.19,s*9.12,-1.638,ivory,-1,s===1)
      span(s*9.12,-1.638,s*7.71,-2.86,0x74838b,-1,s===1)
      span(s*8.713,0,s*8.713,1.19,0xc3cdce,-1,s===1)
      span(s*8.713,1.19,s*9.12,1.19,ink,-1,s<0)
      span(s*9.167,-.787,s*9.167,-.29,color,-2,s<0)
      span(s*.411,0,s*.411,.87,steel,-1,s<0)
      if(i%2===0)span(s*4.371,.072,s*4.586,.072,ivory,-1,s<0)
   }
   if(i%9===2){
      let pier=i,p=sample(pier*step)
      const q=under(p.x,p.z)
      if(q&&q.edge<3.777)continue
      // Slide the whole bent along the continuous deck. Passing clear of
      // the abutment includes the cap, the pier itself and its crossing.
      if(enabled&&borderRoad(p.x,p.z,3.2,true)){
         const match=[-1.55,1.55,-2.27,2.27,-3.01,3.01].find(di=>{
           const v=sample((i+di)*step)
           return !borderRoad(v.x,v.z,3.06,true)&&!under(v.x,v.z)
         })
         if(!match)continue
         pier=i+match;p=sample(pier*step)
      }
      const a=at(pier,0,-2.57),floor=[a[0],-2,a[2]]
      b.tube(floor,a,2.237,0x8793a0,-1,6)
      for(const k of [-1,1])b.tube(at(pier,0,-10.21),at(pier,k*6.32,-2.049),1.425,0x95a0aa)
      town.contacts.push({x:p.x,z:p.z,y:-2,w:3.89,d:3.72,h:p.y-1,yaw:p.yaw,id:'metro.viaduct'})
   }
   if(i%7===4){
      b.tube(at(i,0,0),at(i,0,7.1),.166,ink)
      b.tube(at(i,-2.56,7.102),at(i,2.56,7.102),.106,steel)
      for(const k of [-1,1])b.tube(at(i,k*1.89,7.012),at(i,k*2.62,7.012),.192,amber,-2)
   }
 }
}
const steel=0x87919d
function commuter(truck=false){
 const b=new MeshBook(),w=truck?2.52:1.964,l=truck?8.67:4.62
 b.solid(0,.201,0,w,truck?1.07:.729,l,0x697785,-1,.166,0x87989f)
 if(truck){
   b.solid(0,1.17,-.93,w,2.249,6.726,0x93adb5,-1,0,0xb4c0bb)
   b.solid(0,1.186,3.287,w-.159,1.512,1.821,0x427181,-1,.11,ivory)
 }else{
   const bot=b.ring(0,.842,-.156,w*.89,l*.716,.218)
   const top=b.ring(0,1.58,-.326,w*.776,l*.499,.19)
   b.skin(bot,top,0x263c51,-1);b.polygon(top,0xb8c6d1)
 }
 for(let k of [-1,1]){
   b.solid(0,.472,k*l*.491,w*.847,.386,.203,k>0?0xffefbc:0xff2b29,-2,0,k>0?0xffefbc:0xff2b29)
   for(let j of [-1,1])b.solid(j*w*.46,.167,k*l*.334,.304,.594,.718,0x152935,-1,.152,ink)
 }
 return b.finish('环湾车流')
}
function loopTraffic(roads,root){
 const r=seed(38256921)
 const bands=[]
 for(const path of roads){
    for(const heavy of [false,true]){
       const cars=[]
       for(const dir of [-1,1])for(let j=0;j<2;j++){
          const n=Math.ceil(path.length/(j?69:49))
          for(let i=0;i<n;i++){
             const truck=(i+13*j+dir+3)%7===0
             if(truck!==heavy)continue
             const s=path.length*(i+.2+.58*r())/n
             cars.push({s,dir,v:dir*(j?17.56:26.353),offset:-dir*(j?6.576:2.423)})
          }
       }
       const sample=commuter(heavy),mesh=new T.InstancedMesh(sample.geometry,sample.material,cars.length)
       mesh.name='环川快速路 · 双向主线';mesh.frustumCulled=false
       mesh.castShadow=true;mesh.receiveShadow=true;mesh.userData.skipTide=true
       root.add(mesh);bands.push({path,mesh,cars})
    }
 }
 const update=(clock)=>{
    for(const {path,mesh,cars} of bands){
      const out=mesh.instanceMatrix.array
      for(let j=0;j<cars.length;j++){
         const c=cars[j]
         path.write(out,j*16,c.s+clock*c.v,c.offset,c.dir)
      }
      mesh.instanceMatrix.needsUpdate=true
    }
 }
 update(0)
 return {count:bands.reduce((a,b)=>a+b.cars.length,0),update}
}
export function skyway(town){
 const routes=[pathOf(false),pathOf(true)],b=new MeshBook()
 guideway(routes[0],b,town,-1);guideway(routes[1],b,town,1)
 const mesh=b.finish('环川快速路 · 东西岸')
 mesh.userData.skipTide=true
 const cars=loopTraffic(routes,town.cells.scene)
 return {routes,mesh,cars}
}
