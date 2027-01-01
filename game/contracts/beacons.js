import {box} from '@arcforge2/physics'
import {entrance} from './depot/apron.js'
import {wayfinding} from './craft/guides.js'
import {fieldCamera} from './craft/finder.js'
import {trunk} from './craft/voyage.js'
import {parcel} from './craft/edition.js'
import {skyRing} from './craft/slipstream.js'
import * as T from 'three'
import {gates,locations} from './catalog.js'
export function makeBeacons(look,city){
  const root=new T.Group()
  root.name='Commission guides'
  look.scene.add(root)
  city.noReflection.push(root)
  const apron=entrance(root)
  const kit=new T.Group(),job=new T.Group()
  root.add(job);job.add(kit)
  const guide=wayfinding(job,look)
  const book=parcel(job)
  const flight=skyRing(kit,gates)
  const stand=trunk(job)
  const finder=fieldCamera(job)
  const bags=box({x:stand.position.x,z:stand.position.z,w:.366,d:.229,yaw:stand.rotation.y,h:.584,id:'dispatch.suitcase',mask:5})
  const tripod=box({x:0,z:0,w:.361,d:.36,h:1.397,id:'frames.tripod',mask:5})
  function colliders(a,out){
    if(Math.abs(a.x-apron.barrier.x)<19&&Math.abs(a.z-apron.barrier.z)<14)out.push(apron.barrier)
    if(!job.visible)return
    if(stand.visible&&Math.abs(a.x-bags.x)<9&&Math.abs(a.z-bags.z)<9)out.push(bags)
    if(finder.rig.visible){
      const p=finder.rig.position
      if(Math.abs(a.x-p.x)<9&&Math.abs(a.z-p.z)<9){
        tripod.x=p.x;tripod.z=p.z;out.push(tripod)
      }
    }
  }
  const palm=new T.Vector3()
  const pop=flight.pop
  function draw(ctx){
    const {id,target,stage,clock,gate,photo,progress,visible,pilot}=ctx
    // No traversal cost for untracked missions.
    job.visible=!!id
    const at=pilot.root.position
    apron.g.visible=Math.abs(at.x-apron.barrier.x)<410&&Math.abs(at.z-apron.barrier.z)<410
    root.visible=job.visible||apron.g.visible
    if(!id){flight.reset();return}
    const take=id==='parcel'&&(stage==='brief'||stage==='collect')
    const lift=stage==='collect'&&progress>0,drop=stage==='outbound'&&progress>0
    book.visible=take||drop
    if(book.visible){
      const arm=pilot.pose?.contacts?.[0]
      const fraction=Math.min(1,Math.max(0,(progress-.318)/.351))
      const amount=fraction*fraction*(3-2*fraction)
      book.position.set(464.425,1.107,-36.52)
      book.rotation.set(0,-.15,0)
      book.scale.setScalar(1)
      if((lift||drop)&&arm){
        palm.copy(arm.centre).applyQuaternion(pilot.root.quaternion).add(pilot.root.position)
        palm.y-=.123
        if(lift)book.position.lerp(palm,amount)
        else book.position.copy(palm)
        book.rotation.y+=amount*.28
        book.scale.setScalar(lift?1-.1*amount:.90*Math.min(1,progress*5))
      }
    }
    stand.visible=stage==='outbound'
    const air=id==='current'
    finder.rig.visible=stage==='shoot'&&!!locations[target]?.aim&&!photo
    if(finder.rig.visible)finder.adjust(locations[target],clock,target)
    kit.visible=air&&!photo&&visible
    guide(ctx,take,book)
    if(kit.visible)flight.draw(gate?.index??0,clock)
    if(!air||!gate)flight.reset()
  }
  function dispose(){
    root.removeFromParent()
    const at=city.noReflection.indexOf(root)
    if(at>=0)city.noReflection.splice(at,1)
    const owned=new Set(flight.materials.flat())
    root.traverse(o=>{if(o.isMesh){owned.add(o.geometry)
      const m=o.material
      if(m.name==='streetside.enamel')return
      if(m.map)owned.add(m.map)
      owned.add(m)}})
    for(const asset of owned)asset.dispose()
  }
  root.visible=job.visible=false
  return {root,draw,pop,colliders,dispose}
}
