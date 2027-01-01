// Same hand profile, joint limits and contacts, alternating the two versions
// to avoid timing bias. Run with --baseline=../19.5 or a local reference.
import path from 'node:path'
import {pathToFileURL,fileURLToPath} from 'node:url'
import os from 'node:os'
import assert from 'node:assert/strict'
import {Vector3,Quaternion,Euler} from 'three'
import template from '../game/actors/qinglan/data/hand.json' with {type:'json'}
os.setPriority(0,os.constants.priority.PRIORITY_BELOW_NORMAL)
const root=fileURLToPath(new URL('../',import.meta.url)),argv=process.argv.slice(2)
const get=(name,def)=>argv.find(k=>k.startsWith('--'+name+'='))?.slice(name.length+3)??def
const count=Number(get('frames',2200)),warm=Math.min(400,count>>>2)
const source=path.resolve(root,get('baseline','../19.5'),'packages/animation/src/core/hands.js')
const variants=['baseline',...get('compare','current').split(',')]
const samplers=[]
for(const name of variants){
  assert.match(name,/^[a-z0-9_-]+$/i)
  const file=name==='baseline'?source:name==='current'?path.join(root,'packages/animation/src/core/hands.js'):path.join(root,'work/world21-cloth/hand-'+name+'.mjs')
  const {createHandRig}=await import(pathToFileURL(file))
  const profile=structuredClone(template)
  const Hand=createHandRig(profile),rig=new Hand()
  const names=[],values=new Float64Array(512)
  let index=0
  const write=(name,p,q,size)=>{
     names.push(name)
     values[index++]=p.x;values[index++]=p.y;values[index++]=p.z
     values[index++]=q.x;values[index++]=q.y;values[index++]=q.z;values[index++]=q.w
     if(size){values[index++]=size.x;values[index++]=size.y;values[index++]=size.z}
  }
  samplers.push({name,times:[],values,names,rig,run(p,a,t,dt,r){
     profile.contactRadius=r;index=0;names.length=0
     rig.animate(p,a,t,dt,false,write)
  }})
}
const {sin,cos}=Math
const q=(x,y,z)=>new Quaternion().setFromEuler(new Euler(x,y,z,'YXZ'))
const v=(x,y,z)=>new Vector3(x,y,z)
const styles=[[.93,.85,.96,1,1],[.52,.1,.5,.9,.91],[.62,.47,.77,1,1.11]]
const input=(i,t)=>{
 const contacts=[],pose={frames:{},bodyQ:q(0,.4,.05),contacts,dir:v(.42,-.24,.78).normalize()}
 for(const j of [0,1]){
   const s=j?1:-1,tag=j?'L':'R'
   const wrist=v(.29*s,1.1+.24*cos(t*3),.36+.14*sin(t*5))
   const palm=q(.51*cos(t*2)+.11,1.12*s,.5*sin(t))
   const fore=q(.19,.72*s,.29*sin(t))
   const radial=q(.38,.21*s,-.48*s)
   const axis=v(.68*s,.43*sin(t*7),.85*cos(t*2)).normalize()
   pose.frames['arm'+tag]=q(.22,.3*s,.14)
   pose.frames['fore'+tag]=fore
   pose[j?'o':'a']={hand:wrist,elbow:v(.43*s,1.18,.08),sh:v(.24*s,1.36,.01)}
   const close=Math.min(1,Math.max(0,.64+.43*sin(t*3+j)))
   const fingerPose={curl:styles[(i>>5)%styles.length],spread:.09*sin(t*5),thumb:.28*cos(t*2)}
   if(i%23)contacts[j]={wrist,palm,fore,radial,axis,socket:v(.008*s,-.044,.015+.006*sin(t)),close,fingerPose}
 }
 return pose
}
let writes=0
for(let i=0;i<count;i++){
 const t=i/60,dt=[1/60,1/30,1/120,1/144][i%4]
 const p=input(i,t),a={act:'idle',moveSpeed:4.7,freeHands:true},r=13.4+(1+sin(t*11))*.5*13.4
 for(let j=0;j<samplers.length;j++){
    const f=samplers[(i+j)%samplers.length]
    if(i%211===0)f.rig.reset()
    const start=performance.now()
    f.run(p,a,t,dt,r)
    if(i>=warm)f.times.push(performance.now()-start)
 }
 writes+=samplers[0].names.length
 for(const f of samplers.slice(1)){
    assert.deepEqual(f.names,samplers[0].names)
    assert.deepEqual(f.values,samplers[0].values,'joint mismatch frame '+i)
 }
}
const summary={}
for(const f of samplers){
 const sorted=f.times.toSorted((a,b)=>a-b)
 const ratio=f.times.map((n,i)=>n/samplers[0].times[i]).sort((a,b)=>a-b)
 const q=(list,p)=>+list[Math.floor(list.length*p)].toFixed(5)
 summary[f.name]={p50:q(sorted,.5),p95:q(sorted,.95),ratio:q(ratio,.5)}
}
console.log(JSON.stringify({count,writes,warm,summary}))
