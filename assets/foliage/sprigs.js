/* Small texture atlas for the canopy. 0..2 hold single serrate leaves,
 * 3 holds four hydrangea sepals, 4..7 contain cherry pollen and petals.
 * 8..11 hold leafy shoots, 12..15 distant drooping cherry sprays.
 * Every leaf and inflorescence uses local coords, shared between tree species.
 * Depth cutout and colour use the same wind field so the shadow follows it.
 */
import * as T from 'three'
import {hydrangeaMask} from './hydrangea.js'
import {seeded,TAU} from '../street/kit.js'
const cache={}
function blade(g,r,x,y,rot,len,half,bright=1,detail=false){
 g.save()
 g.translate(x,y);g.rotate(rot);g.scale(half,len)
 const bend=r()*.37-.19,n=detail?23:10
 const width=t=>Math.max(0,Math.sin(Math.PI*(t**.845)))**.785*(1.144-.268*t)
 const mid=t=>bend*t*t
 g.beginPath();g.moveTo(0,.989*.056);g.lineTo(.001,0)
 for(const s of [1,-1]){
   for(let i=0;i<n;i++){
    const f=(i+.42)/n,t=s>0?f:1-f
    const w=width(t)*(1+r()*.053)
    g.lineTo(mid(t)+s*(w+.037),-t)
    g.lineTo(mid(t)+s*(w-.056),-t-.012*s)
   }
   if(s===1)g.lineTo(mid(1.09),-1.096)
 }
 g.closePath()
 const k=bright*(.72+.27*r()),tone=(v,a=1)=>{
  const I=(u)=>Math.min(255,Math.round(v*k*u))
  return 'rgba('+I(1.04)+','+I(1)+','+I(.9)+','+a+')'
 }
 const f=g.createLinearGradient(-.89,.39,1,-.69)
 f.addColorStop(0,tone(136));f.addColorStop(.379,tone(200));f.addColorStop(.53,tone(239));f.addColorStop(.547,tone(186));f.addColorStop(.924,tone(255))
 g.fillStyle=f;g.fill()
 if(detail){
   g.clip()
   for(const s of [-1,1])for(let j=0;j<9;j++){
     const t=.073+j*.091,u=t+.158
     g.lineWidth=.016;g.strokeStyle=tone(251,.74)
     g.beginPath();g.moveTo(mid(t),-t);g.quadraticCurveTo(s*width(u)*.584,-t-.059,s*width(u)*.942+mid(u),-u);g.stroke()
   }
   for(let j=0;j<480;j++){
     const u=r()*2-1,v=-r()
     g.fillStyle=tone(r()>.51?255:103,r()*.37)
     g.fillRect(u,v,.012+r()*.051,.005+r()*.017)
   }
 }
 g.beginPath();g.moveTo(0,.055);g.quadraticCurveTo(.016,-.373,mid(.931),-.931)
 g.lineWidth=detail?.036:.055;g.strokeStyle=tone(259,.86);g.stroke()
 g.restore()
}
function flower(g,r,x,y,size,detail){
 g.save();g.translate(x,y);g.rotate(r()*TAU)
 const k=.876+.122*r(),t=Math.min(255,Math.floor(259*k)),h=k*(.938+.062*r())
 g.scale(size,.68*size+r()*.32*size)
 const f=g.createRadialGradient(0,0,0,0,0,.962)
 f.addColorStop(0,'#dc915a');f.addColorStop(.215,'#e5a697')
 f.addColorStop(.67,'rgb('+t+','+Math.floor(h*245)+','+Math.floor(t*.958)+')')
 f.addColorStop(.95,'rgb('+t+','+Math.floor(k*252)+','+Math.floor(t*.977)+')')
 g.fillStyle=f
 for(let i=0;i<5;i++){
  g.rotate(TAU/5)
  g.beginPath();g.moveTo(.022,.013)
  g.bezierCurveTo(-.458,-.135,-.568,-1.093,-.084,-.966);g.lineTo(0,-.852)
  g.bezierCurveTo(.161,-1.154,.82,-.548,.012,0);g.fill()
 }
 if(detail)for(let i=0;i<11;i++){
   g.rotate(TAU/11)
   g.fillStyle='#ffdc94';g.fillRect(-.045,.234+r()*.137,.055,.058)
 }
 g.restore()
}
function spray(g,r,petals,variant){
 const twist=(variant-1.5)*.126
 function grow(x,y,rot,l,w,n){
  const X=x+Math.sin(rot)*l,Y=y-Math.cos(rot)*l
  g.lineWidth=w;g.strokeStyle=petals?'#ba8372':'#725843'
  g.beginPath();g.moveTo(x,y);g.quadraticCurveTo((x+X)*.5+Math.sin(rot+.41)*6,(y+Y)*.5,X,Y);g.stroke()
  if(n>0){
    for(let i=0;i<4;i++){
      const t=(i+1)/4,q=i%2?1:-1
      const a=rot*.74+(i===3?(r()-.5)*.26:q*(.657+.507*r()))
      grow(x+(X-x)*t,y+(Y-y)*t,a,l*(.34+.21*r()),w*.66,n-1)
    }
  }
  if(n===1&&r()>.35)return
  if(n>1)return
  for(let i=0;i<(petals?8:7);i++){
    const s=i%2?-1:1,t=(i+1)*.113,p=x+(X-x)*t,q=y+(Y-y)*t,a=rot+s*(.54+.865*r())
    if(petals)flower(g,r,p+Math.sin(a)*8,q-Math.cos(a)*7,6.87+5.68*r(),false)
    else blade(g,r,p,q,a,14.4+11.63*r(),5.36+2.768*r(),1.073)
  }
 }
 grow(128,240,twist*.617,87,4.4,2)
}
function livingTissue(g,index){
 const r=seeded(31713+index*62)
 if(index===3){
   hydrangeaMask(g,r)
 }else{
   const px=125+7*r(),py=125+6*r(),radius=106+r()*11
   const fill=g.createRadialGradient(px,py,0,px,py,radius)
   const roots=['#f1bb7d','#ffdda1','#ffc68e','#ffe5bf']
   const hearts=['#eeaea0','#f6b99f','#f4beb1','#f7c3bb']
   fill.addColorStop(0,roots[index-4]);fill.addColorStop(.097,hearts[index-4])
   fill.addColorStop(.314,['#f6cbc3','#fbd8ca','#f8c6bd','#fae1da'][index-4])
   fill.addColorStop(.714,'#fff3eb');fill.addColorStop(1,'#fffdf8')
   g.fillStyle=fill;g.fillRect(0,0,256,256)
   for(let i=0;i<5;i++){
     g.save();g.translate(px,py);g.rotate(-i*TAU/5)
     for(let j=-4;j<=4;j++){
      const x=.121*j*radius
      g.strokeStyle=j%2===0?'#fffdfab2':'#c971832b'
      g.lineWidth=.531+.842*r()
      g.beginPath();g.moveTo(6,x*.056)
      g.bezierCurveTo(39,.294*x+7*r(),72,.893*x-2.2,112-8*r(),x)
      g.stroke()
     }
     g.restore()
   }
   const count=9+(r()*10|0)
   for(let i=0;i<count;i++){
     const angle=TAU*(i+r()*.48)/count,len=12+r()*29,dx=len*Math.cos(angle),dy=len*Math.sin(angle)
     g.lineWidth=.938+r()*.616;g.strokeStyle='#fff1cddd'
     g.beginPath();g.moveTo(px,py);g.quadraticCurveTo(px+.561*dx-2,py+.49*dy+4,px+dx,py+dy);g.stroke()
     g.fillStyle=i%2?'#f8c557':'#fff0a1'
     g.beginPath();g.arc(px+dx,py+dy,1.591+r()*1.713,0,TAU);g.fill()
   }
   // Trim just the corners of the three-dimensional lobes with an
   // antialiased Bézier contour. The calyx and B-sides remain curved.
   g.save();g.translate(128,128);g.scale(108.544,-108.544)
   g.globalCompositeOperation='destination-in'
   g.beginPath()
   for(let j=0;j<5;j++){
     const q=r()-.5,h=.91+.05*r()
     g.moveTo(.0,.0)
     g.bezierCurveTo(.17,-.096,.542,-.436,.744,-.368)
     g.bezierCurveTo(.925,-.314,1.024,-.175,.982,-.063)
     g.quadraticCurveTo(.963,-.031,h-.045,.006)
     g.bezierCurveTo(1.026,.099,.971,.307,.757,.337+q*.067)
     g.bezierCurveTo(.514,.42,.161,.093,.0,.0)
     g.closePath()
     g.rotate(TAU/5)
   }
   g.fillStyle='#fff';g.fill();g.restore()
 }
}
export function branchTexture(){
 if(cache.map)return cache.map
 const c=document.createElement('canvas')
 c.width=c.height=1024
 const g=c.getContext('2d'),r=seeded(9358)
 g.lineCap='round'
 for(let i=0;i<16;i++){
   g.save();g.translate(i%4*256,((i/4)|0)*256)
   g.beginPath();g.rect(3,3,250,250);g.clip()
   if(i>=3&&i<=7)livingTissue(g,i)
   else if(i<3){
     g.strokeStyle='#bcbc88';g.lineWidth=3
     g.beginPath();g.moveTo(128,254);g.lineTo(128,221);g.stroke()
     blade(g,r,128,229,0,196,88+r()*9,1.038,true)
   }else spray(g,r,i>11,i%4)
   g.restore()
 }
 const m=cache.map=new T.CanvasTexture(c)
 m.name='叶脉 · 花序 · 复叶 · 垂枝 4×4'
 m.anisotropy=4;m.colorSpace=T.SRGBColorSpace
 return m
}
export function leafSurface(){
 if(cache.leaf)return cache.leaf
 const m=cache.leaf=new T.MeshLambertMaterial({map:branchTexture(),vertexColors:true,side:T.DoubleSide,alphaTest:.314})
 m.name='枝梢 · 透射与散射';m.shadowSide=T.DoubleSide;m.envMapIntensity=.148
 return m
}
