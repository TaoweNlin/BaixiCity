import {yokeTrim} from './tops/caps.js'
import {draft,shell,underlayer} from './tops/body.js'
import {sleeves} from './tops/sleeves.js'
import {trimming} from './tops/trim.js'
export function jackets(kit){
 const d=draft(kit)
 underlayer(kit,d)
 shell(kit,d)
 sleeves(kit)
 yokeTrim(kit)
 trimming(kit,d)
}
