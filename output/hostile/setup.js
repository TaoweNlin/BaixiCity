import {prepare,generate} from '../../game/actors/cast/live/generate.js'
import {installPage} from '../../game/actors/cast/live/book.js'
import {planFor} from '../../game/actors/cast/live/manifest.js'
import {identity} from '../../game/actors/cast/variety/identity.js'
import {roster} from '../../game/raid/hostile/roster.js'
export async function setup(lods=[0]){
 await prepare
 const who=roster().map(({number,choice})=>identity(number,choice))
 const plan=planFor(who,undefined,lods)
 for(const page of plan)installPage(generate(page))
}
