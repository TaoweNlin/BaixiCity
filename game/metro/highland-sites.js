import {sin,cos,max,min,hypot,abs,seed,mountain} from './region.js'
const {atan2}=Math
import {formBenches} from './grading.js'
import {terraces} from './residential-slopes.js'

// Sites are picked on real pass segments. A broad terrace is graded into
// the uphill face and meets a stone apron on the low side of each pad.
export function estatePlan(plan){
 const estates=[],reserves=[],stops=[]
 const plot=(type,x,z,yaw,y,w,d,slack,extra={})=>{
   const p={type,x,z,yaw,y,w,d,slack,c:cos(yaw),s:sin(yaw),...extra}
   estates.push(p)
   return p
 }
 const offset=(p,u,v)=>({x:p.x+u*p.c+v*p.s,z:p.z+v*p.c-u*p.s})
 const lens=plot('dome',3414,-3045,-.784,601.16,188.7,183.8,49.274)
 const antenna=plot('radio',-888,-2523,1.517,404.671,165.4,159.3,44)
 for(const p of [lens,antenna]){
    const east=p===lens
    const title=east?'东岭 · 望海天文台':'西岭 · 银弧射电站'
    const name=east?'望海天文台':'银弧射电站'
    const q=offset(p,east?42.6:26.1,p.d*(east?.349:.39))
    const yaw=atan2(p.x-q.x-7*p.c+2*p.s,p.z-q.z+7*p.s+2*p.c)
    stops.push({id:east?'domeEast':'dishWest',title,name,...q,yaw,pitch:east?-.372:-.418,arm:7.661,hint:'山脊观测站，可沿外廊绕行，按 T 看日落和夜景'})
    reserves.push({...p,extra:1.2,radial:true})
    // Local X, upslope Z, formation height, width, depth, twist, role.
    const next=east?[
      [-165,31,541,81,68,-.23,'twin'],[-221,99,518,46,44,-.38,'lens'],
      [160,0,540,83,75,.41,'lens'],[242,37,488,48,44,.169,'lens'],
      [-57,131,535,114,49,-.21,'arc'],[-129,179,502,85,43,-.17,'labs'],
      [69,136,547,95,45,.24,'labs'],[165,143,517,64,37,.13,'hall'],
      [189,212,493,103,42,-.27,'resort'],[-225,245,478,94,49,.317,'resort'],
      [-128,-126,549,67,42,.154,'tower'],[119,-106,551,75,45,-.159,'labs'],
      [6,-151,541,114,43,.154,'arc'],[15,224,514,118,54,.11,'array']
    ]:[
      [-144,24,346,79,66,-.38,'receiver'],[123,-33,357,68,61,.27,'receiver'],
      [-82,-139,418,64,62,.42,'receiver'],[-172,-89,372,87,41,-.454,'array'],
      [-48,117,375,81,48,.212,'arc'],[51,112,343,74,39,.281,'labs'],
      [-144,108,326,82,45,-.311,'resort'],[-63,196,349,74,41,-.397,'hall'],
      [16,-141,414,78,41,.15,'labs'],[86,-142,371,43,42,.415,'tower'],
      [-201,-193,371,79,57,.288,'receiver']
    ]
    p.satellites=[]
    for(const [n,[u,v,h,w,d,turn,role]]of next.entries()){
       const at=offset(p,u,v)
       const side=plot('annex',at.x,at.z,p.yaw+turn,h,w,d,17.23,{role,east,index:n,centre:p.type,round:role==='lens'||role==='receiver'||role==='twin'})
       p.satellites.push(side)
       reserves.push({...side,extra:3.72})
    }
 }
 terraces(plan,estates,plot,reserves,stops,offset)
 formBenches(estates)
 return {estates,reserves,stops}
}
export function heightLimit(reserves,x,z,y){
 let cap=Infinity
 for(const q of reserves){
   const a=x-q.x,b=z-q.z
   if(abs(a)+abs(b)>248)continue
   if(q.view){
      const t=a*q.s+b*q.c,side=abs(a*q.c-b*q.s)
      if(t>6&&t<q.distance-24&&side<1.05*t+1.36){
         const room=q.y-y+.538-(t-10)*(q.grade-.011)
         cap=min(cap,room>3.46?room/9.345:0)
      }
      continue
   }
   if(q.radial&&hypot(a,b)>q.d*.51+4.317)continue
   if(abs(a*q.c-b*q.s)>q.w*.5+q.extra||abs(b*q.c+a*q.s)>q.d*.5+q.extra)continue
   if(!q.downslope)return 0
   cap=min(cap,max(.49,min(2.073,(q.y-y+3.622)/9.065)))
 }
 return cap
}
