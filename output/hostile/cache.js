import {makeProps} from '../../game/tps/props.js'
import {Group,Scene,Vector3} from 'three'
import {makeHostiles} from '../../game/raid/hostile/index.js'
import {setup} from './setup.js'
import {outfit} from '../../game/raid/hostile/roster.js'
import {wave} from '../../game/raid/mission.js'
import {wardrobe} from '../../game/actors/cast/variety/people.js'
import {createCitizen} from '../../game/actors/cast/variety/people.js'
const assert=(v,m)=>{if(!v)throw Error(m)}
async function run(){
 await setup()
 const props=makeProps({root:new Group()}),scene=new Scene()
 const people=[...wave(0,0),wave(1,0)[2],wave(1,1)[0],wave(2,0)[0]]
 const a=makeHostiles({scene,props}),b=makeHostiles({scene,props})
 await a.prime(people)
 console.log('cached',a.weaponStats(),scene.children.length)
 a.clear(true)
 for(const p of people)a.spawn(p)
 b.spawn({...people[0]})
 const masters=await Promise.all(['08','09'].map(id=>props.preload(id)))
 const retired=new Set()
 for(const [idx,k] of [0,3].entries()){
   const ra=a.inspect(people[k]).rig,rb=a.inspect(people[k+1]).rig,m=masters[idx]
   assert(ra.rifle===rb.rifle&&ra.rifle.body===rb.rifle.body,'no reuse')
   assert(ra.rifle.mat!==m.body.material&&ra.rifle.body!==m.body.geometry,'mutated hero')
   assert(ra.rifle.mat.userData.zxProgram.textures[0]===m.body.material.userData.zxProgram.textures[0],'shared atlas')
   for(const v of [ra.rifle.body,ra.rifle.mag,ra.rifle.mat,m.body.geometry,m.mag.geometry,m.body.material])v.addEventListener('dispose',()=>retired.add(v))
 }
 const guest=createCitizen(outfit(people[0]))
 assert(guest.group.mats.face.uniforms.plane.value===0,'citizen expression altered')
 assert(a.inspect(people[0]).rig.citizen.group.mats.face.uniforms.plane.value<0,'enemy expression')
 guest.dispose()
 a.dispose();assert(!retired.size,'in-use rifle retired')
 b.dispose();assert(retired.size===6,'expected 6 retired, got '+retired.size)
 assert(wardrobe.status().borrowed===0&&!scene.children.length,'leaks')
 console.log('retired',retired.size,'borrowed',wardrobe.status().borrowed)
 props.dispose()
}
run().catch(e=>{console.error(e.stack);process.exitCode=1})
