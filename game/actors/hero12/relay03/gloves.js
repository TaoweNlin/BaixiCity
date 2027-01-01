import {pattern} from './glove-pattern.js'
import {unzlibSync} from 'three/addons/libs/fflate.module.js'
import {Vector3} from 'three'

const v=new Vector3()
const gloveStart=59050,points=3104,quads=3102
// One continuous glove, including the thumb saddle and the webbing.
// Work in hand-local space so open, closed and gripping hands share a
// single rest shape. Only the summer uniform uses this pattern.
export function sculptGloves(g,rig){
 const {position:p,normal:n,color:c,finish:f,skinIndex:b,skinWeight:w,drapeZone:d}=g.attributes
 const buf=unzlibSync(Uint8Array.from(atob(pattern),l=>l.charCodeAt(0)))
 const view=new DataView(buf.buffer,buf.byteOffset,buf.byteLength)
 if(view.byteLength!==points*18+quads*8||p.count!==gloveStart+2*points)throw Error('Glove layout changed')
 const idx=[],old=g.index.array
 for(let k=0;k<old.length;k+=3)if(old[k]<gloveStart)idx.push(old[k],old[k+1],old[k+2])
 for(const side of [0,1]){
   const first=gloveStart+points*side,dir=side?-1:1
   const hand=side?16:8,rest=rig.skeleton.boneInverses[hand].clone().invert()
   for(let j=0;j<points;j++){
      const id=first+j,off=18*j
      v.set(dir*view.getInt16(off,true),view.getInt16(off+2,true),view.getInt16(off+4,true)).multiplyScalar(.00001).applyMatrix4(rest)
      p.setXYZ(id,v.x,v.y,v.z)
      v.set(dir*view.getInt8(off+6),view.getInt8(off+7),view.getInt8(off+8)).transformDirection(rest)
      n.setXYZ(id,v.x,v.y,v.z)
      const a=buf[off+9]/155
      c.setXYZ(id,.075*a,.071*a,.151*a)
      f.setXYZW(id,.78,.138,.060,.013)
      d.setX(id,0)
      for(let i=0;i<4;i++){
         const joint=buf[off+10+i]
         b.setComponent(id,i,joint===8?hand:joint>0?joint+20*side:0)
         w.array[id*4+i]=buf[off+14+i]
      }
   }
   for(let j=0;j<quads;j++){
      const off=points*18+8*j
      const a=first+view.getUint16(off,true),b=first+view.getUint16(off+2,true)
      const c=first+view.getUint16(off+4,true),d=first+view.getUint16(off+6,true)
      if(side)idx.push(a,d,c,a,c,b)
      else idx.push(a,b,c,a,c,d)
   }
 }
 g.setIndex(idx)
}
