// Small native transparent surfaces. All motion is on the simulation clock.
// One immutable set of seed vertices per cloud, with no dynamic vertex writes.
import * as T from 'three'
import {rng} from '@arcforge2/core'

/**
 * @param {string} id
 * @param {string} wgsl
 * @param {{add?:boolean,params?:number[]|Float32Array,change?:(uniforms:Float32Array)=>void,vertex?:string,layer?:number}} [options]
 */
export function film(id,wgsl,{add=false,params=null,change,vertex='meshVertex',layer=1}={}){
  const m=new T.MeshBasicMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,
    blending:add?T.AdditiveBlending:T.NormalBlending})
  m.name=id
  m.forceSinglePass=true
  m.userData.skipTide=true
  m.userData.zxLayer=layer
  m.userData.bxEstuarySurface={id:'workshop.'+id,transparent:true,customVertex:vertex,
    wgsl,params,dynamic:change}
  return m
}
export function mount(root,geometry,material,x=0,y=0,z=0){
  const m=new T.Mesh(geometry,material)
  m.position.set(x,y,z)
  root.add(m)
  return m
}
export function annulus(from,to,n=256,turns=1,depth=0){
  const p=[],uv=[],ix=[]
  for(let i=0;i<=n;i++){
    const u=i/n,angle=u*Math.PI*2*turns,cs=Math.cos(angle),sn=Math.sin(angle)
    for(const r of [from,to]){
      p.push(r*cs,r*sn,depth*(to-r)/(to-from))
      uv.push(u,r)
    }
    if(i<n){const k=i*2;ix.push(k,k+1,k+2,k+1,k+3,k+2)}
  }
  return build(p,uv,ix)
}
export function build(p,uv,ix){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(ix)
  g.computeVertexNormals()
  g.computeBoundingSphere()
  return g
}
export function moteSeeds(count,seed=365){
  const r=rng(seed),p=[],u=[],idx=[]
  for(let j=0;j<count;j++){
    const a=r.next()*2-1,b=r.next()*2-1,c=r.next()*2-1
    for(const xy of [[0,0],[1,0],[1,1],[0,1]]){p.push(a,b,c);u.push(...xy)}
    const k=j*4;idx.push(k,k+1,k+2,k,k+2,k+3)
  }
  const g=build(p,u,idx)
  // Points expand in clip space. Nonzero normals also keep the common
  // vertex packer valid on drivers which check for degenerate triangles.
  const norm=g.getAttribute('normal')
  for(let i=0;i<norm.count;i++)norm.setXYZ(i,0,0,1)
  g.boundingSphere=new T.Sphere(new T.Vector3(),2.3)
  return g
}
export function cloudMaterial(id,motion,shade,options={}){
  // 'motion' supplies local centre, world-space quad half-size, colour
  // and opacity. A stable camera basis keeps even a subpixel glint visible.
  const wgsl=`
  struct Grain{
    @builtin(position) pos:vec4f,
    @location(0) uv:vec2f,
    @location(1) energy:vec4f,
    @location(2) rand:vec3f,
  }
  @vertex fn speck(v:Input)->Grain{
    let slot=slots[v.slot];
    let model=models[slot.parent&1048575u];
    let o=items[slot.source];
    let r=clamp(v.p*.5+.5,vec3f(0.),vec3f(1.));
    let t=frame.clock.x;
    var centre=vec3f(0.);
    var extent=vec2f(.02);
    var turn=0.;
    var hue=vec3f(1.);
    var opacity=1.;
    let scale=max(.001,length(model.matrix[0].xyz)*length(o.r0.xyz));
    ${motion}
    let world=model.matrix*itemPoint(o,centre);
    let q=v.uv*2.-1.;
    let dims19=q*extent;
    let cs=cos(turn);let sn=sin(turn);
    let bias=vec2f(dims19.x*cs-dims19.y*sn,dims19.x*sn+dims19.y*cs);
    let offset=vec4f(bias,0.,0.)*frame.view;
    let clip=frame.vp*vec4f(world.xyz+offset.xyz,1.);
    let fade=smoothstep(.3,1.35,distance(world.xyz,frame.eye.xyz));
    return Grain(clip,q,vec4f(hue,opacity*fade),r);
  }
  @fragment fn fragment(i:Grain)->@location(0) vec4f{
    let p=i.uv;let u=abs(p);let d=dot(p,p);
    let h=i.energy;
    let r=i.rand;
    ${shade}
  }`
  return film('dust.'+id,wgsl,{add:true,layer:3,...options,vertex:'speck'})
}
export const flareCode=/* wgsl */`
fn flash(p:vec2f)->f32{
  let r=dot(p,p);let a=abs(p);
  let m=min(a.x,a.y);let l=max(a.x,a.y);
  let crossRay=max(0.,1.-l)*exp(-m*(27.+106.*l));
  return (exp(-r*155.)*.95+exp(-r*7.)*.151+crossRay)*(1.-smoothstep(.66,1.,r));
}
`
export const twinkle=/* wgsl */`
  let disc=exp(-6.*d);
  let axial=pow(max(0.,1.-max(u.x,u.y)),2.)*exp(-min(u.x,u.y)*33.);
  let a=mix(disc,disc*.24+axial*2.4+exp(-120.*d),step(.71,r.z));
  return vec4f(h.rgb,h.a*a);
`
export const sparkShape=/* wgsl */`
  let filament=1.-smoothstep(.018,.966,abs(p.x-.23*(1.-p.y*p.y))*.89+pow(u.y,1.46));
  return vec4f(h.rgb,h.a*filament);
`
