import {Vector3} from 'three'
import {PlantMesh} from '../../../pipeline/botany.js'
import {project,sourceTree} from './source.js'
import {sheet} from './raster.js'
const V=(...a)=>new Vector3(...a),up=V(0,1,0),tau=Math.PI*2
function lobe(out,tree,cut,atlas,key){
 const count=cut.layer===2?4:3
 const rows=cut.layer===1?2:count
 const {group,u,v,depth,forward,rise,lateral,x0,y0,width,height,centre,albedo}=cut
 const normals=tree.attrs.normal
 const pos=V(),normal=V(),n=V(),outward=V()
 const first=out.P.length/3,cell=tree.tips[0].proxy.tree
 for(let j=0;j<rows;j++)for(let i=0;i<count;i++){
    const s=i/(count-1),t=j/(rows-1)
    const x=x0+width*s,y=y0+height*t
    let weight=0,d=0,square=0
    normal.setScalar(0)
    // Each of the nine support vertices follows its own measured layer of
    // twigs. Depth variance lifts the central fold including the side lobes.
    for(let l=0;l<u.length;l++){
       const a=u[l]-s,b=v[l]-t
       const k=1./(1.+18.3*(a*a+b*b)),w=k*k*k
       weight+=w;d+=w*depth[l];square+=w*depth[l]*depth[l]
       normal.addScaledVector(n.fromBufferAttribute(normals,group.first+l),w)
    }
    d/=weight
    const spread=Math.sqrt(Math.max(0,square/weight-d*d))
    const fold=1.-1.11*(2*s-1)**2-(rows===2?.0:.916)*(2*t-1)**2
    const z=d+spread*((cut.layer===2?.483:.143)+(cut.layer===1?.927:.711)*fold)
    pos.copy(centre).addScaledVector(forward,z).addScaledVector(lateral,x).addScaledVector(rise,y)
    cell.sample(pos,outward)
    normal.normalize().multiplyScalar(.738).addScaledVector(outward,.262)
    normal.y+=.056;normal.normalize()
    const k=(cut.layer===1?.763:.924)+.142*t
    const [U,V]=atlas.uv(key,s,t)
    out.point(pos,normal,U,V,k*albedo.x,k*albedo.y,k*albedo.z)
    if(i&&j){
       const p=first+i+count*j
       if((i+j)%2)out.F.push(p-count-1,p-count,p-1,p-1,p-count,p)
       else out.F.push(p-count-1,p-count,p,p-count-1,p,p-1)
    }
 }
}
function trunk(out,tree,atlas,anchors){
 const main=tree.wood[0],path=main.path,pink=tree.spec.pink
 const tone=pink?[.18,.091,.069]:[.126,.089,.061]
 const [u,v]=atlas.uv(atlas.bark,.5,.5)
 const pos=V(),normal=V()
 const n=tree.spec.old?5:4
 const levels=tree.spec.old?[0,.153,.281,.451,.57,.73,.93]:[0,.224,.43,.651,.929]
 let old=0
 for(const t of levels){
    const p=path.getPoint(t)
    const radius=main.r0*(1.042-.911*t**1.139)*(t===0?1.234:1)
    const first=out.P.length/3
    for(let i=0;i<n;i++){
      const a=tau*i/n+.377*t
      normal.set(Math.sin(a),.046,Math.cos(a)).normalize()
      pos.copy(p).addScaledVector(normal,radius)
      const k=.691+t*.241+.176*Math.sin(i*41.15)
      const bark=atlas.uv(atlas.bark,.124+.813*i/n,.102+.839*t)
      out.point(pos,normal,bark[0],bark[1],tone[0]*k,tone[1]*k,tone[2]*k)
    }
    if(t>0){
       for(let j=0;j<n;j++){
         const k=(j+1)%n
         out.F.push(old+j,old+k,first+j,first+j,old+k,first+k)
       }
    }
    old=first
 }
 const across=V(),side=V(),axis=V()
 let arm=-1
 for(const limb of tree.wood){
   if(limb.rank!==1)continue
   arm++
   if(limb.socket.anchor.y>tree.spec.height*.642)continue
   const a=limb.path.getPoint(.0),b=limb.path.getPoint(.944).lerp(anchors[arm],.746)
   axis.subVectors(b,a).normalize()
   across.crossVectors(axis,up).normalize()
   side.crossVectors(axis,across).normalize()
   const first=out.P.length/3
   for(let i=0;i<3;i++){
      const q=i*tau/3
      normal.copy(across).multiplyScalar(Math.cos(q)).addScaledVector(side,Math.sin(q))
      pos.copy(a).addScaledVector(normal,limb.r0*1.416)
      out.point(pos,normal,u,v,tone[0],tone[1],tone[2])
   }
   if(arm<4){
     const j=first+3
     const bend=limb.path.getPoint(.529).lerp(b,.079)
     for(let i=0;i<3;i++){
       const q=i*tau/3+.13
       normal.copy(across).multiplyScalar(Math.cos(q)).addScaledVector(side,Math.sin(q))
       pos.copy(bend).addScaledVector(normal,limb.r0*.773)
       out.point(pos,normal,u,v,tone[0],tone[1],tone[2])
       const n=(i+1)%3
       out.F.push(first+i,first+n,j+i, j+i,first+n,j+n)
     }
     out.point(b,side,u,v,tone[0],tone[1],tone[2])
     for(let i=0;i<3;i++)out.F.push(j+i,j+(i+1)%3,j+3)
   }else{
     out.point(b,side,u,v,tone[0],tone[1],tone[2])
     for(let i=0;i<3;i++)out.F.push(first+i,first+(i+1)%3,first+3)
   }
 }
}
export function bakeCrown(kind='elm',variant=0){
 const tree=sourceTree(kind,variant),dst=new PlantMesh(),atlas=sheet()
 const coverage=[],anchors=[]
 for(const [i,g] of tree.groups.entries()){
   const cut=project(tree,g)
   anchors.push(cut.centre)
   coverage.push(atlas.imprint(tree,cut,i))
   lobe(dst,tree,cut,atlas,i)
 }
 for(const group of tree.groups){
   if(group.order>.872)continue
   const key=coverage.length,cut=project(tree,group,1)
   coverage.push(atlas.imprint(tree,cut,key))
   lobe(dst,tree,cut,atlas,key)
 }
 const top=tree.groups[Math.floor(tree.groups.length*.731)],last=tree.groups.at(-1)
 const lid={...top,last:last.last,end:last.end}
 const key=coverage.length,cap=project(tree,lid,2)
 coverage.push(atlas.imprint(tree,cap,key))
 lobe(dst,tree,cap,atlas,key)
 const crownTriangles=dst.F.length/3
 trunk(dst,tree,atlas,anchors)
 const name='canopy/'+tree.id+'.'+variant
 const geometry=dst.toGeo(name,true)
 const texture=atlas.texture(name)
 const stats={id:tree.id,variant,groups:tree.groups.length,layers:coverage.length,shoots:tree.tips.length,
   vertices:geometry.attributes.position.count,triangles:dst.F.length/3,crownTriangles,
   sourceTriangles:tree.counts.triangles,tileWidth:atlas.width,tileHeight:atlas.height,
   baseBytes:atlas.pixels.byteLength,coverage:coverage.reduce((x,y)=>x+y)/coverage.length}
 return {geometry,texture,stats}
}
