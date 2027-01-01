import {residentPalette} from '../../pipeline/world-updates.js'
import {createResident as instantiate} from '../../../assets/character/residents/index.js'
export {residentStats,bakingIdle,createGreeting,createInteraction,greetingSample,gestureDurations} from '../../../assets/character/residents/index.js'
const host={residentPalette,prefix:'Baixi / '}
export function createResident(options){return instantiate(options,host)}
