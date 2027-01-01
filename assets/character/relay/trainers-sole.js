import {smoothstep as ramp,lerp} from '@arcforge2/core'
import {curves} from '@arcforge2/animation'
import {pt,tint,bell} from './trainers-mesh.js'

// Sole contour from the orthographic trainer sheet. Millimetres along
// the shoe, half-width, lateral offset, bottom, welt, outsole thickness.
const profile=curves([
 [-73,52,0,10.5,44,9.8],[-69,52,0,5.6,47,9.9],[-62,52,0,2.7,49,10.3],
 [-51,52,0,1.3,48,10.8],[-40,52,0,.86,46,10.3],[-25,52,0,.86,44,10],
 [-12,51.5,0,.86,43.6,10.8],[6,49,-.5,1.1,44,11],[18,47.8,-.7,7.8,45.5,10.7],
 [28,47.1,-.7,13.9,46.6,11.1],[39,47.2,-.9,15.7,46.7,11.3],[51,48.6,-1.2,14.3,45.4,11.6],
 [66,52,-1.8,8.4,41.6,10.8],[81,56.6,-2,1.8,37.3,10],
 [97,60,-1.7,.85,32.4,8.6],[112,61.1,-1.3,.83,29.5,8.3],
 [127,61.5,-1.1,.83,28.7,8.6],[145,61,-1.2,1.28,29.6,8.6],
 [160,61,-1.6,2.25,31.2,8.6],[173,61,-2.3,4.3,34.3,9.7],
 [183,61,-2.8,8.4,39,10.4],[193,61,-3.1,14.1,41.7,12.4],
 [200,61,-3.3,21.3,43.5,13.2],[203,61,-3.3,31.5,44.9,12.1]
])
// Height of the narrow dark toe bumper and of the foam-to-upper seam.
// They follow separate curves so the front is round, never a flat slab.
const toeRim=curves([
 [141,9.5,29.2],[160,10.4,29.2],[173,12.1,28.3],[183,15.8,27.7],
 [190,19.6,27.6],[195,23.8,28.4],[198,27.9,30.1],[199.38,30.6,32.5],
 [199.985,32.9,35.5],[200.62,36.4,39.4],[201,37.7,40.6],[203,40.9,43.3]
])
const channels=[-19,107,147]
const wallZ=Array.from({length:45},(_,n)=>65+138*Math.cos(Math.PI*n/44))
   .filter(z=>channels.every(b=>Math.abs(z-b)>6.7))
   .concat([197.65,199.38,199.985,200.62])
   .concat(channels.flatMap(z=>[-5,-2,0,2,5].map(k=>k+z)))
   .sort((a,b)=>b-a)
const half=wallZ.length-1,wall=2*half
const groove=z=>bell((z+19)/2.5)+bell((z-107)/2.2)+.85*bell((z-147)/2.2)
function rim(z){
 const [w,mid,ground,top,thickness]=profile(z)
 const arc=Math.max(0,(z-138)/65,(-z-25)/48)
 const width=w*Math.sqrt(Math.max(0,1-arc*arc))
 return {width,mid,ground,top,thickness}
}
export function lastSize(z){
 const p=rim(z)
 if(z>141)p.top=toeRim(z)[1]
 return p
}
function solePoint(z,side,inset){
 const {width,mid}=rim(z)
 const cap=Math.max(0,(z-138)/65,(-z-25)/48)
 return [mid+side*width*(1-inset/57),z-Math.sign(z)*cap*inset]
}

