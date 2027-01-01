import * as T from 'three'
import {NativeSurface} from '../../library/native-surface.js'
const bank=new Map()
function tracks(big){
 if(bank.has(big))return bank.get(big)
 const pos=[],uv=[],data=[],index=[]
 const trace=(x,z,endX,endZ,startW,endW,mode,side)=>{
  const N=big?66:48
  const first=pos.length/3
  for(let i=0;i<=N;i++){
   const t=i/N
   for(const k of [-1,1]){
    pos.push(x+(endX-x)*t+k*(startW+t*(endW-startW)),.079,z+(endZ-z)*t)
    uv.push(k,t);data.push(mode,side)
   }
   if(i){
    const j=first+2*i
    index.push(j-2,j-1,j,j-1,j+1,j)
   }
  }
 }
 if(big){
  for(const s of [-1,1]){
   trace(2.35*s,10.57,10.49*s,-21.793,.112,1.313,0,s)
   trace(2.08*s,10.31,7.284*s,-12.451,.051,.813,1,s)
   trace(1.988*s,-10.706,3.876*s,-42.337,.401,3.106,2,s)
  }
  trace(0,-9.932,0,-31.616,1.589,3.107,3,1)
 }else{
  for(const s of [-1,1]){
   trace(.318*s,4.237,4.419*s,-9.035,.071,.584,0,s)
   trace(.254*s,4.048,3.486*s,-7.513,.047,.429,1,s)
  }
  trace(0,-3.996,0,-16.687,.479,1.206,2,1)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setAttribute('stream',new T.Float32BufferAttribute(data,2));g.setAttribute('finish',g.getAttribute('stream'));g.setIndex(index);g.computeVertexNormals()
 const shared={g,count:0};bank.set(big,shared);return shared
}
// The caller parents the wake to a yaw-only vessel root. Its local origin
// sits on the undisturbed waterline. No speed supplied means no wake.
export function createWake({kind='catamaran',river=false}={}){
 const big=kind==='catamaran',shared=tracks(big)
 shared.count++
 const uniforms={motion:{value:0},flow:{value:0},drift:{value:0},river:{value:+river}}
 const m=new NativeSurface({name:'Coastal / prop wash',uniforms,transparent:true,depthWrite:false,side:T.DoubleSide})
 const root=new T.Mesh(shared.g,m);root.name='Marine wake / '+kind;root.visible=false;root.renderOrder=2
 if(river)root.position.y=-.047
 let alive=true,previous=null
 return {root,update(dt=0,{clock,speed=0}={}){
  if(!alive)return
  root.visible=Number.isFinite(speed)&&Math.abs(speed)>.045
  const next=clock??((previous??0)+dt)
  const velocity=root.visible?Math.min(1,Math.abs(speed)/(big?7.6:4.9)):0
  // Integrate phase at the mean speed over this frame. Using clock * speed
  // causes the wake to jump backwards whenever the ship slows down.
  const elapsed=previous===null?dt:next-previous
  const u=previous===null?velocity:(velocity+uniforms.motion.value)*.5
  uniforms.flow.value+=(1.462+5.061*u)*elapsed
  uniforms.drift.value+=(1.612+.905*u)*elapsed
  previous=next
  uniforms.motion.value=velocity
  root.rotation.y=speed<0?Math.PI:0
 },dispose(){
  if(!alive)return;alive=false;root.removeFromParent();m.dispose()
  if(--shared.count===0){shared.g.dispose();bank.delete(big)}
 }}
}
