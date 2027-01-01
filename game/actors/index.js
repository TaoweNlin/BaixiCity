import {createCityHero} from './city-hero.js'
import {createResident} from './residents/index.js'
export {costumes} from './city-hero.js'
export {motions} from './gait.js'
export {residentStats,bakingIdle} from './residents/index.js'
export const roles=Object.freeze(['hero','commuter','clerk','courier','passenger'])
export function createPerson({role='hero',seed=1,style,outfit,low=false,lod}={}){
 if(role==='hero')return createCityHero({seed,style,outfit})
 if(!roles.includes(role))role='commuter'
 return createResident({role,seed:Math.abs(seed|0),style,low,lod})
}
