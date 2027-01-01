import {BufferGeometry,BufferAttribute} from 'three'
import {shoeLast} from './relay/last.js'

// The same upper, tread, laces and sole contact envelope used on the player.
// +Z points forward. Return independent arrays so editing a prop never mutates
// the shared last or another actor. Keep the shin mask for articulated use.
export function createTrainerGeometry({side='left',scale=1}={}){
 const sign=side==='left'||side===1?1:side==='right'||side===-1?-1:0
 if(!sign||!Number.isFinite(scale)||scale<=0)throw new RangeError('Expected left/right and a positive scale')
 const d=shoeLast(),g=new BufferGeometry(),indices=d.index.slice()
 const p=Float32Array.from(d.p,(x,i)=>x*(i%3?1:sign)*scale*.001)
 const n=Float32Array.from(d.n,(x,i)=>x*(i%3?1:sign))
 if(sign<0)for(let i=0;i<indices.length;i+=3){
    const tmp=indices[i+1];indices[i+1]=indices[i+2];indices[i+2]=tmp
 }
 g.name='Trainer / '+(sign>0?'left':'right')
 g.setAttribute('position',new BufferAttribute(p,3))
 g.setAttribute('normal',new BufferAttribute(n,3))
 g.setAttribute('color',new BufferAttribute(Float32Array.from(d.rgb),3))
 g.setAttribute('finish',new BufferAttribute(Float32Array.from(d.finish),4))
 g.setAttribute('shinWeight',new BufferAttribute(Uint8Array.from(d.weights),1,true))
 g.setIndex(indices)
 g.userData.soleMM=d.hull.map(pair=>pair.map(v=>v*scale))
 g.computeBoundingBox();g.computeBoundingSphere()
 return g
}
