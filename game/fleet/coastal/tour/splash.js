import * as T from 'three'
import {NativeSurface} from '../../../library/native-surface.js'
import {breadth} from './hull.js'
import {both,mix,pi,tau} from './kit.js'

// Thin curled sheets meet the actual flared hull at the waterline.
// Phase is integrated through changes of speed, so throttle changes do not
// drag a procedural foam pattern through the wake.
function sheetGeometry(){
 const position=[],uv=[],finish=[],index=[]
 const sheet=(id,side,rows,columns,point)=>{
  const start=position.length/3
  for(let i=0;i<=rows;i++)for(let j=0;j<=columns;j++){
   const u=i/rows,v=j/columns
   position.push(...point(u,v));uv.push(u,v);finish.push(id,side)
   if(i&&j){
    const a=start+i*(columns+1)+j
    index.push(a-columns-2,a-1,a,a-columns-2,a,a-columns-1)
   }
  }
 }
 for(const s of both){
  // Bow pile-up and the receding white lip. Inner edge follows the
  // waterline section; no straight ribbon pointed at the ship's origin.
  sheet(0,s,56,8,(u,v)=>{
   const z=mix(13.651,1.131,u)-.361*v
   const rise=Math.exp(-(((u-.189)/.211)**2))
   const width=.166+u*1.769+.674*rise
   const x=breadth(z)-.247+width*v
   const swell=.421*rise+.073*(1-u)
   const bank=Math.sin(pi*v)**.812*(1.177-.561*v)
   return [s*x,.073+swell*bank*(.857+.151*Math.sin(3.52*z+s)+.096*Math.sin(9.23*z+4*v+s)),z]
  })
  // A second ragged lip peels away from the crest. The fragment mask
  // dissolves the upper edge into streaks rather than a solid white wall.
  sheet(4,s,74,5,(u,v)=>{
   const z=mix(13.388,5.808,u)-.317*v
   const rise=Math.exp(-(((u-.273)/.309)**2))
   const width=.197+.273*u+.359*rise
   const x=breadth(z)-.135+width*(.538+v*.71)
   const splinter=.717+.171*Math.sin(12.33*z+s)+.168*Math.cos(7.23*z+4*s)
   const y=.125+(.091+.637*v*splinter)*rise
   return [s*x,y,z]
  })
  sheet(1,s,48,4,(u,v)=>{
   const z=mix(10.127,-15.822,u)
   const x=3.319+u*2.638+v*(.517+1.474*u)
   return [s*x,.079+.053*Math.sin(pi*v)*Math.sin(pi*u),z]
  })
  // Thick turbulent shoulder feeding the transom wake.
  sheet(2,s,26,5,(u,v)=>{
   const z=mix(-12.988,-21.792,u)
   const x=1.673+.95*u+(v-.432)*(3.859+u*2.261)
   return [s*x,.079+.189*Math.sin(v*pi)*Math.exp(-u*6.5),z]
  })
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(position,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setAttribute('finish',new T.Float32BufferAttribute(finish,2))
 g.setIndex(index);g.computeVertexNormals();g.computeBoundingSphere()
 return g
}
function beadGeometry(){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute([0,1,0,0,-1,0,1,0,0,0,0,1,-1,0,0,0,0,-1],3))
 g.setAttribute('uv',new T.Float32BufferAttribute([.5,1,.5,0,1,.5,.45,.5,0,.5,.53,.5],2))
 g.setAttribute('finish',new T.Float32BufferAttribute([3,1,3,1,3,1,3,1,3,1,3,1],2))
 g.setIndex([0,3,2,0,4,3,0,5,4,0,2,5,1,2,3,1,3,4,1,4,5,1,5,2])
 g.computeVertexNormals();g.computeBoundingSphere()
 return g
}

export const sprayProgram=/* wgsl */`
fn foamRipple(p:vec2f)->f32{
 let a=floor(p);let b=fract(p);let c=b*b*(3.-2.*b);
 return mix(mix(hashScalar(a),hashScalar(a+vec2f(1.,0.)),c.x),
   mix(hashScalar(a+vec2f(0.,1.)),hashScalar(a+vec2f(1.)),c.x),c.y);
}
fn architecture(i:SurfaceIn)->Surface{
 var s=newSurface(i);
 let intensity=mat.extra[0].y;
 let time=mat.extra[0].z;
 let id=i.finish.x;
 let u=i.uv.x;let v=i.uv.y;
 let side=i.finish.y;
 let pos=vec2f(side*i.local.x*1.917,i.local.z+3.114*time);
 let slope=foamRipple(pos*vec2f(1.106,.983)+.881*side);
 let crest=foamRipple(pos*vec2f(3.116,2.167)+.911*slope);
 let fine=foamRipple(pos*vec2f(7.366,5.68)+.446*crest);
 let foam=smoothstep(.326,.718,.466*slope+.314*crest+.223*fine);
 let bubbles=foamRipple(pos*vec2f(15.9,9.734)+crest);
 let froth=.711*foam+.289*bubbles;
 var white=smoothstep(.164,.773,froth);
 var density=.0;
 if(id<.5){
  let edge=v+.32*(slope-.52)+.21*(crest-.5);
  let lip=exp(-27.*(edge-.316)*(edge-.316));
  let span=smoothstep(.012,.094,u)*(1.-smoothstep(.471,.997,u));
  density=(.132+.736*white+.564*lip)*span*(1.-smoothstep(.596,.968,edge));
  white=clamp(white+.369*lip,0.,1.);
 }else if(id<1.5){
  let strip=v+.163*(crest-.5)+.34*(slope-.5);
  density=(.019+.486*white)*smoothstep(.0,.083,u)*(1.-smoothstep(.498,1.,u))
   *smoothstep(.013,.39,strip)*(1.-smoothstep(.671,.981,strip));
 }else if(id<2.5){
  let edge=abs(v-.433+.153*(crest-.5));
  density=(.21+.694*white)*(1.-smoothstep(.071,.948,u))*(1.-smoothstep(.233,.487,edge))*smoothstep(.011,.065,u);
 }else if(id>3.5){
  let flicker=foamRipple(pos*vec2f(5.318,6.478)-vec2f(v*1.47,time*1.727));
  let span=smoothstep(.011,.139,u)*(1.-smoothstep(.478,.961,u));
  let level=.361+.837*froth+.216*(flicker-.7);
  density=.721*span*smoothstep(.03,.29,v)*(1.-smoothstep(level-.398,level,v));
  white=clamp(.621+flicker*.482,.0,1.);
 }else{
  white=.943;density=.891;
 }
 let pigment=mix(vec3f(.142,.544,.678),vec3f(1.,1.171,1.13),.184+.816*white);
 s.emission=pigment*mix(vec3f(1.),vec3f(1.,.783,.581),frame.clock.z)
   *mix(vec3f(1.),vec3f(.118,.207,.338),frame.clock.y);
 s.alpha=clamp(density*intensity,.0,.949);s.kind=3.;s.roughness=.97;s.metallic=.0;
 s.albedo=vec3f(0.);
 return s;
}`

const count=196
export function spray(seed){
 const material=new NativeSurface({
  uniforms:{phase:{value:0},motion:{value:0}},
  side:T.DoubleSide,depthWrite:false,transparent:true})
 material.name='Coastal / aerated bow spray';material.forceSinglePass=true
 const film=new T.Mesh(sheetGeometry(),material)
 const beads=new T.InstancedMesh(beadGeometry(),material,count)
 film.name='Tour / breaking wave';beads.name='Tour / drops'
 film.renderOrder=beads.renderOrder=3
 film.frustumCulled=false;beads.frustumCulled=false
 film.userData.gi=beads.userData.gi=false
 beads.instanceMatrix.setUsage(T.DynamicDrawUsage)
 beads.boundingSphere=new T.Sphere(new T.Vector3(0,.415,10.47),8.256)
 let rng=(seed|0)>>>0
 const random=()=>((rng=Math.imul(rng,1664525)+1013904223>>>0)/4294967296)
 const parcels=Array.from({length:count},(_,j)=>{
  const z=10.978+random()*2.252
  return {z,x:breadth(z)+.116+random()*.166,side:j%2?1:-1,age:random(),size:.008+.017*random(),height:.794+3.19*random(),speed:.614+.86*random(),phase:random()*tau}
 })
 const pos=new T.Vector3(),dir=new T.Vector3(),up=new T.Vector3(0,1,0),size=new T.Vector3(),q=new T.Quaternion(),m=new T.Matrix4()
 let phase=0
 function update(dt,speed,night,tier){
  const amount=Math.min(1,Math.max(0,Math.abs(speed)/7.69))
  phase+=dt*(.431+.569*amount)
  material.uniforms.phase.value=phase
  material.uniforms.motion.value=amount
  film.visible=speed>.177&&tier<2
  beads.visible=speed>1.781&&tier===0
  if(!beads.visible)return
  for(let j=0;j<count;j++){
   const a=parcels[j]
   const v=a.height*(.33+.67*amount),lifetime=2*v/9.81
   const u=(phase*(.629+a.speed*.91)+a.age)%1,t=u*lifetime
   const vz=-(1.171+amount*1.611)*a.speed
   const vx=a.side*(1.256+2.069*a.speed*amount)
   const stretch=.717+.361*Math.sin(a.phase+phase*1.51)
   pos.set(a.side*a.x+vx*t,.188*(1-u)+.052+v*t-4.905*t*t,a.z+vz*t)
   dir.set(vx,v-9.81*t,vz).normalize()
   q.setFromUnitVectors(up,dir)
   const r=a.size*stretch*Math.sin(pi*u)*amount
   size.set(Math.max(.001,r),Math.max(.001,r*(1.661+amount)),Math.max(.001,r))
   beads.setMatrixAt(j,m.compose(pos,q,size))
  }
  beads.instanceMatrix.needsUpdate=true
 }
 function dispose(){
  film.removeFromParent();beads.removeFromParent()
  film.geometry.dispose();beads.geometry.dispose();beads.dispose();material.dispose()
 }
 return {film,beads,update,dispose}
}
