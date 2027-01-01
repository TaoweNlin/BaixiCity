import {fitPieces} from './head-fit.js'
import * as T from 'three'
import {foundation} from './reference.js'
export {foundation}
export const keyNames=['Lid_33','Lid_67','Lid_Closed','Turn_3Q_R','Turn_3Q_L','Profile']
const fade=(a,b,v)=>{const x=Math.min(1,Math.max(0,(v-a)/(b-a)));return x*x*(3-2*x)}
const bell=x=>Math.exp(-x*x)
const mix=(a,b,t)=>a+t*(b-a)
const width=.50632911392

// Reusable measurements in the same drawing frame. Side points are offsets
// from the calibrated orbital plane. Channel tuples are display-linear RGB.
const styles={
 jade:{bridge:[[0,-.46],[4,-.86],[10,-.72],[15,.02],[23,-.63],[29,-.84],[33,-.63],[42,-.98],[53,-.99]],
      lift:1.05,width:1.033,lower:.95,upper:.94,
      rim:[.029,.028,.044],shade:[.011,.048,.087],body:[.071,.226,.188],light:[.824,.745,.208],spot:[.837,.954,.568],pupil:[.021,.043,.051]},
 honey:{bridge:[[0,.25],[6,.66],[12,-.24],[20,-.65],[26,-.83],[32,-.62],[42,-.18],[50,-1.17]],
      lift:.92,width:1.007,lower:.643,upper:.615,
      rim:[.067,.019,.019],shade:[.09,.027,.021],body:[.35,.087,.017],light:[1.0,.55,.114],spot:[1.12,.802,.254],pupil:[.054,.019,.012]}
}
function offset(rows,h){
 for(let i=1;i<rows.length;i++)if(h<=rows[i][0])return mix(rows[i-1][1],rows[i][1],fade(rows[i-1][0],rows[i][0],h))
 return rows[rows.length-1][1]
}
function iris(model,k,x,y){
 const c=styles[model],v=(1640-y)/18.7,u=(Math.abs(x)-43.5)/12.75
 const r=Math.hypot(u,v),ray=(1+Math.sin(Math.atan2(v,u)*19.))*.023*fade(.34,.9,r)
 const body=fade(-.83,.004,v),light=fade(-.08,.74,v),dark=fade(.73,1,r)
 const caustic=bell((r-.671)/.119)*fade(.09,.72,v)
 return [0,1,2].map(i=>{
    if(k>=8900)return c.pupil[i]*(.63+.32*light+.47*body)
    if(k<7299)return c.rim[i]+.052*light
    let value=mix(mix(c.shade[i],c.body[i],body),c.light[i],light)
    return mix(value*(1.-ray)+.32*caustic*c.spot[i],c.rim[i],dark*.79)
 })
}
// Work in a continuous chart for the whole face, lids, cornea and ink.
// Warp the absolute posed surface before differencing the six blend shapes.
// This keeps both sides of each eyelid rim coincident in the edit mesh.
function transfer(spec,x,y,z,k=0){
 const F=spec.F,u=Math.abs(x),side=Math.sign(x)
 const dy=1640-y
 const front=fade(23,107,z)
 const brow=fade(1654,1675,y)*fade(1696,1682,y)
 const region=fade(5,24,u)*fade(97,77,u)*fade(64,98,z)
 const shape=styles[spec.iris]
 const aperture=Math.exp(-Math.pow(dy/26.,4))*region
 const jaw=fade(1631,1574,y)*fade(1542,1559,y)
 const chin=fade(1567,1543,y)
 const cheek=bell((y-1599)/28)*fade(18,72,u)
 const root=bell((y-1613)/17)*bell(x/10)
 const smile=bell((y-1582)/7)*fade(32,20,u)*front
 const socket=bell((y-1640)/23)*region
 let X=x*width*spec.headWidth
 let Y=spec.eyes+dy*((spec.chin-spec.eyes)/96.74)
 let Z=z*width-spec.profileOffset
 if(F){
    X*=1+.004*aperture+.044*cheek-.033*chin+.001*jaw
    Y+=(-.106*dy-.58*(u-43)/30+.47)*aperture+.16*smile
    Z-=.47*root+.64*socket
    if(k>=1756&&k<2012)Y+=.65*(Y-104.)-.51
 }else{
    X*=.961+.009*jaw+.125*chin+.043*cheek+.245*smile
    X+=.53*side*socket
    const taper=fade(1592,1573,y)
    Y=spec.eyes+dy*(.464+.041*taper)-.218*dy*aperture
    const iris=k>=6146&&k<9477
    const slope=iris?.012:.054
    Y-=(slope*(u-41)-.31)*region*bell(dy/26)
    if(k>=7299&&k<9195)X-=side*(u-43.5)*.038*bell(dy/24.)
    Y+=brow*2.92*region
    Y+=(.15+1.32*(u/17.9)**2)*smile
    Z=Z*.965+1.23+.77*root-.3*socket+front*chin*1.48
    if(k>=1756&&k<2012){
       const arc=1671.34+7.66*(1-Math.exp(-Math.max(0,u-17.1)/10))-.0078*Math.max(0,u-54)**2
       Y=spec.eyes-10.05-.335*(arc-1671.)-.057*(u-21)+.009*Math.max(0,u-53)**2-1.26*(y-arc)
       Z+=.32
    }
 }
 const sy=Y-spec.eyes
 const border=fade(10,47,u)*fade(1579,1550,y)
 if(F)X*=1-.036*border
 if(!F)X+=side*1.09*bell((sy-18)/4.27)*fade(46,76,u)
 Z+=offset(shape.bridge,sy)*front*fade(spec.eyes-16,spec.eyes+5,Y)*fade(68,20,u)
 // The crown and occiput are under the locks. Their inner envelope is
 // fitted separately from the visible forehead and eyes on each sheet.
 Y+=(F?6.9:12.9)*fade(1676,1794,y)*(1-.48*fade(45,125,z))
 if(!F)Z+=11.82*fade(1546,1620,y)*fade(8,-70,z)
 return [X,Y,Z]
}
function pigment(spec,c,i,k,x,y,z,paint){
 const {F}=spec
 let r=c.getX(i),g=c.getY(i),b=c.getZ(i)
 if(!paint){
   const t=bell((Math.abs(x)-51)/25)*bell((y-1603)/11)*fade(57,97,z)
   const glow=fade(75,124,z)
   r*=F?1.013:1.006;g*=(F?.993:.986)-.044*t;b*=(F?.977:.932)-.038*t
   return [r+.008*glow,g,b]
 }
 if(k>=6146&&k<9195)return iris(spec.iris,k,x,y)
 if(k>=9336&&k<9477&&F)return [.133,.314,.207]
 if(k>=1756&&k<2012)return F?[.084,.026,.025]:[.019,.018,.048]
 if(k>=128&&k<1466&&!(k>=656&&k<880))return F?[.044,.012,.012]:[.019,.011,.018]
 if(k>=18826&&k<19354&&!F)return [r*.895,g*.78,b*.766]
 return [r,g,b]
}
function portraitPart(kit,kind){
 const base=foundation()[kind],paint=kind==='eyes'
 const a=base.attributes,m=base.morphAttributes.position
 const pos=a.position
 const art=kit.spec.original,profile=art?{...kit.spec,eyes:art.eyes}:kit.spec
 const start=paint?128:0
 const b=kit.part(paint?'Eyes and lips':'Face',paint?'ink':'face')
 const count=pos.count-start
 b.keys=keyNames.map(()=>new Float32Array(count*3))
 b.chart=paint?null:{sx:1000*width*kit.spec.headWidth,sy:1000*(profile.chin-profile.eyes)/96.74,sz:1000*width,oy:kit.spec.eyes,oz:kit.spec.profileOffset}
 for(let i=start;i<pos.count;i++){
    const x=pos.getX(i)*1000,y=pos.getY(i)*1000,z=pos.getZ(i)*1000
    const k=paint?(i>=9477&&i<18826?i-9349:i):0
    const v=transfer(profile,x,y,z,k)
    const c=pigment(kit.spec,a.color,i,k,x,y,z,paint)
    const idx=b.v(v[0],v[1],v[2],c,'head')
    for(let j=0;j<6;j++){
       const mm=m[j].array,l=3*i
       if(!mm[l]&&!mm[l+1]&&!mm[l+2])continue
       const M=transfer(profile,x+1000*mm[l],y+1000*mm[l+1],z+1000*mm[l+2],k)
       for(let c=0;c<3;c++)b.keys[j][idx*3+c]=M[c]-v[c]
    }
 }
 if(!paint){
    b.loops=base.userData.faceloops
    for(const rows of Object.values(b.loops))for(const q of rows)b.q(...q)
 }else{
    const t=base.index.array
    for(let i=0;i<t.length;i+=3)if(t[i]>=start)b.t(t[i]-start,t[i+1]-start,t[i+2]-start)
 }
 b.exact=new Uint16Array(count===11094?base.index.array:Uint16Array.from(b.triangles))
 return b
}
function ears(kit){
 const p=foundation().ear,a=p.attributes,t=p.index.array,start=p.start||0
 const F=kit.F
 const b=kit.part('Ears','skin'),h=kit.spec.original?.eyes??kit.spec.eyes
 const w=F?.463:.395
 for(let i=53536-start;i<55216-start;i++){
     const x=a.position.getX(i)*1000,y=a.position.getY(i)*1000,z=a.position.getZ(i)*1000
     const c=a.color
     const color=[1.016*c.getX(i),.95*c.getY(i),.91*c.getZ(i)]
     const low=fade(1648,1598,y),rim=fade(1619,1596,y)
     const X=x*w+Math.sign(x)*(low*(F?4.78:4.04)+rim*(F?4.52:2.62))
     const Y=h+(1640-y)*(F?.508:.429)
     const Z=z*.433+8.4-1.29*low
     b.v(X,Y,Z,color,'head')
 }
 for(let k=0;k<t.length;k+=3)if(t[k]>=53536&&t[k]<55216)b.t(t[k]-53536,t[k+1]-53536,t[k+2]-53536)
 return b
}
function neckline(kit){
 const {F}=kit
 const b=kit.part('Neck and clavicle','skin')
 const n=kit.size(40,24,12)
 const rows=F?[[123,16,16,8],[141,17.9,18,7],[150,18.8,19.8,6],[159,18.3,19.1,6],[169,17.72,18.8,6],[179,17.9,19.3,6],[186,18.45,19.4,6],[198,18.8,19.5,6],[209,19.1,19.75,6],[217,18.9,19.8,6]]
   :[[94,19,19,9],[118,21.9,21.2,7],[125,22,21.9,6],[137,21.2,21.7,5],[145,20.9,22,5],[153,21.9,22.6,5],[161,23.4,23.9,5],[169,26,25,6],[181,32,30.1,8],[191,37.5,33,8],[195,37.6,33,9]]
 const h=kit.spec.chin
 for(let i=0;i<rows.length;i++){
   const [y,w,d,z]=rows[i]
   for(let j=0;j<n;j++){
     const a=j*Math.PI*2/n,c=Math.cos(a),s=Math.sin(a)
     const self=fade(h+25,h-14,y),side=fade(.76,-.87,c),roll=bell((y-h-1)/10)
     let tone=(F?.3:.31)*self+.09*side+.038*roll
     const outline=F?0:bell((y-177-4*c)/3)*.046*bell((Math.abs(s)-.38)/.25)
     const k=tone+outline
     const W=fade(h-11,h+14,y)
     const upper=kit.spec.headFit?(1-W):0
     const anchor=y+upper*(y-h)*(kit.spec.headFit?.axes[1]-1||0)
     b.v(w*s*(1+upper*.055),anchor,z+c*d*(1+upper*.037),[1.01-.51*k,.775-1.195*k,.709-1.04*k],{head:1-W,neck:W})
     if(i){
       const l=(i-1)*n+j,r=(i-1)*n+(j+1)%n
       b.q(l,l+n,r+n,r)
     }
   }
 }
}
export function portrait(kit){
 const start=kit.parts.length
 const face=portraitPart(kit,'face'),eyes=portraitPart(kit,'eyes')
 const pinna=ears(kit)
 fitPieces(kit,start)
 neckline(kit)
 return {face,eyes,pinna}
}
