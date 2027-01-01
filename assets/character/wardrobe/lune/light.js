import {DoubleSide} from 'three'
import {NativeSurface} from '../../../surfaces/native-surface.js'

export function moonMaterial(veil=false){
 return new NativeSurface({name:veil?'Lune · organza':'Lune · lacquer and silk',
    side:DoubleSide,transparent:veil,depthWrite:!veil,vertexColors:true,toneMapped:false})
}
