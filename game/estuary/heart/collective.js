// Each establishment has its own artwork, from a paint box and folded
// paper display to a rack of scuba masks. The full row of windows,
// hanging emblems and sales fascia share one four-by-five texture sheet.
import {MeshBasicMaterial} from 'three'
import {decalText as label,seeded} from '../../library/kit.js'
import {drawOnce} from './ink.js'
import {T,sin,cos,white,navy} from './form.js'
import {displaySurface} from './retail.js'

const stores=[
 ['桃椰餐吧','PEACH & PALM',0xff6452,0xffdc84,0x853a3c,14],
 ['云朵烤坊','CLOUD OVEN',0xffb713,0xffefbf,0x673734,15],
 ['白桥咖啡厅','PONT CAFÉ',0x00bac5,0xe5f5ed,0x0e5464,12],
 ['飞纸手作','PAPER PILOT',0xff277e,0xffc1cb,0x682853,3],
 ['高帆珠宝','S A I L',0xe8ad54,0xffe8ba,0x152955,4],
 ['微光书吧','AFTERGLOW',0xff9836,0xffdd91,0x204863,5],
 ['深蓝快闪店','BLUE POP',0x126bff,0x49ebff,0x062652,6],
 ['海风公园票务站','WHEEL  /  TICKETS',0xff832c,0xffdb41,0x234c65,13],
 ['星轮管理室','WHEEL CONTROL',0x39869f,0xffdd79,0x193957,13],
 ['晴空冰饮站','SKY ICE',0x31cebe,0xf8ffbf,0x147383,14],
 ['望帆潜水馆','DIVE POINT',0x007fbe,0x7de8ff,0x082c54,10],
 ['映潮花室','MÉLIA  FLEURS',0xff669f,0xf6c8b1,0x694b60,11],
 ['白桥咖啡厅','BREW BAR',0x00bbc7,0xf7e6cc,0x094a69,2],
 ['星轮管理室','MARINA',0x3b6f85,0x8ae0ec,0x274c71,8],
 ['晴空冰饮站','PIER SODA',0xff9150,0xacfcec,0x0e6571,9],
 ['云朵烤坊','BREAD & PASTRY',0xf7a942,0xfff0be,0x7e4e32,1],
 ['钟楼甜品坊','TIME & SUGAR',0xf45878,0xffdf9b,0x8c3451,16],
 ['港景照相馆','PORTSIDE PHOTO',0xf49f27,0xffce75,0x193767,17],
 ['海关邮局','BAY POST',0x15b197,0xffdb86,0x096058,18],
 ['玻璃海洋厅','OCEAN GLASS',0x0cb8d9,0xb5fff3,0x142c68,19]
]
export const brands=new Map(stores.slice(0,12).map(([name,word,accent,light,dark,alt],id)=>
 [name,{id,name,word,accent,light,dark,alt}]))
export const squareBrands=new Map(stores.slice(16).map(([name,word,accent,light,dark,id])=>
 [name,{id,name,word,accent,light,dark}]))
