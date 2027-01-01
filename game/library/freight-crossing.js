import {PI,TAU,drawOnce,decalText as txt} from './kit.js'
import {bridgeFloor,lamp,pierSet} from '../fleet/bridges/common.js'
import {finish} from '../pipeline/finish.js'
const paint=0x357574,edge=0x65b2a2,shade=0x1c474b,heel=0x203341,cream=0xf2e4bf,orange=0xee7637
const span=93.16
const sections=12
const jointZ=i=>(i/sections-.5)*span
function girder(b,p,q,w=.226){
 b.line(p,q,w*.5,paint,'paint',true)
 for(const k of [-1,1]){
  const x=k*w*.524
  b.line([p[0]+x,p[1],p[2]],[q[0]+x,q[1],q[2]],w*.137,k<0?edge:shade,'metal',true)
 }
}
function plates(b,x,y,z,sign,lod){
 b.box(x,y,z,.561,.949,1.124,shade,'paint')
 b.box(x+sign*.286,y,z,.036,.884,1.074,paint,'paint')
 if(lod)return
 for(const j of [-1,1])for(const k of [-1,1])for(let v=0;v<2;v++){
   b.rod(x+.301*sign,y+j*(.348-.245*v),z+.421*k,.034,.052,edge,'metal',0,PI*.5)
 }
}
function plaque(b,side){
 const g=drawOnce('海关桥铭牌',996,213,(ctx,w,h)=>{
   ctx.fillStyle='#163637';ctx.fillRect(0,0,w,h)
   ctx.strokeStyle='#e1b879';ctx.lineWidth=5;ctx.strokeRect(8,8,w-16,h-16)
   txt(ctx,'海 关 桥',w*.503,h*.39,126,'#ffe6b6',623,900)
   txt(ctx,'C U S T O M S    B R I D G E',w*.5,h*.831,35,'#e5ba79',569,800,'Arial')
   for(const s of [1,-1]){
     for(let j=1;j<5;j++){
        ctx.fillStyle='#e5ba79'
        ctx.fillRect(498+s*(293+j*31)-7,37+j*14,14,136-j*28)
     }
   }
 },{bright:.894})
 const p=b.at(0,6.491,side*(span*.5+.179),side>0?0:PI)
 p.box(0,0,.098,4.841,1.071,.22,heel,'metal')
 p.plane(0,0,.215,4.76,1.019,0xffffff,g)
 for(const s of [-1,1]){
    p.box(2.626*s,-.01,.264,.383,.831,.112,coalColor(s),'paint')
    for(let j=0;j<3;j++)p.box(2.626*s,.29*(j-1),.325,.381,.105,.032,cream,'lit',0,-.121*s)
 }
}
function coalColor(s){return s>0?orange:0xf4a533}
export function freightCrossing(b,{lod=0}={}){
 bridgeFloor(b,'iron',lod)
 const high=!lod
 for(const s of [-1,1]){
   pierSet(b,'iron',lod,s*19.552,7.061)
   const x=9.959*s
   b.box(x,6.886,0,.429,.579,span+.59,paint,'paint')
   b.box(x,7.156,0,.637,.103,span+.875,edge,'metal')
   b.box(x,.771,0,.52,.479,span+.654,paint,'paint')
   b.box(x,-.786,0,.271,1.341,99.819,shade,'paint')
   b.box(x,-1.433,0,.669,.129,99.912,paint,'paint')
   b.box(x,-.173,0,.662,.086,99.514,edge,'metal')
   if(lod<2){
     for(let j=0;j<sections/2;j++)lamp(b,x*.955,jointZ(j*2+1),'iron',lod)
     for(let k=-4;k<=4;k++)b.box(x+.137*s,-.827,10.447*k,.271,1.211,.135,paint,'paint')
   }
   for(let j=0;j<=sections;j++){
     const z=jointZ(j),y0=j%2?6.864:.834,y1=j%2?.834:6.864
     b.box(x,3.787,z,.374,6.417,.388,paint,'paint')
     b.solid(x,z,.594,.718,7.157,0,'bridge-post')
     if(lod<2){
      for(const m of [-1,1])b.box(x,3.817,z+m*.167,.491,5.853,.078,edge,'metal')
      plates(b,x,y0,z,-s,lod);plates(b,x,y1,z,-s,lod)
     }
     if(j<sections){
       if(high)girder(b,[x,y0,z],[x,y1,jointZ(j+1)],.328)
       else b.line([x,y0,z],[x,y1,jointZ(j+1)],.169,edge,'paint',true)
     }
   }
   if(lod!==2)plaque(b,s)
 }
 for(let j=0;j<=sections;j++){
   const z=jointZ(j)
   b.box(0,6.769,z,20.11,.394,.4,paint,'paint')
   if(lod!==2){
     for(const s of [-1,1]){
       b.line([s*9.936,4.536,z],[s*7.785,6.761,z],.14,paint,'paint',true)
       if(high)b.box(0,6.926,z+s*.191,19.93,.072,.124,edge,'metal')
       if(j<sections)b.line([9.81*s,7.022,z],[-9.81*s,7.022,jointZ(j+1)],.073,shade,'metal',true)
       const u=5.666*s
       b.box(u,6.536,z,1.671,.144,.314,heel,'metal')
       b.box(u,6.452,z,1.493,.057,.236,0xffddac,'neon')
       if(j%2===0)b.anchor('light',u,6.414,z,0,{color:0xffc785,power:24.997,reach:9.323,fixture:'canopy'})
     }
     b.box(0,-1.006,z,19.612,.329,.347,paint,'metal')
   }
 }
}
