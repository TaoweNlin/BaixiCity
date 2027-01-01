import * as T from 'three'

// A planted box reads as three overlapping crowns even when it only
// occupies a few pixels. Different heights, bent stems and the baked
// shade inside each crown are shared by every apartment on the block.
export function balconyHedge(){
 const points=[],rgb=[],normals=[],idx=[]
 function crown(x,z,rx,rz,height,lean,tint,turn){
   const first=points.length/3
   const add=(px,py,pz,nx,ny,nz,lit)=>{
      points.push(px,py-.5,pz)
      const r=1/Math.hypot(nx,ny,nz)
      normals.push(nx*r,ny*r,nz*r)
      const k=lit*tint
      rgb.push(k*(.765+.316*py),k,k*(1.15-.382*py))
   }
   for(let j=0;j<2;j++)for(let a=0;a<6;a++){
      const phase=turn+(a+j*.35)*Math.PI/3
      const c=Math.cos(phase),s=Math.sin(phase),fold=Math.sin(6.79*phase+3.42*j)
      const size=(j?.843:.97)+.109*fold
      const y=height*(j?.668+.139*fold:.216+.097*fold)
      add(x+rx*c*size+lean*y,y,z+rz*s*size,c,j?.512:-.298,s,(j?.909:.393)+.122*fold)
   }
   add(x+lean*height,height,z+.08*rz,lean*.297,1,.048,1.38)
   add(x,0,z,0,-1,0,.276)
   for(let i=0;i<6;i++){
      const a=first+i,b=first+(i+1)%6
      idx.push(a,a+6,b,b,a+6,b+6,a+6,first+12,b+6,b,first+13,a)
   }
 }
 crown(-.328,.015,.161,.372,.756,-.016,.916,.437)
 crown(.271,-.041,.197,.397,.644,.042,1.243,-.192)
 crown(-.019,.007,.214,.449,.974,.069,1.051,.913)
 const g=new T.BufferGeometry()
 const count=points.length/3,uv=new Float32Array(count*2)
 for(let k=0;k<count;k++)uv[k*2+1]=-1.072
 g.setIndex(idx)
 for(const [name,data,n] of [['position',points,3],['normal',normals,3],['color',rgb,3],['uv',uv,2]]){
    g.setAttribute(name,new T.Float32BufferAttribute(data,n))
 }
 g.computeBoundingSphere()
 return g
}
