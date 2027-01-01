import {measureHuman,createHumanDriver} from '@arcforge2/physics'
import {createReference,projectHuman,createStepPlanner} from '@arcforge2/animation'
import {Vector3} from 'three'
import {liveGarment} from '../../../assets/character/relay/elastic.js'
import {placeNeck} from '../../../assets/character/relay/posture.js'

// Local contact landmarks sampled on Qinglan's face, jacket and
// fitted sleeves. Keep the costume outside the generic joint model.
function surfaceFit(){
 const v=(...coords)=>new Vector3(...coords)
 const surfaces=[]
 for(const s of [-1,1]){
    const side=s<0?'R':'L'
    surfaces.push(['head',v(.043*s,-.051,.077),v(.018*s,-.069,.087),.025],
      ['head',v(.082*s,-.057,.071),v(.083*s,-.086,.069),.018],
      ['head',v(.092*s,-.057,-.013),v(.093*s,-.081,-.011),.017],
      ['arm'+side,v(0,-.043,0),v(0,-.111,0),.058])
 }
 surfaces.push(['chest',v(-.056,-.074,.093),v(.056,-.074,.093),.067])
 return surfaces
}
// Calibrate against the active outfit. No animation channels are written
// by the renderer. The same articulation can drive a game actor or a stage.
export function createLiveBody(actor,settings={}){
 const {rig,driver:a}=actor
 const profile=measureHuman(rig.skeleton,actor.profile,{mass:57,headDrop:.0165,kneeRadius:.0494,surfaces:surfaceFit(),...settings})
 const body=createHumanDriver(profile,createReference)
 const planner=createStepPlanner(profile)
 const scene={floor:0,friction:.89}
 const template=actor.pose
 const garment=settings.cloth===false?null:liveGarment(actor)
 let current=null,intent=null
 function sample(command,dt=1/60,env=scene){
    const {q}=body.step(command,dt,env)
    return q
 }
 // A game may drive a continuous intent stream or submit measured
 // hand/foot constraints directly. Both paths share dynamics and skin.
 function drive(request={},dt=1/60,env=scene){
    return sample((h,i,n)=>{
       const goals=typeof request==='function'?request(h,i,n):request
       intent=planner.plan(goals,h,body.sim.record)
       if(goals.prepare)goals.prepare(intent,profile,h)
       return intent
    },dt,env)
 }
 function write(p,grips){
    if(!grips&&intent){
       grips={}
       for(const side of ['R','L']){
          const reach=intent.hands?.[side]?.weight??0
          const swing=Math.min(.54,Math.abs(intent.swing?.[side]||0))
          const close=(.158+.21*swing)*(1-.77*reach)
          grips[side]={close,fingerPose:{curl:[.89,.46,.71,.95,1.09],spread:.021+.069*reach,thumb:-.098-.112*reach}}
       }
    }
    projectHuman(body.rig,body.sim.state.q,p,grips)
    p.profile=actor.profile
    p.displace=p.base.clone();p.displace.y=0
    p.mount=p.base.clone()
    p.axisQ=p.hipsQ.clone()
    p.seat=0;p.tpsHandLock=0
    p.dir=new Vector3(0,0,1).applyQuaternion(p.bodyQ)
    p.grip=p.contacts[0].centre.clone()
    p.coverFit=1
    current=p
    return p
 }
 function present(dt,grips){
    a.clock+=dt
    const p=write({...template},grips)
    rig.set(p,true,a,a.clock,dt,false)
    placeNeck(rig,p)
    actor.wardrobe.pieces?.update(p,a,dt,a.clock)
    garment?.update(dt)
    actor.root.updateMatrixWorld(true)
    return p
 }
 function reset(center,heading){
    garment?.reset();body.reset();planner.reset(center,heading);actor.resetDynamics()
    body.sim.record.plan=null;body.sim.record.v.setScalar(0);body.sim.record.payloadOffset.setScalar(0)
    current=intent=null
 }
 function advance(command,dt=1/60,env=scene,grips){
    if(dt<=0)return current
    drive(command,dt,env)
    return present(dt,grips)
 }
 function impulse(bodyName,value,at){body.sim.push(bodyName,value,at)}
 function dispose(){garment?.dispose();current=intent=null}
 return {body,profile,actor,garment,scene,planner,impulse,sample,drive,write,present,advance,reset,dispose,
    get intent(){return intent},get pose(){return current}}
}
