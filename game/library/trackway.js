import {borderRoad} from '../estuary/periphery.js'
import {hosted} from '../estuary/plan.js'
import * as T from 'three'
import {soilSurface} from '../actors/research/ecology/materials.js'
import {noise} from '../actors/research/ecology/site.js'
import {grade} from '../world/datum.js'
import {trailBed} from '../world/trails.js'
import {smoothstep} from '@arcforge2/core'
// Sweep a softly crowned section along a real alignment. The two packed
// wheel paths stay level across curves and retain their metric tread spacing.
export function trackway(line,seed){
 const colors=[],positions=[],uvs=[],faces=[]
 const c=new T.Color(),coarse=new T.Color(0xad895d),bright=new T.Color(0xc7ad7b)
 const gravel=line.type==='gravel'||line.type==='slate'
 if(gravel){coarse.set(0x948375);bright.set(0xb4aca3)}
 const rut=new T.Color(gravel?0x857669:0x8c7351),moss=new T.Color(0x848840)
 const width=line.w*.5,profile=[-1.13,-1,-.779,-.628,-.528,-.372,-.27,0,.27,.372,.528,.628,.779,1,1.13]
 const rows=profile.length,N=Math.max(6,Math.ceil(line.length/.733))
 for(let j=0;j<=N;j++){
   const s=j*line.length/N
   for(let k=0;k<rows;k++){
     const t=profile[k],edge=Math.abs(t)
     const f=noise(s*.93+t,s*.19,seed)
     const grain=noise(s*1.57,t*7.26,seed+31)
     const drift=(f-.5)*.496*smoothstep(.39,1,edge)
     const q=line.at(s,t*(width+drift))
     const g=noise(q.x*.327,q.z*.483,seed+342)
     const bank=smoothstep(.915,1.113,edge)
     const track=(1-smoothstep(.014,.201,Math.abs(edge-.567)))*(.683+.254*grain)
     const hue=smoothstep(.237,.762,f*.271+g*.39+grain*.339)
     const lip=borderRoad(q.x,q.z,.35)||hosted(q.x,q.z,-.014)
     const y=grade(q.x,q.z)+(lip?-.144:trailBed(line,s,q.n)-bank*.089-.007*track+.003*g)
     c.copy(coarse).lerp(bright,hue).lerp(rut,track*.841)
     c.lerp(moss,.71*bank+(1-smoothstep(.141,.451,edge))*(gravel?.053:.361)*f)
     positions.push(q.x,y,q.z)
     colors.push(c.r,c.g,c.b);uvs.push(s*.392,t*.419*width)
     const a=positions.length/3-1
     if(j&&k)faces.push(a-rows-1,a-rows,a-1,a-1,a-rows,a)
   }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2))
 geo.setIndex(faces);geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere()
 const root=new T.Mesh(geo,soilSurface())
 root.receiveShadow=true;root.name=line.name
 const {center,radius}=geo.boundingSphere
 return {root,x:center.x,y:center.y,z:center.z,radius,dispose(){root.removeFromParent();geo.dispose()}}
}
