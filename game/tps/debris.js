import * as T from 'three'
import {seed,tau,V} from '../fleet/zhuxi/rays.js'
import {casing} from './disc.js'
import {surfaceY} from './trace.js'

// Face groups are cut once from the actual painted drone, so the broken
// side pods, ring quadrants and illuminated core retain their markings.
function splitDrone(model){
 const source=Array.from({length:14},()=>({p:[],n:[],c:[]}))
 const centres=new T.Box3()
 for(const part of model.children){
   const g=part.geometry,I=g.index.array,{position:P,color:C,normal:N}=g.attributes
   for(let i=0;i<I.length;i+=3){
     const x=(P.getX(I[i])+P.getX(I[i+1])+P.getX(I[i+2]))/3
     const y=(P.getY(I[i])+P.getY(I[i+1])+P.getY(I[i+2]))/3
     const theta=(Math.atan2(y,x)+tau)%tau
     const k=Math.abs(x)>.499&&Math.abs(y)<.185?(x<0?13:12):
       x*x+y*y>.096?Math.floor(theta*8/tau):8+Math.floor(theta*4/tau)
     const bin=source[k]
     for(let j=0;j<3;j++){
       const z=I[i+j]
       bin.p.push(P.getX(z),P.getY(z),P.getZ(z))
       bin.n.push(N.getX(z),N.getY(z),N.getZ(z))
       bin.c.push(C.getX(z),C.getY(z),C.getZ(z))
     }
   }
 }
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.379,metalness:.31,side:T.DoubleSide})
 return source.map((b,j)=>{
   const g=new T.BufferGeometry()
   const p=new T.Float32BufferAttribute(b.p,3)
   const center=centres.setFromBufferAttribute(p).getCenter(V())
   g.setAttribute('position',p)
   g.setAttribute('normal',new T.Float32BufferAttribute(b.n,3))
   g.setAttribute('color',new T.Float32BufferAttribute(b.c,3))
   g.setIndex(Array.from({length:b.p.length/3},(_,i)=>i))
   g.translate(-center.x,-center.y,-center.z)
   g.computeBoundingSphere()
   const mesh=new T.Mesh(g,material)
   mesh.name=g.name=j>=12?'巡飞靶 · 推力舱':j>=8?'巡飞靶 · 核心护盖':'巡飞靶 · 分离护环'
   return {mesh,center}
 })
}
const up=V(0,1,0),axisZ=V(0,0,1)
export function makeDebris(group,a,template){
 const brass=casing(),pieces=splitDrone(template)
 const v=V(),w=V(),vel=V(),sid=V(),p=V()
 const heap=[]
 function body(proto,original,shell){
   const mesh=proto.clone()
   mesh.userData.skipTide=true
   mesh.visible=false;mesh.castShadow=false
   group.add(mesh)
   const obj={mesh,v:V(),axis:V(),origin:original,shell,age:10,life:0,size:1,rest:0,hits:0,turn:0,spin:0,roll:0}
   heap.push(obj)
   return obj
 }
 const cartridges=Array.from({length:21},()=>body(brass,null,true))
 const wrecks=Array.from({length:3},()=>pieces.map(piece=>body(piece.mesh,piece.center,false)))
 let index=0,frame=0,serial=0,active=0
 function arm(b,start,velocity,key,life,radius){
   b.v.copy(velocity)
   b.age=b.hits=b.rest=0;b.life=life;b.size=radius
   const mesh=b.mesh
   mesh.visible=true;mesh.scale.setScalar(radius);mesh.position.copy(start)
   b.axis.set(seed(key)-.5,seed(key+22)-.5,seed(key+8)-.5).normalize()
   b.spin=(7.6+seed(key+10)*12.1)*(b.shell?2.3:1)
   b.turn=seed(key+5)*tau
   b.roll=(seed(key+11)-.5)*2
   b.ground=a.raidActive?a.y:surfaceY(start.x,start.z,a.y)
   b.probe=0
   active++
 }
 function shot(info,destroyed){
   const key=209*++serial
   if(info.casing){
     sid.crossVectors(info.dir,up).normalize()
     vel.copy(sid).multiplyScalar(1.23+.73*seed(key+51)).addScaledVector(up,1.04+.82*seed(key+9))
       .addScaledVector(info.dir,-.28-.6*seed(key+22))
     vel.x+=a.vx*.64;vel.z+=a.vz*.64
     const b=cartridges[index++%cartridges.length]
     arm(b,info.casing,vel,key,1.52+.52*seed(key+126),info.id==='36'?.913:info.id==='41'?.536:.672)
     b.mesh.quaternion.setFromUnitVectors(axisZ,info.dir)
     b.mesh.rotateX(-.59)
   }
   if(destroyed&&info.hit){
    const target=info.hit.target,q=target.model.quaternion
    const set=wrecks[frame++%wrecks.length]
    for(const [j,b] of set.entries()){
     const id=key+j*17
     v.copy(b.origin).applyQuaternion(q)
     p.copy(v).add(target.pos)
     w.subVectors(p,info.point).normalize()
     vel.copy(v).normalize().multiplyScalar(1.27+seed(id+47)*1.72)
       .addScaledVector(w,.43+seed(id+51)).addScaledVector(info.dir,seed(id+13)*2.34-.43)
     vel.y+=.99+.82*seed(id+65)
     arm(b,p,vel,id,.61+.42*seed(id+211),1)
     b.mesh.quaternion.copy(q)
    }
   }
 }
 function advance(dt,glow,state,loud){
  active=0
  for(let i=0;i<heap.length;i++){
   const b=heap[i]
   if(b.age>=b.life)continue
   const o=b.mesh,x=o.position
   b.age+=dt
   if(b.age>=b.life){o.visible=false;continue}
   const progress=b.age/b.life
   o.visible=!b.shell||!state.scope
   active++
   if(!b.rest){
    b.v.y-=dt*(b.shell?10.5:12.89)
    b.v.multiplyScalar(Math.exp(-dt*(b.shell?.091:.96)))
    x.addScaledVector(b.v,dt)
    o.rotateOnAxis(b.axis,b.spin*dt)
    if(b.age>=b.probe&&x.y<b.ground+.63){
      b.ground=a.raidActive?a.y:surfaceY(x.x,x.z,a.y)
      b.probe=b.age+.082
    }
    const minY=b.ground+(b.shell?.008:.079)*b.size
    if(x.y<minY&&b.v.y<0){
     if(b.ground===-.86){
       b.age=b.life;o.visible=false;continue
     }
     x.y=minY
     if(!b.hits&&b.shell&&b.v.y<-1)loud('brass')
     b.v.set(b.v.x*.62,-b.v.y*(b.shell?.344:.23),b.v.z*.62)
     b.spin*=-.455;b.hits++
     if(b.v.y<.29||b.hits>2){
       b.rest=1
       if(b.shell)o.rotation.set(0,b.turn,b.roll*.06,'YXZ')
     }
    }
   }
   if(!b.shell&&progress<.49){
    v.copy(x).addScaledVector(b.v,-.059)
    glow.prism(v,x,.001,.021*(1-progress),i%3===0?ice:hot,3.96*(1-progress*1.97),1,.64)
   }
   const fade=Math.min(1,(1-progress)*(b.shell?7:2.84))
   o.scale.setScalar(b.size*fade*fade*(3-2*fade))
  }
 }
 function clear(){
   active=0
   for(const b of heap){b.age=b.life;b.mesh.visible=false}
 }
 return {advance,shot,clear,get active(){return active}}
}
const ice=new T.Color(.21,.863,1)
const hot=new T.Color(1,.42,.083)

