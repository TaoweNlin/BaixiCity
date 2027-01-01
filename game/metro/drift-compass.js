import * as T from 'three'
import {reliefSheet,periodicNoise} from '../pipeline/relief-sheet.js'
import {seed,step,PI,sin,cos} from './region.js'

let bronze
function dial(){
 if(bronze)return bronze
 const size=1024,c=document.createElement('canvas')
 c.width=c.height=size
 const g=c.getContext('2d',{willReadFrequently:true}),r=seed(888121),metal=reliefSheet(size,size),noise=periodicNoise(r)
 const engraved='#312f2e',dark='#47524e',pale='#d4b37b',brass='#aa8352',red='#c96a46'
 g.translate(512,512)
 function ring(radius,color,width=0){
    g.beginPath();g.arc(0,0,radius,0,2*PI)
    if(width){g.strokeStyle=color;g.lineWidth=width;g.stroke()}
    else{g.fillStyle=color;g.fill()}
 }
 function letter(s,a,y,ink,family='Georgia'){
    g.font='bold '+a+'px '+family+', "Microsoft YaHei"'
    g.textAlign='center';g.textBaseline='middle';g.fillStyle=ink;g.fillText(s,0,y)
 }
 function wedge(points,ink){
    g.fillStyle=ink;g.beginPath();for(const q of points)g.lineTo(...q)
    g.closePath();g.fill();g.strokeStyle='#3e3b31';g.lineWidth=2;g.stroke()
 }
 g.fillStyle='#4c473b';g.fillRect(-512,-512,1024,1024)
 ring(506,brass);ring(500,pale,3);ring(491,engraved);ring(481,brass,4);ring(472,dark)
 for(let i=0;i<360;i++){
    g.save();g.rotate(i*PI/180)
    g.fillStyle=i%5?brass:pale
    const w=i%15?i%5?1.7:3:5
    g.fillRect(-w*.5,-466,w,i%15?i%5?12:22:38)
    if(i%30===0&&i%90!==0)letter(i,25,-396,pale)
    if(i%15===0){
       g.translate(0,-491);ring(5,engraved);ring(3.4,pale)
    }
    g.restore()
 }
 ring(425,brass,3);ring(365,pale,2);ring(351,brass,6);ring(345,engraved)
 for(let i=0;i<4;i++){
    g.save();g.rotate(i*PI*.5)
    letter('NESW'[i],54,-391,i?pale:'#f6a06d')
    g.rotate(PI*.25);letter(['NE','SE','SW','NW'][i],24,-313,brass)
    g.restore()
 }
 ring(283,brass,2);ring(197,brass,2);ring(105,brass,7)
 for(let i=0;i<16;i++){
    g.save();g.rotate(i*PI*.125);g.fillStyle='#856e48'
    g.fillRect(-1.5,-348,3,245)
    if(i%2){
       wedge([[0,-202],[21,-88],[-21,-88]],brass)
    }
    g.restore()
 }
 for(const step of [1,0])for(let i=0;i<4;i++){
    g.save();g.rotate((i+.5*step)*PI*.5)
    const a=step?254:346,d=step?43:61
    wedge([[0,-a],[d,-d],[0,0]],step?'#a78353':brass)
    wedge([[0,-a],[0,0],[-d,-d]],step?'#d8bd86':i===0?red:pale)
    g.restore()
 }
 ring(56,engraved);ring(51,brass,5)
 letter('446',30,0,pale)
 const pixels=g.getImageData(0,0,size,size).data
 for(let v=0;v<size;v++)for(let u=0;u<size;u++){
    const k=u+v*size,i=k*4,red=pixels[i],green=pixels[i+1],blue=pixels[i+2]
    const bright=step(88,169,red),age=noise(u*.025,v*.025)+noise(u*.158,v*.158)*.648
    const scratch=noise(.018*u,.791*v)
    const weather=.89+.29*age+.094*(r()-.5)+.092*scratch
    const oxide=step(.361,.586,age)*(.819-.374*bright)
    metal.pixel(k,red*weather*(1-.39*oxide),green*weather+23*oxide,blue*weather+16*oxide,
       .523*bright+.047*scratch+.11*age,1.,.621-.215*bright+.083*age,.293+.422*bright)
 }
 bronze=metal.bake('听风崖 · 黄铜方位盘',.814)
 return bronze
}
// Align true north independently of the board bearings. The dial sits
// flush enough for the walking surface to remain continuous.
export function windRose(t,yaw){
 const r=2.559,geo=new T.CircleGeometry(r,128)
 const uv=geo.attributes.uv
 for(let k=0;k<uv.count;k++)uv.setY(k,1-uv.getY(k))
 geo.rotateX(-PI/2)
 const face=new T.Mesh(geo,dial())
 face.receiveShadow=true;face.name='东岭 · 446 米黄铜罗盘'
 t.attach(face,0,.007,0,-yaw)
 t.rod(0,-.021,0,r+.031,.053,0x514332,'metal',0,0,true)
 for(let j=0;j<96;j++){
    const a=PI*j/48,b=PI*(j+1)/48
    const d=r+.053
    t.line([sin(a)*d,.003,cos(a)*d],[sin(b)*d,.003,cos(b)*d],.009,0xba965d,'metal',true)
 }
}
