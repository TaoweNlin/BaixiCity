import {hipField} from './weight-field.js'
import {hideUnderShorts} from './couture-lining.js'
import {couture} from './couture.js'
import {shoulder} from './collar.js'
import {sizeTrainer} from './last.js'
import {smoothstep as ramp} from '@arcforge2/core'
import {skinSection} from '@arcforge2/animation'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {fitShoe} from './shoes.js'
import {accessories} from './accessories.js'
import {bareLeg} from './legs.js'
import {installSkinTone} from './palette.js'

const cache=new WeakMap()
function jacket(g,i,led,trim){
 const p=g.attributes.position
 const x=p.getX(i),u=Math.abs(x),y=p.getY(i),z=p.getZ(i)
 const torso=trim||led&&i<232||!led&&i<10731
 if(torso){
   const seam=ramp(1.29,1.23,y)
   const rise=ramp(1.29,1.15,y)
   const angle=ramp(1.457,1.492,y)
   const scale=.855-.032*seam+.047*angle
   p.setXYZ(i,x*scale,y+.019*rise-.017*angle+.004,.012+(z-.012)*(.92-.086*seam-.021*angle))
   return
 }
 const sleeve=led?i<616:i<22131
 if(sleeve){
   const f=ramp(1.272,1.373,y),h=ramp(1.102,1.011,y)
   const contour=y>=1.203?.1215+.489*(1.428-y):.2317+.64*(1.203-y)
   const t=1-.149*f-.14*h+.009*Math.sin(y*53)
   const tuck=ramp(1.224,1.32,y)*(1-.21*ramp(1.34,1.461,y))
   const xc=contour+(u-contour)*t-.011*tuck
   p.setXYZ(i,Math.sign(x)*xc,y+.002*f,(z-.01)*t+.01)
   return
 }
}
function shorts(g,i){
 const {position:p,color:c}=g.attributes
 let x=p.getX(i),y=p.getY(i),z=p.getZ(i),u=Math.abs(x)
 const belt=ramp(1.024,1.127,y)
 const hem=ramp(1.064,.944,y)
 const offset=.021+.001*hem
 const outer=ramp(.126,.186,u)
 const rise=hem*(.007*outer-.001)
 // The vent and its binding are cut together once both leg openings
 // have been fitted to their revised circumference.
 const scale=.855+.053*hem+.033*ramp(1.064,1.09,y)*(1-belt)-.042*belt
 const px=x*scale
 const pz=.012+(z-.012)*(.841+.036*hem-.049*belt)-.01*hem
 p.setXYZ(i,px,y+offset+rise,pz)
 if(i>=22131&&i<24124){
   const glint=(1-belt)*(.39+.61*ramp(-.1,.08,z))
   c.setXYZ(i,c.getX(i)+.006*glint,c.getY(i)+.005*glint,c.getZ(i)+.011*glint)
 }
}
// Refit the summer jacket, underlayer, zip tape and belt together.
// In the source garment the pelvis kept the zipper all the way to
// 1.21 m. Both rotation changes then fell on four centimetres of cloth.
// Use a continuous influence field over the whole lumbar/thoracic span.
// Joint positions, rest geometry, UVs, hem and leg weights are unchanged.
function waistWeights(geometry){
 const {position:p,skinIndex:j,skinWeight:w}=geometry.attributes
 const byte=w.normalized&&w.array.BYTES_PER_ELEMENT===1
 const scale=byte?255:1
 for(let i=0;i<p.count;i++){
    const y=p.getY(i)
    if(y<=1.072||y>=1.364)continue
    let right=0,left=0,main=0
    for(let k=0;k<4;k++){
       const b=j.getComponent(i,k),v=w.getComponent(i,k)
       if(b>=1&&b<=3)main+=v
       if(b===9)right+=v
       if(b===17)left+=v
    }
    if(main<.23||main+left+right<.99999)continue
    const spine=ramp(1.072,1.276,y)
    const chest=ramp(1.162,1.364,y)
    const a=main*(1-spine),c=main*chest
    const norm=t=>byte?Math.round(t*scale)/scale:t
    const hip=norm(a),ch=norm(c),lumbar=1-hip-ch-left-right
    if(byte&&Math.round(lumbar*255)<0)throw Error('Invalid spine blend')
    if(left+right>.00001){
       if(ch>0)continue
       j.setXYZW(i,1,2,9,17)
       w.setXYZW(i,hip,Math.max(0,lumbar),right,left)
    }else{
       j.setXYZW(i,1,2,3,0)
       w.setXYZW(i,hip,lumbar,ch,0)
    }
 }
 return geometry
}
function cut(batch,side,rig,sculptGloves){
 const {source:g,sections}=batch
 if(g.morphAttributes.normal)return hideUnderShorts(bareLeg(g,side,rig.skeleton.boneInverses[side<0?12:20]),side)
 const p=g.attributes.position,led=!!(g.attributes.finish==null&&p.count===1172),trim=p.count===19450
 const b=g.clone()
 if(!led&&!trim&&p.count!==65258)throw Error('Unexpected Qinglan wardrobe layout')
 for(let i=0;i<p.count;i++){
   if(trim&&i>=128)break
   if(led){
     if(i>=616&&i<832)shorts(b,i)
     else if(i<616)jacket(b,i,true,false)
   }else if(trim)jacket(b,i,false,true)
   else if(i>=29010&&i<53536)fitShoe(b,i)
   else if(i>=22131&&i<27385)shorts(b,i)
   else if(i>=360&&i<22131)jacket(b,i,false,false)
   if(!led&&!trim&&i>=2172&&i<22131)shoulder(b,i)
   if(led&&i>=40&&i<104)shoulder(b,i,true)
   couture(b,i,led?'led':trim?'trim':'paint')
 }
 if(led)return skinSection(waistWeights(b),[['lamps',832],['oldBand',852],['ear',1172]],s=>s!=='oldBand')
 if(trim)return skinSection(waistWeights(b),sections,s=>s!==null)
 sculptGloves(b,rig)
 const sections03=sections.flatMap(([n,end])=>{
    if(n==='belt')return [[n,27385]]
    if(n!=='shoes')return [[n,end]]
    return [0,12263].flatMap(d=>[[n,d+36720],['old',d+38044],[n,d+38724],['old',d+38950],[n,d+41273]])
 })
 const ids=b.index.array
 const fresh=[]
 for(let i=0;i<ids.length;i+=3){
   if(ids[i]>=9436&&ids[i]<10603||ids[i]>=8074&&ids[i]<8848)continue
   fresh.push(ids[i],ids[i+1],ids[i+2])
 }
 b.setIndex(fresh)
 hipField(b,rig)
 let lookup
 const shell=skinSection(b,sections03,s=>s!==null&&s!=='gaiters'&&s!=='old',map=>{lookup=map})
 const trimMesh=accessories(b),pattern=trimMesh.userData.pattern
 const cut=mergeGeometries([shell,trimMesh])
 const base=shell.attributes.position.count
 cut.userData.pattern={
   seams:pattern.seams.map(({index,weights,depth,type,width})=>{
      const mapped=weights.map(([i,t])=>[lookup[i],t])
      if(mapped.some(([i])=>i<0))throw Error('Missing garment panel')
      return {index:index+base,weights:mapped,depth,type,width}
   }),start:base+pattern.start,end:base+pattern.end
 }
 sizeTrainer(cut)
 cut.name='Qinglan.03 / cropped racing jacket and summer uniform'
 return waistWeights(cut)
}
// Replace only the default outfit's garment buffers. All wardrobe keep /
// tailor operations still see the original complete skin and section map.
export function relay03(rig,sculptGloves){
 const wardrobe=rig.modularSkin
 wardrobe.release()
 let side=-1
 for(const batch of wardrobe.batches){
   const g=batch.source
   if(!cache.has(g)){
     const part=cut(batch,side,rig,sculptGloves)
     if(!part.morphAttributes.normal)rig.bridges?.paint(part)
     cache.set(g,part)
   }
   batch.garment=cache.get(g)
   if(g.morphAttributes.normal)side=1
 }
 installSkinTone(rig.mats)
 wardrobe.reset()
}
