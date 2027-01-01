import {BackSide, DoubleSide} from 'three'
import {NativeSurface} from '../../library/native-surface.js'

// The forward pass owns lighting, expressions, garment response and ink.
// Keep only the instance data it reads. Actor clones share the immutable
// face atlas; each owner retains its own rig-specific uniform slots.
export function pilotMaterials(mats,atlas){
 if(!atlas)throw Error('A portrait mask is required')
 const make=(name,uniforms={},side=DoubleSide)=>new NativeSurface({
   name,uniforms,vertexColors:true,side,toneMapped:false
 })
 mats.paint=make('Qinglan / textile')
 mats.hair=make('Qinglan / hair')
 mats.face=make('Qinglan / portrait',{decal:{value:atlas},plane:{value:0},fringeOpacity:{value:1}})
 mats.edge=make('Qinglan / outline',{size:{value:.69}},BackSide)
}
