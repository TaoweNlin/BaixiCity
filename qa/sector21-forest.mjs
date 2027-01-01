// Isolated forest selector replay. Retain actual HLOD, coverage uniforms,
// visibility and shadow gates. Lightweight shells replace the mesh builder.
import {Group,Object3D,PerspectiveCamera} from 'three'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {setPriority,constants} from 'node:os'
import {forestBatches} from '../game/metro/forest-batches.js'
try{setPriority(0,constants.priority.PRIORITY_BELOW_NORMAL)}catch{}
const option=(key,def)=>process.argv.find(s=>s.startsWith('--'+key+'='))?.slice(key.length+3)??def
const path=option('before','../19.5/game/metro/forest-batches.js')
const {forestBatches:baseline}=await import(pathToFileURL(resolve(path)))
const frames=+option('frames',1600),clusters=new Map(),points=[]
for(let i=-13;i<15;i++)for(let j=-22;j<6;j++){
 const x=476*(i+.5),z=476*(j+.5),old=(i+j)%4===0,list=[]
 for(let k=0;k<24;k++){
   const t={x:x+225*Math.sin(k*7.133),z:z+224*Math.cos(k*2.34),y:k*1.41,sx:1,sy:1.14,sz:1,old}
   list.push(t);points.push(t)
 }
 clusters.set(i*128+j,{x,z,old,rim:false,list})
}
const options={branch(){},detailed(){},kernel(){return {geometry:1}},mount(scene,name){
 const g=new Group()
 g.name=name;g.userData.afStationary=true;g.afPlacementEpoch=1
 for(let i=0;i<12;i++){const v=new Object3D();v.geometry=1;g.add(v)}
 scene.add(g);return g
}}
function setup(factory){
 const forest=factory(new Group(),clusters,points,options),cam=new PerspectiveCamera(67,16/9,.1,13980)
 const times=[]
 function run(i){
   const x=i%530>=428?1445+170*Math.sin(i*.05):445+5*Math.sin(i*.05),z=-43+32*Math.cos(i/85)
   cam.position.set(x,Math.max(1.72,320*Math.sin(i*.017)),z)
   cam.lookAt(x+15*Math.sin(i/31),cam.position.y-3,z+15*Math.cos(i/31))
   cam.userData.bxLite=i%220<58;cam.userData.updateStep=1/60
   cam.fov=i%87<14?37:66;cam.updateProjectionMatrix()
   const start=performance.now()
   forest.update(cam,i%213<74?'low':'high')
   const time=performance.now()-start
   if(i>90)times.push(time)
 }
 return {forest,cam,run,times}
}
const a=setup(baseline),b=setup(forestBatches)
let compared=0
for(let i=0;i<frames;i++){
 if(i%2){a.run(i);b.run(i)}else{b.run(i);a.run(i)}
 assert.deepEqual(a.forest.info,b.forest.info)
 assert.deepEqual(a.cam.userData.afForest,b.cam.userData.afForest)
 const old=a.forest.root.children,cur=b.forest.root.children
 assert.equal(old.length,cur.length)
 for(let j=0;j<old.length;j++){
   const x=old[j],y=cur[j]
   if(x.visible!==y.visible||x.name!==y.name)throw Error('cluster '+j+' visibility changed at '+i)
   const first=j%12
   for(let k=i%37?first:0;k<(i%37?first+1:12);k++){
     const p=x.children[k],q=y.children[k],h=p.userData.afForest,g=q.userData.afForest
     if(h?.first!==g?.first||h?.last!==g?.last||p.castShadow!==q.castShadow)throw Error('resident flags changed at '+i)
     compared++
   }
 }
}
const sample=times=>{times.sort((a,b)=>a-b);return [.5,.95,.99].map(q=>+times[Math.floor(q*times.length)].toFixed(6))}
console.log({frames,compared,clusters:clusters.size,before:sample(a.times),after:sample(b.times)})
