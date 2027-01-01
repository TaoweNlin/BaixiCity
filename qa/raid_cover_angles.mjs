// Pose and fire with the shipping Qinglan skeleton, all barrel lengths,
// the live occlusion queries and the same incoming damage volumes as play.
import {s,hero,step,equip,dispose,V} from '../output/wallmotion/harness.mjs'
import {makeTrace} from '../game/tps/trace.js'
import {playerVolumes} from '../game/raid/core/body.js'
import {makeArena} from '../game/raid/core/arena.js'
import {stanceProfile as P} from '../game/raid/cover/profile.js'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const args=process.argv.slice(2),ids=args.filter(v=>/^\d\d$/.test(v))
const log=[],violations=[]
const parts=playerVolumes(hero)
const motions=args.includes('basic')?[[0,0]]:[[0,0],[-.19,.19],[-.48,-.11],[.08,.017],[.23,.03],[.47,.01],[-.915,.53],[0,-.61],[0,.73],[.86,-.45]]
const vec=p=>p.toArray().map(x=>+x.toFixed(4))
function surface(side,kind,blind){
 const top=kind==='over',low=kind!=='tall'
 const kit=low?P.low:P.high
 const dist=kit.offset,edge=top?2:kit.reach+(blind?P.blindInset:0)
 const h=low?1.063:2.4
 const panel={id:'probe',active:true,cover:true,x:(2-edge)*side,y:0,z:dist+.5,w:4,d:1,h}
 const world={},a=V()
 const arena=makeArena(world,[panel],{west:-15,east:15,north:-16,south:16,y:0});arena.enter()
 const f=arena.coverGraph.edges.find(f=>f.nz>.99)
 const q={box:panel,face:f,weight:1,height:h,low,side,facing:side,slide:0,peek:blind?0:1,blind:+blind,
   exposure:1,dist,edge,port:top?'top':'side'}
 const lens={eye:V(-side*(top?.566:.853),top?1.556:low?1.03:1.558,-1.42),axis:V(0,0,1),right:V(-1),up:V(0,1)}
 const trace=makeTrace({world,a,hero},{trace:()=>null},lens,s)
 return {q,panel,lens,trace,arena}
}
function bodyCrossings(arena){
 const incoming=i=>{
   const anchor=parts.hitZones[i]
   const p=anchor.clone();p.z=8
   const d=V(0,0,-1)
   const ob=arena.space.ray(p,d,12,{pad:.009,mask:7,floor:true})
   const first=parts.ray(p,d,ob?.t??12)
   return first?.index??-1
 }
 return [0,1,2,3,5,6,7,8,15,16,17,18].map(incoming)
}
function penetration(q,stepSize){
 const u=V()
 let max=0
 for(const mesh of [s.prop.body,s.prop.mag]){
   const map=mesh.matrixWorld,array=mesh.geometry.attributes.position
   for(let j=0;j<array.count;j+=stepSize){
     u.fromBufferAttribute(array,j).applyMatrix4(map)
     max=Math.max(max,Math.min(u.z-q.dist,q.height-u.y,u.x*q.side+q.edge))
   }
 }
 return +(1000*max).toFixed(2)
}
for(const id of ids.length?ids:['02','08','09','36','41']){
 await equip(id)
 for(const kind of ['over','crouch','tall'])for(const side of [-1,1])for(const blind of [false,true]){
   const {q,lens,trace,arena}=surface(side,kind,blind)
   step({cover:null,aim:0,fire:0,yaw:0,pitch:0},3)
   let clear=0
   for(const [inwards,pitch] of motions){
     const yaw=side*inwards
     lens.axis.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch))
     const level=inwards===0&&pitch===0
     step({cover:q,aim:q.peek,fire:1,side:0,pitch,yaw},level?43:14)
     s.blocked=false;s.obstruction=''
     parts.body()
     trace.preview()
     const row={id,kind,side,blind,inwards,pitch,wallMm:penetration(q,args.includes('dense')?1:17),
      blocked:s.coverBreach||s.blocked,reason:s.obstruction||(!s.coverBreach?'':'joint'),muzzle:vec(s.coverLine.muzzle)}
     if(row.wallMm>1)violations.push(['weapon intersects cover',row])
     if(level){
      row.hits=bodyCrossings(arena)
      const central=row.hits.slice(0,4)
      if(blind&&central.some(i=>i>=0&&i<=4))violations.push(['exposed torso during blind shot',row])
      if(!blind&&!central.some(i=>i>=0&&i<=4))violations.push(['invulnerable aim',row])
      if(row.blocked)violations.push(['blocked normal aim',row])
      if(!blind&&row.hits.slice(0,2).every(i=>i<0))violations.push(['unreachable head and chest',row])
     }
     if(!row.blocked){
       const shot=trace.resolve()
       if(shot.blocked||shot.body===q.box)violations.push(['shot penetrated own wall',row])
       clear++
     }
     log.push(row)
   }
   if(args.includes('show'))console.log(id,kind,side,blind?'blind':'aim',clear,'/',motions.length)
 }
}
dispose()
mkdirSync('output/raid10',{recursive:true})
writeFileSync('output/raid10/angles-'+(ids.join('')||'all')+'.json',JSON.stringify(log))
for(const b of [true,false]){
 const subset=log.filter(v=>v.blocked===b)
 console.log(b?'blocked':'clear',subset.length,'contact > 5 mm',subset.filter(v=>v.wallMm>5).length,'deepest',subset.sort((a,b)=>b.wallMm-a.wallMm)[0])
}
if(violations.length)console.log('violations',violations.length,JSON.stringify(violations.slice(0,4)))
assert.equal(violations.length,0)
