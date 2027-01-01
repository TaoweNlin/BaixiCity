import * as T from 'three'
import {drawOnce,decalText,PI,TAU} from '../library/kit.js'
const paints=[
 ['#155ee9','#0ad4f7','#ff4c89','#ffdd43','#fd9d42'],
 ['#fe396c','#105add','#ffe042','#24d2f6','#2354c9'],
 ['#ffb82a','#fe6254','#1977df','#33d9f5','#e03794'],
 ['#00bea2','#17dded','#fb436d','#fbdf4f','#3865ef'],
 ['#3e379a','#fe782d','#17d0e4','#fafe80','#3889ef'],
 ['#ff7530','#d23f8f','#ffeb59','#36cbe1','#3043d8']
]
const white=0xffffff,navy=0x273a59,lights=0xeef9ff
const loop=(g,x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()}
function wave(g,x,y,w,h,color,v=0){
 g.beginPath();g.moveTo(x,y+h)
 g.bezierCurveTo(x+w*.26,y+h*.55,x+w*.13,y+h*.052,x+w*.69,y+h*.213)
 g.bezierCurveTo(x+w*.81,y+h*.25,x+w*.91,y+h*.12,x+w,y)
 g.lineTo(x+w,y+h*1.4);g.lineTo(x,y+h*1.4);g.closePath()
 g.fillStyle=color;g.fill()
}
export function festivalArt(style){
 const p=paints[style%paints.length]
 return drawOnce('潮光旗 / '+style,256,704,(g,w,h)=>{
   g.fillStyle='#fdf7e9';g.fillRect(0,0,w,h)
   loop(g,-73,-12,254,p[0]);loop(g,212,242,107,p[3])
   g.save();g.translate(113,371);g.rotate(.471)
   for(const [x,y,W,H,k]of [[-133,27,370,263,1],[-95,109,375,296,2],[-93,161,372,286,0]])wave(g,x,y-129,W,H,p[k])
   g.restore()
   g.fillStyle=p[0];g.fillRect(0,584,w,130)
   g.lineCap='round';g.lineWidth=19
   for(let i=0;i<3;i++){
      g.strokeStyle=i===1?p[4]:'#fff'
      g.beginPath();g.moveTo(-8,542+39*i);g.quadraticCurveTo(116,487+34*i,269,346+54*i);g.stroke()
   }
   loop(g,32,301,11.5,p[3]);loop(g,85,324,7.5,p[2])
   g.lineWidth=8;g.strokeStyle='#fff'
   g.beginPath();g.arc(82,87,48,.24,PI*1.84);g.stroke()
   g.beginPath();g.moveTo(53,99);g.bezierCurveTo(77,82,92,109,108,72);g.bezierCurveTo(84,90,75,54,53,99);g.fillStyle='#fff';g.fill()
   decalText(g,'白汐',96,179,52,'#fff',179,950)
   decalText(g,'B A I X I    •    0'+(style+1),128,631,24,'#fff',222,940,'Arial')
   decalText(g,'COAST  FESTIVAL',128,664,14.7,'#fff',205,760,'Arial')
 },{bright:1.84})
}
let cloth
function textile(){
 if(cloth)return cloth
 const q=new T.PlaneGeometry(1,1,5,12)
 const p=q.attributes.position
 for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),v=.5-y
    p.setXYZ(i,x+.021*Math.sin(v*7.75)*v,y+.023*x*Math.sin(v*11),(.049*Math.sin(v*8.82+x*2.45)+.041*Math.sin(5.69*v))*Math.sin(v*PI))
 }
 q.computeVertexNormals()
 cloth=q;return q
}
export function flag(b,x,y,z,w,h,style=0,turn=0){
 const mat=festivalArt(style),a=b.at(x,y,z,turn),g=textile()
 for(const j of [0,1])a.put(g,0,0,j?-.019:.019,w,h,1,white,mat,0,j?PI:0)
}
export function festivalPole(b,{lod=0,seed=0,solo=false,style=seed%6,s=1,short=false}={}){
 const height=short?4.852:6.227
 b.rod(0,height*.5,0,.066,height,navy,'metal')
 b.rod(0,.42,0,.111,.84,navy,'metal')
 b.rod(0,.21,0,.164,.425,0x486986,'metal')
 b.rod(0,.081,0,.241,.152,0xadbacb,'stone')
 b.rod(0,.79,0,.116,.066,0xffcc57,'lit')
 b.rod(0,height-.048,0,.101,.201,0x7194aa,'metal')
 if(lod<2){
   const fin=b.at(0,height-.556,0,.25*s)
   for(const angle of [0,.371,.725]){
      const t=fin.at(0,0,0,angle*s)
      t.box(0,.104,.445,.069,.061,.914,0xd5eef3,'metal',0,0,-.267)
   }
   fin.put('ball',.154*s,.253,.708,.701,.137,.642,0xdaf2fe,'metal')
   fin.put('ball',.154*s,.194,.708,.643,.105,.591,lights,'neon')
 }
 if(!solo){
   const a=b.at(0,0,0,PI*.5),y=height-1.977
   flag(a,.662*s,y,0,.948,2.565,style)
   for(const h of [y+1.318,y-1.318]){
      a.box(.609*s,h,0,1.218,.056,.061,0xc4dfe7,'metal')
      a.rod(0,h,0,.091,.137,0xf5fcfc,'metal')
      a.put('globe',1.231*s,h,0,.09,.096,.094,0xffbf43,'lit')
   }
 }
}
