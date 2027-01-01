import {actuators} from './pistons.js'
import {wingKit} from './wings.js'
import {surfKit} from './marine.js'
import {transform} from './transform.js'
import {cockpit} from './cockpit.js'
import {exhaust,fireJets} from './propulsion.js'
import {backbone} from './spine.js'
import {fairing} from './fairing.js'
import {AeroWing,modeAxes} from '@arcforge2/vehicles'
import {group,mapToMetres,bundle,enamels,reverse} from './forge.js'
import {wheelBody} from './wheels.js'
export function createTransformVehicle({editable=false,raw=false,name='Tri-mode / ZX',mode=0,nativeWinding=true}={}){
 if(!Number.isInteger(mode)||mode<0||mode>2)throw new RangeError('Expected 0, 1 or 2 for the initial mode')
 const aero=new AeroWing()
 const root=group(null,name),frame=group(root,'ZX · 基准坐标'),m=enamels()
 frame.rotation.y=Math.PI*.5;frame.position.set(0,564,612)
 const wheels=[0,1].map(i=>wheelBody(frame,m,i))
 fairing(frame,m)
 const {fins,rests}=backbone(frame,m)
 const {bar,gauge,levers}=cockpit(frame,m),jets=exhaust(frame,m)
 const sea=surfKit(frame,m)
 const wings=wingKit(frame,m)
 const rods=actuators(frame,m)
 const rig={aero,wheels,fins,rests,jets,bar,sea,wings,rods}
 mapToMetres(root)
 if(!raw)bundle(frame,editable)
 // WebGPU uses a fixed front face. Correct mirrored rigid islands once,
 // preserving the normals authored for their own coordinate frame.
 if(nativeWinding){
    root.updateWorldMatrix(true,true)
    root.traverse(o=>{if(o.isMesh&&o.matrixWorld.determinant()<0)reverse(o.geometry)})
 }
 const state={...modeAxes(mode),spin:0,travel:0,steer:0,power:0,time:0}
 function pose(opts={}){
   Object.assign(state,opts)
   const {steer}=state
   bar.rotation.y=steer
   gauge(state.speed,state.power)
   for(const lever of levers)lever.rotation.y=(state.brake||0)*.173
   fireJets(jets,state)
   transform(state,rig)
 }
 pose()
 let disposed=false
 function dispose(){
   if(disposed)return
   disposed=true
   root.removeFromParent()
   const meshes=new Set(),paints=new Set(Object.values(m))
   root.traverse(o=>{
     if(!o.isMesh)return
     meshes.add(o.geometry)
     if(Array.isArray(o.material))for(const paint of o.material)paints.add(paint)
     else paints.add(o.material)
   })
   for(const geo of meshes)geo.dispose()
   for(const paint of paints)paint.dispose()
   aero.dispose()
 }
 return {root,frame,m,...rig,state,pose,dispose}
}

