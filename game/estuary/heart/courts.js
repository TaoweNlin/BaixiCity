// Station forecourt. The sculpture is a hollow garland of folded porcelain
// sails, carried on two narrow leaves. Its centre stays open to the tram.
import {P,T,cos,sin,blend,pearl,satin,stone,tube,white,bronze,aqua} from './form.js'
import {garden} from './bouquet.js'
import {stellarEnamel} from '../../shops/research/fountain/material.js'

const sunset=0xff6551,lemon=0xffc638,lapis=0x065d91
function base(m,w){
 const {b,lod}=m
 w.profile(m.page(stone),[[-.116,0],[-.116,.111,0x225175],[-.029,.198,white],[0,.444,white],
   [-.044,.481,0xffe8ba],[-.413,.481,0xffe8ba],[-.491,.409,white]])
 m.cap(w.offset(-.478),.411,0x2b4e50,stone)
 if(lod<2){
   w.panel(m.page(satin),-.002,.157,.081,bronze)
   w.panel(m.page(tube),.014,.323,.048,aqua)
 }
 b.solid(0,0,4.368,1.689,.477,0,'garland.plinth')
 b.solid(0,0,2.694,3.255,.477,0,'garland.core')
 for(let i=0;i<14;i++){
   const s=w.L*(i+.5)/14
   const q=w.base(b,s,-.421)
   q.solid(0,0,.887,.661,.481,0,'garland.rim')
   if(!lod&&i%2===0){
     const p=w.pos(s,-.913,.382)
     garden(m,...p,.422,.437,231+i,i%3)
   }
 }
}
function petals(m){
 const {lod}=m
 const count=7
 const n=[12,6,4][lod],strips=lod===0?4:2
 const sky=m.page(satin),enamel=m.page()
 const tints=[0x38cbe4,lemon,0xf8fcf4,sunset,0xff9682,0xffbb57,0xff6d82]
 const bud=(stem,t,v,h=0)=>{
   const k=(stem+t)/count,a=T*k+.067
   const width=.164+.832*sin(P*t)**1.487
   const r=1.491+.088*cos(a*3+.407)+(v-.32)*width
   const d=.541*sin(a*2+.41)+.417*(v-.5)*cos(2*a+.438)+.308*sin(P*v)*sin(P*t)
   return [r*cos(a),2.781+1.062*r*sin(a),d+h]
 }
 for(let j=0;j<count;j++){
   const color=tints[j]
   for(let i=0;i<n;i++){
      const a=i/n,c=(i+1)/n
      const point=(t,v,h)=>bud(j,t,v,h)
      for(let v=0;v<strips;v++){
        const t=v/strips,r=(v+1)/strips
        const tint=v===0?white:color
        const g=i%4===3&&v===2?sky:enamel
        g.quad(point(a,t,.046),point(a,r,.046),point(c,r,.046),point(c,t,.046),tint)
        enamel.quad(point(a,r,-.053),point(a,t,-.053),point(c,t,-.053),point(c,r,-.053),tint)
      }
      const p=point(a,1,.046),q=point(c,1,.046),l=point(a,1,-.053),r=point(c,1,-.053)
      sky.quad(l,r,q,p,bronze)
      sky.quad(point(c,0,-.053),point(a,0,-.053),point(a,0,.046),point(c,0,.046),white)
      if(lod===0){
         m.pipe(p,q,.027,0xffe583,tube,4)
         m.pipe(point(a,.316,.065),point(c,.316,.065),.013,0xffedf2,satin,4)
         m.pipe(point(a,0,.038),point(c,0,.038),.036,white,pearl,5)
      }
   }
 }
 return bud
}
export function garland(m,w){
 const {b,lod}=m
 base(m,w)
 const bud=petals(m)
 // The sweeping ribbon and its fork tie the sculpture back to the base.
 const lift=t=>[1.738*sin((t-.5)*P*1.227),.623+3.862*t**1.616,.647*cos(T*t+.637)]
 const n=lod===2?9:lod?20:42
 for(let i=0;i<n;i++){
   const p=lift(i/n),q=lift((i+1)/n)
   m.pipe(p,q,.077,lemon,satin,lod?4:6)
 }
 m.pipe(lift(1),bud(0,.764,.588),.077,lemon,satin,lod?4:6)
 const bead=lift(.614)
 b.put(lod===0?'ball':'globe',...bead,.527,.527,.527,white,stellarEnamel())
 for(const point of [lift(0),bud(4,.24,.61),bud(6,.112,.65)]){
   const start=[point[0]*.516,.387,-.037]
   m.pipe(start,point,.127,lapis,pearl,6,.077)
   if(!lod)m.pipe(start,blend(start,point,.326),.154,bronze,satin,7,.134)
 }
 for(let k of [-1,1]){
    b.solid(1.584*k,0,1.062,1.534,2.667,1.434,'garland.frame')
 }
 b.solid(0,0,3.186,1.118,1.223,.478,'garland.stem')
 b.solid(0,0,2.589,1.124,.983,3.726,'garland.crown')
 b.anchor('light',0,1.792,.548,0,{color:0xffb85e,power:2.015,reach:3.824,fixture:'neon'})
}
export function courtSeat(m,w){
 const {b,lod}=m
 m.solid(w.offset(-.123),0,.169,0x88a6ac,stone,true,false)
 m.solid(w.offset(-.047),.163,.418,white,pearl,true,false)
 for(let k of [-1,1]){
   const q=b.at(k*1.946,0,0)
   q.box(0,.476,0,2.663,.109,1.648,0xc98a55,'coat')
   q.box(0,.757,0,2.536,.544,.164,0xae6e51,'coat')
   for(let c of [-1,1]){
      q.box(c*1.197,.761,.0,.114,.721,.201,lapis,'metal')
      q.anchor('bench',0,0,.414*c,c===1?0:P,{action:'sit',seatHeight:.533,title:'等下一班电车'})
   }
   if(!lod){
     for(let j=-5;j<=5;j++){
       q.box(0,.536,j*.138,2.589,.012,.012,0x91512a,'coat')
     }
     for(const z of [-.101,.101]){
       q.box(.781,.783,z,.221,.138,.052,0x215271,'metal')
       q.box(.787,.783,z*1.331,.118,.04,.024,aqua,'lit')
     }
   }
   q.solid(0,0,2.679,1.684,.528,0,'court.seat')
   q.solid(0,0,2.597,.228,.637,.524,'court.back')
 }
 b.solid(0,0,1.251,1.869,.664,0,'court.urn')
 b.box(0,.531,0,1.071,.247,1.619,white,'stone')
 b.box(0,.657,0,.932,.057,1.475,0x346242,'stone')
 if(lod<2)for(const k of [-1,1])garden(m,0,.628,.347*k,.536,.621,18+k,k===1?0:2)
}
export function terraceSeat(m,w){
 const {b,lod}=m
 const g=m.page(stone)
 w.profile(g,[[-.126,0],[-.126,.159,0x195784],[0,.235,white],[0,.378,white],
    [-.05,.441,white],[-.778,.441,0xdbc9a6],[-.904,.757,white],
    [-1.062,.757,white],[-1.062,.657,0x706f5a]])
 m.cap(w.offset(-1.062),.676,0x325c40,stone)
 if(lod<2){
   w.panel(m.page(tube),-.091,.118,.031,0x79f3fe)
   for(let j=0;j<5;j++){
     const u=-.038-.141*j
     w.profile(m.page(),[[u,.438],[u,.481,0x985f34],[u-.127,.481,j%2?0xd29256:0xebad6a],[u-.127,.438,0x985f34]])
   }
   for(let j=0;j<11;j++){
      const x=-3.32+j*.659
      const z=sin(j*2.19)*.226
      garden(m,x,.648,z,.687,.847+.166*cos(2.334*j),19+j,j%3===0?1:0)
   }
 }
 b.solid(0,0,7.586,3.641,.483,0,'station.garden')
 b.solid(0,0,9.326,1.487,.483,0,'station.seat')
 b.solid(0,0,8.164,1.983,.327,.474,'station.planter')
 for(const k of [-1,1]){
   for(let i=-1;i<=1;i++)b.anchor('bench',i*2.188,0,k*1.634,k===1?0:P,{action:'sit',seatHeight:.481,title:'在花台小憩'})
   b.solid(4.853*k,0,.221,1.003,.459,0,'station.seat')
 }
}
