import {Vector3} from 'three'
import {curves} from '@arcforge2/animation'
import {smoothstep as ramp,lerp} from '@arcforge2/core'

const V=(...a)=>new Vector3(...a)
const front=curves([[1340,170],[1366,163],[1388,149],[1397,141],[1408,132],
 [1418,124],[1428,116],[1441,107],[1453,98],[1461,93],[1472,82],[1482,72],[1495,64]])
const depth=y=>front(y)[0]
const radius=y=>8+Math.max(0,(y-1404)*.443)

// Keep the shoulders below the trapezius. Pull the jacket neckline in
// under the new facing and shorten the zipper before adding the collar.
export function shoulder(g,i,zipLight=false){
 const p=g.attributes.position
 let x=p.getX(i)*1000,y=p.getY(i)*1000,z=p.getZ(i)*1000
 const u=Math.abs(x)
 if(!zipLight){
   const drop=ramp(1330,1474,y)*ramp(54,143,u)
   y-=drop*(15+5*ramp(114,165,u))
   if(i>=2172&&i<8074){
     // The shell ends underneath the facing, including in an elevated view.
     const radius=Math.hypot(x,(z-15)*.877)
     const inside=ramp(91,59,radius)
     const drop=ramp(1443,1479,y)
     y-=17.8*inside*drop
     if(i<4028)y-=4.8*drop*ramp(116,82,radius)
   }
   if(i>=2172&&i<8074&&z>30){
     const edge=radius(y)
     z-=ramp(1402,1442,y)*ramp(edge+12,edge-1,u)*37
   }

 }
 if(zipLight||i>=8848&&i<8912){
   x*=.484;z=depth(1399)+6+(z-105)*.51;y=1399+(y-1446)*.67
 }
 p.setXYZ(i,x*.001,y*.001,z*.001)
}

