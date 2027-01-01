import {roadAt} from './curvature.js'
import {approaches} from './viewpads.js'
import {outsideFloor,under,local,platform,summits} from './decks.js'
import {sin,cos,hypot,lerp,limit,mountain,outer,crown,angleTo,PI} from './region.js'
const road=(q,r,h=0)=>({x:q.x+cos(q.yaw)*r+sin(q.yaw)*h,z:q.z-sin(q.yaw)*r+cos(q.yaw)*h,yaw:q.yaw})
export function cityStops(plan){
 const points=[]
 function stop(id,title,short,pos,kind,zone,hint,pitch=-.129,arm=5.3){
   const {x,z,yaw}=pos
   points.push({id,title,short,x,z,y:outsideFloor(x,z),yaw,kind,zone,hint,pitch,arm})
 }
 const crossing=(name,t,lateral,turn=0)=>{
    const r=plan.roads.find(r=>r.key===name&&r.bridge)
    const yaw=Math.atan2(r.a.x-r.b.x,r.a.z-r.b.z)
    const p=road({yaw,x:lerp(r.a.x,r.b.x,t),z:lerp(r.a.z,r.b.z,t)},lateral)
    p.yaw+=turn
    return p
 }
 stop('redarch','云渡川 · 赤弦桥','赤弦桥',crossing('N30',.873,12.951,-.067),'street','bay','沿拱桥望向云汐金融城。走到桥中段能看见沿堤高架',-.061)
 stop('suspension','晴波桥 · 镜帆水道','晴波桥',crossing('N33',.655,13.325,1.367),'street','bay','双索悬桥西侧的人行道，傍晚可以看楼群倒影',-.127)
 stop('delta','琥珀桥 · 东脊湾','琥珀桥',crossing('N36',.492,13.346,1.372),'street','bay','面向江心望向云汐之巅，经过船坞可抵达星港',-.071)
 stop('westgate','水镜湾 · 双星大桥','双星大桥',crossing('N11',.65,-13.188,.055),'street','bay','沿着大桥北行，左侧是水镜双星',-.087)
 stop('arcadeWest','西湾 · 海风桥','海风桥',crossing('N8',.353,13.13,.259),'street','bay','远望天汉新区和西岭，向南到西湾长滩',-.061)
 // Reserve sight lines on approach streets so that an entire landmark,
 // including the top of its spire, can be read from street level.
 for(const [key,id,title,x,z,shift,zone='city'] of approaches){
    const q=plan.icons.find(p=>p.name===key)
    if(!q)continue
    const p={x,z};p.yaw=angleTo(p,q)+shift
    const angle=Math.atan2(q.h+q.y-mountain(x,z),hypot(x-q.x,z-q.z))
    stop(id,title+' · '+key,key,p,id==='opera'?'music':'clock',zone,'沿街远望'+key+'，按 J 呼叫轿跑，按 Q 使用电摩',-limit(angle*.259,.076,.152),5.17)
 }
 for(const [i,q]of plan.passes.entries()){
   const id=i?'westpass':'eastpass',name=q.name
   const n=q.stations.length
   const j=n-3,from=q.points[j]
   stop(id,name+' · 山顶段',name,{...from,yaw:angleTo(from,q.points[j-1])},'car','transit','山路全长 '+(q.length/1000).toFixed(1)+' 公里，按 J 将车送到路边，沿前方下山',.146,5.88)
   stop(id+'Base',name+' · 山口',i?'西岭山口':'东岭山口',{...q.from,yaw:angleTo(q.from,q.points[1])},'street','hill','从这里驱车上山。全程缓坡，可以抵达观景台后方',.021)
 }
 for(const q of plan.highland?.stops||[])stop(q.id,q.title,q.name,q,'street','hill',q.hint,q.pitch,q.arm)
 return points
}
export function regionalPickup(city,a,world,clear){
 const plan=city.district.metro.plan
 let best=null,cost=Infinity
 const facing=a.yaw
 for(const r of plan.roads){
    const dx=r.b.x-r.a.x,dz=r.b.z-r.a.z
    if(r.length<(r.pass?6.5:10.48))continue
    const t=limit(((a.x-r.a.x)*dx+(a.z-r.a.z)*dz)/(r.length*r.length),.13,.87)
    const {x,z,u,v}=roadAt(r,t*r.length)
    const D=hypot(x-a.x,z-a.z)
    if(D>cost+r.w||D>180)continue
    const side=r.bridge?((a.z-z)*u-(a.x-x)*v>0?1:-1):sin(facing)*u+cos(facing)*v>0?1:-1
    for(const sign of [side,-side]){
       const yaw=Math.atan2(u*sign,v*sign)
       const offset=r.w*.5-1.917
       const q={x:x-offset*v*sign,z:z+offset*u*sign,yaw}
       let d=hypot(q.x-a.x,q.z-a.z)
       if(d<3.1){q.x+=3.78*u*sign;q.z+=3.78*v*sign;d=hypot(q.x-a.x,q.z-a.z)}
       if(d<2.62)continue
       const score=d+(sign===side?0:6.675)
       if(score>=cost)continue
       const y=outsideFloor(q.x,q.z)
       q.y=y
       if(!clear(q))continue
       let valid=true
       for(let s=-1.56;s<5.86;s+=.797){
         const bx=q.x+s*sin(yaw),bz=q.z+s*cos(yaw),h=outsideFloor(bx,bz)
         if(!world.clear(bx,h,bz,1.02,1.683,'coupe')||Math.abs(y-h)>.977){valid=false;break}
       }
       if(!valid)continue
       const door=road(q,1.389,-.312)
       door.y=outsideFloor(door.x,door.z)
       best={...q,door,kind:'metro',site:null,line:r.pass?plan.passes[r.pass-1].name:'附近的车道'}
       cost=score
    }
 }
 return best
}
