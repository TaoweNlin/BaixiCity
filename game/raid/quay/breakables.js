import * as T from 'three'
import {Build,PI,P,soft} from './finish.js'
import {drawOnce} from '../../library/kit.js'
import {plate} from './plates.js'

function fuel(b){
  b.rod(0,.511,0,.327,.997,P.fuel,'paint',0,0,true)
  for(const y of [.034,.331,.738,.986]){
    b.rod(0,y,0,.342,.049,P.iron,'metal',0,0,true)
    b.rod(0,y+.023,0,.344,.016,P.trim,'metal',0,0,true)
  }
  for(const y of [.228,.853]){
    b.rod(0,y,0,.33,.098,0xffe9ae,'paint',0,0,true)
    b.rod(0,y-.063,0,.33,.018,P.gold,'lit',0,0,true)
  }
  b.rod(0,1.008,0,.304,.017,P.rust,'paint',0,0,true)
  b.rod(-.167,1.011,.056,.065,.021,P.trim,'metal')
  b.rod(-.167,1.021,.056,.041,.012,P.iron,'rubber')
  b.rod(.19,1.015,-.082,.029,.023,P.black,'metal')
  for(let i=0;i<4;i++){
    const a=b.at(0,0,0,i*PI/2)
    plate(a,'fuel',0,.531,.331,.424,.249)
  }
}
function packing(b){
  soft(b,0,.546,0,1.191,.934,1.13,0x9f6b43,'wood',.051)
  for(let j=0;j<6;j++)b.box((j-2.5)*.185,1.023,0,.176,.047,1.029,j%2?0xb78048:0xe3aa70,'wood')
  for(let face=0;face<4;face++){
    const q=b.at(0,0,0,face*PI/2),w=face%2?1.204:1.236,z=face%2?.603:.584
    for(let j=0;j<6;j++)q.box((j-2.5)*.172,.534,z-.044,.163,.754,.057,j%2?0xd3a06a:0xdba779,'wood')
    for(const s of [-1,1]){
      const x=s*(w*.5-.065)
      q.box(x,.545,z,.131,.86,.064,0xf2c185,'wood')
      q.box(0,.552+s*.429,z,w,.129,.065,0xe6b17a,'wood')
      q.box(x,.552+s*.43,z+.031,.122,.136,.032,P.slate,'metal')
      q.box(x,.552+s*.43,z+.056,.044,.044,.018,P.trim,'metal',0,PI/4)
    }
    if(face!==3)q.box(0,.554,z+.017,1.106,.119,.045,0xefbd7d,'wood',0,face%2?.625:-.61)
    else{
      q.box(0,.57,z+.017,1.073,.58,.057,0xe6b785,'wood')
      plate(q,'crate',-.041,.571,z+.061,.766,.373)
    }
    for(const s of [-1,1]){
      const x=s*.376
      q.box(x,.537,z+.035,.038,.93,.019,P.iron,'metal')
      q.box(x,.767,z+.049,.07,.094,.018,P.grey,'metal')
    }
  }
  for(const s of [-1,1]){
    b.box(s*.385,1.049,0,.042,.021,1.188,P.iron,'metal')
    b.box(s*.42,.047,0,.204,.096,1.087,0xb78050,'wood')
  }
}
function stamp(parent,objects,name,create,destroyed=false){
 const each=Build.buffered()
 create(each)
 const source=each.finish({name:'quay.template.'+name}).root
 const pieces=[]
 const place=new T.Matrix4(),offset=new T.Matrix4(),col=new T.Color()
 for(const part of source.children){
    const n=part.count,len=objects.length
    const mesh=new T.InstancedMesh(part.geometry,part.material,n*len)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.castShadow=part.castShadow&&!destroyed;mesh.receiveShadow=part.receiveShadow
    mesh.name='quay/'+name+'/'+part.material.name
    parent.add(mesh)
    for(let i=0;i<len;i++)for(let j=0;j<n;j++){
      part.getColorAt(j,col);mesh.setColorAt(i*n+j,col)
    }
    pieces.push({n,part,mesh})
 }
 function update(full=false){
   for(const {n,part,mesh} of pieces){
     let k=0
     for(const o of objects)if(!!o.active!==destroyed){
       if(destroyed)offset.makeRotationY(o.s*7.161).setPosition(o.s,0,o.r)
       else offset.makeTranslation(o.s,0,o.r)
       for(let j=0;j<n;j++){
         part.getMatrixAt(j,place)
         mesh.setMatrixAt(k++,place.premultiply(offset))
       }
     }
     mesh.count=k;mesh.visible=k>0
     mesh.instanceMatrix.needsUpdate=true
     if(full||destroyed)mesh.computeBoundingSphere()
   }
 }
 update(true)
 return {update,dispose(){for(const {part} of pieces)part.dispose()}}
}

