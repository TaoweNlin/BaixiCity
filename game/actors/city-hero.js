// The exact portrait and glove topology are specific to this game. All
// procedural outfit, flight and contact solvers are supplied by the shared kit.
import {fieldStride} from './stride.js'
import {createLiveBody} from './anatomy/body.js'
import {createPilot} from '../../assets/character/pilot.js'
import {CitySkin} from './hero12/sculpt.js'
import {sculptGloves} from './hero12/relay03/gloves.js'
import {AZURE} from './qinglan/azure.js'
import hand from './qinglan/data/hand.json' with {type:'json'}
export {costumes} from '../../assets/character/pilot.js'
const template=Object.freeze({Skin:CitySkin,body:AZURE,hand,sculptGloves,fieldStride})
export function createCityHero(options){
 const actor=createPilot(template,{...options,name:'Baixi / 青岚'})
 // Opt in on demand. Background actors and existing seat/flight solvers
 // retain their own bindings. Only one writer owns the live skin.
 const pose=Object.getOwnPropertyDescriptor(actor,'pose').get
 const normal=actor.update,release=actor.dispose
 let motor=null
 actor.articulate=settings=>{
    if(!motor){
       actor.stride.release()
       motor=createLiveBody(actor,settings)
    }
    return motor
 }
 actor.detachMotion=()=>{
    if(!motor)return
    motor.dispose();motor=null
    actor.resetDynamics()
 }
 Object.defineProperty(actor,'pose',{enumerable:true,configurable:true,get:()=>motor?.pose||pose()})
 actor.update=(dt,input={})=>{
    if(input.bodyIntent)return actor.articulate(input.bodyProfile).advance(input.bodyIntent,dt,input.bodyScene,input.handGrips)
    if(motor)actor.detachMotion()
    return normal(dt,input)
 }
 actor.dispose=()=>{actor.detachMotion();release()}
 return actor
}
