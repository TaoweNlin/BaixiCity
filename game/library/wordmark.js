import * as T from 'three'
import {vectorize,channelFace,glowTube} from './letters.js'
// Shared 512 x 128 signwriter grid. Draw the same word twice: once as
// distant print, once as an isolated high-resolution alpha stencil for
// the acrylic extrusion. Text holes and notches survive the same transform.
const faces=new Map()
const ink='#172232',milk='#fff5df'
const english=['FREQUENCY','PORT OFFICE','LEMON LAB','COFFEE CLUB','ODD RECORDS','AIRLINES','MIDNIGHT DINER','ATHLETICS','PICTURES','SUMMER SODA','DEVELOPMENT','TRADING CO.','TIDE BOOKS','NEON THEATRE','ELECTRICAL','SOUTH WIND','URBAN RAIL','BAKERY','MOBILE','CITY STAYS','GRAND HOTEL','AQUARIUM','SWEET HOUR','BAIXI CENTRE','ELECTRONICS','LIGHTHOUSE','WHITE DEW','COLLECTION','PHOTO LAB','MUSIC ROOM','APOTHECARY','LOGISTICS']
export function identity(name,title,bg,fg,accent,id,office=false){
 const series=office?3:[0,3,1,2,0,3,1,0,2,1,3,0,1,2,0,2][id%16]
 const latin=/[A-Za-z]/.test(name)?name+'  /  '+english[id]:english[id]
 return {name:title,latin,bg:office?'#182432':bg,fg:office?'#fcf3e3':fg,accent,id,series}
}
function word(g,a,mask){
 const {name,series:k,fg,bg,accent}=a
 const gap=[2.6,4.2,1.4,7.3][k],at=k===1?203:k===0?264:263
 const span=[287,282,302,305][k]
 const y=k===3?46:49
 const family=k===1?'"STSong","SimSun",serif':k===2?'"YouYuan","Microsoft YaHei",sans-serif':'"Microsoft YaHei UI","Microsoft YaHei",sans-serif'
 g.save()
 g.translate(at,y)
 g.transform(1,0,[-.193,.006,-.068,0][k],1,0,0)
 const letters=Array.from(name.replace(/\s+/g,''))
 g.font=(k===3?750:900)+' 69px '+family
 g.textAlign='center';g.textBaseline='alphabetic';g.lineJoin='round'
 const m=g.measureText(name)
 const upper=m.actualBoundingBoxAscent||58,lower=m.actualBoundingBoxDescent||7
 const fontW=letters.map(v=>g.measureText(v).width)
 const raw=fontW.reduce((s,n)=>s+n,0)+gap*(letters.length-1)
 const w=Math.min(span/raw,1.32)
 g.scale(w,[64,65,64,57][k]/(upper+lower))
 if(k===0||k===2){
   // Interrupted ink at the outer terminals; never remove a core stroke.
   g.beginPath();g.rect(-256,-90,512,180)
   g.rect(-raw/2-2,9,raw*.143,2.35)
   g.rect(raw*.329,-13,raw*.179,2.34)
   g.clip('evenodd')
 }
 function row(dx,dy,fill,line=0){
   let x=-raw*.5
   g.fillStyle=g.strokeStyle=fill;g.lineWidth=line||1
   for(let i=0;i<letters.length;i++){
      const l=letters[i],u=x+fontW[i]*.5+dx,v=(upper-lower)*.5+dy
      if(line)g.strokeText(l,u,v)
      else g.fillText(l,u,v)
      x+=fontW[i]+gap
   }
 }
 if(!mask){
   if(k===0||k===2){
     row(2.5,3.9,accent,4.8);row(0,0,bg,4.27)
   }else if(k===1){
     row(1.4,1.5,accent,1.65);row(0,0,bg,1.31)
   }else row(.78,1.23,bg,1.9)
 }
 row(0,0,mask?'#fff':fg)
 if(k===1)row(0,0,mask?'#fff':fg,.821)
 g.restore()
}
function bars(g,x,y,w,h,key,c){
 let i=0
 g.fillStyle=c
 while(i<w-2){
   const band=1+((key+13*i+(i*i>>2))%3)
   g.fillRect(x+i,y,band,h)
   i+=band+1+((key*i+3)%2)
 }
}
function label(g,t,x,y,w,size,c,heavy=850){
 g.font=heavy+' '+size+'px "Arial Black",Arial,"Microsoft YaHei",sans-serif'
 g.textAlign='center';g.textBaseline='middle';g.fillStyle=c
 g.fillText(t,x,y,w)
}
export function layout(g,a,emblem){
 const {fg,bg,accent,id,latin,series:k}=a
 const rect=(x,y,w,h,c,r=0)=>{g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}
 const serial=String(id+1).padStart(2,'0')
 g.save()
 rect(0,0,512,128,bg)
 if(k===0){
    g.save();g.transform(1,0,-.208,1,0,0)
    rect(4,0,116,128,accent);rect(125,0,4,128,fg)
    for(let j=0;j<4;j++)rect(422+12*j,12,7,13,fg)
    g.restore()
    emblem(54,60,74,fg,bg,accent)
    rect(115,91,291,2.1,fg)
    label(g,latin,258,108,282,17,fg)
    rect(425,36,72,74,fg,5)
    label(g,'BX'+serial,461,53,57,19,bg)
    bars(g,433,70,58,27,id,bg)
 }else if(k===1){
    rect(10,9,492,110,fg,5);rect(12,11,488,106,bg,3)
    rect(363,15,2,98,fg)
    emblem(433,56,77,fg,accent,bg)
    label(g,latin,202,101,287,15.5,fg,725)
    label(g,'EST.  19'+(63+id),432,101,96,13,fg)
    rect(23,21,20,48,accent,3)
    label(g,serial,33,45,17,14,bg)
    for(const x of [26,31,36])rect(x,81,1.3,25,fg)
 }else if(k===2){
    rect(15,12,86,103,fg,40);rect(19,16,78,95,bg,38)
    emblem(58,61,62,fg,accent,bg)
    label(g,latin,263,105,278,17.5,fg)
    g.save();g.translate(459,60);g.rotate(-.186)
    rect(-35,-43,70,88,accent,12);rect(-31,-39,62,80,milk,9)
    g.setLineDash([2.5,2]);g.strokeStyle=ink;g.lineWidth=.93
    g.beginPath();g.moveTo(-31,13);g.lineTo(31,13);g.stroke()
    label(g,[8,17,22,29].includes(id)?'¥ '+(9+id):'N° '+serial,0,-13,53,19,ink)
    bars(g,-23,19,47,14,id,ink);g.restore()
 }else{
    rect(22,15,3,99,accent)
    emblem(73,62,69,fg,accent,bg)
    rect(120,82,294,1.47,accent)
    label(g,latin.split('').join(' '),267,102,282,16,fg,710)
    rect(440,18,1.8,89,fg)
    label(g,serial,474,47,43,29,fg)
    bars(g,457,72,35,27,id,fg)
 }
 word(g,a,false)
 g.restore()
}
function plate(a,crop){
 const key=a.name+'|'+a.series+'|'+crop
 let result=faces.get(key)
 if(result)return result
 const mask=document.createElement('canvas')
 mask.width=1024;mask.height=256
 const g=mask.getContext('2d',{willReadFrequently:true})
 g.scale(2,2);word(g,a,true)
 const paths=vectorize(mask)
 if(!paths.length)return null
 // The face is centred in its original sign coordinates. Do not re-centre
 // the glyph bounding box: the left badge and right ticket are asymmetric.
 const m=new T.ExtrudeGeometry(paths,{depth:.13,bevelEnabled:true,bevelSize:.0029,
   bevelThickness:.005,bevelSegments:1,curveSegments:1})
 m.clearGroups()
 m.scale(66/(512-crop*2),66/(128-crop*2),1/.14)
 m.translate(0,0,.005/.14)
 m.computeBoundingSphere();m.name='灯箱 · '+a.name
 faces.set(key,m)
 return m
}
export function mount(b,a,w,h,crop=4){
 const letters=plate(a,crop)
 if(!letters)return 0
 const depth=Math.min(.217,.126*h)
 const top=a.series===0?.46:-.46
 b.put(letters,0,0,.017,w,h,depth,a.fg,channelFace)
 // Copper brackets and two nested straight neon tubes. A dark channel
 // separates emissive acrylic and chassis when seen almost edge-on.
 const trim=Math.max(.013,Math.min(.026,.0141*h))
 for(const s of [-1,1]){
   b.box(s*w*.481,h*top,.054,.049,h*.068,.12,0x27313e,'metal')
   b.box(s*w*.326,h*top,.045,.043,h*.064,.101,0x9a8061,'metal')
 }
 b.line([-w*.481,h*top,.084],[w*.481,h*top,.084],trim*1.381,0x283347,'coat')
 b.line([-w*.478,h*top,.117],[w*.478,h*top,.117],trim,a.accent,glowTube())
 return letters.attributes.position.count/3
}
