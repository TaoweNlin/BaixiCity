// Compare the full live hero against a separate source tree. It is safe to
// point --against at a snapshot, nothing is written there. No WebGPU calls.
import {strict as assert} from 'node:assert'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {setPriority,constants} from 'node:os'
import {createWalkSurface} from './field_surface.js'
setPriority(0,constants.priority.PRIORITY_BELOW_NORMAL)
const option=(name,otherwise)=>process.argv.find(x=>x.startsWith('--'+name+'='))?.slice(name.length+3)??otherwise
const count=Number(option('frames',160)),measure=process.argv.includes('--bench')
const baseline=option('against','../19.5')
const columns=['set','stride','draw','palette','wear','controller','total']
const t=()=>performance.now()
async function source(folder){
 const from=path=>import(pathToFileURL(resolve(folder,path)).href)
 const [{walkStep,actor},{createInteraction},{createCityHero},{createDrawVisitor},{Scene,PerspectiveCamera}]=await Promise.all([
  from('game/client/ground.js'),from('assets/character/residents/interaction.js'),from('game/actors/city-hero.js'),
  from('packages/streaming/src/draw-visitor.js').catch(error=>{
     if(error.code!=='ERR_MODULE_NOT_FOUND')throw error
     return import('../packages/streaming/src/draw-visitor.js')
  }),from('node_modules/three/build/three.module.js')])
 const stage=createWalkSurface({walkStep,actor,createInteraction,createCityHero},{outfit:'relay'})
 const {hero}=stage,{rig,stride}=hero,sk=rig.skeleton
 const scene=new Scene(),view=new PerspectiveCamera(),visitor=createDrawVisitor({joints:'bxDrawJoints'})
 scene.add(hero.root)
 let d
 const timed=(owner,key,name)=>{
   const f=owner[key]
   owner[key]=function(...args){
      const at=t()
      const r=f.apply(this,args)
      d[name]+=t()-at
      return r
   }
 }
 timed(rig,'set','set')
 timed(stride,'solve','stride')
 timed(stride,'dress','wear')
 const rows=[]
 const accept=()=>{}
 function sample(i){
   const u=i%127
   d={set:0,stride:0,draw:0,palette:0,wear:0,controller:0}
   const cmd={fwd:u<9||u>116?0:u<84?1:-.82,side:Math.sin(.127*i)*.63,
      heading:1.26*Math.sin(i*.046),creep:u<28,sprint:u>47&&u<83,jump:u===65}
   const at=t()
   stage.step(cmd,[1/60,1/60,1/60,1/60,1/120,1/30][i%6])
   const b=t()
   d.controller=b-at-d.set-d.stride-d.wear
   visitor(scene,view,accept)
   const c=t()
   sk.update()
   const e=t()
   d.draw=c-b;d.palette=e-c
   d.total=d.set+d.stride+d.draw+d.palette
   if(i>=0)rows.push(d)
 }
 function pose(state,dt){
   d={set:0,stride:0,draw:0,palette:0,wear:0}
   hero.update(dt,state)
   visitor(scene,view,accept)
   sk.update()
 }
 return {hero,rig,sk,rows,sample,pose,dispose:stage.dispose}
}
const runs=[await source(baseline),await source('.')]
assert.equal(runs[1].sk.bones[0].bxDrawJoints?.length,runs[1].sk.bones.length)
let samples=0,counted=0,peak=0
function verify(frame){
 const [a,b]=runs
 function test(left,right,name){
    assert.equal(left.length,right.length)
    counted+=left.length
    for(let i=0;i<left.length;i++){
       if(left[i]===right[i])continue
       const diff=Math.abs(left[i]-right[i])
       peak=Math.max(peak,diff)
       assert.fail('Frame '+frame+' '+name+' ['+i+'] '+left[i]+' vs '+right[i]+' diff '+diff)
    }
 }
 assert.equal(a.sk.bones.length,b.sk.bones.length)
 for(let i=0;i<a.sk.bones.length;i++){
    const x=a.sk.bones[i],y=b.sk.bones[i]
    assert.equal(x.name,y.name)
    test(x.matrix.elements,y.matrix.elements,x.name+' local')
    test(x.matrixWorld.elements,y.matrixWorld.elements,x.name+' world')
    test(a.rig.world[i].elements,b.rig.world[i].elements,x.name+' solved')
    test(a.rig.inverses[i].elements,b.rig.inverses[i].elements,x.name+' inverse')
 }
 test(a.sk.boneMatrices,b.sk.boneMatrices,'skin')
 for(const [i,d] of a.rig.hands.digits.entries())for(const [k,p]of d.joints.entries()){
    test(p.toArray(),b.rig.hands.digits[i].joints[k].toArray(),'fingertip')
 }
 for(const [i,d] of a.rig.hairRig.locks.entries())for(const key of ['p','vel','lag']){
    for(const [k,p]of d[key].entries())test(p.toArray(),b.rig.hairRig.locks[i][key][k].toArray(),'hair '+key)
 }
 for(const [i,d] of a.rig.hairRig.loose.chains.entries())for(const [k,p] of d.parts.entries()){
    const current=b.rig.hairRig.loose.chains[i].parts[k]
    for(const key of ['angle','rate','frame'])test(p[key].toArray(),current[key].toArray(),'loose '+key)
 }
 for(let i=0;i<a.rig.folds.length;i++)test(a.rig.folds[i].weights,b.rig.folds[i].weights,'fold')
 for(const [i,h] of a.rig.eyelids.entries())test(h.morphTargetInfluences,b.rig.eyelids[i].morphTargetInfluences,'lid')
 const sa=a.hero.stride.motion,sb=b.hero.stride.motion
 if(sa?.motor?.q)test(sa.motor.q,sb.motor.q,'motor')
 samples++
}
const median=(arr,p=.5)=>arr.toSorted((a,b)=>a-b)[Math.min(arr.length-1,Math.floor(arr.length*p))]
function summary(){
 let stats={}
 for(const key of columns){
    const [before,after]=runs.map(x=>x.rows.map(a=>a[key]*1000))
    stats[key]=[median(before),median(after),median(after.map((x,i)=>x/before[i])),median(before,.95),median(after,.95)].map(n=>+n.toFixed(3))
 }
 console.log(JSON.stringify({count,unit:'microseconds',columns:['baseline','candidate','pairedRatio','baselineP95','candidateP95'],stats}))
}
try{
 for(let i=measure?-80:0;i<count;i++){
    const k=((i&3)===1||(i&3)===2)?1:0
    runs[k].sample(i)
    runs[k^1].sample(i)
    if(!measure||i%6===0)verify(i)
 }
 if(measure)summary()
 else{
    for(const mode of ['idle','walk','sprint','jump','wave','reach','sit','ride','drink','idle']){
       for(let j=0;j<9;j++){
         const speed=mode==='walk'?1.36:mode==='sprint'?5.4:0
         for(const r of runs)r.pose({mode,clock:count/60+j/30,phase:j/30,speed,forward:speed,turn:.41,
           seatHeight:.45,steer:Math.sin(j*.13)},[1/60,1/120,1/30][j%3])
         verify(mode+j)
       }
    }
    // Exercise inertial locks, abrupt cuts, a raised rifle contact shape,
    // wind changes, roll ground projections and paused study time.
    let strandTransforms=0
    for(let j=0;j<146;j++){
       const compare=runs.map(({hero,rig})=>{
         const pose={...hero.pose,roll:j>=38&&j<=52}
         const t=j/60,dt=[1/30,1/60,1/90,1/120,1/17][j%5]
         const actor={...hero.driver,moveSpeed:7*Math.sin(t),x:j===62?9:t*2,z:t*3,yaw:t*1.7,
            y:pose.roll?-1.25:0,freeze:j%23===0,study:j>=103?{id:j<117?1:2,t:Math.floor(j/2)}:null}
         if(j<82)actor.flightWind={forward:29*Math.cos(t),pressure:.81,dive:.7,cross:.41,side:.36}
         if(j>68)pose.coverWeapon={pos:pose.head,q:pose.headQ,weight:.9,lower:j<91,boxes:[.082,.047,.08,.07,.042,.25]}
         const data=[]
         rig.hairRig.animate(pose,actor,t,dt,j%7===0,(name,p,q)=>data.push([name,...p.toArray(),...q.toArray()]))
         return data
       })
       assert.deepEqual(compare[0],compare[1]);strandTransforms+=compare[0].length
       verify('lock'+j)
    }
    console.log(JSON.stringify({samples,counted,peak,bones:runs[0].sk.bones.length,strandTransforms}))
 }
}finally{for(const r of runs)r.dispose()}
