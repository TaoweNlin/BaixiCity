import {Box3,Matrix4,Ray,Vector3} from 'three'

// Every hard component is a single rigid skin island. Keep the same
// triangle stream as the renderer. The small boxes cover sequential
// groups of bevels and fittings and are compiled once per shared outfit.
const local=new Ray(),inverse=new Matrix4(),hit=new Vector3()
const a=new Vector3(),b=new Vector3(),c=new Vector3(),normal=new Vector3()
export function compileModules(geometry){
 const surfaces=new Map()
 const {position,skinIndex}=geometry.attributes,ix=geometry.index.array
 for(let i=0;i<ix.length;i+=3){
   const mount=skinIndex.getX(ix[i])
   if(mount!==21&&mount!==22&&mount!==25&&mount!==26)continue
   let s=surfaces.get(mount)
   if(!s){
     s={position,ix,bounds:new Box3(),boxes:[],ranges:[]}
     surfaces.set(mount,s)
   }
   let leaf=s.boxes.at(-1)
   if(!leaf||leaf.end!==i||leaf.end-leaf.start>=144){
     leaf={start:i,end:i,bounds:new Box3()};s.boxes.push(leaf)
   }
   for(let j=0;j<3;j++)leaf.bounds.expandByPoint(a.fromBufferAttribute(position,ix[i+j]))
   leaf.end+=3
 }
 for(const s of surfaces.values())for(const box of s.boxes)s.bounds.union(box.bounds)
 // Consecutive vertices, not triangle references. This is also the
 // support map for rolling armour and dropped magazines.
 if(surfaces.size)for(let i=0;i<skinIndex.count;i++){
   const s=surfaces.get(skinIndex.getX(i))
   if(!s)continue
   if(s.ranges.at(-1)===3*i)s.ranges[s.ranges.length-1]+=3
   else s.ranges.push(3*i,3*i+3)
 }
 return surfaces
}

export function lowPoint(s,x,y,z,out=null){
 const a=s.position.array,b=s.ranges
 let low=Infinity,at=0
 for(let j=0;j<b.length;j+=2){
   for(let i=b[j];i<b[j+1];i+=3){
     const q=x*a[i]+y*a[i+1]+z*a[i+2]
     if(q<low){low=q;at=i}
   }
 }
 if(out)out.set(a[at],a[at+1],a[at+2])
 return low
}

export function bottomY(s,matrix){
 const b=matrix.elements
 return b[13]+lowPoint(s,b[1],b[5],b[9])
}

export function intersectSurface(hull,origin,d,limit){
 const {surface:s,matrix}=hull
 local.origin.copy(origin);local.direction.copy(d)
 local.applyMatrix4(inverse.copy(matrix).invert())
 if(!local.intersectsBox(s.bounds))return Infinity
 const k=matrix.getMaxScaleOnAxis()
 let nearest=limit/k
 let found=false
 for(const leaf of s.boxes){
   if(!local.intersectsBox(leaf.bounds))continue
   for(let i=leaf.start;i<leaf.end;i+=3){
     a.fromBufferAttribute(s.position,s.ix[i])
     b.fromBufferAttribute(s.position,s.ix[i+1])
     c.fromBufferAttribute(s.position,s.ix[i+2])
     if(!local.intersectTriangle(a,b,c,false,hit))continue
     const depth=hit.sub(local.origin).dot(local.direction)
     if(depth>=nearest)continue
     nearest=depth;found=true
     normal.crossVectors(b.sub(a),c.sub(a))
   }
 }
 if(!found)return Infinity
 hull.normal.copy(normal).transformDirection(matrix)
 if(hull.normal.dot(d)>0)hull.normal.negate()
 return nearest*k
}