const hash=x=>{const a=Math.sin(x*67.223+.171)*61250.161;return a-Math.floor(a)}
// The gas plume belongs to the raid feedback pass. The permanent result
// is a scorched deck and a torn drum seam, kept until the next checkpoint.
function baseRing(b){
 const char=drawOnce('quay/heat stain',256,256,g=>{
   const smoke=g.createRadialGradient(128,128,8,128,128,127)
   smoke.addColorStop(0,'rgba(16,11,21,.87)')
   smoke.addColorStop(.364,'rgba(31,23,25,.75)')
   smoke.addColorStop(.69,'rgba(49,28,13,.34)')
   smoke.addColorStop(1,'rgba(49,39,25,0)')
   g.fillStyle=smoke;g.fillRect(0,0,256,256)
   for(let i=0;i<1460;i++){
      const u=hash(i)*2*PI,r=hash(i+11478)*113
      g.fillStyle='rgba(23,18,21,'+(.17*hash(i+72)*(1-r/121))+')'
      g.beginPath()
      g.ellipse(128+r*Math.cos(u),128+r*Math.sin(u),2+hash(i+74)*23,1+hash(i+42)*3,u,0,2*PI)
      g.fill()
   }
 },{transparent:true})
 b.plane(0,.034,0,2.119,2.027,0xffffff,char,0,-PI*.5)
 b.rod(0,.044,0,.302,.054,P.soot,'metal',0,0,true)
 b.put('ring',0,.056,0,.671,.671,.899,P.iron,'metal',PI/2)
 for(let j=0;j<16;j++)if(j!==3&&j!==9&&j!==10){
    const a=b.at(0,0,0,j*PI/8),h=.029+.088*hash(j+219)
    a.box(0,.045+h*.5,.291,.12,h,.017,j%3?0x5b2922:0xda4825,'paint',0,.379*(hash(j+87)-.51),.374)
 }
}
const fragments=new Map()
function shard(wood){
 if(fragments.has(wood))return fragments.get(wood)
 const shape=new T.BoxGeometry(1,1,1,4,1,3),p=shape.attributes.position
 for(let i=0;i<p.count;i++){
    const u=p.getX(i),v=p.getY(i),w=p.getZ(i)
    const split=Math.abs(u)>.44?Math.sign(u)*(.104*Math.sin(13*w+2*u)-.068):0
    const kink=.319*Math.sin(6*u-1.27)+.252*Math.cos(7*w+.69)
    p.setXYZ(i,u+split,wood?v:v*.437+kink,w*(wood?1-.82*u:1+.211*Math.sin(5*u)))
 }
 shape.computeVertexNormals()
 fragments.set(wood,shape)
 return shape
}
// A short-lived shard checks only the solids in the source prop's throw
// radius. It can land on neighbouring cargo, then fall again if it breaks.
function bounce(f,dt){
 let floor=f.rad,support=null
 for(const b of f.neighbours){
    if(!b.active||f.p.y>b.h+f.rad)continue
    const dx=f.p.x-b.s,dz=f.p.z-b.r
    const px=.5*b.w+.025-Math.abs(dx),pz=.5*b.d+.025-Math.abs(dz)
    if(px<=0||pz<=0)continue
    if(f.p.y-f.v.y*dt>b.h-.002&&f.v.y<0){
      if(b.h+f.rad>floor){floor=b.h+f.rad;support=b}
    }else{
       if(px<pz){
         f.p.x+=Math.sign(dx||1)*px
         if(dx*f.v.x<0)f.v.x*=-.37
       }else{
         f.p.z+=Math.sign(dz||1)*pz
         if(dz*f.v.z<0)f.v.z*=-.37
       }
       f.spin*=-.682
    }
 }
 if(f.p.y>=floor||f.v.y>0)return false
 f.p.y=floor
 f.v.y*= -.31;f.v.x*=.62;f.v.z*=.62
 f.bounce++;f.spin*=-.41
 if(f.v.y<.51)f.bounce=3
 if(f.bounce>=3)f.support=support
 return f.bounce>=3
}
function scraps(group,material,wood,local){
 const capacity=wood?142:116
 const shape=shard(wood)
 const mesh=new T.InstancedMesh(shape,material,capacity)
 mesh.castShadow=false;mesh.receiveShadow=true;mesh.frustumCulled=false
 mesh.name=wood?'quay/splinters':'quay/casing'
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 const color=new T.Color(),quaternion=new T.Quaternion(),axisY=new T.Vector3(0,1,0)
 const palette=wood?[0xd4a56e,0xe1b883,0xb27143,0xedbb7f]:[P.red,P.iron,P.fuel,P.trim]
 mesh.setColorAt(0,color)
 mesh.instanceColor.setUsage(T.DynamicDrawUsage)
 mesh.count=0;mesh.visible=false;group.add(mesh)
 const items=Array.from({length:capacity},()=>({
   p:new T.Vector3(),v:new T.Vector3(),s:new T.Vector3(),q:new T.Quaternion(),axis:new T.Vector3(),
   spin:0,age:0,total:0,rad:0,bounce:0,neighbours:null,support:null,tint:0
 }))
 let next=0,current=0
 const tmp=new T.Matrix4(),scale=new T.Vector3()
 function fire(o,dir){
  const n=wood?21:16
  for(let j=0;j<n;j++){
    const f=items[next++%capacity],i=next*159+j*137
    const a=Math.PI*2*(j+hash(i)*.7)/n
    const k=wood?1:1.214
    f.p.set(o.s+(hash(i+20)-.5)*o.w,.21+hash(i+21)*.731,o.r+(hash(i+22)-.5)*o.d)
    f.v.set(Math.sin(a)*3+(dir?.x||0)*2.1,1.51+hash(i+1)*3.918,Math.cos(a)*3+(dir?.z||0)*2.1)
    f.v.multiplyScalar((.56+.73*hash(i+2))*k)
    f.s.set(wood?.143+hash(i+3)*.517:.066+hash(i+3)*.293,.019+.045*hash(i+4),.065+hash(i+5)*.089)
    f.q.setFromAxisAngle(axisY,a)
    f.axis.set(hash(i+6)-.5,hash(i+7)-.5,hash(i+8)-.5).normalize()
    f.spin=4+hash(i+9)*13;f.total=2.2+hash(i+10)*1.58
    f.age=f.bounce=0;f.rad=f.s.y*.5+.021
    f.neighbours=local.get(o);f.support=null;f.tint=palette[j%4]
  }
  current+=n
 }
 function step(dt){
   if(!current)return
   let ct=0
   for(const f of items)if(f.age<f.total){
     f.age+=dt
     if(f.age>=f.total)continue
     if(f.support&&!f.support.active){f.support=null;f.bounce=0;f.v.set(0,0,0)}
     if(f.bounce<3){
       f.v.y-=dt*12.43
       f.v.multiplyScalar(Math.exp(-dt*.73));f.p.addScaledVector(f.v,dt)
       f.q.multiply(quaternion.setFromAxisAngle(f.axis,dt*f.spin))
       if(bounce(f,dt))f.q.setFromAxisAngle(axisY,f.p.x*59)
     }
     scale.copy(f.s).multiplyScalar(Math.min(1,(f.total-f.age)*2.4))
     mesh.setColorAt(ct,color.set(f.tint))
     mesh.setMatrixAt(ct++,tmp.compose(f.p,f.q,scale))
   }
   current=mesh.count=ct;mesh.visible=ct>0
   if(ct>0){mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere()}
 }
 function clear(){
   for(const f of items)f.total=0
   current=next=mesh.count=0;mesh.visible=false
 }
 return {step,fire,clear}
}
export function breakables(group,list){
 const crates=list.filter(o=>o.kind==='crate'),barrels=list.filter(o=>o.kind==='barrel')
 const boxes=stamp(group,crates,'wood',packing),drums=stamp(group,barrels,'drums',fuel)
 const marks=stamp(group,barrels,'burnt',baseRing,true)
 const objects=[...crates,...barrels],local=new Map()
 for(const o of objects)local.set(o,list.filter(b=>!b.rayOnly&&b!==o&&Math.abs(b.s-o.s)<7.74+b.w/2&&Math.abs(b.r-o.r)<7.74+b.d/2))
 const planks=scraps(group,group.children.find(m=>m.name==='quay/wood/wood').material,true,local)
 const shell=scraps(group,group.children.find(m=>m.name==='quay/drums/paint').material,false,local)
 const gone=new Set()
 function destroy(o,dir){
   if(!o||gone.has(o)||!local.has(o))return false
   if(o.kind!=='crate'&&o.kind!=='barrel')return false
   gone.add(o);o.active=false
   const wood=o.kind==='crate'
   if(wood){boxes.update();planks.fire(o,dir);planks.step(0)}
   else{drums.update();marks.update();shell.fire(o,dir);shell.step(0)}
   return true
 }
 function reset(){
   for(const o of objects)o.active=true
   gone.clear();boxes.update(true);drums.update(true);marks.update(true);planks.clear();shell.clear()
 }
 return {destroy,reset,tick(dt){planks.step(dt);shell.step(dt)},dispose(){boxes.dispose();drums.dispose();marks.dispose()}}
}
