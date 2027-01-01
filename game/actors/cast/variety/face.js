// All facial deformations use one smooth field in the approved drawing's
// space. Evaluate both the neutral vertex and its posed endpoint. This
// keeps the iris, lash line, cheeks and eyelids together through a blink.
import {patterns} from '../core.js'
const sat=x=>x<0?0:x>1?1:x
const step=(a,b,x)=>{const t=sat((x-a)/(b-a));return t*t*(3-2*t)}
const mound=x=>{const t=1-x*x;return t<=0?0:t*t}
export function sculpt(identity){
 const {F,face:f}=identity
 const eye=F?22:17.95,h=F?50:48.7
 const span=F?24:21
 const wx=1+f.eyes*.143,wy=1+f.open*.219
 const tilt=f.tilt*.155,cos=Math.cos(tilt),sin=Math.sin(tilt)
 const adjust=new Float64Array(3)
 return function shape(x,y,z,zone=0){
    const u=Math.abs(x),sg=x<0?-1:1,t=y/h
    const front=step(11,48,z),rim=step(-9,28,z)
    const cheek=mound((y-17.8)/23)*step(5,36,u)
    const jaw=step(.132,.72,t)*(1-.455*step(.78,1,t))
    const cranium=step(-27,-5,y)*(1-step(13,38,y))
    const socket=step(21,44,z)*step(1,9,u)*step(51,35,u)
    const aperture=step(24,10,Math.abs(y))*socket
    const mouth=mound((y-30)/11)*step(24,10,u)*front
    const nose=mound(u/10)*mound((y-14)/15)*front
    const corner=mound((y-30)/7)*mound((u-8)/9)*front
    const lower=step(8,46,y)
    const border=step(.58,.94,t)
    let X=x*(1+f.cheek*.061*cheek+f.jaw*.112*jaw+f.chin*.165*border+f.length*.022*cranium)
    let Y=y+3.63*f.length*lower+1.5*f.chin*mound(u/16)*border
    let Z=z+rim*(f.cheek*.956*cheek+f.jaw*.91*jaw)+nose*2.31*f.nose+mouth*.99*f.lips+f.chin*1.35*border*front
    // Rotate the lids in their own tangent plane. An independent
    // corneal disc keeps a round pupil under an oblique upper lash.
    const iris=zone===3||zone===4||zone===13
    const sx=iris?1+(wx-1)*.48:wx,sy=iris?1+(wy-1)*.58:wy
    X+=sg*aperture*(f.space*2.37+(sx*cos-1)*(u-eye)+sin*y*sy)
    Y+=aperture*(y*(sy*cos-1)-sin*sx*(u-eye)+1.675*f.dimple)
    X+=mouth*x*f.mouth*.236
    Y+=mouth*(f.lips*1.406+.136*f.mouth)-corner*(1.154*f.smile-.503)
    if(zone===2){
       const q=u-eye
       Y+=f.browHeight*2.76-.21*f.brow*q
       const b=F?-20:-14.6
       Y+=f.browMass*.32*(y-b)
       Z+=.58
    }
    if(iris){
       const scale=f.iris*.063
       X+=scale*(x-sg*eye)
       Y+=scale*y
    }
    if(zone===9){
       X+=sg*1.58*f.ear
       Y+=1.737*f.ear
    }
    adjust[0]=X;adjust[1]=Y;adjust[2]=Z
    return adjust
 }
}
export function fitFace(batch,identity,shared){
 const {g,bind,type}=batch,meta=patterns[identity.master]
 const result=shared
 const data=g.attributes.position.array
 const labels=g.attributes.dye.array
 const j=bind.elements,coeff=meta.unit
 // Sculpt in the original eye-space basis. Apply the new head scale
 // once to the neutral shape and all six expression endpoints together.
 const [sx,sy,sz]=meta.headFit?.axes??[1,1,1]
 const pivot=meta.headFit?.pivotZ??0
 const A=j[0]/coeff/sx,B=-j[5]/coeff/sy,C=j[10]/coeff/sz
 const X0=j[12]/coeff/sx,Y0=(meta.floor-meta.eyes-j[13]/coeff)/sy,Z0=pivot+(j[14]/coeff-pivot)/sz
 const positions=new Float32Array(data.length)
 const morph=g.morphAttributes.position||[],keys=morph.map(p=>new Float32Array(p.array.length))
 const move=sculpt(identity)
 for(let r=0,i=0;i<data.length;i+=3,r++){
    const label=labels[r*4]
    const x=data[i]*A+X0,y=data[i+1]*B+Y0,z=data[i+2]*C+Z0
    const p=move(x,y,z,label)
    const px=p[0],py=p[1],pz=p[2]
    positions[i]=(px-X0)/A;positions[i+1]=(py-Y0)/B;positions[i+2]=(pz-Z0)/C
    for(let k=0;k<morph.length;k++){
       const d=morph[k].array
       if(!d[i]&&!d[i+1]&&!d[i+2])continue
       const v=move(x+d[i]*A,y+d[i+1]*B,z+d[i+2]*C,label)
       const e=keys[k]
       e[i]=(v[0]-px)/A;e[i+1]=(v[1]-py)/B;e[i+2]=(v[2]-pz)/C
    }
 }
 result.setAttribute('position',g.attributes.position.clone().set(positions))
 if(type==='face'){
    result.setAttribute('normal',g.attributes.normal.clone())
    result.computeVertexNormals()
 }
 if(keys.length){
   result.morphAttributes.position=keys.map((v,i)=>morph[i].clone().set(v))
   result.morphTargetsRelative=true
 }
 result.computeBoundingSphere()
 return result
}
