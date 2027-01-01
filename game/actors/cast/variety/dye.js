import * as T from 'three'
import {fitFace} from './face.js'
const tones=new Map()
function rgb(key){
 if(!tones.has(key))tones.set(key,new T.Color(key).toArray())
 return tones.get(key)
}
const limit=n=>Math.min(1.42,Math.max(0,n))
const luma=(r,g,b)=>.22*r+.67*g+.11*b
function palette(g,identity){
 const {dye:d,F,face:f}=identity
 const src=g.attributes.color.array,ids=g.attributes.dye.array,color=new Float32Array(src.length)
 const targets=[0,0,d.hair,d.iris,d.iris,d.hair,d.outer,d.accent,d.bottom,0,d.outer,d.metal,0].map(rgb)
 let last=-1,k=-1,R=0,G=0,B=0,m=1
 const s=d.skin
 for(let j=0,i=0;j<ids.length;j+=4,i+=3){
    const band=ids[j]
    let r=src[i],v=src[i+1],b=src[i+2]
    if(band===1||band===9){
       r*=s[0];v*=s[1];b*=s[2]
    }else if(band===2){
       const [x,y,z]=targets[band]
       r=.261*x+r*.593;v=.281*y+v*.584;b=.271*z+b*.57
    }else if(band===3||band===4){
       const [x,y,z]=targets[band]
       const level=luma(r,v,b),base=Math.max(.044,luma(x,y,z))
       const tint=band===3?Math.min(1.86,Math.pow(level/base,.92)):Math.min(.18,level/base)*.55
       const spark=Math.pow(Math.max(0,level-.324),1.19)
       r=x*tint+.77*spark+.009;v=y*tint+.722*spark+.007;b=z*tint+.64*spark+.013
    }else if(band===12){
       r*=s[0]*(1+f.lips*.059);v*=s[1]*(1-.23*f.lips);b*=s[2]*(1-.29*f.lips)
    }else if(band!==13&&band){
       const id=(ids[j+1]<<16)|(ids[j+2]<<8)|ids[j+3]
       if(last!==id||k!==band){
          const input=rgb(id)
          R=input[0];G=input[1];B=input[2]
          m=1/Math.max(.003,luma(R,G,B));last=id;k=band
       }
       const [x,y,z]=targets[band]
       const ratio=luma(r,v,b)*m
       const high=band===5?Math.max(0,ratio-1.67)*.037:0
       const lift=band===5?Math.pow(ratio,.84):ratio
       const hold=band===5?.179:.127
       r=x*lift+(r-ratio*R)*hold+high;v=y*lift+(v-ratio*G)*hold+high;b=z*lift+(b-ratio*B)*hold+high
    }
    color[i]=limit(r);color[i+1]=limit(v);color[i+2]=limit(b)
 }
 return new T.BufferAttribute(color,3)
}
export function personalize(part,identity,prepared=null){
 const {g,type,bind}=part
 const copy=new T.BufferGeometry()
 copy.name='resident/'+identity.tag+'/'+g.name
 // Share immutable CPU arrays. Give each geometry its own attribute
 // handles so retiring one citizen cannot invalidate another's VAO.
 const view=a=>new T.BufferAttribute(a.array,a.itemSize,a.normalized)
 for(const [k,a] of Object.entries(g.attributes))if(k!=='color'&&k!=='dye')copy.setAttribute(k,view(a))
 copy.setAttribute('color',prepared?new T.BufferAttribute(prepared.color,3):palette(g,identity))
 copy.setIndex(view(g.index))
 copy.boundingSphere=g.boundingSphere
 if(prepared){
    copy.bxChannels=prepared.channels
    if(prepared.position){
       copy.setAttribute('position',new T.BufferAttribute(prepared.position,3))
       if(prepared.normal)copy.setAttribute('normal',new T.BufferAttribute(prepared.normal,3))
       if(prepared.morphs?.length){
          copy.morphAttributes.position=prepared.morphs.map((a,i)=>{
             const v=new T.BufferAttribute(a,3);v.name=g.morphAttributes.position[i].name
             return v
          })
          copy.morphTargetsRelative=true
       }
       copy.boundingSphere=new T.Sphere(new T.Vector3().fromArray(prepared.ball),prepared.ball[3])
    }
 }else if(type==='face'||type==='trim')fitFace(part,identity,copy)
 // A face/trim may have unique fitted positions. Only unchanged, immutable
 // parts share the GPU rest mesh and shadow topology within this device.
 if(copy.attributes.position.array===g.attributes.position.array&&
    copy.attributes.normal.array===g.attributes.normal.array&&copy.index.array===g.index.array&&
    !copy.morphAttributes.position?.length)copy.bxWardrobeSource=g
 return {type,g:copy,bind}
}
