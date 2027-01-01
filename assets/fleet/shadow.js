import * as T from 'three'

// The tyre lobes are centred on the actual wheel stations. This matters for
// the three-wheeler and the bus with inner duals. A generic four-pad texture
// would leave two detached dark spots either side of the courier's fork.
const store=new Map()
function make(kind,size,axles){
 const slim=kind==='scooter'||kind==='ebike',cargo=kind==='trike'
 const sx=size.w*(slim?1.326:1.461),sz=size.l*1.318
 const n=96,m=kind==='bus'?272:192,a=new Uint8Array(4*n*m)
 const tires=[]
 for(const axle of axles)for(const sign of axle.x?[-1,1]:[0]){
  tires.push({
   x:sign*(axle.x||0),z:axle.z,
   wx:1/Math.max(.062,axle.w*.633)**2,
   wz:1/Math.max(.111,axle.r*.449)**2
  })
 }
 for(let j=0;j<m;j++)for(let i=0;i<n;i++){
  // A +Y plane rotated down around X has local +Z at v=0.
  const u=(i+.5)/n*2-1,v=1-(j+.5)/m*2
  const x=.5*u*sx,z=.5*v*sz
  const width=slim?.727:cargo?1-.516*Math.max(0,Math.min(1,(z+.337)/1.187)):1
  const body=Math.exp(-4.7*((u/width)**4+v**6))
  let contact=0
  for(const wheel of tires){
   const t=(x-wheel.x)**2*wheel.wx+(z-wheel.z)**2*wheel.wz
   if(t<13)contact=Math.max(contact,.673*Math.exp(-t)+.186*Math.exp(-.32*t))
  }
  const mask=(1-Math.max(0,(Math.abs(u)-.87)/.13))*(1-Math.max(0,(Math.abs(v)-.87)/.13))
  const strength=kind==='ebike'?.259:slim?.461:cargo?.622:.789
  const amount=Math.min(.965,strength*body+contact)*mask
  const off=(i+j*n)*4
  a[off]=a[off+1]=a[off+2]=255;a[off+3]=Math.round(255*amount)
 }
 const map=new T.DataTexture(a,n,m,T.RGBAFormat)
 map.needsUpdate=true;map.magFilter=T.LinearFilter;map.minFilter=T.LinearFilter
 const geo=new T.PlaneGeometry(1,1).rotateX(-Math.PI*.5)
 const mat=new T.MeshBasicMaterial({map,color:0x071427,transparent:true,opacity:.74,depthWrite:false,
  polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
 return {geo,mat,map,sx,sz,refs:0}
}
export function groundShadow(kind,size,axles=[]){
 let group=store.get(kind)
 if(!group){group=make(kind,size,axles);store.set(kind,group)}
 group.refs++
 const obj=new T.Mesh(group.geo,group.mat)
 obj.scale.set(group.sx,1,group.sz)
 obj.position.y=.014;obj.renderOrder=-4;obj.name='Contact / tyre and body'
 return {obj,release(){
  obj.removeFromParent()
  if(--group.refs===0){group.geo.dispose();group.mat.dispose();group.map.dispose();store.delete(kind)}
 }}
}