const sheets=stores.length/4
const css=num=>'#'+num.toString(16).padStart(6,'0')
const sweets=['#fff1a3','#ff8447','#b86d53','#d55257','#ffb769','#6ebc88','#f1abdb','#41d6d7']
const volumes=['#db7335','#fff3c6','#b64239','#41507e','#ffaa35','#6fb195','#6ac1bf','#5b6e77']
function pen(g){
 const rect=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
 const disc=(c,x,y,r)=>{g.beginPath();g.arc(x,y,r,0,T);g.fillStyle=c;g.fill()}
 const draw=(c,src)=>{g.fillStyle=c;g.fill(new Path2D(src))}
 const box=(c,x,y,w,h=0,rr=4)=>{g.beginPath();g.roundRect(x,y,w,h,rr);g.fillStyle=c;g.fill()}
 const line=(c,x,y,r,width,start=0,end=T)=>{
   g.beginPath();g.arc(x,y,r,start,end);g.lineWidth=width;g.strokeStyle=c;g.stroke()
 }
 const turn=(x,y,a,scale,fn)=>{g.save();g.translate(x,y);g.rotate(a);g.scale(scale,scale);fn();g.restore()}
 return {rect,disc,draw,box,line,turn}
}
function emblem(g,id,base,tint,accent){
 const {disc,line,turn,rect,draw,box}=pen(g)
 disc('#fffce9',0,0,31)
 disc(base,0,0,28)
 if(id===16){
   box(tint,-14,-3,28,16,4);box('#fffcef',-15,-5,30,7,3)
   disc(tint,0,-13,6)
 }else if(id===17){
   box(tint,-18,-11,36,24,4)
   disc(accent,0,1,9);disc(tint,0,1,6);disc(base,0,1,4)
 }else if(id===18){
   box(tint,-17,-12,34,23,2);draw(accent,'M-15 -11 L0 3 L15 -11Z')
 }else if(id===19){
   draw(tint,'M-21 -9 L-13 -3 Q3 -16 18 1 Q4 16 -12 4 L-21 12Z')
   disc(accent,8,-2,3)
 }else if(id===0||id===14){
   disc(tint,-6,2,12);disc(tint,6,2,12)
   draw('#bfffe0','M0 -8 Q-5 -22 13 -20 Q12 -9 0 -8Z')
   line('#fff',-5,1,7,2,3.7,4.61)
 }else if(id===1||id===15){
   disc(tint,-10,0,8);disc(tint,10,0,8);disc(tint,0,-5,12)
   box(tint,-15,-1,30,16,4)
   for(let k=-1;k<=1;k++)rect(base,k*7-1,6,2,7)
 }else if(id===2||id===12){
   line(tint,12,3,6,4)
   draw(tint,'M-15 -4 H11 Q12 16 -3 15 Q-15 15 -15 -4Z')
   for(const i of [-8,-2,4])turn(i,-8,0,1,()=>draw('#fff','M-2 0 Q-5 -4 2 -9 Q0 -5 0 0Z'))
   rect(tint,-15,16,27,2)
 }else if(id===3){
   draw(tint,'M-21 2 L19 -15 L12 13 L0 8 L-4 16 L-6 6Z')
   draw(accent,'M-6 6 L19 -15 L0 8 L-3 13Z')
 }else if(id===4){
   draw(tint,'M-12 -12 H12 L19 -4 L0 17 L-20 -4Z')
   draw(accent,'M-9 -4 L0 13 L7 -4 L0 -11Z')
   rect(base,-17,-5,34,2)
 }else if(id===5){
   draw(tint,'M-16 -12 Q-3 -12 0 -6 Q4 -12 16 -12 L16 11 Q8 10 0 15 Q-8 10 -16 11Z')
   rect(base,-1,-8,2,21)
 }else if(id===6){
   draw(tint,'M-20 10 Q-12 12 -10 -1 Q-8 -7 -13 -12 Q-6 -15 0 -9 C18 -19 25 -5 13 2 Q7 8 0 8 Q-11 6 -15 15Z')
   disc(accent,9,-5,3)
 }else if(id===7||id===8||id===13){
   line(tint,0,-3,13,3)
   for(let j=0;j<8;j++)turn(0,-3,T*j/8,1,()=>{rect(tint,-1,-12,2,12);disc('#fff',0,-16,2.5)})
   draw(tint,'M-10 19 L0 -6 L10 19 H6 L0 3 L-6 19Z')
 }else if(id===9){
   draw(tint,'M-11 0 L0 19 L11 0Z')
   disc('#fff',0,-6,11)
   disc('#ff855d',3,-17,5)
 }else if(id===10){
   box(tint,-18,-10,36,20,8)
   box(accent,-15,-7,13,14,6);box(accent,2,-7,13,14,6)
   line(tint,8,9,9,3,0,2.4)
 }else{
   for(let i=0;i<6;i++)turn(0,0,T*i/6,1,()=>disc(tint,0,-10,7))
   disc('#ffbf38',0,0,7)
 }
}
function salesPanel(g,id){
 const [name,word,a,b,c]=stores[id],accent=css(a),light=css(b),ink=css(c)
 const {rect,turn}=pen(g)
 rect(ink,0,0,512,72)
 rect(accent,0,0,512,4);rect(accent,0,68,512,4)
 turn(41,36,0,1,()=>emblem(g,id,accent,light,ink))
 label(g,name,180,35,36,'#fff',193,850)
 label(g,word,392,36,21,light,199,850,'Arial')
}

