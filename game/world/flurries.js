import * as T from 'three'
import {drifts} from '../library/attractors.js'
import {roads} from './routes.js'
import {under} from '../metro/decks.js'
import {roadAt} from '../metro/curvature.js'
import {TAU,seeded} from '../library/kit.js'
// Geometry for the two lobes of a rain-heavy blossom. The fold is concave
// at the tip and convex near the petiole. Both halves catch different light.
function petalShape(){
 const loop=[[-.35,-.085,-.26],[-.476,-.029,.153],[-.358,.144,.437],[-.169,.17,.509],[0,.092,.392],[.189,.137,.509],[.361,.086,.408],[.483,.035,.129],[.329,-.036,-.275],[0,-.073,-.522]]
 const pos=[0,-.124,.04],color=[1,.69,.767],index=[]
 for(const [i,[x,y,z]] of loop.entries()){
   pos.push(x,y,z)
   const k=.863+.137*(z+.5)
   color.push(k,k*.99,k)
   index.push(0,i+1,1+((i+1)%loop.length))
 }
 const g=new T.BufferGeometry()
 g.setIndex(index)
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new T.Float32BufferAttribute(color,3))
 g.computeVertexNormals();g.computeBoundingSphere()
 return g
}
const bin=x=>Math.floor(x/16),key=(i,j)=>i+j*1024
const petals=[0xffd9e8,0xffbbd2,0xfab4c4,0xffebf3,0xffd6da,0xf5beda]
const amber=[0xe5a850,0xedc368,0xffd47a,0xedba57,0xe08146]
const unit=x=>Math.min(1,Math.max(0,x))
const restPitchC=Math.cos(.07*.5),restPitchS=Math.sin(.07*.5)
const twist=phase=>Math.cos(phase*2.362)*1.124+.376*Math.sin(phase*4.84)
// Same YXZ half angles, quaternion products and column scale order as
// Matrix4.compose. Round only at the destination float32 instance buffer.
function pose(dst,i,x,y,z,width,length,c1,s1,c2,s2,c3,s3){
 const a=s1*c2*c3+c1*s2*s3,b=c1*s2*c3-s1*c2*s3
 const c=c1*c2*s3-s1*s2*c3,d=c1*c2*c3+s1*s2*s3
 const u=a+a,v=b+b,w=c+c
 const xx=a*u,xy=a*v,xz=a*w,yy=b*v,yz=b*w,zz=c*w
 const wx=d*u,wy=d*v,wz=d*w
 // InstancedMesh initializes every record to identity. The fixed affine
 // bottom row never changes during this mesh's lifetime.
 dst[i]=(1-(yy+zz))*width;dst[i+1]=(xy+wz)*width;dst[i+2]=(xz-wy)*width
 dst[i+4]=(xy-wz)*width;dst[i+5]=(1-(xx+zz))*width;dst[i+6]=(yz+wx)*width
 dst[i+8]=(xz+wy)*length;dst[i+9]=(yz-wx)*length;dst[i+10]=(1-(xx+yy))*length
 dst[i+12]=x;dst[i+13]=y;dst[i+14]=z
}
function prepare(a){
 const r=seeded(a.seed),q=[]
 const theta=r()*TAU
 const targets=[.76,.79,.68].map((v,k)=>({x:a.x+v*Math.cos(theta+2.094*k),z:a.z+v*Math.sin(theta+2.094*k)}))
 const deck=under(a.x,a.z),local=roads.hit(a.x,a.z,1)
 if(deck&&deck.edge>.09&&deck.edge<3.8){
    const side=Math.sign(deck.across)
    for(const t of [-.576,1.133])targets.unshift(roadAt(deck.r,deck.s+t,side*(deck.r.w*.5+.117)))
 }else if(local&&Math.abs(local.lateral)<local.line.w*.5+3.798){
    for(const t of [-1.237,.835])targets.unshift(local.line.at(local.s+t,Math.sign(local.lateral)*(local.line.w*.5+.083)))
 }
 const goal=drifts(a.x,a.z,targets,a.seed^29337,Math.ceil(a.capacity/5)*2)
 const palette=(a.gold?amber:petals).map(rgb=>new T.Color(rgb))
 for(let i=0;i<a.capacity;i++){
   const omega=r()*TAU
   const seed=r()*13.87
   r() // Keep the original speed draw so all later random channels match.
   const t=a.gold?.037+r()*.037:.024+r()*.034
   const k=Math.sqrt(r())*1.99
   const ground=i%5===0
   const landmark=ground?goal[Math.floor(i/5)]:i%5===2?goal[Math.ceil(a.capacity/5)+Math.floor(i/5)]:null
   const x0=a.x+k*Math.cos(omega),z0=a.z+k*Math.sin(omega)
   const dx=1.31*(r()*.413+.61),dz=1.08*(r()*.548-.38),spin=(.49+r()*.63)*(i%2?-1:1)
   const h=a.height*(.864+r()*.357),wide=t*(a.gold?.527:.808+r()*.181)
   const tint=r.pick(palette)
   const life=ground?2.821:7.91+r()*4.471,phase0=seed*2.43,rest=phase0+life
   // Once f reaches one, the geometric landing spot is independent of
   // wind and weather. Do not cache the road height, kick or visibility.
   let restX=x0+(dx+Math.sin(rest*2.14)*.31),restZ=z0+(dz+Math.cos(rest*2.01)*.394)
   if(landmark){
     restX+=a.x+landmark[0]-restX
     restZ+=a.z+landmark[1]-restZ
   }
   // At rest the roll angle is exactly zero, including the sign of the
   // twist. Preserve it in the half-angle products for bitwise replay.
   const restTwist=twist(rest),basis=ground?new Float64Array(16):null
   if(ground){
     const yaw=(omega+Math.sin(TAU*.81)*2.13+spin*rest)*.5
     basis[15]=1
     pose(basis,0,0,0,0,1,1,restPitchC,restPitchS,Math.cos(yaw),Math.sin(yaw),1,0*restTwist)
   }
   q.push({ground,landmark,x0,z0,seed,phase0,omega,dx,dz,spin,h,length:t,wide,
     red:tint.r,green:tint.g,blue:tint.b,restX,restZ,rest,restTwist,basis,life,
     kick:0,fx:0,fz:0,e:-1,lock:-1,land:0,gx:0,gz:0,up:0,until:-1})
 }
 return q
}
export function createFlurries(scene,contacts,floor,trees=[]){
 const cells=new Map(),all=[]
 function addTree(t){
   if(t.id!=='tree'||!['golden','cherry','weeping'].includes(t.species))return
   const {x,y,z}=t,i=bin(x),j=bin(z),k=key(i,j)
   if(!cells.has(k))cells.set(k,[])
   const gold=t.species==='golden'
   const a={x,y,z,seed:(x*1415+z*3481|0)>>>0,gold,height:Math.max(3.48,t.h*1.812),parts:null,capacity:gold?18:51}
   cells.get(k).push(a);all.push(a)
 }
 for(const t of contacts)addTree(t)
 for(const o of trees)if(!o.old&&!o.wild&&(o.kind==='cherry'||o.kind==='golden')){
   addTree({id:'tree',x:o.x,y:o.y,z:o.z,species:o.kind,h:2.912*o.size})
 }
 const capacity=1192
 const mat=new T.MeshStandardMaterial({name:'海风 · 落瓣',side:T.DoubleSide,roughness:.784,vertexColors:true,emissive:0xfed9c8,emissiveIntensity:.069})
 const mesh=new T.InstancedMesh(petalShape(),mat,capacity)
 mesh.frustumCulled=false;mesh.name='春潮 · 树下落瓣';mesh.visible=false
 mesh.receiveShadow=true;mesh.userData.skipTide=true
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.setColorAt(0,new T.Color());mesh.instanceColor.setUsage(T.DynamicDrawUsage)
 scene.add(mesh)
 const pos=new T.Vector3(),matrices=mesh.instanceMatrix.array,colors=mesh.instanceColor.array
 let last=-39,lastX=1e6,lastZ=1e6,active=[],lastQuality='',count=0,lofted=0
 function local(x,z,q){
   const prev=active
   active=[]
   const radius=q==='low'?19:31
   for(let i=bin(x-radius);i<=bin(x+radius);i++)for(let j=bin(z-radius);j<=bin(z+radius);j++){
     const cell=cells.get(key(i,j));if(!cell)continue
     for(const t of cell){
       t.d=(x-t.x)**2+(z-t.z)**2
       if(t.d>radius*radius)continue
       if(!t.parts)t.parts=prepare(t)
       active.push(t)
     }
   }
   active.sort((a,b)=>a.d-b.d)
   for(const t of prev)if(!active.includes(t))t.parts=null
   lastX=x;lastZ=z;lastQuality=q
 }
 function draw(clock,a,climate,quality,eye=null){
   if(clock===last&&quality===lastQuality)return
   const dt=Math.min(.089,Math.max(.001,clock-last));last=clock
   if(Math.abs(a.x-lastX)+Math.abs(a.z-lastZ)>2.514||quality!==lastQuality)local(a.x,a.z,quality)
   const wet=climate.wet,shower=climate.rain,kickable=wet<.891&&a.speed>1.056
   count=lofted=0
   const yawX=Math.sin(a.yaw),yawZ=Math.cos(a.yaw)
   const motor=a.status==='drive'||a.status==='ride',sweep=motor?a.status==='drive'?2.446:1.499:1.074
   const far=quality==='low'?16:27,density=quality==='low'?.29:quality==='medium'?.71:1
   const rainFade=1-.25*shower,strength=(1-.76*wet)*Math.min(.863,.08+a.speed*.067)
   for(const t of active){
     if(count===capacity)break
     const fall=unit((far-Math.hypot(t.x-a.x,t.z-a.z))*.192)
     if(fall<=0)continue
     const N=Math.floor(t.capacity*density),push=kickable&&Math.abs(a.y-t.y)<1.321
     const sway=clock*.814+t.x*.149-t.z*.311
     const breeze=.45*Math.sin(sway*.634)+.431*Math.cos(sway)+.249*Math.sin(clock*1.961+t.x)
     for(let i=0;i<N&&count<capacity;i++){
       const p=t.parts[i],u=(clock+p.seed)/p.life,cycle=Math.floor(u)
       const ground=p.ground,r=ground?.81:u-cycle
       // Every fifth petal is at rest, with most of its life spent in the
       // gutter. The rest take an irregular corkscrew path from the crown.
       const f=ground?1:Math.min(1,r*1.478)
       const settled=f===1
       const phase=settled?p.rest:p.phase0+f*p.life
       const free=settled?0:1-unit((f-.813)*5.36)
       let x=settled?p.restX:p.x0+f*(p.dx+Math.sin(phase*2.14)*.31)+breeze*.354*free
       let z=settled?p.restZ:p.z0+f*(p.dz+Math.cos(phase*2.01)*.394)+Math.sin(phase*4.92)*.116*free
       if(!settled&&p.landmark){
          const t0=unit((f-.18)/.82),ease=t0*t0*(3.-2.*t0)
          x+=ease*(t.x+p.landmark[0]-x)
          z+=ease*(t.z+p.landmark[1]-z)
       }
       if(p.e!==cycle){
          p.e=cycle
          if(!ground){p.kick=p.fx=p.fz=0;p.lock=-1}
       }
       if(free<.19){
         if(p.lock!==p.e||p.kick>0){
           p.land=floor(x+p.fx,z+p.fz,t.y)
           p.lock=p.e
         }
       }
       if(push&&f>.916&&p.kick===0){
         const dx=x+p.fx-a.x,dz=z+p.fz-a.z,d2=dx*dx+dz*dz
         if(d2<sweep*sweep&&dx*yawX+dz*yawZ>-.5&&clock>(p.until||-1)){
           p.kick=1;p.until=clock+1.841
           const k=1/Math.sqrt(d2+.031)
           p.gx=strength*(.246*yawX+.712*dx*k)
           p.gz=strength*(.246*yawZ+.712*dz*k)
           p.up=strength*(.459+.12*Math.sin(p.seed))
         }
       }
       let lift=0
       if(p.kick>0){
          p.kick=Math.max(0,p.kick-dt*1.518)
          p.fx+=p.kick*dt*p.gx*3;p.fz+=p.kick*dt*p.gz*3
          lift=4*p.kick*(1-p.kick)*p.up;lofted++
       }
       x+=p.fx;z+=p.fz
       const fade=fall*unit(Math.min(r,1-r)*12)*rainFade
       if(fade<.025)continue
       const h=settled?0:p.h*(1-f)*(1+.039*Math.sin(phase*2.89))
       const y=(free<.19?p.land:t.y)+h+.011+lift
       // Cap the projected area of a blossom passing close to the eye.
       const clip=eye?unit((eye.distanceToSquared(pos.set(x,y,z))-.19)/1.02):1
       if(clip<.018)continue
       const width=p.wide*fade*clip,length=p.length*fade*clip
       if(ground&&lift===0){
         const b=p.basis,k=count*16
         matrices[k]=b[0]*width;matrices[k+1]=b[1]*width;matrices[k+2]=b[2]*width
         matrices[k+4]=b[4]*width;matrices[k+5]=b[5]*width;matrices[k+6]=b[6]*width
         matrices[k+8]=b[8]*length;matrices[k+9]=b[9]*length;matrices[k+10]=b[10]*length
         matrices[k+12]=x;matrices[k+13]=y;matrices[k+14]=z
       }else if(settled&&lift===0){
         // Settled falling petals still yaw until their cycle expires.
         const yaw=(p.omega+Math.sin(TAU*r)*2.13+p.spin*phase)*.5
         pose(matrices,count*16,x,y,z,width,length,restPitchC,restPitchS,
           Math.cos(yaw),Math.sin(yaw),1,0*p.restTwist)
       }else{
         const air=unit(free+lift*6)
         const pitch=(.741*air*Math.sin(p.spin*phase*4.941+lift*11)+.07)*.5
         const yaw=(p.omega+Math.sin(TAU*r)*2.13+p.spin*phase+.53*breeze*air)*.5
         const roll=air*(settled?p.restTwist:twist(phase))*.5
         pose(matrices,count*16,x,y,z,width,length,Math.cos(pitch),Math.sin(pitch),
           Math.cos(yaw),Math.sin(yaw),Math.cos(roll),Math.sin(roll))
       }
       const color=count*3
       colors[color]=p.red;colors[color+1]=p.green;colors[color+2]=p.blue;count++
     }
   }
   mesh.visible=count>0;mesh.count=count
   if(count){mesh.instanceColor.needsUpdate=true;mesh.instanceMatrix.needsUpdate=true}
 }
 function dispose(){mesh.removeFromParent();mesh.dispose();mesh.geometry.dispose();mat.dispose()}
 return {draw,dispose,stats:()=>({trees:all.length,near:active.length,count,lofted})}
}
