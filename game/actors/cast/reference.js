export {pattern} from '../hero12/relay03/glove-pattern.js'
import {CitySkin} from '../hero12/sculpt.js'

// Keep exactly one neutral copy of the production portrait. The source has
// two eyelid rings, a fully closed jaw and the same six keys for every actor.
let source
export function foundation(){
 if(source)return source
 const base=new CitySkin()
 const mesh=type=>base.root.children.find(o=>o.name==='Q07.'+type).geometry
 const joints=base.skeleton.bones.map((b,i)=>({name:b.name,rest:base.skeleton.boneInverses[i].clone().invert()}))
 source={face:mesh('face'),eyes:mesh('trim'),ear:mesh('paint'),mats:base.mats,joints}
 base.skeleton.dispose()
 if(source.face.attributes.position.count!==11094||source.eyes.attributes.position.count!==19450)throw Error('Portrait template revision changed')
 return source
}
