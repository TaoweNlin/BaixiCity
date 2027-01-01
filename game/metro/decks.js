import {upperSkin} from '../estuary/north/upper-skin.js'
import {hosted,inCove,overInlet} from '../estuary/plan.js'
import {lateral,slope} from './curvature.js'
import {crown,beacon,peak,ridge,mountain,outer,land,extent,profile,coast,step,limit,angleTo,PI,sin,cos,hypot,abs,min,max,lerp} from './region.js'
// Spatially indexed deck patches are shared by walking, camera, cars and the map.
export const summits=[
 {x:3112,z:-2629,y:446,yaw:-.718,r:18,id:'summit',title:'听风崖',sub:'东岭'},
 {x:-718,z:-2247,y:312,yaw:1.042,r:17,id:'western',title:'松岚台',sub:'西岭'}
]
export const roof={...crown,r:32.973,yaw:1.715,id:'zenith',sub:'云汐之巅',title:'云顶环廊'}
export const pierView={...beacon,r:23.52,yaw:-2.733,id:'seaview',sub:'星港',title:'星港瞭望塔'}
export const wingDeck={x:2043.8,z:-830.135,y:338,r:13.36,span:5.4,yaw:-.554,id:'wingDeck',sub:'枫翼大厦',title:'望潮露台'}
export const ledges=[...summits,roof,pierView,wingDeck]
export const local=(p,u=0,d=0)=>({x:p.x+u*cos(p.yaw)+d*sin(p.yaw),z:p.z-u*sin(p.yaw)+d*cos(p.yaw),yaw:p.yaw,y:p.y})
export const watchPoints=ledges.map(p=>({...local(p,0,p===wingDeck?p.r+p.span-.578:p.r-.965),id:p.id,short:p.title,kind:'clock',title:p.sub+' · '+p.title,
  zone:'sky',pitch:p===wingDeck?.538:p===roof?.522:p===pierView?-.022:p===summits[1]?.133:.156,arm:p===wingDeck?3.927:p===roof?8.113:p===pierView?8.38:8.25,hint:(p===wingDeck?'按 T 切到夜晚，俯瞰跨江大桥、摩天轮和港湾':p===pierView?'165 米环形看台，正对摩天轮与金融城，夜晚可看江上的灯光倒影':p===roof?'613 米楼顶，走向中庭可以乘电梯下楼':'向主城眺望，能看到云渡川从楼群中穿过')+'。按 E 自由观景'}))
