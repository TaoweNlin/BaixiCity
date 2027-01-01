import {PI,foot} from './kit.js'
import {flowers} from './wares.js'
const steel=0x283945,gold=0xd59952
export function buckets(b,{seed=1,lod=0,p,tint}={}){
  const tone=tint??(p?.brand.structure||0x9c5639)
  b.box(0,.201,0,1.409,.387,.6,tone,'wood')
  for(let i=0;i<4;i++)b.box(0,.083+.087*i,.32,1.364,.058,.056,0xb97b4d,'wood')
  for(let i=-1;i<2;i++){
    b.box(i*.48,.381,0,.453,.064,.629,gold,'metal')
    flowers(b.at(i*.458,.421,0),seed+9*i,lod,1.267)
  }
  b.solid(0,0,1.463,.624,1.046,0,'flower')
  if(!lod)foot(b,0,0,1.912,.914)
}
export function bikePost(q,lod=0){
 const a=q.at(0,0,0)
 a.rod(0,1.042,0,.031,2.088,steel,'metal')
 a.rod(0,.136,0,.074,.332,steel,'metal')
 a.box(0,1.834,0,.544,.431,.064,0x236c89,'paint')
 if(!lod)for(const s of [-1,1]){
    a.put('ring',s*.127,1.812,.045,.154,.154,.1,0xffffff,'paint')
    a.line([s*.127,1.81,.046],[0,1.955,.046],.009,0xffffff)
    a.line([s*.127,1.81,.046],[0,1.81,.046],.009,0xffffff)
 }
 a.solid(0,0,.12,.12,2.08,0,'sign')
}
