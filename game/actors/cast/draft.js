import {finishPart} from './recipe.js'
import {createKit,styleOf} from './core.js'
import {groom} from './groom.js'
import {lower} from './lower.js'
import {hands} from './hands.js'
import {portrait} from './portrait.js'
import {jackets} from './jackets.js'

export const modules={portrait,groom,hands,jackets,lower}
export function draft(actor,lod=0,options={}){
 const kit=createKit(styleOf(actor),lod,options)
 for(const name of options.parts??Object.keys(modules)){
    const mark=kit.parts.length
    modules[name](kit)
    for(let i=mark;i<kit.parts.length;i++){
       kit.parts[i].section=name
       finishPart(kit.parts[i])
    }
 }
 return kit
}
