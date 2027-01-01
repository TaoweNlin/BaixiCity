import {upperSkin} from './north/upper-skin.js'
import {wheelFloor} from './wheel/layout.js'
import {finishSpan,foyer,finishedGrade} from './civic/sky-ports.js'
import {parkFloor} from './west/playfield.js'
import {atCourt} from './civic/levels.js'
// One survey supplies render meshes, contacts, street routing and the city atlas.
// X east, Z south. A separate hash is retained to compare the original archive.
import drawing from './drawing.json' with {type:'json'}
import {grade} from '../world/datum.js'
export {drawing}
export const enabled=typeof location!=='undefined'&&!location.hash.includes('classic17')
export const limits={west:-800,east:1150,north:-696,south:84}
export const within=(x,z,margin=0)=>x>=-800-margin&&x<=1150+margin&&z>=-696-margin&&z<=84+margin
export const hosted=(x,z,margin=0)=>enabled&&within(x,z,margin)
export function pointInRing(x,z,path){
 let inside=false,a=path.at(-1)
 for(const b of path){
  if((b[1]>z)!==(a[1]>z)&&x<(a[0]-b[0])*(z-b[1])/(a[1]-b[1])+b[0])inside=!inside
  a=b
 }
 return inside
}
const visitor=drawing.houses.find(h=>h.id==='BF093')
export function inVisitor(x,y,z){
 return enabled&&x> -406&&x< -371&&z>32.795&&z<69.561&&y<6.185&&pointInRing(x,z,visitor.outline)
}
const museum=drawing.houses.find(h=>h.id==='BL068')
export function inGallery(x,y,z){
 return enabled&&x>184&&x<243&&z< -403.84&&z> -421.01&&y<6.03&&pointInRing(x,z,museum.outline)
}
export const inCove=(x,z)=>enabled&&x>=161.97&&x<=253.03&&z>=-107.03&&z<=84.01&&pointInRing(x,Math.min(z,83.99999),drawing.inlet)
export const overInlet=(x,z,pad=0)=>x>=149-pad&&x<=267+pad&&(Math.abs(z+72)<=3+pad||Math.abs(z-64)<=3+pad)
export function canalBank(x){
 if(x<162||x>253)return 84
 if(x<172)return -56-(x-162)*4.1
 if(x<190)return -97-(x-172)*(10/18)
 if(x<228)return -107
 return -107+(x-228)*.68
}
export function bridgeHeight(x,z){
 const u=Math.max(0,Math.min(1,(x-(z<0?153:150))/(z<0?113:116)))
 return 4.12*Math.sin(u*Math.PI)**2
}
export function ground(x,z){
 if(z>=-509||x>=120)return 0
 const h=grade(x,z)
 if(x>=-764||z<-701)return h
 const f=Math.min(1,(-764-x)/352)
 return h*(1-f*f*(3-2*f)*Math.min(1,(z+701)/5))
}
export const cars=new Set(['arterial','bridge','street','collector'])
export const paved=r=>r.k==='bridge'?10:r.w>=22?r.w-7.2:r.w>=18?r.w-6.4:Math.max(4.5,r.w-4.7)
const roads=drawing.ways.filter(q=>cars.has(q.k))
export {roads}
export function frame(p){
 let l=0
 const lines=[]
 for(let j=1;j<p.length;j++){
  const [x,z]=p[j-1],[b,c]=p[j]
  const len=Math.hypot(b-x,c-z)
  if(len<.0001)continue
  lines.push({x,z,u:(b-x)/len,v:(c-z)/len,len,s:l})
  l+=len
 }
 function at(s,off=0){
   const r=lines.find(k=>k.s+k.len>=s)||lines.at(-1)
   const t=Math.max(0,Math.min(r.len,s-r.s))
   return {x:r.x+t*r.u-r.v*off,z:r.z+t*r.v+r.u*off,yaw:Math.atan2(r.u,r.v),s}
 }
 function measure(x,z){
   let best=Infinity,s=0,side=0
   for(const r of lines){
     const a=x-r.x,b=z-r.z
     const w=Math.max(0,Math.min(r.len,a*r.u+b*r.v))
     const d=(a-w*r.u)**2+(b-w*r.v)**2
     if(d<best){best=d;s=r.s+w;side=r.u*b-r.v*a}
   }
   return {d:Math.sqrt(best),s,side}
 }
 return {lines,at,measure,length:l}
}
const buckets=new Map(),key=(i,j)=>i+j*1024,t=x=>Math.floor(x/26)
for(const r of roads){
 const f=frame(r.points)
 for(const line of f.lines){
  const {x,z,u,v,len}=line,X=x+u*len,Z=z+v*len,extra=r.w*.5+1
  const item={...line,r,width:paved(r)*.5}
  for(let i=t(Math.min(x,X)-extra);i<=t(Math.max(x,X)+extra);i++)for(let j=t(Math.min(z,Z)-extra);j<=t(Math.max(z,Z)+extra);j++){
    const k=key(i,j)
    if(!buckets.has(k))buckets.set(k,[])
    buckets.get(k).push(item)
  }
 }
}
export function avenue(x,z,border=0){
 const near=buckets.get(key(t(x),t(z)))
 if(!near)return null
 let best=null,delta=1e8
 for(const l of near){
   const a=x-l.x,b=z-l.z
   const q=Math.max(0,Math.min(l.len,l.u*a+l.v*b))
   const d=(a-q*l.u)**2+(b-q*l.v)**2
   const edge=l.width+border
   if(d<edge*edge&&d<delta){best=l;delta=d}
 }
 return best?.r||null
}
const upper=drawing.ways.filter(w=>w.k==='deck').map(w=>{
 w=finishSpan(w)
 const f=frame(w.points),x=w.points.map(q=>q[0]),z=w.points.map(q=>q[1])
 const m=w.w*.5+.12
 return {w,f,x0:Math.min(...x)-m,x1:Math.max(...x)+m,z0:Math.min(...z)-m,z1:Math.max(...z)+m,m}
})
export function deckLevel(name,x,z,s=0,l=1){
 switch(name){
   case '映潮桥':case '回声桥':return bridgeHeight(x,z)
   case '船台观景廊':return 8.4
   case '白光廊桥':case '连接翼桥':return 5.65
   case '云帆天廊':return 16.8
   case '青少年轮滑坡道':return finishedGrade(s,l,true)
   case '飞轮桥':return finishedGrade(s,l,false)
   default:return ground(x,z)+.09
 }
}
export function support(x,z,from=Infinity){
 if(!within(x,z))return null
 const g=ground(x,z)
 if(z<-627.88&&z>-644.12&&x>232.91&&x<257.09){
   const dx=x-245,dz=z+636
   if((dx/12)**2+(dz/8)**2<1){
     const d=(1-Math.hypot(dx/12,dz/8))*Math.hypot(dx,dz)/Math.max(.1,Math.hypot(dx/12,dz/8))
     return dx===0&&dz===0?.517:Math.min(.517,.111+Math.max(0,d)*.278)
   }
 }
 if(x>109&&x<124&&z>44&&z<59)return wheelFloor(x,z,g)
 if(from>g+2.813){
   const level=upperSkin(x,z,from)
   if(level>0)return level
 }
 const platform=foyer(x,z,from)
 if(platform)return platform
 for(const k of upper){
  if(x<k.x0||x>k.x1||z<k.z0||z>k.z1)continue
  const b=k.f.measure(x,z)
  if(b.d>k.m)continue
  const y=deckLevel(k.w.name,x,z,b.s,k.f.length)
  if(y<=g+.27||from>=y-.48)return y
 }
 return parkFloor(x,z,z< -528?atCourt(x,z,g):g)
}
export function surfaceOffset(x,z,from){
 const g=ground(x,z)
 if(from>g+.14&&support(x,z,from)>g+.04)return 0
 const s=avenue(x,z)
 return s?(s.k==='bridge'&&z<-292&&z>-392?.003:-.055):0
}
export function quarter(x,z){
 if(!hosted(x,z))return ''
 if(inCove(x,z))return z<0?'映潮桥 · 内湾':'回声桥 · 内湾'
 if(z>-392&&z<-292)return '云渡川'
 if(z< -392)return x< -288?'浅坂郊野':x<545?'白鹭北岸':'云港北岸'
 if(x< -236)return '白帆海岸'
 if(x>576)return '旧港船坞'
 if(x>=367&&x<=433&&z<-67.312&&z>=-105.159)return '杏花夜集'
 if(x>=260&&x<540&&z>45)return '东屿海滨'
 if(x>=260&&z>=-115&&z< -7)return x>490?'旧海关钟楼':'杏花里'
 if(x>129&&x<268&&z>-125)return '橙翼广场'
 return x>210?'东屿':'霓湾'
}
export function dimension(path){
 let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity
 for(const [x,z]of path){x0=Math.min(x,x0);z0=Math.min(z,z0);x1=Math.max(x,x1);z1=Math.max(z,z1)}
 return {x:(x0+x1)/2,z:(z0+z1)/2,x0,x1,z0,z1,w:x1-x0,d:z1-z0}
}
export const apron=h=>({x:h.entry[0]+h.normal[0]*2,z:h.entry[1]+h.normal[1]*2,yaw:Math.atan2(-h.normal[0],-h.normal[1])})
