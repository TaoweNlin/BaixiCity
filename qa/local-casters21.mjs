// CPU-only local-light projection parity. Uses resident skeletons, a live
// lead rig, hidden and mixed clothes, changing lamps and door/vehicle hulls.
// Run from the 19.6 root with --baseline=../19.5 --frames=400.
import assert from 'node:assert/strict'
import os from 'node:os'
import path from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {Matrix4,Vector3,Quaternion,Euler,BoxGeometry} from 'three'
import {residentSkeleton} from '../assets/character/residents/rig.js'
import {residentProfile} from '../assets/character/residents/profile.js'
import {createCityHero} from '../game/actors/city-hero.js'
import {LocalShadowAtlas} from '../game/renderer/native/local-shadow.js'
import {articulate} from '../game/renderer/native/local-shadow-casters.js'
try{os.setPriority(0,os.constants.priority.PRIORITY_BELOW_NORMAL)}catch{}
const root=fileURLToPath(new URL('../',import.meta.url))
const opt=(name,def)=>process.argv.find(a=>a.startsWith('--'+name+'='))?.slice(name.length+3)??def
const frameCount=Number(opt('frames',400)),warm=Math.min(100,frameCount>>2)
const baseline=pathToFileURL(path.resolve(root,opt('baseline','../19.5'),'game/renderer/native')+'/')
const {LocalShadowAtlas:Legacy}=await import(new URL('local-shadow.js',baseline))
const {articulate:oldShape}=await import(new URL('local-shadow-casters.js',baseline))
const create=()=>({destroy(){},createView(){return {}},getBindGroupLayout(){return {}}})
const device={createSampler:create,createTexture:create,createRenderPipeline:create,createBindGroup:create,
 createShaderModule:create,createBuffer:create,queue:{writeBuffer(){}}}
const variants=[Legacy,LocalShadowAtlas].map((Class,i)=>({atlas:new Class(device,'high'),shape:i?articulate:oldShape,cost:[],people:[],lamps:[]}))
const keys=Array.from({length:57},(_,id)=>({id}))
for(const v of variants)for(const key of keys)v.lamps.push({key,v:new Float32Array(16)})
const hero=createCityHero({outfit:'relay'})
let lead
hero.root.traverse(o=>{if(o.skeleton?.bones.some(b=>b.name==='HairMainG'))lead=o.skeleton})
assert(lead)
const rigs=[lead],living=[],first=[]
for(let i=1;i<=90;i++){
 const rig=residentSkeleton(residentProfile('local',117+i,0),!!(i%2))
 rig.skeleton.bxStreetPose={pending:true,parent:new Matrix4(),data:rig.list}
 for(const b of rig.list)b.matrix.makeTranslation(b.rest.x,b.rest.y,b.rest.z)
 rigs.push(rig.skeleton)
}
for(let i=0;i<rigs.length;i++){
 first.push(living.length)
 for(let j=0;j<6;j++)living.push({skeleton:rigs[i],material:{visible:j!==1},userData:{bxNoShadow:j===2},visible:true})
}
living.push(...living.slice(24,43),{visible:true},{skeleton:{bones:[]}})
const camera=new Vector3(),frame={eye:camera,axis:new Vector3(0,0,-1),history:true,data:new Float32Array(256),
 scene:{children:[]},settings:{shadows:true},frustum:{intersectsSphere(s){return s.center.z<camera.z+s.radius}},dt:1/60}
