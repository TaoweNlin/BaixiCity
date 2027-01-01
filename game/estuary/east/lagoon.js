// The hull heels on a child frame. Only yaw is inherited by the wake,
// which must remain level with the shared coastal wave surface.
import {Group} from 'three'
import {createPerson} from '../../actors/index.js'
import {lagoonCraft,beamAt} from './lagoon-craft.js'
import {lagoonPilot} from './lagoon-pilot.js'
import {lagoonWash} from './lagoon-wash.js'

// These are fits already leased by the main ferry. A crew never triggers
// a new atlas at load, and meshes are shared across all harbour residents.
function service(body){
 const riders=[]
 function mount(){
    for(const [seed,x,z,yaw]of [[13,-.737,1.558,0],[32,.737,.361,.093],[6,-.737,-1.944,-.112]]){
       const actor=createPerson({role:seed===13?'commuter':'passenger',style:'day',seed,low:true})
       actor.root.position.set(x,.555,z)
       actor.root.rotation.y=yaw
       body.add(actor.root)
       riders.push({actor,seed,age:1})
    }
 }
 return {update(dt,clock,distance,night){
    if(distance<65&&!riders.length)mount()
    for(const r of riders){
       const {actor,seed}=r
       actor.root.visible=distance<68
       if(!actor.root.visible)continue
       r.age+=dt
       if(r.age<(distance>28?.143:distance>13?.088:.033))continue
       actor.mesh.castShadow=distance<23
       actor.update(Math.min(.146,r.age),{mode:'sit',seatHeight:.426,seatDepth:.498,
          phase:clock+seed,clock:clock+seed,low:distance>6.23,night,distance:distance+4.119,
          prop:seed===32?'cup':undefined})
       r.age=0
    }
 },dispose(){for(const r of riders)r.actor.dispose();riders.length=0}}
}

export function lagoon(town){
 if(town.lagoon)return town.lagoon
 const pilot=lagoonPilot(),ship=pilot.ship
 const root=new Group(),craft=lagoonCraft(),wake=lagoonWash(beamAt,pilot.history),crew=service(craft.root)
 root.add(craft.root,wake.root)
 root.name='白汐内湾 · 观景艇 072'
 function align(){
    root.position.set(ship.x,ship.y-ship.heave,ship.z)
    root.rotation.y=ship.yaw
    craft.root.position.y=ship.heave
    craft.root.rotation.set(ship.pitch,0,ship.roll,'YXZ')
 }
 function run(model,dt,clock,viewer,night){
    pilot.update(dt,clock,viewer)
    align()
    const d=viewer?Math.hypot(ship.x-viewer.x,ship.z-viewer.z,(viewer.y||0)-ship.y):0
    craft.update(d)
    wake.update(Math.max(0,Math.min(.24,dt)),ship,d)
    crew.update(dt,clock,d,night)
 }
 // CellSet only advances active models. An off-screen cell must not
 // leave a stale obstacle at its former position on the teleport frame.
 function suspend(){
    for(const body of ship.boxes)body.mask=0
    ship.boxes.length=0
 }
 root.addEventListener('removed',suspend)
 const model={root,dispose(){
    crew.dispose();wake.dispose();craft.dispose()
    root.removeEventListener('removed',suspend)
    suspend();root.removeFromParent();root.clear()
    if(town.lagoon===ship)delete town.lagoon
 }}
 align()
 wake.update(0,ship,90)
 // Contacts move on every frame. They are deliberately absent from the
 // spatially indexed static contact array. The client uses ship.boxes.
 town.fixed(208.5,-7.4,114,model,497,run)
 if(town.cells&&!root.parent)suspend()
 town.lagoon=ship
 return ship
}
