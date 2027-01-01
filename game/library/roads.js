import * as T from 'three'
import {PI,drawOnce,decalText as text,seeded,foot} from './kit.js'
import {bollard,trafficLight,streetlight} from './street.js'
const WHITE=0xdce2dc,GOLD=0xf1aa41,Y=-.039
const plane=(b,x,z,w,d,c,m='solid',h=Y+.006,yaw=0)=>b.plane(x,h,z,w,d,c,m,yaw,-PI/2)
const stencil=(key)=>{
 return drawOnce('road.'+key,192,384,(g,w,h)=>{
  const r=seeded(257)
  g.fillStyle='#f9f6e8';g.strokeStyle=g.fillStyle
  if(key==='arrow'){
    g.beginPath();g.moveTo(96,373);g.lineTo(22,231);g.lineTo(73,277);g.lineTo(73,20)
    g.lineTo(119,20);g.lineTo(119,277);g.lineTo(170,231);g.closePath();g.fill()
  }else if(key==='bus'){
   for(let i=0;i<2;i++)text(g,'慢行'[i],96,92+185*i,151,'#fff',170)
  }else{
   g.beginPath();g.ellipse(96,192,79,148,0,0,2*PI);g.lineWidth=13;g.stroke()
   g.save();g.scale(1,2);text(g,'30',96,96,108,'#fff',136,900,'Arial');g.restore()
  }
  g.globalCompositeOperation='destination-out';g.fillStyle='#ffffffaa'
  for(let i=0;i<1150;i++)g.fillRect(r()*w,r()*h,1+4*r(),3*r())
 },{transparent:true,unlit:false})
}
function hatch(b,x,z){
 const p=b.at(x,0,z)
 p.rod(0,Y+.002,0,.326,.012,0x131f29,'rubber',0,0,true)
 p.rod(0,Y+.012,0,.303,.012,0x495464,'grate',0,0,true)
 p.put('ring',0,Y+.016,0,.613,.613,.15,0x26313c,'metal',-PI/2)
 for(let i=0;i<3;i++)p.line([-.14,Y+.02,-.066+.058*i],[.14,Y+.02,-.066+.058*i],.008,0x192333,'metal',true)
}
export function crossing(b,{main=false,seed=1,lights=main}={}){
 // Each arm points out from the junction towards local +Z.
 for(let i=0;i<4;i++){
  const p=b.at(0,0,0,i*PI/2)
  const stop=9.36
  for(let j=-4;j<=4;j++)plane(p,j*.678,6.54,.405,3.26,WHITE,'paint')
  plane(p,1.53,stop,3.04,.294,WHITE,'paint')
  plane(p,1.62,13.08,1.02,3.125,WHITE,stencil('arrow'),Y+.008,PI)
  for(const s of [-1,1]){
   plane(p,s*3.578,6.53,.542,3.38,GOLD,'tactile',.0021)
   plane(p,s*6.58,3.53,3.39,.443,GOLD,'tactile',.0025)
   const x=s*3.14
   plane(p,x,6.48,.123,3.76,0xb9beb9,'paint')
  }
  if(lights)trafficLight(p.at(-3.991,0,-4.252),{axis:i%2?'ew':'ns'})
  if(main)bollard(p.at(-3.859,0,8.83))
 }
 hatch(b,-1.07,1.18);hatch(b,1.85,-11.25)
}
export function lane(b,{len=52,side=0,full=true}={}){
 // The local origin is the first crossing centre. Both intersections supply
 // their own zebra markings, so lanes can be stitched without double decals.
 for(const x of [-.073,.073])plane(b,x,len/2,.068,len-17.49,GOLD,'paint')
 for(const s of [-1,1]){
  plane(b,s*3.052,len*.5,.075,len-17.51,WHITE,'paint')
  const curb=3.282*s
  b.box(curb,-.038,len*.5,.158,.076,len-8.68,0x888e94,'concrete')
  for(let k=0;k<8;k++){
   const z=10+4.56*k
   if(full){
    b.box(curb,.0015,z,.18,.01,.025,0x303741,'rubber')
    plane(b,s*2.986,z+.25,.355,.75,0x242e3a,'grate',Y+.011)
    if(k%2===0)for(let j=0;j<7;j++)plane(b,s*2.993,z-.034+.09*j,.224,.036,0x121e30,'solid',Y+.016)
   }
  }
  if(full&&side!==2)plane(b,s*5.97,len*.5,.342,len-16.68,0xe1b560,'tactile',.003)
  if(side!==2)plane(b,s*4.82,len*.5,.086,len-16.61,0x778289,'concrete',.003)
  plane(b,s*1.602,len*.5-2.53*s,1.372,2.665,WHITE,stencil(s<0?'speed':'bus'),Y+.007,s<0?0:PI)
  if(full){
   const p=b.at(s*4.065,0,s<0?32:19,s<0?PI/2:-PI/2)
   streetlight(p,{flag:s===1})
  }
 }
}
export function paving(b,{block=52}={}){
 // Continuous asphalt below small raised pavement pads. No coincident horizontal seams.
 plane(b,0,-34,311,174,0x465369,'asphalt',Y)
 for(let i=-2;i<2;i++)for(let j=-2;j<1;j++){
  const x=(i+.5)*block,z=(j+.5)*block-(j===0?4.41:0),w=block-6.5,d=j===0?w-8.82:w
  b.box(x,-.056,z,w,.098,d,0x8994a1,'stone')
  for(const sign of [-1,1]){
   const p=b.at(x,0,z,sign<0?PI:0)
   p.box(0,-.854,d*.5,w,1.62,.06,0x596574,'concrete')
  }
 }
 for(let i=-1;i<=1;i++)for(let j=-1;j<1;j++){
  const x=i*block,z=j*block,p=b.at(x,0,z)
  crossing(p,{main:!i&&!j,seed:i*5+j+16})
  if(j<1)lane(p,{full:i===0,len:j===0?44:52})
  if(i<1)lane(p.at(0,0,0,PI/2),{full:j===0})
 }
 for(const s of [-1,1]){
  for(const k of [-1,0,1]){
   if(s<0)lane(b.at(k*block,0,s*block,PI),{full:false})
   if(k!==1)lane(b.at(s*block,0,k*block,s*PI/2),{full:false})
  }
 }
}
