import {Scene,PerspectiveCamera,Vector3} from 'three'
import {rangeEffects} from '../game/tps/range-fx.js'
import {skimmer} from '../game/tps/disc.js'
import {strict as assert} from 'node:assert'
const V=(x=0,y=0,z=0)=>new Vector3(x,y,z)
const scene=new Scene(),cam=new PerspectiveCamera(),a={x:731,y:0,z:79,yaw:1.14,vx:0,vz:0}
const city={waters:[{material:{name:'water/coast',userData:{}}}]}
const template=skimmer(),fx=rangeEffects({scene,cam,city,a,template})
const state={dt:1/60,clock:0,forming:1,draw:1,active:true,id:'02'}
const report={}
for(const kind of ['sea','floor','steel','tree','glass','drone','moving']){
 const dt=1/60,normal=V(0,1,0)
 let lost=0,peak=0,pool=0,count=0,stage=0,top=0,frames=0,particles=0
 const start=performance.now()
 for(let j=0;j<178;j++){
  const step=kind==='moving'?j%2===0?'sea':'steel':kind
  state.dt=dt;state.clock+=dt
  fx.begin(state);fx.end()
  if(j>=Math.floor(count*.094*60)){
    const point=V(748,step==='sea'?-.851:0,92+Math.sin(j))
    const muzzle=V(732,1.43,79)
    const chips=step==='drone'
    const hit=chips?{target:{model:template,pos:point},critical:true,point}:null
    fx.shot({id:state.id,point,muzzle,casing:muzzle,material:step,wall:!hit,dir:point.clone().sub(muzzle).normalize(),normal,hit},chips&&count%3===0)
    count++
  }
  const s=fx.stats()
  lost+=s.dropped;peak=Math.max(peak,s.glow);top=Math.max(top,s.solid);frames=Math.max(s.active,frames)
  pool=Math.max(pool,s.rigid);particles=Math.max(particles,s.lamps)
  if(j%57===0){
   scene.traverseVisible(mesh=>{
    if(mesh.isMesh&&mesh.geometry?.attributes.position.usage===35048){
      for(const attr of Object.values(mesh.geometry.attributes))assert(attr.array.every(Number.isFinite))
    }
    if(mesh.isInstancedMesh)assert(mesh.instanceMatrix.array.every(Number.isFinite))
   })
  }
 }
 report[kind]={shots:count,lost,peak,top,pool,frames,lights:particles,elapsed:Math.round(performance.now()-start)}
 fx.clear()
 assert(!fx.stats().active&&!fx.stats().glow&&!fx.stats().rigid)
}
console.log(report)
assert(Object.values(report).every(x=>x.lost===0))

