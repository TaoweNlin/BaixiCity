import * as T from 'three'
import {NativeSurface} from '../library/native-surface.js'

// A stream of closed, tapered four-sided solids. Orientation is defined by
// the path and its normal only. No corner construction depends on the eye.
const indexPattern=[0,1,2,0,2,3,6,5,4,7,6,4,4,1,0,4,5,1,5,2,1,5,6,2,6,3,2,6,7,3,7,0,3,7,4,0]
const V=()=>new T.Vector3()
const sun=/* wgsl */`
@fragment fn fragment(i:Hit)->@location(0) vec4f{
 let flux=i.vertexColor.rgb*i.uv.y;
 let c=flux*max(.0,i.vertexColor.a);
 return vec4f(c,1.);
}`
const shade=/* wgsl */`
@fragment fn fragment(i:Hit)->@location(0) vec4f{
 let n0=cross(dpdy(i.world),dpdx(i.world));
 let n=n0*inverseSqrt(max(1.e-17,dot(n0,n0)));
 let shade=.32+.51*max(.0,abs(dot(n,frame.sun.xyz)));
 let ambient=frame.sky.rgb*.28+vec3f(.31,.33,.38);
 let key=frame.key.rgb*shade*.36;
 let c=i.vertexColor.rgb*(ambient+key+vec3f(i.uv.y));
 return vec4f(c,clamp(i.vertexColor.a,0.,1.));
}`
export function volumeBatch(group,luminous,count){
 const geometry=new T.BufferGeometry()
 const positions=new Float32Array(count*24),colours=new Float32Array(count*32),uv=new Float32Array(count*16)
 const attributes=[new T.BufferAttribute(positions,3),new T.BufferAttribute(colours,4),new T.BufferAttribute(uv,2)]
 for(const [i,key] of ['position','color','uv'].entries()){
   attributes[i].setUsage(T.DynamicDrawUsage)
   geometry.setAttribute(key,attributes[i])
 }
 const indices=new Uint16Array(count*36)
 for(let j=0;j<count;j++)for(let i=0;i<36;i++)indices[j*36+i]=8*j+indexPattern[i]
 geometry.setIndex(new T.BufferAttribute(indices,1))
 geometry.boundingSphere=new T.Sphere(V(),148)
 const mat=new NativeSurface({vertexColors:true,side:T.DoubleSide,blending:luminous?T.AdditiveBlending:T.NormalBlending,
    transparent:true,depthWrite:false,depthTest:true,toneMapped:false})
 mat.forceSinglePass=true;mat.userData.zxLayer=luminous?2:1
 mat.userData.zxProgram={id:luminous?'tps.incandescent':'tps.flakes',transparent:true,customVertex:'meshVertex',wgsl:luminous?sun:shade}
 const mesh=new T.Mesh(geometry,mat)
 mesh.frustumCulled=false;mesh.visible=false;mesh.userData.skipTide=true
 mesh.name=geometry.name=mat.name=luminous?'射击 · 空间流火':'射击 · 飞屑'
 mesh.renderOrder=luminous?36:30
 group.add(mesh)
 const up=new T.Vector3(0,1,0),right=new T.Vector3(1,0,0)
 const direction=V(),tangent=V(),normal=V(),axis=V(),cross=V()
 let used=0,last=0,beyond=0,max=0
 function begin(){used=beyond=0}
 function cap(p,j,r,r2,c,k,alpha,t){
   let offset=j*3,color=j*4,u=j*2
   for(let i=0;i<4;i++){
     const vector=i%2?cross:axis
     const d=(i>=2?-1:1)*(i%2?r2:r)
     positions[offset++]=p.x+d*vector.x
     positions[offset++]=p.y+d*vector.y
     positions[offset++]=p.z+d*vector.z
     colours[color++]=c.r;colours[color++]=c.g;colours[color++]=c.b;colours[color++]=alpha
     uv[u++]=t;uv[u++]=k
   }
 }
 function prism(a,b,width,tip,color,energy=1,fade=1,flat=1,twist=0,guide=null,opacity=1){
   if(opacity<=.0007||width+tip<.00016||energy<0)return
   if(used>=count){beyond++;return}
   direction.subVectors(b,a)
   if(direction.lengthSq()<1e-10)return
   direction.normalize()
   tangent.crossVectors(direction,guide&&Math.abs(direction.dot(guide))<.992?guide:Math.abs(direction.y)<.98?up:right).normalize()
   normal.crossVectors(direction,tangent)
   const cs=Math.cos(twist),sn=Math.sin(twist)
   axis.copy(tangent).multiplyScalar(cs).addScaledVector(normal,sn)
   cross.copy(normal).multiplyScalar(cs).addScaledVector(tangent,-sn)
   const k=8*used++
   cap(a,k,width,width*flat,color,energy,opacity,0)
   cap(b,k+4,tip,tip*flat,color,energy*fade,opacity,1)
 }
 function end(origin){
   if(used<last)positions.fill(0,24*used,24*last)
   last=used;mesh.visible=used>0
   max=Math.max(max,used)
   if(used){
    geometry.boundingSphere.center.copy(origin)
    for(const a of attributes)a.needsUpdate=true
   }
 }
 return {prism,begin,end,mesh,get used(){return used},get maximum(){return max},get dropped(){return beyond}}
}

export function impulseLights(city){
 const pool=Array.from({length:9},()=>({x:0,y:0,z:0,r:0,g:0,b:0,reach:0,power:0}))
 const bank={pool,count:0}
 if(city)city.tpsEmitters=bank
 function emit(origin,hue,power,reach){
   if(power<.009||bank.count===pool.length)return
   const p=pool[bank.count++]
   p.x=origin.x;p.y=origin.y;p.z=origin.z
   p.r=hue.r;p.g=hue.g;p.b=hue.b;p.reach=reach;p.power=power
 }
 return {emit,reset(){bank.count=0},bank}
}

