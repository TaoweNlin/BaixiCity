// Offline fit of a shared stock curve. This replays the real rig, sleeves,
// gun and both grips. The optimiser is never invoked in the browser.
import {V,s,hero,step,equip,dispose} from '../output/wallmotion/harness.mjs'
import {base} from '../output/wallmotion/mesh.mjs'
import {shell} from '../output/wallmotion/hull.mjs'
import {sling} from '../game/raid/rig/holster.js'
import {arcs} from '../game/raid/rig/sweep.js'
import {writeFileSync,mkdirSync} from 'node:fs'
const [label='kneelL',id='02',count='120',suffix='fit',salt='79013']=process.argv.slice(2)
const stow=label in sling
const key=stow?sling[label]:arcs[label],left=label.endsWith('L'),side=left?-1:1
const low=stow?label.startsWith('low'):!label.startsWith('post'),blind=label.startsWith('blind'),edge=label.startsWith('edge')
const {min,max,abs,pow}=Math
const q={...base,side,facing:side,low,dist:low?.554:.476,edge:low&&!edge?1.785:.021,port:low&&!edge?'top':'side',height:low?1.063:2.31}
await equip(id)
const {prop}=s
const hull=shell(prop)
const inv=prop.root.matrixWorld.clone(),a=V(),b=V(),sample=V(),r=V(),v=V()
function dist(pt,start,end){
 a.subVectors(end,start);b.subVectors(pt,start)
 return sample.copy(start).addScaledVector(a,max(0,min(1,a.dot(b)/max(1e-8,a.lengthSq())))).distanceTo(pt)
}
const models=[]
hero.root.traverseVisible(m=>{if(m.name==='relay.Q07.paint')models.push(m)})
const m=models[0]
const peaks=stow?[.11,.138,.102,.519,.692,.641,.094,.156,.135,.644,.812,.691,.171,.15,.128,.641,.6,.773]:[.22,.223,.178,.372,.503,.218,.225,.153,.438,.48]
let hair
hero.root.traverseVisible(v=>{if(v.name==='Q07.hair')hair=v})
const size=key.length,preamble=size*2
const n=Number(count)
let seed=Number(salt)
function rnd(){seed=seed*16807%2147483647;return seed/2147483647}
const f=x=>Math.round(x*1e4)/1e4
step({cover:q,speed:0,side:0,aim:0,fire:0,held:blind},58)
function assess(x,probe=1){
 key.splice(0,size,...x)
 q.peek=q.blind=0
 const N=stow?probe>1?27:21:low?18:15
 let p=step({cover:q,aim:0,fire:0,held:blind,sighted:!blind},probe>1?31:10)
 let last=null
 const fields={depth:0,hot:0,head:0,chest:0,grip:0,second:0,near:0,turn:0,elbow:0,angle:0,shoulder:0,tip:0,accel:0}
 let cost=0,surface=0,padding=0
 function loss(k,t,unit=1,weight=1){
   const d=max(t,0)
   fields[k]=max(fields[k],d)
   cost+=(d/unit)**2*weight
 }
 const segments=[[0,1812,1.97],[10371,16071,1],[16071,21771,1]]
 const stop=probe>1?N+4:N
 const inc=probe>1?4:stow?19:11
 const origin=s.clock
 for(const dir of [1,-1]){
    for(let i=1;i<=stop;i++){
      const t=dir>0?min(1,i/N):max(0,1-i/(N-1))
      if(stow)s.draw=1-t
      else q[blind?'blind':'peek']=t
      s.clock=1.35+((dir===1?0:stop)+i)/60
      p=step({cover:q,fire:blind?1:0,aim:q.peek})
      const g=prop.root
      const butt=prop.stock.clone().applyQuaternion(g.quaternion).add(g.position)
      const tip=prop.muzzle.clone().applyQuaternion(g.quaternion).add(g.position)
      const data=[p.contacts[0].elbow,p.contacts[1].elbow,g.position.clone(),g.quaternion.clone()]
      if(last){
        const velocity=v.subVectors(data[2],last[2])
        loss('turn',last[3].angleTo(data[3])-.286,.19,9)
        loss('accel',max(0,velocity.length()-.113,velocity.distanceTo(r)-.062),.057,14)
        r.copy(velocity)
        for(let j=0;j<2;j++)loss('elbow',data[j].distanceTo(last[j])-.124,.041,9)
      }else r.setScalar(0)
      last=data
      if(t<.017||t>.971&&!stow)continue
      loss('head',.164-dist(p.head,butt,tip),.021,59)
      loss('chest',.136-dist(p.chest,butt,tip),.032,22)
      loss('grip',p.contacts[0].gap-.004,.036,1.7)
      if(stow){
        loss('tip',max(.052-min(tip.y,butt.y),tip.z+.044-q.dist,butt.z+.041-q.dist),.029,27)
        loss('chest',.134-dist(p.waist,butt,tip),.039,27)
      }else loss('second',p.contacts[1].gap-.004,.024,5.8)
      loss('tip',min(q.height+.04-tip.y,tip.z-q.dist+.02,low&&!edge?1:side*tip.x+.08),.048,17)
      for(const hand of p.contacts){
       for(const leg of [p.right,p.left]){
         loss('near',(stow?.121:.163)-min(dist(hand.elbow,leg.hip,leg.knee),dist(leg.knee,hand.elbow,hand.wrist),dist(hand.elbow.clone().lerp(hand.wrist,.42),leg.hip,leg.knee)),.024,stow?6:28)
       }
      }
      m.skeleton.update()
      if(stow){
         inv.copy(g.matrixWorld).invert().multiply(hair.matrixWorld)
         for(let j=0;j<hair.geometry.attributes.position.count;j+=probe===1?101:43){
            hair.getVertexPosition(j,v);v.applyMatrix4(inv)
            if(abs(v.x)>.075||abs(v.y)>.22||v.z<-.363||v.z>1.00)continue
            if(hull(v))cost+=12
         }
      }
      inv.copy(g.matrixWorld).invert().multiply(m.matrixWorld)
      for(const [start,end,w] of segments){
       let worst=0
       for(let j=start;j<end;j+=inc){
         m.getVertexPosition(j,v);v.applyMatrix4(inv)
         if(abs(v.x)>.103||abs(v.y)>.235||v.z<-.37||v.z>.712)continue
         const h=hull(v)
         if(h>0){worst=max(worst,h);surface+=w*(.68+pow(h*79,1.36))*inc/13;fields.hot++}
         else{v.x-=Math.sign(v.x)*.009;if(hull(v))padding+=inc/13}
       }
       fields.depth=max(fields.depth,worst)
       cost+=2.62*w*(worst/.011)**2
      }
    }
    if(dir===1)step({},5)
 }
 s.clock=origin;s.draw=1
 cost+=surface+padding*.19
 let prior=0
 for(let i=0;i<size;i++){
   prior+=(x[i]/peaks[i])**2
   if(!stow&&i<5)prior+=.422*((x[i+5]-x[i])/peaks[i])**2
 }
 cost+=prior*11.525
 return {cost:f(cost),surface:f(surface),padding:f(padding),...Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,f(v)])),key:x.map(f)}
}
let best=assess([...key]),initial=best
const bank=[best]
console.log('initial',label,JSON.stringify(initial))
const fresh=assess(Array(size).fill(0));bank.push(fresh)
if(fresh.cost<best.cost)best=fresh
for(let i=0;i<n;i++){
 const pass=1-i/n
 const peak=rnd()<.79?best:bank[Math.floor(rnd()*bank.length)]
 const vec=peak.key.slice()
 const j=i<preamble?i>>1:Math.floor(rnd()*size)
 const weight=(i<preamble?.28:.047+.39*pass)*(.68+.64*rnd())
 for(let k=0;k<size;k++){
   if(k!==j&&(i<preamble||rnd()>.194))continue
   const t=i<preamble?(i%2?1:-1):k===j?rnd()<.5?1:-1:(rnd()*2-1)
   const limit=peaks[k]
   vec[k]=f(max(-limit,min(limit,vec[k]+limit*weight*t)))
 }
 const test=assess(vec)
 if(test.cost<best.cost)best=test
 bank.push(test);bank.sort((a,b)=>a.cost-b.cost)
 if(bank.length>7)bank.length=7
}
const check=assess(best.key,2)
console.log('result',label,JSON.stringify(check))
mkdirSync('output/raid10',{recursive:true})
writeFileSync('output/raid10/curve-'+label+'-'+id+'-'+suffix+'.json',JSON.stringify({initial,best,check},null,1))
dispose()
