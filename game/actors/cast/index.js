// One entry for the production lead, named citizens and legacy extras.
// An explicit castId is independent of a route's order or animation seed.
import {createPerson as existing} from '../index.js'
import {createCast} from './runtime.js'
import {catalogue} from './core.js'
export {castStats,createCast} from './runtime.js'
export {bakingIdle,costumes,motions,residentStats,roles} from '../index.js'
export const cast=Object.freeze([{id:'qinglan',name:'青岚',role:'hero'},...catalogue.map(({id,name,role})=>({id,name,role}))])
export function createPerson(options={}){
 const id=options.castId
 if(!id)return existing(options)
 if(id==='qinglan')return existing({...options,role:'hero',outfit:options.outfit??'relay'})
 return createCast(options)
}
