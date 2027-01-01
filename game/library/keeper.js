import * as T from 'three'
import {PI,TAU} from './kit.js'
import {finish} from '../pipeline/finish.js'
const paint=0xe54a38,lime=0xfff4e1,iron=0x28404c,copper=0x448281,cream=0xf5e0c7
const glass=0x304f61
const skins=new Map()
function turned(b,y,top,base,h,c,mat='paint',count=40){
 const tag=[top,base,h,count].join('/')
 let g=skins.get(tag)
 if(!g){g=new T.CylinderGeometry(top,base,h,count);skins.set(tag,g)}
 b.put(g,0,y,0,1,1,1,c,mat)
}
function rail(b,y,r,n,simple){
 for(let i=0;i<n;i++){
  const a=TAU*i/n,d=a+TAU/n
  const x=r*Math.sin(a),z=r*Math.cos(a)
  b.rod(x,y+.59,z,.029,1.183,iron,'metal')
  for(const offset of simple?[1.136]:[.586,1.136])b.line([x,y+offset,z],[r*Math.sin(d),y+offset,r*Math.cos(d)],.033,iron,'metal')
 }
}
function house(b,low){
 b.box(0,.06,0,7.45,.563,5.43,0xc3c2b4,'stone')
 b.box(0,2.116,0,7.22,3.704,5.14,0xffefd4,'stucco')
 b.box(0,.456,0,7.31,.423,5.24,copper,'paint')
 const roof=finish('roof')
 for(const s of [-1,1]){
   b.box(0,4.255,s*1.518,7.973,.242,3.303,0xe37856,roof,0,0,s*.348)
   b.box(0,3.778,s*3.033,8.01,.161,.154,lime,'paint')
   b.box(3.465*s,2.16,0,.364,3.786,5.326,lime,'concrete')
   const p=b.at(0,0,s*2.586,s===1?0:PI)
   for(const x of [-2.273,0,2.273]){
     const y=x?2.188:1.578,h=x?1.359:2.523
     p.box(x,y,.098,1.287,h,.207,x?glass:copper,'paint')
     p.box(x,y+.5*h,.212,1.398,.147,.436,cream,'concrete')
     if(!low){
      for(const j of [-1,1])p.box(x+.637*j,y,.232,.119,h+.084,.177,lime,'paint')
      p.box(x,y,.234,.058,h,.101,lime,'metal')
      p.box(x,y,.229,1.23,.062,.097,lime,'metal')
     }
   }
   const g=b.at(3.51*s,0,.01,s*PI*.5)
   g.box(0,2.486,.168,1.23,1.179,.146,glass,'coat')
   g.box(0,4.493,.076,1.521,1.44,.149,cream,'stucco',0,PI*.25)
 }
 b.box(0,4.803,0,8.044,.183,.262,iron,'metal')
 b.box(-2.134,4.963,-1.038,.912,1.798,.988,lime,'stucco')
 b.box(-2.134,5.862,-1.038,1.097,.19,1.118,copper,'metal')
 b.solid(0,0,7.31,5.24,4.51,0,'keeper')
}
export function lantern(b,{lod=0}={}){
 const low=lod>0
 const p=b.at(-2.236,0,.677)
 turned(p,.114,3.67,4.232,.962,0xbcb4a1,'concrete')
 turned(p,.964,3.053,3.281,.913,copper,'paint')
 const segment=(a,h,c)=>turned(p,a+h*.5,2.97-(a+h)*.051,2.97-a*.051,h,c,'stucco')
 segment(1.386,4.614,lime);segment(6,2.42,paint);segment(8.42,4.71,lime);segment(13.13,2.313,paint);segment(15.443,2.327,lime)
 for(let i=0;i<4;i++){
   const y=3.113+3.947*i,r=2.97-y*.051
   for(let j=0;j<3;j++){
    const q=p.at(0,0,0,j*TAU/3+.496*(i%2))
    q.rod(0,y,r,.397,.118,lime,'coat',PI*.5,0,true)
    q.rod(0,y,r+.064,.293,.091,glass,'coat',PI*.5,0,true)
    if(!low)for(const k of [0,1])q.box(0,y,r+.115,.057,.576,.065,lime,'metal',0,k*PI*.5)
   }
 }
 p.box(0,1.921,2.913,1.469,2.499,.28,copper,'paint')
 for(let k=0;k<3;k++)p.box(0,(3-k)*.119,3.606+k*.363,1.514,.262,.548,cream,'concrete')
 turned(p,17.653,3.082,2.113,.733,cream,'concrete')
 turned(p,18.161,3.17,3.17,.313,paint,'paint')
 rail(p,18.315,3.075,low?12:22,low)
 turned(p,18.844,1.728,1.814,1.106,lime)
 turned(p,19.433,1.956,1.956,.239,iron,'metal')
 turned(p,20.674,1.161,1.161,2.276,0xffdb92,'lit')
 for(let k=0;k<12;k++){
   const d=k/12*TAU
   p.rod(Math.sin(d)*1.667,20.697,Math.cos(d)*1.667,.071,2.352,iron,'metal')
 }
 if(!low)for(let k=0;k<9;k++)p.rod(0,19.68+k*.249,0,1.246+.242*Math.sin(k/8*PI),.173,0xffefbe,'neon',0,0,true)
 turned(p,21.942,2.178,2.196,.292,iron,'metal')
 turned(p,22.636,.316,2.176,1.15,paint,'coat')
 p.put('ball',0,23.265,0,.65,.69,.65,0xe3ca8b,'brass')
 p.rod(0,24.19,0,.034,1.931,iron,'metal')
 p.anchor('light',0,20.886,0,0,{power:16.6,reach:6.952,color:0xffd391,fixture:'neon'})
 p.solid(0,0,6.3,6.3,23.71,0,'lighthouse')
 house(b.at(4.269,0,-.54),low)
 b.box(1.483,-.738,.251,15.936,1.742,9.025,0xcdb99d,'concrete')
 for(const s of [-1,1]){
  b.box(1.47,.13,.25+s*4.456,15.793,.23,.214,cream,'stone')
  for(let i=0;i<=10;i++)b.rod(-6.312+i*1.55,.699,.251+s*4.437,.052,1.079,iron,'metal')
  b.box(1.39,1.219,.25+s*4.437,15.743,.068,.071,lime,'coat')
 }
}
