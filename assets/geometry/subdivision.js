// Shared by the player car, traffic and street props. The SIMD operation
// runs only at mesh construction, never on the render loop. The native
// stream packer and this builder use the same scratch slab synchronously.
let kernel
export const subdivisionStats={cages:0,vertices:0,controls:0,secondPass:0,street:0,vehicle:0}
export function installSubdivision(exports){
 if(typeof exports.subd!=='function')throw Error('No subdivision kernel')
 kernel=exports
}
export const hasSubdivision=()=>!!kernel
function weight(value){
 if(!Number.isFinite(value)||value<0||value>1)throw RangeError('Crease outside [0,1]')
 return value
}
export function subdivide(rows,{columns=[],bands=[],loop=false,levels=2,kind='vehicle'}={}){
 const w=rows[0]?.length||0,h=rows.length
 if(!kernel)return null
 if(!Number.isInteger(levels)||levels<1||levels>3||w<3||h<3||w*h>16384||rows.some(r=>r.length!==w))throw RangeError('Invalid cage')
 const stride=1<<levels,W=(w-1+Number(loop))*stride+1-Number(loop),H=(h-1)*stride+1
 const base=kernel.base(),size=W*H*16,meta=base+16*w*h
 const A=meta+((4*(w+h)+15)&~15),B=A+size
 const bytes=B+size-kernel.memory.buffer.byteLength
 if(bytes>0)kernel.memory.grow(Math.ceil(bytes/65536))
 const dst=new Float32Array(kernel.memory.buffer)
 let p=base/4
 for(const row of rows)for(const v of row){
   if(!Number.isFinite(v[0]+v[1]+v[2]))throw TypeError('Invalid control point')
   dst[p++]=v[0];dst[p++]=v[1];dst[p++]=v[2];dst[p++]=1.
 }
 for(let i=0;i<w;i++)dst[p++]=weight(columns[i]??0)
 for(let i=0;i<h;i++)dst[p++]=weight(bands[i]??0)
 const result=kernel.subd(base,A,B,meta,meta+4*w,w,h,levels,+loop)
 if(result!==A&&result!==B)throw Error('Subdivision failed')
 const grid=[]
 p=result/4
 for(let j=0;j<H;j++){
   const row=[]
   for(let i=0;i<W;i++,p+=4)row.push([dst[p],dst[p+1],dst[p+2]])
   if(loop)row.push(row[0])
   grid.push(row)
 }
 const t=subdivisionStats
 t.cages++;t.controls+=w*h;t.vertices+=W*H
 if(levels===2)t.secondPass++
 if(kind==='street')t.street++;else t.vehicle++
 return grid
}
// Rounded longitudinal cross sections, a closed control ring around Y.
export function caseRings(w,d,h,round=.15){
 const x=w*.5,z=d*.5,r=Math.min(x*.92,z*.92,round),s=Math.min(h*.34,r*.76)
 const contour=(y,k)=>{
   const X=x-r*(1-k),Z=z-r*(1-k)
   return [[-x+r,y,Z],[x-r,y,Z],[X,y,z-r],[X,y,-z+r],[x-r,y,-Z],[-x+r,y,-Z],[-X,y,-z+r],[-X,y,z-r]]
 }
 const rows=[contour(0,.88),contour(s,1),contour(h-s,1),contour(h,.878)]
 const net=subdivide(rows,{loop:true,levels:2,columns:[.21,.21,.21,.21,.21,.21,.21,.21],bands:[1,.659,.443,1],kind:'street'})
 return net??rows.map(r=>[...r,r[0]])
}