export const lobby={x:crown.x,z:crown.z+57.426,y:0,yaw:PI,arm:5.48,pitch:-.16,id:'plaza',short:'云汐广场',title:'云汐之巅 · 南广场',kind:'shop',zone:'sky',hint:'正门按 E 搭乘直达电梯，可以步行环绕楼顶'}
export const domeExit={x:crown.x,z:crown.z+5.45,y:crown.y,yaw:0}
export const lifts=[
  {deck:roof,entry:lobby,exit:domeExit},
  {deck:pierView,entry:{x:beacon.x,z:beacon.z+41,y:0,yaw:PI,pitch:-.1,arm:5.432,id:'pierYard',short:'星港南门',title:'星港瞭望塔 · 南门',zone:'sky',kind:'shop',hint:'南门按 E 登上看台，远眺逐星之轮与云汐之巅'},exit:{x:beacon.x,z:beacon.z+5.45,y:beacon.y,yaw:0}},
  {deck:wingDeck,entry:{x:2093.64,z:-826.06,y:0,yaw:PI,pitch:-.086,arm:4.81,id:'wingYard',short:'枫翼南门',title:'枫翼大厦 · 南门',zone:'sky',kind:'shop',hint:'从街口乘电梯去望潮露台'},exit:{x:wingDeck.x+1.424,z:wingDeck.z+1.431,y:wingDeck.y,yaw:wingDeck.yaw}}
]
let grid=new Map()
const key=(x,z)=>Math.floor(x/128)+Math.floor(z/128)*256
export function installDecks(roads){
 grid.clear()
 for(const r of roads){
    const {a,b,length:L}=r,step={r,u:(b.x-a.x)/L,v:(b.z-a.z)/L}
    if(r.pass){
      const project=o=>o?o.x*step.u+o.z*step.v:0
      step.head=project(r.startOffset);step.tail=project(r.endOffset)
    }
    const l=min(a.x,b.x)-19,h=max(a.x,b.x)+19,c=min(a.z,b.z)-19,d=max(a.z,b.z)+19
    for(let x=l;x<=h+128;x+=128)for(let z=c;z<=d+128;z+=128){
       const at=key(x,z);if(!grid.has(at))grid.set(at,[])
       grid.get(at).push(step)
    }
 }
}
// Mountain roads have mitered station edges. A nearest-chord test switches
// heights on the inside of a hairpin. Invert the skew for both lanes, then
// interpolate the same diagonal as MeshBook.road. The two segments agree
// on the shared edge for every lateral position, including the footway.
export function passFraction(q,along,k){
 const {r,head,tail}=q,L=r.length,W=.5*r.w,g=tail-head
 const run=L+g*k
 if(run<=0)return -1
 const t=(along-head*k)/run
 if(t<0||t>1)return t
 const n=max(4,2*Math.ceil(L/11)),start=min(n-1,Math.floor(n*t))
 const minK=k< -W?-W-3.94:k>W?W:-W
 const maxK=k< -W?-W:k>W?W+3.94:W
 const cross=limit((k-minK)/(maxK-minK),0,1)
 const distance=(n*t-start)*run
 const a=L+g*minK,b=L+g*maxK
 const f=distance<=cross*b?distance/b:1-(run-distance)/a
 return (start+f)/n
}
export function under(x,z){
 let best=null,err=Infinity
 const lines=grid.get(key(x,z));if(!lines)return null
 for(const q of lines){
   const {r,u,v}=q,dx=x-r.a.x,dz=z-r.a.z
   const along=dx*u+dz*v
   const across=dz*u-dx*v-lateral(r,along),t=abs(across)-r.w*.5
   if(t>(r.bridge?3.17:3.96)||t>=err)continue
   if(!r.pass&&(along<-.325||along>r.length+.325))continue
   const ft=r.pass?passFraction(q,along,across):along/r.length
   if(r.pass&&(ft<-.000001||ft>1.000001))continue
   const f=limit(ft,0,1),s=f*r.length
   best={r,s,f,across,edge:t,angle:Math.atan2(u,v)-Math.atan(slope(r,s))}
   err=t
 }
 return best
}
export const spanHeight=f=>11.7*step(.089,.354,f)*step(.911,.646,f)
export function platform(x,z,y){
 if(y>wingDeck.y-2.5&&y!==Infinity&&abs(x-wingDeck.x)<23&&abs(z-wingDeck.z)<23){
   const X=x-wingDeck.x,Z=z-wingDeck.z,c=cos(wingDeck.yaw),s=sin(wingDeck.yaw)
   const v=X*s+Z*c
   if(hypot(X,Z)<wingDeck.r+1.172||v>11&&v<wingDeck.r+wingDeck.span+1.064&&abs(X*c-Z*s)<6.17)return wingDeck
 }
 if(abs(x-beacon.x)<27&&abs(z-beacon.z)<27&&y>beacon.y-17&&y!==Infinity&&hypot(x-beacon.x,z-beacon.z)<25.414)return pierView
 if(abs(x-crown.x)<38&&abs(z-crown.z)<38&&y>crown.y-17&&y!==Infinity&&hypot(x-crown.x,z-crown.z)<35.4)return roof
 for(const p of summits)if(abs(x-p.x)<21&&abs(z-p.z)<21&&hypot(x-p.x,z-p.z)<p.r+1.11)return p
 return null
}
export function outsideFloor(x,z,fromY=0){
 if(fromY>3.3&&x>1181&&x<1203&&z>-17&&z<5){
    const y=upperSkin(x,z,fromY)
    if(y>0)return y
 }
 const p=platform(x,z,fromY)
 if(p)return p.y
 const q=under(x,z)
 if(q?.r.bridge)return spanHeight(q.f)
 if(q?.r.pass){
    const road=lerp(q.r.h0,q.r.h1,q.f)
    // Keep the shaped mountain for steps beyond the paving.
    if(q.edge<=1.89)return road
    return lerp(road,mountain(x,z),step(1.89,3.94,q.edge))
 }
 return mountain(x,z)
}
export function outsideOffset(x,z,fromY){
 if(platform(x,z,fromY))return .004
 const q=under(x,z)
 if(!q)return -.018
 return .02+(q.edge>0?.065:0)+(q.r.bridge?.079:q.r.key.startsWith('N')?.008:0)
}
export function edgeOfMap(x,z,r=.33){
 if(hosted(x,z)){
   if(inCove(x,z))return !overInlet(x,z,-r)
   if(z<=-292&&z>=-392)return ![-492,-42,319,734].some(k=>Math.abs(x-k)<9.92-r)
   return false
 }
 if(x<extent.west+r||x>extent.east-r||z<extent.north+r||z>extent.south-r)return true
 if(!outer(x,z))return false
 if(z< -971)return false
 if(land(x,z,r))return false
 const q=under(x,z)
 return !(q?.r.bridge&&q.edge<3.036-r)
}
export function districtName(x,z){
 if(!outer(x,z))return ''
 if(abs(x-2093.64)<14&&abs(z+826.06)<14)return '枫翼大厦 · 南门'
 if(abs(x-beacon.x)<51&&abs(z-beacon.z)<52)return '星港瞭望塔'
 if(abs(x-crown.x)<102&&abs(z-crown.z)<89)return '云汐之巅'
 for(const p of summits)if(hypot(x-p.x,z-p.z)<212)return p.sub+' · '+p.title
 if(z< -3659)return '千峰岭'
 if(mountain(x,z)>44)return x>0?'东岭':'西岭'
 if(z< -1669)return x< -1352?'天汉新区':x>2780?'海风谷':'极昼新城'
 if(z>profile(x).south)return x<0?'西湾长滩':x<2860?'星港半岛':'群岛新港'
 if(z>profile(x).north)return '云渡川'
 return x<0?'水镜湾':x<2572?'云汐金融城':'镜帆湾'
}
