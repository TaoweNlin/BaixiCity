import {Vector3,Quaternion} from 'three'
import {plotAt} from '../world/datum.js'
import {rim} from '../world/edge-grade.js'

// Keep only X and Z knots and an elevation per vertex, never a second copy
// of the terrain mesh. Near a page seam the knots are non-uniform.
export function plantSurface(town,geometry){
 const P=geometry.attributes.position.array
 let cols=1
 while(cols*3<P.length&&P[cols*3+2]===P[2])cols++
 const rows=P.length/(cols*3)
 if(!Number.isInteger(rows)||cols<2||rows<2)throw new Error('植被采样网格不是规则行列')
 const X=new Float32Array(cols),Z=new Float32Array(rows),Y=new Float32Array(rows*cols)
 for(let i=0;i<cols;i++)X[i]=P[i*3]
 for(let j=0;j<rows;j++)Z[j]=P[j*cols*3+2]
 for(let k=0;k<Y.length;k++)Y[k]=P[3*k+1]
 ;(town.sward??=[]).push({X,Y,Z,cols,rows,left:X[0],right:X[cols-1],north:Z[0],south:Z[rows-1]})
}
function bin(A,v){
 let a=0,b=A.length-1
 while(b>a+1){const m=(a+b)>>>1;if(v<A[m])b=m;else a=m}
 return a
}
export function plantHeight(pages,region){
 let last=pages[0]
 return function sample(x,z,N){
   if(x<rim.left||x>rim.right||z<rim.north)return region(x,z,N)
   let p=last
   if(!p||x<p.left||x>p.right||z<p.north||z>p.south){
     p=undefined
     for(const q of pages)if(x>=q.left&&x<=q.right&&z>=q.north&&z<=q.south){p=last=q;break}
   }
   if(!p)return NaN
   const {X,Y,Z,cols}=p
   const u=bin(X,x),v=bin(Z,z),i=v*cols+u
   const w=X[u+1]-X[u],d=Z[v+1]-Z[v]
   const sx=x-X[u],sz=z-Z[v],across=sx*d>=sz*w
   // The two triangles in makeField use the NW-to-SE diagonal.
   const a=across?i:i+cols,b=across?i+1:i
   const dx=(Y[a+1]-Y[a])/w,dz=(Y[b+cols]-Y[b])/d
   if(N){N.dx=dx;N.dz=dz;N.steep=dx*dx+dz*dz;N.rock=0}
   return Y[i]+dx*sx+dz*sz
 }
}
const normal={},turn=new Quaternion(),up=new Vector3(),direction=new Vector3(),column=new Vector3()
// Run once when a packet enters the cache. Crops keep their own raised rows.
// All three growth levels, velocity and shadow passes then use one transform.
export function seatPacket(tile,sample){
 if(!sample)return 0
 let count=0
 for(const {name,data:a} of tile.groups){
    const bush=name.startsWith('bed/')
    for(let k=0;k<a.length;k+=15){
       const x=a[k+9],z=a[k+11]
       if(plotAt(x,z,.096))continue
       const h=sample(x,z,normal)
       if(!Number.isFinite(h)||normal.steep>3.)continue
       up.fromArray(a,k+3)
       const scale=up.length()
       if(scale<1e-7)continue
       a[k+10]=h-(bush?.045*scale:.012)
       direction.set(-normal.dx,1,-normal.dz).normalize()
       up.multiplyScalar(1/scale)
       if(up.dot(direction)<.999976){
         turn.setFromUnitVectors(up,direction)
         for(let m=k;m<k+9;m+=3)column.fromArray(a,m).applyQuaternion(turn).toArray(a,m)
       }
       count++
    }
 }
 return count
}