function room(g,id){
 const [,word,a,b,c]=stores[id],accent=css(a),light=css(b),ink=css(c)
 const r=seeded(39271+id*1303)
 const {rect,disc,draw,box,line,turn}=pen(g)
 const bakery=[0,1,2,9,12,14,15].includes(id)
 const cool=[3,4,6,7,8,10,13].includes(id)
 const lamp=g.createLinearGradient(0,74,0,421)
 lamp.addColorStop(0,cool?'#11375b':'#74494a')
 lamp.addColorStop(.29,cool?'#58779a':'#e5b693')
 lamp.addColorStop(.7,cool?'#7dc3d7':'#ffdba3')
 lamp.addColorStop(1,cool?'#253c6e':'#ae7767')
 rect(lamp,0,72,512,440)
 rect(ink,0,78,512,45)
 rect(accent,0,125,512,9)
 rect('#fff6c1',0,134,512,4)
 for(let j=0;j<8;j++)rect('#00052515',j*73,146,3,328)
 const panels=[3,5,6,10,11,17,19].includes(id)
 const base=panels?381:355
 rect('#36344a',0,base+5,512,110)
 rect('#d7c8ba',0,base+23,512,143)
 for(let i=0;i<9;i++){
   turn(i*64,base+23,(.5-i/8)*.74,1,()=>rect('#9d99a3',0,0,2,172))
 }
 rect('#f2efdc',0,442,512,2)
 rect('#282756',0,484,512,28)
 // A lit area on either side of the display, below the mechanical ceiling.
 for(let k=0;k<2;k++){
   const x=k?404:97
   rect(ink,x-3,137,6,241)
   rect('#fffce6',x-1,145,2,219)
 }
 function bookshop(){
   for(let j=0;j<4;j++){
     const y=205+j*55
     let x=20
     while(x<480){
       const width=6+12*r(),h=24+24*r(),color=r.pick(volumes)
       box(color,x,y-h,width-.37,h,1)
       rect('#fffadebc',x+1,y-13,width-2,3)
       if(r()>.64)rect('#24374c98',x+width*.36,y-h+5,2,h*.57)
       x+=width+.5
     }
     rect('#835237',12,y,488,8)
     rect('#fffbd3',19,y+8,474,3)
   }
   for(let j=0;j<=4;j++)rect('#80503c',15+119*j,153,6,232)
   for(let i=0;i<4;i++)turn(116+82*i,337,(i-1.33)*.078,1,()=>{
      box(ink,-33,-46,66,98,3)
      box(r.pick(volumes),-28,-46,59,94,2)
      rect('#fff7eb',-20,-38,38,5)
      disc('#ffda72',-5,-5,14)
      rect('#f3eacb',-21,30,41,3)
   })
 }
 function bar(){
    for(let j=0;j<3;j++){
      const y=207+j*46
      for(let i=0;i<11;i++){
        const x=27+41*i,shade=r.pick(sweets)
        if(id===0||id===9||id===14){
          const top=y-22-r()*8
          box(shade,x,top,18,y-top,5);rect(shade,x+5,top-6,8,8)
          rect('#fff8cc',x+4,top-9,10,4)
          rect(ink,x+1,y-17,16,7)
          disc('#fff',x+8,y-13,2)
        }else if(id===1||id===15){
          turn(x+8,y-12,.15-.3*r(),1,()=>{
            const pastry=id===15?'#f09543':j===1?'#b05324':'#ef9a54'
            box(pastry,-15,-12,34,25,12)
            for(let k=0;k<3;k++)turn(-8+8*k,-11,.32,1,()=>box('#ffe6ae',0,0,4,16,2))
          })
        }else{
          box(shade,x,y-29,30,27,2);rect(ink,x+3,y-21,23,14)
          disc('#ffe7b6',x+14,y-14,5)
        }
      }
      rect('#704638',12,y,488,7);rect('#fff2c0',14,y+7,484,2)
    }
    if(id===12){
      box('#48475c',97,170,270,120,8)
      label(g,'COFFEE',237,197,22,'#fff5c6',176,900,'Arial')
      for(let j=0;j<4;j++){
         rect('#edebc8',133,216+j*17,106+j*13,5)
         rect('#ffbf49',291,216+j*17,49,5)
      }
      for(let k=0;k<6;k++){
         const x=111+k*44
         box('#ffdbab',x,297,30,35,6)
         rect(accent,x,306,30,19)
         rect('#fffdee',x-1,295,33,4)
      }
    }else if(id===2){
      box('#4e3131',67,223,158,111,14)
      box('#d8b79c',61,234,160,45,6)
      for(let i=0;i<3;i++){
        const x=87+43*i
        disc('#3c2734',x,253,13);disc('#e7f1ed',x,253,9)
        rect('#1a314b',x-5,275,10,22)
        box('#ebdddd',x-8,309,23,22,5)
      }
      box('#835641',226,279,45,54,8)
      box('#403034',221,243,52,37,11)
    }else{
      box('#e4e6d8',252,274,200,65,9)
      box('#aad6da',260,281,180,57,6)
      for(let i=0;i<5;i++){
        const x=286+32*i
        disc(r.pick(sweets),x,315,18)
        disc('#fff',x-4,308,5)
        rect('#7d654c',x-11,329,22,3)
      }
    }
 }
 function flower(){
    for(let i=0;i<8;i++){
      const x=52+i*57,h=201+r()*103
      for(let j=0;j<9;j++){
         const a=(j-4)*.12,l=402-h-15*r()
         turn(x,386,a,1,()=>{
           rect('#31624d',-1,-l,3,l)
           box('#4d9545',-7,-.65*l,15,.31*l,8)
           const c=r.pick(['#ffdcc1','#ffcd3b','#fb6e8c','#ffffff','#ba4580'])
           for(let k=0;k<5;k++)turn(0,-l,T*k/5,1,()=>disc(c,0,7,6))
           disc('#f4a83a',0,-l,5)
         })
      }
      box(i%2?ink:'#f8f0cd',x-24,332,48,64,11)
      rect(accent,x-25,332,50,7)
    }
 }
 function gems(){
   rect('#082346',0,155,512,204)
   for(let i=0;i<4;i++)turn(86+i*115,236+i%2*34,0,1,()=>{
      box('#e5ad64',-46,69,92,52,4)
      box('#123257',-45,82,90,32,4)
      draw('#f9f7e8','M-21 -57 H21 Q21 -31 39 -29 L38 8 Q15 17 24 62 H-24 Q-15 17 -38 8 L-39 -29 Q-21 -31 -21 -57Z')
      line('#e1a63e',0,-27,26,3,0,Math.PI)
      disc(i%2?'#2ec4d5':'#efad32',0,2,7)
      disc('#fff',-2,-1,3)
   })
 }
 function craft(){
   for(let j=0;j<11;j++)turn(29+j*45,193+r()*60,.31-.59*r(),.56+r()*.43,()=>{
     const color=r.pick(sweets)
     rect('#fbf3bd',0,-183,1.81,188)
     draw(color,'M-33 -9 L28 29 L11 5 L36 -27 L-7 3Z')
     draw('#fffac6','M-33 -9 L-7 3 L36 -27 L4 18Z')
   })
   for(let j=0;j<5;j++){
     box(r.pick(sweets),59+j*86,300,58,76,4)
     for(let i=0;i<5;i++)rect(r.pick(volumes),62+j*86+i*9,250+22*r(),6,79)
     rect(ink,58+j*86,322,57,26)
     disc('#fff',87+j*86,336,9)
   }
 }
 function aqua(){
    if(id===10){
       for(let i=0;i<3;i++){
         const x=66+58*i
         box(i%2?ink:accent,x,172,47,203,21)
         box(i%2?accent:ink,x,200,47,39,8)
         rect('#f4eec7',x+16,164,12,12)
         rect(light,x+21,260,6,92)
       }
       rect(ink,245,156,6,220)
       for(let j=0;j<3;j++){
         const y=184+j*61
         for(let i=0;i<2;i++){
           const x=267+88*i
           box(j%2?accent:'#ffb23d',x,y,76,39,13)
           box(ink,x+5,y+6,32,26,8)
           box(ink,x+41,y+6,31,26,8)
           rect('#a6d7e9',x+11,y+12,16,3);rect('#a6d7e9',x+47,y+12,12,3)
         }
         rect(ink,251,y+44,218,8)
       }
    }else{
       box('#163963',40,156,209,236,22)
       box('#46b9ff',51,165,187,203,17)
       for(let n=0;n<31;n++)disc(r.pick(sweets),72+r()*148,293+r()*54,14)
       turn(144,228,-.228,1.94,()=>emblem(g,id,accent,light,ink))
       rect(light,91,374,84,7)
       rect('#123769',268,181,195,6)
       draw('#d5edff','M331 194 Q357 212 386 194 L429 216 L451 253 L416 276 L397 258 V348 H309 V258 L286 278 L256 251 L289 211Z')
       rect(ink,307,313,92,16)
       turn(353,259,.05,.943,()=>emblem(g,id,accent,light,ink))
    }
 }
 function tickets(){
   rect(ink,35,156,452,143)
   rect('#33689c',39,163,443,128)
   for(let k=0;k<3;k++){
     const x=53+k*146
     rect(accent,x,168,121,7)
     for(let j=0;j<5;j++){
       rect('#defeff',x,193+j*17,59+(j%2)*16,5)
       rect('#e6f388',x+89,193+j*17,30,5)
     }
     rect('#112940',x+74,278,12,59)
     box('#061c38',x+6,253,114,62,8)
     rect('#508cd4',x+12,260,101,49)
     label(g,'0'+(k+1),x+64,282,29,'#fff',84,900,'Arial')
   }
 }
 function squareDisplay(){
   if(id===16){
     for(let j=0;j<3;j++){
       const y=205+j*62
       rect('#7a4344',17,y,487,9)
       rect('#fff0c4',32,y+9,461,4)
       for(let i=0;i<7;i++){
          const x=28+i*66
          const c=r.pick(['#ef92a5','#f1b64a','#9e5333','#c5616c'])
          box(c,x,y-24,49,24,8)
          box('#fff6c2',x,y-19,49,6,3)
          box('#fffce8',x-2,y-29,53,9,4)
          disc('#cc3a35',x+24,y-36,8)
          disc('#fff',x+21,y-39,2)
       }
     }
   }else if(id===17){
     rect('#133a63',0,139,512,263)
     for(let i=0;i<4;i++)turn(77+i*116,218+(i%2)*36,-.086+.126*r(),1,()=>{
       rect('#faf7e8',-55,-64,106,148)
       rect('#04bae0',-47,-54,93,101)
       disc('#ffe041',-17,-18,23)
       draw('#1c56ac','M-47 11 L-17 -8 L12 12 L27 0 L46 8 V47 H-47Z')
       draw('#fff','M-47 17 Q-28 6 8 21 Q18 28 46 13 V18 Q21 33 7 27 Q-13 14 -47 22Z')
       rect('#f5892c',-44,57,47,3)
     })
     for(let i=0;i<6;i++)turn(67+i*76,365,.116*r(),1,()=>{
        box('#242a38',-34,-22,64,41,6)
        box('#d8d9c0',-34,-23,64,11,3)
        disc('#0e1c2c',0,0,21);disc('#617a9a',0,0,16)
        disc('#142857',0,0,11);disc('#a9eaff',-4,-3,4)
     })
   }else if(id===18){
     rect(ink,0,139,512,236)
     for(let j=0;j<4;j++)for(let i=0;i<7;i++){
       const x=30+66*i,y=164+j*41
       box('#246d61',x,y,62,37,3);rect('#ddc383',x+9,y+8,43,7)
       disc('#f7cb64',x+31,y+24,4)
     }
   }else{
     rect('#1164a1',0,138,512,268)
     for(let j=0;j<35;j++)line('#92ddff',40+r()*420,153+r()*245,2+r()*8,2)
     for(let j=0;j<10;j++)turn(41+r()*431,179+r()*199,-.32+r()*.612,.662+r()*.629,()=>{
       draw(r.pick(sweets),'M-29 -13 Q-10 -27 33 0 Q6 27 -29 13 L-48 24 L-46 -29Z')
       disc('#fff',11,-4,6);disc('#123566',12,-5,3)
     })
   }
 }
 if(id>=16)squareDisplay()
 else if(id===5)bookshop()
 else if(bakery)bar()
 else if(id===11)flower()
 else if(id===4)gems()
 else if(id===3)craft()
 else if(id===6||id===10)aqua()
 else tickets()
 if(!panels){
   box(ink,35,333,442,83,8)
   rect(accent,38,337,438,6)
   label(g,word,255,374,26,'#fff',337,880,'Arial')
   rect('#f4dfaa',36,403,440,5)
 }
 for(let j=0;j<3;j++){
   const x=83+j*172
   const y=157+(j%2)*12
   rect(ink,x-2,132,4,y-126)
   box(ink,x-16,y-6,32,14,4)
   rect('#fffddd',x-11,y+7,22,4)
   turn(x,y+11,0,1,()=>draw('#fff6b923','M-11 0 H11 L96 204 L-96 204Z'))
 }
 rect('#ffffff16',0,409,512,20)
}


