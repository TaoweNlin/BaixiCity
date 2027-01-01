// The city's actual movement integrator and skinned actor. Substitute
// only an obstacle-free calibration surface for the streamed world.
import {pathToFileURL} from 'node:url'
const control=process.env.FIELD_BASE
const base=control?pathToFileURL(control+'/'):new URL('../',import.meta.url)
const {walkStep,actor}=await import(new URL('game/client/ground.js',base))
const {createInteraction}=await import(new URL('assets/character/residents/interaction.js',base))
const {createCityHero}=await import(new URL('game/actors/city-hero.js',base))
import {Vector3,Quaternion} from 'three'
export const V=(...a)=>new Vector3(...a)
export const Y=V(0,1,0)
export const turn=t=>new Quaternion().setFromAxisAngle(Y,t)
import {createWalkSurface} from './field_surface.js'
export const makeWalk=options=>createWalkSurface({walkStep,actor,createInteraction,createCityHero},options)
export const plain=[
 ['wait',1.2,{}],['walk',2.6,{fwd:1,creep:true}],['run',2.8,{fwd:1}],['sprint',2.8,{fwd:1,sprint:true}],
 ['brake',1.3,{}],['restart',1.6,{fwd:1,sprint:true}],['jump',1.62,{fwd:1,sprint:true,jump:true}],
 ['corner',1.4,{side:-1,sprint:true}],['reverse',1.4,{side:1,sprint:true}],['finish',1.37,{}],
 ['vertical',1.25,{jump:true}],['small',.145,{fwd:1}],['end',1.05,{}]]
export function replay(live,hz,program,callback){
 for(const [name,seconds,input] of program){
    const count=Math.round(hz*seconds)
    for(let j=0;j<count;j++){
       const value=typeof input==='function'?input(j/hz,j/count):{...input,jump:input.jump&&j===0}
       const p=live.step(value,1/hz)
       callback(name,j,count,p,value)
    }
 }
}