const neck=curves([
 [1405,49,131,-45],[1417,50,124,-45],[1432,52,111,-45],
 [1449,54,96,-46],[1461,54,87,-45],[1474,51,73,-40],
 [1485,49,64,-36.8],[1492.5,47.4,63.2,-36.2]
])
function throat(cut){
 const n=24
 cut.patch(40,n,(a,t,j)=>{
   const theta=a*2*Math.PI-Math.PI,c=Math.cos(theta),s=Math.sin(theta)
   const y=1405+87.5*t,[rx,front,back]=neck(y)
   const z=(front+back)*.5+c*(front-back)*.5-2.9*(1-t)*Math.abs(s)+ramp(1453,1475,y)*ramp(1492,1482,y)*3.8*c
   const x=s*rx
   const rear=ramp(.4,-.5,c)
   const skin=ramp(.51,.97,t)
   const centre=Math.exp(-((x/8)**2+((y-1457)/6)**2))
   cut.vertex(V(x,y,z),0xffddcf,'skin')
   const at=cut.c.length-3
   cut.c[at]=1-.12*rear-.095*skin-.069*skin*ramp(1462,1492,y)
   cut.c[at+1]=.754-.269*skin-.15*rear-.095*centre
   cut.c[at+2]=.669-.251*skin-.14*rear-.097*centre
   cut.zone[cut.zone.length-1]=4
   const mix=ramp(1451,1492,t*87.5+1405)
   const k=cut.j.length-4
   cut.j[k]=3;cut.j[k+1]=4;cut.w[k+1]=Math.round(255*mix);cut.w[k]=255-cut.w[k+1]
 },false)
}
// Rows run from the outer base up over the piped rim and back down the
// inside. Both tips are rolled inward, so the centre stays open in profile.
function gather(angle,t,pad){
 const c=Math.cos(angle),s=Math.sin(angle)
 const throat=ramp(.12,1,c)
 const rear=ramp(.28,-1,c)
 const end=ramp(.63,.965,c)
 const bottom=1469+6*rear-22*throat-3*end
 const height=33.4+5*rear-1*end
 const y=bottom+t*height
 const x=(75-5*t+pad)*s*(1-.116*t*end)
 const z=13.2+(71-7*t+pad)*c+throat*(29-9*t)+3.2*end
 return V(x,y,z)
}
function wing(cut){
 const rows=[
   [-.085,-5,0x703326],[0,-.6,0x983929],[.052,0,0x502735],[.13,0,0x343450],
   [.16,0,0xf97021],[.53,.36,0xff8228],[.76,.25,0xff932d],
   [.8,.36,0xffbd64],[.88,.24,0xffc56a],[.91,.15,0xfc8e32],[.956,0,0xda5421],
   [1,-.5,0xffdfc3],[1.016,-2,0xfff1d9],[1.017,-6,0xfff5e8],
   [1,-7.8,0xffeddf],[.91,-8.5,0xffdbca],[.15,-8.2,0xcd7045],[-.08,-6,0xbd5c2a]]
 const cutAt=.405
 const end=2*Math.PI-cutAt
 cut.patch(92,rows.length-1,(u,v,j)=>{
   const [h,d,col]=rows[j]
   const a=lerp(cutAt,end,u)
   cut.vertex(gather(a,h,d),col)
 },false,false)
 // Fold the facing over the back seam. The outer jacket drops at the
 // shoulder, so the stand needs a deeper return across the nape.
 cut.patch(92,7,(u,v,j)=>{
   const a=lerp(cutAt,end,u)
   const c=Math.cos(a),extend=ramp(.82,-.62,c)
   const edge=gather(a,.056,-.48)
   const fold=(.6+.4*extend)*v
   edge.y-=fold*(9+14*extend)
   edge.z+=c*(1.5*fold-3*fold**4)
   edge.x+=Math.sin(a)*fold
   cut.vertex(edge,[0x30263b,0x493045,0x674053,0xddd4de,0xf2eff9,0xeee9ef,0xd8cddb,0xada2c3][j])
 },true,false)
 // Line the inside of the roll all the way to the neck. This closes
 // the over-the-shoulder view of the old shoulder seam.
 cut.patch(92,7,(u,v,j)=>{
   const angle=lerp(cutAt,end,u),start=gather(angle,.474,-7.9)
   const throat=V(42*Math.sin(angle),1481,14+39*Math.cos(angle))
   const at=start.lerp(throat,v)
   at.y-=3.38*Math.sin(v*Math.PI)
   cut.vertex(at,j===0?0xffd2ab:j===1?0xe18d57:j===2?0xc55d36:0x743842)
 },false,false)
 for(const sign of [-1,1]){
   const tip=V(1.7*sign,1408,137.5)
   cut.patch(18,rows.length-1,(u,v,j)=>{
     const [h,d,col]=rows[j]
     const point=gather(sign*cutAt,h,d)
     const x=lerp(point.x,tip.x+sign*(13-12*h),u)
     const y=lerp(point.y,tip.y,u)
     const z=lerp(point.z,tip.z+d*.85,u)-.3*Math.sin(Math.PI*u)
     cut.vertex(V(x,y,z),col)
   },sign>0,false)
   const start=gather(sign*cutAt,1,-7.7)
   cut.patch(20,7,(u,v,j)=>{
     const lip=start.clone().lerp(V(tip.x+1.4*sign,tip.y,tip.z-6.3),u)
     const trim=1-ramp(.75,1,u)
     lip.x+=sign*(9.2+2.4*u)*v*trim
     lip.y-=v*(3+4*u)
     lip.z-=v*(51-31*u)*trim
     cut.vertex(lip,j<2?0xffeddd:j<4?0xffe5d5:0xdfaa9b)
   },sign<0,false)
 }
}
function placket(cut,source){
 const {position:p,skinIndex:joint,skinWeight:weight}=source.attributes
 // Stitch every row to the chest ring underneath. This keeps the tape on
 // the surface as breathing, torso twist and spine bending are combined.
 const columns=[
  [-1,-1.4,0x332536],[-.99,.75,0x342a41],[-.935,1.46,0x292947],[-.88,1.62,0x434666],
  [-.67,1.64,0x444367],[-.28,1.78,0x39385b],[-.205,1.88,0x282844],
  [-.144,2.45,0x64637c],[-.062,2.9,0xd2c6cd],[0,2.18,0x6d6e86],[.062,2.9,0xe2d7db],
  [.144,2.45,0x64637c],[.205,1.88,0x282844],[.28,1.78,0x343552],
  [.76,1.68,0x414364],[.88,1.64,0x434666],[.935,1.46,0x282744],[.99,.75,0x29263d],[1,-1.4,0x392939]]
 const rows=17
 cut.patch(columns.length-1,rows-1,(u,v,k)=>{
   const j=Math.round(u*(columns.length-1)),[a,offset,col]=columns[j]
   const i=2172+(28-k)*64+32
   const y=p.getY(i)*1000,side=a<0?-1:1
   const width=20.8+1.3*Math.sin(v*Math.PI)-4*ramp(1384,1410,y)
   const x=Math.abs(a)*width
   let left=i
   while(Math.abs(p.getX(left+side))*1000<x&&Math.abs(left-i)<6)left+=side
   const right=left+side,x0=Math.abs(p.getX(left))*1000,x1=Math.abs(p.getX(right))*1000
   const z=lerp(p.getZ(left),p.getZ(right),(x-x0)/(x1-x0))*1000
   cut.vertex(V(side*x,y,z+offset),col,j>=7&&j<=11?'metal':'woven')
   for(let b=0;b<4;b++){
     cut.j[cut.j.length-4+b]=joint.getComponent(i,b)
     cut.w[cut.w.length-4+b]=weight.array[4*i+b]
   }
 },false,false)
}
export function neckline(cut,source){
 cut.bone=3
 throat(cut)
 wing(cut)
 placket(cut,source)
}