let stock,band
export function coastalWindows(){
 if(stock)return stock
 const material=drawOnce('Estuary / Sea Glass Lane',1536,384*sheets,g=>{
   g.scale(.75,.75)
   for(let id=0;id<stores.length;id++){
     g.save()
     g.translate(id%4*512,Math.floor(id/4)*512)
     g.beginPath();g.rect(0,0,512,512);g.clip()
     room(g,id)
     salesPanel(g,id)
     g.restore()
   }
 })
 return stock=displaySurface(material,sheets)
}
export function faceplate(){
 if(band)return band
 const material=new MeshBasicMaterial({map:coastalWindows().map})
 material.color.setScalar(1.519)
 material.name='Estuary / Sea Glass Lane labels'
 return band=material
}
export function photoUV(id,u,v,symbol=false){
 const left=symbol?7:4,right=symbol?75:508
 return [(id%4+(left+(right-left)*u)/512)*.25,1-(Math.floor(id/4)+(69-66*v)/512)/sheets]
}
export function marque(m,w,s,width,y,h,d,id,symbol=false){
 const a=s-width*.5,b=s+width*.5
 w.panel(m.page(faceplate()),d,y,h,white,a,b,
   {smooth:true,uv:(t,v)=>photoUV(id,(t-a)/width,v,symbol)})
}
export function display(m,w,from,to,base,height,id,d=0){
 w.panel(m.page(coastalWindows()),d,base,height,white,from,to,
   {smooth:true,uv:(s,v)=>[id+.0005+.999*(s-from)/(to-from),v]})
}
