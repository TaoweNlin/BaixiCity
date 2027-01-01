import * as T from 'three'
import {Build,PI,TAU} from '../../library/kit.js'
import {board,flowers} from './breeze-plan.js'
import {grade} from '../../world/datum.js'
import {Skin} from '../shell.js'
import {letters} from '../heart/retail.js'
import {frame} from '../plan.js'
const {sin,cos,atan2}=Math
const bark=0x8e583c,snow=0xffffe6,night=0x22395b,lagoon=0x12b7c1,gold=0xffb63c
const colour=[[0xff572a,0xffc13c,0xffe67e],[0x026aca,0x00d6eb,0xa7fcfd],[0xf63667,0xff8f95,0xffdeb7],[0x7754e4,0xc48bfd,0xffc0ee]]
const lamina=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.454,metalness:.103})
lamina.name='花汐坡 / 翼瓣'
// A folded fabric sail is a continuous pitched sheet. The outer vane
// leads the root in the wind, and the opposite edge curls underneath.
function blooms(r,h,tone,lod){
 const k=colour[tone],n=9,b=new Build(),g=new T.BufferGeometry(),p=[],rgb=[],ix=[]
 const c=new T.Color(),s=lod===2?6:lod?12:24,l=lod===2?4:lod?6:12
 const petal=(theta,u,v)=>{
   const breadth=(.078+.246*Math.pow(Math.max(0,sin(PI*(u*.763+.214))),.513))*(1-.72*u**11)
   const a=theta+u*.451+.039*sin(PI*u)+v*breadth
   const R=r*(.142+.857*u-.049*v*v*u*u)
   const z=r*(.041+.073*sin(PI*u)+v*(.097+.067*u)*sin(PI*(u*.739+.206))+.075*v*v*u)
   return [sin(a)*R,cos(a)*R,z]
 }
 const seam=(theta,v,w,mat,offset=.038)=>{
    let last
    for(let i=0;i<=s;i++){
       const u=i/s,q=petal(theta,u,v)
       q[2]+=offset
       if(last)b.line(last,q,w,snow,mat)
       last=q
    }
 }
 for(let j=0;j<n;j++){
    const theta=j*TAU/n,start=p.length/3
    const a=new T.Color(k[j%3===1?1:0]),v0=new T.Color(k[2])
    for(let i=0;i<=s;i++)for(let m=0;m<=l;m++){
       const u=i/s,v=m*2/l-1
       p.push(...petal(theta,u,v))
       c.copy(a).lerp(v0,.267*u+.311*(v+1)*.5+.199*(j%2))
       if(m===0||i===s)c.set(snow)
       else if(m===l)c.set(k[0])
       rgb.push(c.r,c.g,c.b)
       const z=start+i*(l+1)+m
       if(m<l&&i<s)ix.push(z,z+l+1,z+l+2,z,z+l+2,z+1)
    }
    if(lod<2){
       seam(theta,0,.014,'metal',.009)
       if(!lod)seam(theta,-.976,.012,'metal',.003)
       const L=petal(theta,.867,0)
       b.put('ball',L[0],L[1],L[2]+.049,.096,.096,.096,0xffe279,'lit')
    }
 }
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setIndex(ix);g.computeVertexNormals()
 const shell=new T.Mesh(g,lamina)
 shell.castShadow=true;shell.receiveShadow=true
 b.root.add(shell)
 b.rod(0,0,.021,r*.204,.36,night,'metal',PI*.5,0,true)
 b.rod(0,0,.201,r*.188,.12,k[2],'lit',PI*.5,0,true)
 b.put('ball',0,0,.266,r*.281,r*.281,r*.19,gold,'brass')
 if(!lod)for(let i=0;i<12;i++){
    const a=TAU*i/12
    b.rod(.164*r*cos(a),.164*r*sin(a),.267,.019,.039,night,'metal',PI*.5)
 }
 return b.finish({name:'花汐坡 · 风轮'}).root
}
function mount(b,p,lod){
 const [x,z,r,h,id,yaw]=p
 const a=b.at(x,grade(x,z),z,yaw)
 const hue=colour[id][0]
 a.rod(0,.093,0,.472,.424,night,'metal',0,0,lod<2)
 a.rod(0,.323,0,.431,.073,kColor(id),'lit',0,0,true)
 a.rod(0,.451,0,.31,.222,hue,'coat')
 a.rod(0,.54*h,0,.131,h*.963,snow,'metal',0,0,lod<2)
 a.rod(0,h,.19,.197,.973,night,'metal',PI*.5)
 a.solid(0,0,.418,.418,h,0,'breeze')
 if(lod<2){
    for(let j=0;j<6;j++)a.rod(0,.593+j*.14,0,.14,.066,j%3?hue:night,'metal')
    a.rod(0,h*.516,0,.144,.143,night,'metal')
    a.rod(0,h,-.307,.216,.111,hue,'coat',PI*.5)
    if(!lod)for(const s of [-1,1]){
       a.line([s*.126,.657,0],[s*.126,h-.076,-.033],.017,0x9db8ca,'metal')
       a.rod(.31*s,.336,0,.034,.066,night,'metal')
    }
 }
 const wheel=blooms(r,h,id,lod)
 wheel.position.set(.667*sin(yaw),h,.667*cos(yaw))
 wheel.rotation.order='YXZ';wheel.rotation.y=yaw
 a.attach(wheel,0,0,0,-yaw)
 return wheel
}
const kColor=id=>colour[id][2]
// Resample both sides of the walkway rather than pitching a tile
// through the slope. The ends meet the existing outer pavement.
function winding(b,lod){
 const g=new Skin(),path=frame(board)
 const N=Math.ceil(path.length/.408)
 const raised=(x,z)=>grade(x,z)+.011
 const width=s=>1.073+.257*sin(.141*s)**2
 const point=(t,sign)=>{
    const s=path.length*t,prev=path.at(s-1.421),next=path.at(s+1.421),a=path.at(s)
    const theta=atan2(next.x-prev.x,next.z-prev.z)
    return [a.x+width(s)*sign*cos(theta),a.z-width(s)*sign*sin(theta)]
 }
 for(let i=0;i<N;i++){
    const l=i/N+.008/N,r=(i+.992)/N
    const ends=[point(l,-1),point(l,1),point(r,1),point(r,-1)]
    g.lid(ends,raised)
    for(const s of [-1,1]){
       const [x,z]=point(l,s),[X,Z]=point(r,s)
       g.panel(x,raised(x,z)-.117,z,X,raised(x,z),Z,s>0)
       const j=g.p.length
       const delta=raised(X,Z)-raised(x,z)
       g.p[j-5]+=delta;g.p[j-8]+=delta
       if(!lod&&i%3===0)b.rod(x,raised(x,z)+.013,z,.039,.02,night,'metal')
    }
 }
 g.put(b,0xd9ad73,'wood')
 for(let i=1;i<path.length/5.119;i++){
    const y=5.119*i,[x,z]=point(y/path.length,i%2?1.253:-1.253)
    const p=b.at(x,grade(x,z)-.066,z)
    p.rod(0,.197,0,.091,.521,bark,'wood')
    p.rod(0,.503,0,.104,.157,snow,'lit')
    p.rod(0,.588,0,.121,.033,night,'metal')
    if(i%3===0)p.anchor('light',0,.519,0,0,{fixture:'canopy',color:0xffcd8e,power:1.285,reach:3.325})
 }
}
function wicket(b,lod){
 const X=-146.45,Z=-717.787
 const p=b.at(X,grade(X,Z),Z,.071)
 p.box(0,1.473,0,2.997,.958,.147,night,'coat')
 p.box(0,1.967,0,3.133,.093,.291,lagoon,'metal')
 p.box(0,.983,0,3.019,.063,.127,gold,'lit')
 for(const k of [-1,1]){
    p.rod(k*1.146,.563,0,.089,1.394,bark,'wood')
    p.solid(k*1.146,0,.186,.188,1.214,0,'breeze')
 }
 p.solid(0,0,3,.155,.941,.993,'breeze')
 letters(p,'花 汐 坡',0,1.469,.109,2.25,.573,snow,.071,lod)
}
export function installBreeze(town){
 const make=lod=>{
    const b=new Build(),wheels=[]
    for(const item of flowers)wheels.push(mount(b,item,lod))
    winding(b,lod);wicket(b,lod)
    const out=b.finish({name:'浅坂 / 花汐坡'})
    out.wheels=wheels
    spin(out,0,0)
    return out
 }
 const spin=(item,dt,t)=>{
    for(const [i,q] of item.wheels.entries()){
       const r=flowers[i][2]
       q.rotation.z=i*.31-t*(.394+.22/r)-.136*sin(t*.716+i)-.221*cos(t*.311)
    }
 }
 town.store(town.cells.add({id:'garden.breeze',x:-130,z:-736,y:21,radius:39,base:2,high:50,mid:166,reach:494,evict:false,make,run:spin}))
}