const picks=Array.from({length:124},(_,j)=>{
 const x=8*Math.sin(j*.86),y=1+(j%5),z=14*Math.cos(j*.7)
 return {x,y,z,c:Math.cos(j),s:Math.sin(j),lo:[x-.3,y-.8,z-.8],hi:[x+.3,y+.8,z+.8],
   hh:.8,hw:.3,hd:.8,tilt:!(j%19),lamp:[+(j%8===0),0,0]}
})
const world={local:()=>({picks})}
const geometry=new BoxGeometry(2.1,1.4,4.1)
geometry.computeBoundingSphere()
const hull={geometry,matrixWorld:new Matrix4(),visible:true,userData:{shadowOnly:true},children:[]}
const chassis=hull.parent={visible:true,children:[hull]}
const sockets={left:{parent:{parent:chassis}}}
const pairs=[sockets,sockets],city={traffic:{cars:[{root:{visible:true,userData:{headlights:sockets}}}]}}
frame.scene.children.push({userData:{headlights:sockets}})
const leadData={rig:lead,draws:3,triangles:45000,matrices(){},draw(){}}
const rotation=new Quaternion(),angles=new Euler(),shift=new Vector3(),scale=new Vector3()
const eq=(a,b,name='bits')=>{
 assert.equal(a.byteLength,b.byteLength)
 assert.equal(Buffer.compare(Buffer.from(a.buffer,a.byteOffset,a.byteLength),Buffer.from(b.buffer,b.byteOffset,b.byteLength)),0,name)
}
let frames=0,casts=0,details=0,limbs=0,vehicles=0,shapeCount=0
const {sin,cos}=Math
for(let tick=0;tick<frameCount;tick++){
 const t=tick/60
 frame.history=tick%77!==0
 frame.settings.shadows=tick%67!==0
 frame.settings.localShadows=tick%59!==0
 camera.set(4*sin(t*.8),2.1,4+6*cos(t*.35))
 frame.data.set([0,0,1,1],192)
 hull.matrixWorld.makeRotationY(t).setPosition(2,.8,4*sin(t))
 hero.root.position.set(1.3*sin(t),0,1)
 hero.root.rotation.y=.6*sin(t)
 hero.update(1/60,{speed:3.3,forward:.6,side:.24,clock:t})
 hero.root.updateMatrixWorld(true)
 for(let i=1;i<rigs.length;i++){
   const rig=rigs[i],p=rig.bxStreetPose,u=i*.77+t*.31
   const radius=i*.49
   shift.set(radius*sin(u),.15*sin(4*u),radius*cos(u))
   scale.set(.83+i%7*.053,.85+i%3*.11,.87+i%4*.17)
   p.parent.compose(shift,rotation.setFromEuler(angles.set(.07*sin(i),u,.04*cos(i))),scale)
   p.pending=!!((i+tick)%4)
   for(const id of [2,9,10,12,13,28,30]){
     const o=p.data[id],q=o.rest
     o.matrix.makeRotationX(.45*sin(t*5+i+id)).setPosition(q.x,q.y+.02*cos(u+id),q.z+.16*sin(t+id))
     if(tick%29===0)o.matrix.elements[7]=.01
   }
   if(!p.pending)for(let j=0;j<p.data.length;j++)rig.bones[j].matrixWorld.multiplyMatrices(p.parent,p.data[j].matrix)
   const start=first[i]
   living[start].visible=!!((i+tick)%4)
   living[start+3].material.visible=!!((i+tick)%3)
 }
 for(let j=0;j<keys.length;j++){
   const u=j*.9+t,d=2+(j%16)*1.7,kind=j%5
   const values=[d*sin(u),5+sin(j),d*cos(u),6+j%9,13+j,7,4,kind,0,-1,.015,
     kind>2?.71:.5,1,kind>2?0:.8,kind>2?0:.51,.25]
   for(const v of variants){v.lamps[j].v.set(values);v.lamps[j].owner=j===2?sockets:null}
 }
 for(let j=0;j<2;j++){
   const v=variants[(j+tick)&1],a=v.atlas
   if(tick%115===0)a.resize(['high','medium','low','high'][(tick/115|0)%4])
   if(tick%6!==1)a.attachCharacter(leadData)
   const start=performance.now()
   a.update(frame,city,pairs,living,world,v.lamps,tick%37===0?0:v.lamps.length)
   const ms=performance.now()-start
   if(tick>=warm&&a.stats.maps)v.cost.push(ms)
 }
 const [before,after]=variants.map(v=>v.atlas)
 assert.deepEqual(after.stats,before.stats)
 assert.equal(after.rowCount,before.rowCount)
 assert.equal(after.drawCount,before.drawCount)
 eq(after.data,before.data,'light selection and projection')
 eq(after.matrices,before.matrices,'lead projection')
 eq(after.preciseSlots,before.preciseSlots,'exact shadow slots')
 eq(after.rows,before.rows,'all emitted GPU rows')
 assert.deepEqual(after.history,before.history)
 for(let i=0;i<after.drawCount;i++)for(const key of ['first','slot','count'])assert.equal(after.draws[i][key],before.draws[i][key])
 if(after.stats.maps){
   casts+=after.stats.maps;details+=after.stats.leadLamps;limbs+=after.stats.limbs;vehicles+=after.stats.vehicleCasts;frames++
   const a=after.casters.people,b=before.casters.people
   assert.equal(a.length,b.length)
   for(let i=0;i<a.length;i++){
     assert.equal(a[i].rig,b[i].rig)
     assert.equal(a[i].radius,b[i].radius)
     assert.equal(a[i].distance,b[i].distance)
     assert.deepEqual(a[i].center.toArray(),b[i].center.toArray())
     eq(articulate(a[i]),oldShape(b[i]),'joint endpoints')
     shapeCount++
   }
 }
}
for(const v of variants)v.atlas.dispose()
hero.dispose();geometry.dispose()
assert(casts&&details&&limbs&&vehicles&&shapeCount)
const times=variants.map(v=>{
 const a=v.cost.sort((x,y)=>x-y)
 return {n:a.length,median:a[a.length>>1],p95:a[Math.floor(a.length*.95)]}
})
console.log(JSON.stringify({frameCount,frames,casts,details,limbs,vehicles,shapeCount,times},null,2))
