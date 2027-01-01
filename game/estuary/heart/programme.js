// A compact theatre season sheet serves the foyer boxes, the chamber
// recital room and the music shop. All plates use the same four frames.
import {decalText} from '../../library/kit.js'
import {drawOnce} from './ink.js'
import {P,T,sin,cos,white,navy,bronze,satin,pearl,tube} from './form.js'

const programme=[
 ['弦月室内乐','CRESCENT','#272562','#ecc063','#54deef'],
 ['海风爵士夜','SEA JAZZ','#153678','#ff7136','#ffc143'],
 ['电子脉冲','PULSE','#085975','#64edf9','#f7f46c'],
 ['深海组曲','MOONRISE','#38166f','#f54687','#ffd65b']
]
let catalogue
export function score(){
 if(catalogue)return catalogue
 return catalogue=drawOnce('Estuary / Recital season',1024,416,g=>{
   for(const [j,[title,word,ink,main,accent]]of programme.entries()){
      g.save();g.translate(j*256,0)
      g.beginPath();g.rect(0,0,256,416);g.clip()
      const spot=(x,y,r,c)=>{g.beginPath();g.arc(x,y,r,0,T);g.fillStyle=c;g.fill()}
      const line=(x,y,a,b,w,c)=>{
         g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.strokeStyle=c;g.lineWidth=w;g.stroke()
      }
      g.fillStyle=ink;g.fillRect(0,0,256,416)
      g.fillStyle=main;g.fillRect(19,21,37,5)
      decalText(g,'潮  音  季',181,24,16,accent,106,850)
      if(!j){
         spot(116,158,89,main);spot(148,141,74,ink)
         for(let i=0;i<4;i++){
            line(130+19*i,87,130+19*i,211+8*i,3,accent)
            spot(130+19*i,211+8*i,6,accent)
         }
         for(let i=0;i<6;i++)spot(32+29*i,63+18*cos(i),3,'#fff9c5')
      }else if(j===1){
         spot(132,156,103,accent)
         for(let i=0;i<13;i++){
            const x=14+i*19
            line(x,191+58*sin(i*.562),x,111+62*sin(i*.563+.234),14,i%3===1?main:ink)
         }
         for(let k of [-1,1])spot(127+58*k,166+54*k,16,main)
      }else if(j===2){
         g.save();g.translate(130,163);g.rotate(-.336)
         for(let i=0;i<11;i++){
            const x=20*i-100,v=32+61*sin(i*.7)**2
            line(x,-v,x,v,10,i%3===0?accent:main)
            spot(x,v+19,4,'#fff')
         }
         g.restore()
      }else{
         spot(130,152,96,main);spot(167,131,82,ink)
         for(let i=0;i<11;i++){
            g.beginPath();g.moveTo(-9,201+i*6)
            g.bezierCurveTo(103,323,122,48+17*i,281,122+13*i)
            g.strokeStyle=i%3?accent:'#31ecff';g.lineWidth=i%3?2:6;g.stroke()
         }
      }
      decalText(g,title,128,302,39,'#fff',207,900)
      decalText(g,word,128,347,26,accent,201,850,'Arial')
      line(28,379,136,379,4,main)
      for(let i=0;i<4;i++)line(166+i*16,388,171+i*16,370,5,accent)
      g.restore()
   }
 },{bright:1.704})
}
export function poster(m,w,s,y,height,id,d=.258){
 const {lod}=m
 if(lod===2)return
 const half=height*.303,foot=y-height*.5,top=y+height*.5
 const a=s-half,c=s+half
 const options={uv:(u,v)=>[(id+.013+.974*(u-a)/(c-a))*.25,.012+.976*v]}
 w.panel(m.page(score()),d,foot,height,white,a,c,options)
 const base=m.page(satin)
 const left=a-.083,right=c+.083,under=foot-.071,over=top+.071
 const face=d-.047,back=-.018
 w.panel(base,face,under,over-under,navy,left,right)
 if(lod)return
 w.band(base,back,under,face,under,bronze,left,right)
 w.band(base,face,over,back,over,white,left,right)
 // Close each lightbox at the actual frontage, including curved sections.
 for(const side of [left,right]){
   const x=w.pos(side,back,under),z=w.pos(side,face,under)
   const X=w.pos(side,back,over),Z=w.pos(side,face,over)
   if(side===left)base.quad(x,z,Z,X,0xa7bdcb)
   else base.quad(z,x,X,Z,0xa7bdcb)
 }
 for(const u of [a-.048,c+.048]){
   m.pipe(w.pos(u,d-.016,foot-.067),w.pos(u,d-.016,top+.065),.041,0xc6cdd8,pearl,5)
 }
 w.panel(m.page(tube),d+.016,top+.023,.041,0xffebae,a-.073,c+.073)
}
