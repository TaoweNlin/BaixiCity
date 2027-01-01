import {PI,TAU,seeded} from '../../library/kit.js'
import {ground,dimension} from '../plan.js'
import {Walk,Mill,pearl,satin,stone,lit,membrane,bronze,white,navy,aqua} from '../heart/form.js'
import {arc,ellipse,radiusRect} from './stencil.js'
import {waypanel} from './stationery.js'
import {bench} from './arcade.js'
const {cos,sin,abs,max,min,pow}=Math
const birch=0xe1a972,honey=0xbe7f4a,night=0x2e4a68,blue=0x176a9d,coral=0xef6355,latte=0xf5e6cc
function seats(b,h,lod){
 const rock=h.id==='S016'
 // Survey loops use opposite curvature at the music school and art hall.
 // Pair the opposite runs, then always face the proscenium or water.
 const v=h.outline,n=v.length/2
 const q=b.at(0,h.y,0)
 const rows=rock?4:1
 const timbers=rock?birch:h.id==='S004'?coral:blue
 const focus=rock?[203,-213]:[245,-636]
 for(let i=0;i<n-1;i++){
   const at=(j,t)=>{
      const a=v[j],k=v[v.length-1-j],r=rock?1-t:t
      return [a[0]+(k[0]-a[0])*r,a[1]+(k[1]-a[1])*r]
   }
   if(rock?(i===6||i===12):(i===15||i===16||i===4||i===27))continue
   let m=0
   for(let j=0;j<rows;j++){
      const t=(j+.5)/rows
      const [x,z]=at(i,t),[X,Z]=at(i+1,t),A=at(i,0),B=at(i,1)
      const midX=(x+X)*.5,midZ=(z+Z)*.5
      const len=Math.hypot(X-x,Z-z),width=Math.hypot(A[0]-B[0],A[1]-B[1])/rows
      let yaw=Math.atan2(z-Z,X-x)
      if((focus[0]-midX)*sin(yaw)+(focus[1]-midZ)*cos(yaw)<0)yaw+=PI
      const p=q.at(midX,0,midZ,yaw),H=.457+.311*j
      p.box(0,H*.5-.075,-.018,len+.023,H-.023,width+.013,rock?latte:0xc2cbd2,'stone')
      p.solid(0,0,len+.016,width,H,0,'seat')
      if(!lod){
        for(let k=0;k<5;k++)p.box(0,H-.043,(k-2)*width*.193,len-.007,.084,width*.183,k===0?timbers:k%2?honey:birch,'wood')
        p.box(0,H-.139,width*.485,len-.051,.044,.078,0xffcd8b,'lit')
      }else p.box(0,H-.053,0,len+.012,.106,width+.026,timbers,'wood')
      if(j===0&&(rock||i%2===0))p.anchor('bench',0,0,width*.5-.246,0,{action:'sit',title:rock?'坐下看水幕':'坐下看圆舞台',seatHeight:H})
   }
 }
}
function auditorium(q,h,lod){
 const w=new Walk(h.outline.map(([x,z])=>[x-h.x,z-h.z]))
 const kit=new Mill(q,h,lod),base=kit.page(stone),metal=kit.page(satin)
 w.profile(base,[[0,-.12],[0,.139,night],[-.667,.139,white],[-.667,.276,blue],[-1.215,.276,white],[-1.215,.416,night],[-1.784,.416,latte],[-1.784,.517,honey]])
 kit.cap(w.offset(-1.773),.517,birch,stone)
 for(const [x,y,c]of [[-.018,.089,0xffbc67],[-.692,.194,bronze],[-1.24,.369,aqua]])w.panel(kit.page(lit),x+.027,y,.027,c)
 const platform=new Walk(ellipse(0,-.75,15.69,9.239,60))
 platform.band(metal,.017,.53,-.05,.53,bronze)
 platform.band(metal,-.097,.53,-.142,.53,blue)
 // Five ceramic roof petals fan from a ring beam at the back of the stage.
 const n=lod===0?10:lod===1?7:4
 const plate=kit.page(membrane)
 for(let i=0;i<7;i++){
    const point=(u,v,delta=0)=>{
       const k=(i+u)/7-.5,t=PI*k
       const x=sin(t)*(4.164+6.701*v)
       const z=-5.854+v*(7.133+2.014*cos(t))+.819*sin(PI*u)*v
       const y=3.664+4.172*v+1.36*cos(PI*k)-1.552*sin(v*PI)+.567*sin(PI*u)*v+delta
       return [x,y,z]
    }
    for(let k=0;k<n;k++)for(let j=0;j<n;j++){
      const a=k/n,c=(k+1)/n,d=j/n,e=(j+1)/n
      const p=point(a,d),v=point(a,e),r=point(c,e),s=point(c,d)
      plate.quad(p,v,r,s,i%2===1?0xffd685:0xf8fbff)
      plate.quad(s,r,v,p,i%2===1?0xe78152:latte)
      if(k===0||i===6&&k===n-1)kit.pipe(p,v,.092,navy)
      if(j===n-1){
         kit.pipe(v,r,.131,white,pearl)
         kit.pipe(point(a,e,-.069),point(c,e,-.069),.081,0xffb44f,lit)
      }
    }
    if(i===0||i===6||i===3){
       const foot=point(.5,0)
       const x=foot[0]*1.35,z=-4.506
       kit.pipe([x,.344,z],foot,.304,night,satin,9,.192,true)
       kit.pipe([x,2.467,z],point(.5,.39,-.084),.151,bronze)
       q.solid(x,z,.63,.639,4.323,0,'column')
    }
    const light=point(.5,.741,-.346)
    if(lod!==2){
      q.put('ball',...light,.391,.412,.463,night,'metal')
      q.rod(light[0],light[1]-.15,light[2],.147,.111,i%2?0xffb379:aqua,'lit')
    }
    if(i%2===1)q.anchor('light',...light,0,{fixture:'canopy',color:i===3?0xffc875:0xc9efff,power:22.6,reach:9.35})
 }
 for(let j=-9;j<=9;j++){
    const x=j*.469,z=-4.358+.025*x*x,H=2.73+1.158*sin(j*.47)**2
    q.box(x,.526+H*.5,z,.419,H,.327,j%2===0?night:0x2a6989,'metal',.189*sin(j*.3))
    if(lod<2)q.box(x,.677+H*.5,z+.188,.05,H*.742,.031,j%2===0?bronze:aqua,'lit')
 }
 q.box(0,2.673,-3.401,6.347,1.17,.24,navy,'metal')
 if(lod!==2)waypanel(q,'上庭圆舞台','UPPER PARK    /    OPEN AIR',6.036,1.104,2.673,-3.269,1,'Live')
 // The sole surface and collision are kept independent of the canopy LOD.
 q.solid(0,-4.13,8.94,.653,4.183,0,'screen')
 for(const s of [-1,1]){
    const p=q.at(s*6.365,.517,-.571,-s*.259)
    p.box(0,.724,0,.756,1.44,.648,0x14263c,'rubber')
    p.solid(0,0,.76,.655,1.451,0,'speaker')
    if(lod!==2)for(const y of [.436,1.05]){
       p.rod(0,y,.331,.275,.042,0x637887,'metal',PI*.5,0,true)
       p.rod(0,y,.364,.212,.041,0x161831,'grate',PI*.5,0,true)
       p.rod(0,y,.392,.081,.057,navy,'metal',PI*.5)
    }
 }
 kit.put()
}
function rows(b,h,lod){
 const p=dimension(h.outline),q=b.at(h.x,h.y,h.z,h.id==='S037'?0:PI)
 const width=p.w-.269,d=p.d-.167
 const groups=Math.round(width/7.686),row=max(3,Math.floor(d/1.089))
 const L=width/groups,depth=d/row
 const tint=h.id==='S037'?0x468ed1:h.id==='S018'?0xa45444:0x287778
 for(let k=0;k<groups;k++){
   const offset=(k+.5-groups*.5)*L
   for(let i=0;i<row;i++){
      const w=L-1.429,y=i*.327+.435,z=d*.5-(i+.5)*depth
      const p=q.at(offset,0,z)
      p.solid(0,0,w,depth,y,0,'seat')
      p.box(0,y*.5-.079,0,w,y-.038,depth+.017,i%2?0xc3c1bc:0xdadad7,'stone')
      p.box(0,y-.09,0,w+.054,.155,depth+.033,i%2?tint:night,'metal')
      if(!lod){
         for(let j=0;j<6;j++)p.box(0,y-.018,(j-2.5)*depth/6,w-.013,.063,depth/6-.013,j%3===0?honey:birch,'wood')
         p.box(0,y-.153,depth*.5+.01,w-.261,.046,.03,0xffd178,'lit')
      }else p.box(0,y-.015,0,w-.014,.063,depth-.013,birch,'wood')
      if(i===0)for(let j=-1;j<=1;j++){
         p.anchor('bench',j*w*.289,0,depth*.5-.23,0,{action:'sit',title:'坐在看台上',seatHeight:y})
      }
      if(i===row-1){
         p.box(0,y+.592,-depth*.344,w,.089,.079,night,'metal')
         for(let k=-2;k<=2;k++)p.rod(w*.236*k,y+.263,-depth*.344,.043,.683,night,'metal')
         p.box(0,y+.122,-depth*.359,w,.133,.177,tint,'paint')
      }
   }
 }
}
export function forum(b,h,lod){
 if(h.name==='曲面坐阶'||h.id==='S016'){seats(b,h,lod);return true}
 if(h.id==='S002'){auditorium(b.at(h.x,h.y,h.z),h,lod);return true}
 if(h.k==='bleacher'){rows(b,h,lod);return true}
 return false
}