function rubber(w){
 // Continuous perimeter and rocker. Radii along the arch carry outsole
 // grooves and a contrasting bridge below the cushioning layer.
 const rows=[
    [0,7.4,0x24243e],[.06,4.2,0x292a48],[.20,2,0x303053],[.49,.48,0x34355f],
    [.83,.06,0x343554],[.96,.05,0x3e405d],[1,.18,0x33334e],
    [1.018,.61,0xa4a0b8],[1.065,.56,0xe3dced],[1.18,.28,0xf4effc],
    [1.36,.08,0xe1dcec],[1.47,.19,0xe0dcee],[1.51,.69,0xe9e5f7],
    [1.61,1.2,0xf3eaf4],[1.84,2,0xf4ecf7],[1.91,2.02,0xeee4f0],
    [1.956,2.79,0xddd5e7],[1.994,4.25,0xdcd6e8],[2,7.8,0xd3cada],[1.94,12.5,0xb6afc7]
 ]
 w.patch(wall,rows.length-1,(t,v,j,i)=>{
    const side=i<=half?1:-1
    const z=wallZ[i<=half?i:wall-i]
    const [h,setback,base]=rows[j]
    const grooveDepth=groove(z)*ramp(1.78,.84,h)
    const nose=ramp(175,202,z)
    const taper=setback+3.64*grooveDepth
    let inset=lerp(taper,3.47*(h-1)**2,ramp(.98,1.28,h)*nose)
    if(j===4)inset+=.21*nose
    if(j>=6&&j<=9){
       const lip=[.18,.21,.26,.33][j-6]
       inset=lerp(inset,lip,ramp(178,196,z)*ramp(202.6,201,z))
    }
    if(j>15)inset+=[.18,.88,2.38,5.93][j-16]*nose
    const [x,along]=solePoint(z,side,inset)
    const {ground,thickness,top}=rim(along)
    const center=ramp(9,20,z)*(1-ramp(60,73,z))
    let color=tint(base)
    let y
    if(h<=1){
       y=ground+thickness*h+grooveDepth*3.4+1.74*ramp(.37,0,h)
       if(h>.08&&h<.71)color.lerp(tint(h>.24?0xff933f:0xff6821),center)
    }else{
       const f=h-1
       y=lerp(ground+thickness,top,f)+3.4*grooveDepth*ramp(1.71,1,h)
       color.lerp(tint(0xb9b1cc),ramp(1.62,1.18,h)*ramp(1.09,1.21,h)*center*.74)
       color.lerp(tint(0x36396b),ramp(198.4,199.34,z+1.8*(1-f)**2))
    }
    y=lerp(y,lerp(39.3,48.2,ramp(.82,2.04,h)),nose*ramp(.52,.98,h))
    if(z>141&&h>.49){
       const [tire,welt]=toeRim(z)
       const base=ground+.49*thickness
       const section=h<1?lerp(base,tire,(h-.49)/.51):lerp(tire,welt,h-1)
       y=lerp(y,section,ramp(141,170,z)*ramp(203,201,z))
    }
    if(j===4)y-=.96*ramp(201,203,z)
    const trim=ramp(1.66,.95,h)*grooveDepth
    color.multiplyScalar(1-.93*trim)
    w.vertex(pt(x,y,along),color,h<=1?'rubber':'foam')
 },false,true)
 // Join the inner ring across the bottom with a slightly inset tread bed.
 for(let j=1;j<half;j++){
    const r=wall-j,l=j,n=j+1,m=(wall-n)%wall
    const prior=(r+1)%wall
    if(j===1)w.index.push(r,l,prior)
    w.index.push(m,l,r)
    if(n!==half)w.index.push(m,n,l)
 }
}
function tread(w){
 const blocks=[-52,-34,-13,7,25,44,63,82,100,120,140,158,174,186]
 // Recessed channels remain wide enough to read during heel recovery.
 for(const face of [-1,1])for(const [j,center] of blocks.entries()){
    const band=j>11?5.3:7.1
    w.patch(3,4,(u,v,k)=>{
      const z=center+(v-.5)*band*2+(u-.33)*(center<30?-4:4)
      const {width,mid,ground}=rim(z)
      const x=mid+face*lerp(2.9,width-11.2,u)
      const edge=u===0||u===1||k===0||k===4
      const h=edge?2.68:0
      const bridge=center>20&&center<65
      const color=bridge?(edge?0x75331e:0xff6d23):(edge?0x27263d:0x373859)
      w.vertex(pt(x,ground+h,z),color,'rubber')
    },face<0)
 }
}
export function buildSole(w){
 w.section('midsole',()=>rubber(w))
 w.section('tread',()=>tread(w))
 w.soleEnd=w.count
}

// The convex lower envelope comes from the final vertices, including
// the toe wrap. It is shared by the ankle solver and the terrain pass.
export function soleHull(w){
 // Rotate the support basis 40 degrees so the same lower-hull walk
 // covers heel strike, full toe-off and a fully folded recovery foot.
 // Above 90 degrees the rolled upper can become the support point.
 const theta=40*Math.PI/180,c=Math.cos(theta),s=Math.sin(theta),points=[]
 for(let i=0;i<w.count;i++){
    const z=w.p[3*i+2],y=w.p[3*i+1]
    if(i<w.soleEnd||z>170)points.push([z*c+y*s,y*c-z*s,z,y])
 }
 points.sort((a,b)=>a[0]-b[0]||a[1]-b[1])
 const hull=[]
 for(const p of points){
    if(p[0]===hull.at(-1)?.[0])continue
    while(hull.length>=2){
       const a=hull.at(-2),b=hull.at(-1)
       if((b[0]-a[0])*(p[1]-a[1])>(b[1]-a[1])*(p[0]-a[0])+1e-9)break
       hull.pop()
    }
    hull.push(p)
 }
 return hull.map(([,,z,y])=>[z,83-y])
}
