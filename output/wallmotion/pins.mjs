import {soleSample,treadDelta} from '../../qa/raid_sole.mjs'
import {V,a,s,hero,props,step,log,equip,dispose} from './harness.mjs'
import {measure,modes,base} from './mesh.mjs'
const {min,max,abs,round,sin,cos,PI}=Math
const mm=v=>Math.round(v*1000)
await equip('02')
for(const hz of [30,60,120])for(const low of [true,false])for(const dir of [-1,1]){
 const dt=1/hz,speed=(low?1.385:1.87)*dir
 step({cover:null,speed:0,side:0},4,dt)
 const q={...base,low,height:low?1.063:2.5,dist:low?.515:.462,edge:.38,side:dir}
 const pos=[[],[]]
 step({cover:q},14,dt)
 let x=0
 for(let i=0;i<Math.round(2.6*hz);i++){
   q.slide=speed
   x-=speed*dt
   const p=step({cover:q,speed:abs(speed),side:-speed},1,dt)
   if(i<.45*hz)continue
   for(const [idx,key] of ['right','left'].entries()){
     const leg=p[key]
     const sole=hero.profile.soleMM
     const pitch=leg.pitch*PI/180,yaw=leg.yaw*PI/180
     let closest=5,wx=0
     for(const [length,depth] of sole){
       const point=V(0,-depth*.001,length*.001).applyQuaternion(leg.q).add(leg.ankle)
       if(point.y<closest){closest=point.y;wx=point.x+x}
     }
     const soleFrame=soleSample(leg,hero.stride.motion.feet[idx],{x,z:0},hero.profile)
     pos[idx].push([wx,closest,leg.ankle.x+x,leg.ankle.x,soleFrame])
   }
 }
 const metrics=pos.map(seq=>{
   const strips=[]
   let slipMM=0
   for(let j=1;j<seq.length;j++){
      const old=seq[j-1][4],curr=seq[j][4]
      if(old.held&&curr.held)slipMM=max(slipMM,treadDelta(old,curr))
   }
   let strip=null
   for(const [wx,y,ax,local] of seq){
       if(y>.00108){strip=null;continue}
       if(!strip)strips.push(strip=[])
       strip.push(wx)
   }
   const limit=max(...strips.map(s=>max(...s)-min(...s)))
   const stride=max(...seq.map(x=>x[3]))-min(...seq.map(x=>x[3]))
   const lift=max(...seq.map(x=>x[1]))
   return {pins:strips.length,slipMM:+slipMM.toFixed(4),rollMM:+(limit*1000).toFixed(2),stride:mm(stride),lift:mm(lift)}
 })
 if(metrics.some(m=>m.pins<2||m.slipMM>.5||m.lift<11))throw Error('Foot contact '+JSON.stringify({hz,low,dir,metrics}))
 console.log(hz,low?'low':'high',dir===1?'D':'A',JSON.stringify(metrics))
}
dispose()