import {Build,PI,seeded} from './kit.js'
import {finish} from '../pipeline/finish.js'
import {glowTube,channelLetters} from './letters.js'
import {scatter} from './arbor.js'
const ink=0x202c3a,mint=0x94e5d7,red=0xc54233,rust=0x8d3322,cream=0xffdeb6
const steel=0x85969d,wood=0xb37142
const face=glowTube()
const angle=-.18,axis=[399.814,0,-60.148,angle]
function scroll(p,color,lit,lod){
 p.rod(0,0,0,.174,.381,color,lit,0,0,true)
 p.put('ball',0,.177,0,.341,.149,.341,color,lit)
 p.put('ball',0,-.177,0,.341,.149,.341,color,lit)
 for(const k of [-1,1])p.rod(0,k*.229,0,.109,.051,ink,'coat')
 p.rod(0,-.321,0,.036,.13,red,'cloth')
 if(lod===0){
   for(let k=-3;k<=3;k++)p.rod(0,k*.051,0,.175,.006,rust,'metal',0,0,true)
   p.rod(0,-.249,0,.061,.017,0xc78c3b,'metal')
 }
}
function gate(t,lod){
 for(const s of [-1,1]){
   const p=t.at(s*1.711,0,0)
   p.box(0,1.873,0,.187,3.861,.161,rust,'metal')
   p.box(0,.308,0,.251,.628,.236,ink,'coat')
   p.box(0,.041,0,.337,.128,.313,steel,'concrete')
   p.solid(0,0,.309,.301,3.96,0,'post')
   for(const y of [.616,2.841,3.788])p.box(0,y,0,.239,.065,.235,0xcda246,'metal')
   p.line([0,2.576,0],[-s*.623,3.239,0],.055,ink,'coat',true)
   p.rod(0,4.202,.031,.021,1.047,steel,'metal')
   p.rod(0,4.67,.031,.079,.217,ink,'coat')
   p.put('ball',0,4.982,.031,.388,.507,.388,s>0?mint:cream,face)
   p.box(0,4.264,.031,.474,.126,.252,red,'coat')
   if(!lod){
     p.rod(0,3.622,.162,.042,.08,0xe1a352,'metal',PI*.5)
     p.rod(0,.527,.121,.019,.037,silver,'metal',PI*.5)
   }
 }
 t.box(0,3.475,0,3.93,.741,.223,ink,'coat')
 t.box(0,3.866,0,4.023,.101,.319,red,'coat')
 t.box(0,3.097,0,3.941,.062,.242,rust,'coat')
 t.box(0,3.041,.029,3.523,.038,.109,cream,'lit')
 t.solid(0,0,3.936,.291,.934,3.01,'gate')
 t.boxes.at(-1).mask=2
 for(const s of [-1,1]){
   const p=t.at(0,3.475,.122*s,s<0?PI:0)
   p.box(-1.498,-.014,0,.674,.59,.041,s===1?red:green,'coat')
   if(lod!==2){
      channelLetters(p,s===1?'杏 花 夜 集':'17 路 车 站',.196,.088,.043,2.276,.316,.041,0xffdeb4,{weight:630})
      channelLetters(p,s===1?'W A V E    /    F M   8 8 . 7':'X I N G H U A    /    1 7',.232,-.183,.046,2.298,.093,.029,mint,{weight:630})
      channelLetters(p,s===1?'FM':'17',-1.498,-.013,.061,.482,.25,.037,0xffe7c7)
   }
   p.box(1.662,0,0,.293,.056,.096,cream,'lit')
   p.box(1.663,.081,0,.058,.214,.089,cream,'lit',0,.745)
   p.box(1.766,.081,0,.058,.214,.089,cream,'lit',0,-.745)
 }
 t.anchor('light',0,2.837,0,0,{fixture:'canopy',reach:4.861,power:7.179,color:0xff9253})
}
const green=0x216951,silver=0xa0a4a1
export function lanternPass(b,{lod=0}={}){
 const r=seeded(35079)
 const t=b
 // A broad entry narrows as the adjoining buildings converge.
 for(let j=0;j<5;j++){
    const w=4.924-j*.437
    const z=9.242-j*4.82
    t.box(0,-.026,z,w,.064,4.821,0xb9ac9b,finish('bricks'))
    for(const s of [-1,1]){
       const x=s*(w*.5-.104)
       t.box(x,.014,z,.156,.021,4.82,steel,'metal')
       if(!lod)for(let k=-10;k<10;k++)t.box(x,.026,z+.241*k,.112,.01,.061,ink,'coat')
    }
 }
 t.box(0,.009,-.526,.365,.011,24.313,0xfbf2e4,finish('guide'))
 gate(t.at(0,0,10.141),lod)
 for(const [i,[z,w,y]] of [[5.974,4.428,4.12],[1.654,4.04,4.512],[-3.423,3.78,4.166],[-8.84,3.373,4.561]].entries()){
   const p=t.at(0,0,z)
   for(const s of [-1,1]){
      p.box(s*w*.49,y,0,.661,.064,.072,ink,'metal')
      p.box(s*w*.531,y+.024,0,.12,.366,.173,steel,'metal')
   }
   const n=6
   const point=f=>[(f-.5)*w,y-Math.sin(f*PI)*.579,.133*Math.sin(PI*f)]
   for(let j=0;j<n;j++){
      p.line(point(j/n),point((j+1)/n),.015,ink,'metal')
      if(j===0||j===5)continue
      const [x,h,d]=point((j+.5)/n)
      p.rod(x,h-.091,d,.013,.212,ink,'metal')
      scroll(p.at(x,h-.379,d),(i+j)%3?0xff6542:0xffdfb1,face,lod)
   }
   p.anchor('light',0,y-1.136,0,PI,{color:i%2?0xffbf6d:0xff8b60,fixture:'canopy',reach:5.814,power:7.83})
 }
 if(lod===0){
   for(let i=0;i<7;i++){
     const q=t.at((i%2?1:-1)*(1.24+.1*r()),.016,9.137-r()*19)
     scatter(q,{kind:'cherry',seed:3+i,count:19,rx:.27,rz:.614,y:0,off:0})
   }
   for(const s of [-1,1]){
    const top=t.at(s*1.649,3.036,9.71)
    top.box(0,-.498,0,.084,.965,.194,red,'metal')
    top.put('ball',0,-.979,0,.19,.19,.19,cream,'lit')
   }
 }
 return b
}
export function backPassage(town){
 const make=lod=>{
    const a=new Build()
    lanternPass(a.at(...axis),{lod})
    return a.finish({name:'纸灯巷 / '+lod})
 }
 town.store(town.cells.add({id:'alley.paper',x:axis[0],y:1.797,z:axis[2],radius:13.953,reach:151,mid:82,high:37.2,make}))
 town.map.push({shape:'rect',kind:'quay',x:axis[0],z:axis[2],w:3.493,d:24.54,yaw:angle})
}
