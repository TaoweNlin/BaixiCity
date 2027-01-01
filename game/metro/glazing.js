import {printedSheet} from '../library/printed-sheet.js'
import * as T from 'three'
import {seed,cos,sin,min,max,abs,hypot} from './region.js'
// A single sixty-four-room elevation atlas. We draw the background planes,
// furniture and luminaires once. The facade shader projects them behind two
// layers of mullions and varies the room state by floor, suite and parcel.
let roomMaps
function raster(){
 const canvas=document.createElement('canvas'),s=256
 canvas.width=canvas.height=8*s
 const ctx=canvas.getContext('2d',{alpha:false})
 const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
 const fade=(y,Y,...colors)=>{
    const f=ctx.createLinearGradient(0,y,0,Y)
    colors.forEach((c,i)=>f.addColorStop(i/(colors.length-1),c))
    return f
 }
 const poly=(a,c)=>{ctx.beginPath();for(const [x,y]of a)ctx.lineTo(x,y);ctx.closePath();ctx.fillStyle=c;ctx.fill()}
 const shade=(x,y,r,color)=>{
    const g=ctx.createRadialGradient(x,y,1,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'#fffada00')
    rect(x-r,y-r,2*r,2*r,g)
 }
 const q=seed(231051)
 for(let k=0;k<64;k++){
   ctx.save();ctx.translate((k%8)*s,Math.floor(k/8)*s)
   ctx.beginPath();ctx.rect(0,0,s,s);ctx.clip()
   const apartment=k>=32&&k<48,shop=k>=48
   const color=q.pick(['#fffceb','#ffe7b5','#fff9dd','#e9fffb','#e3ecff','#ddf2ff','#f0dbb3'])
   const ink=q.pick(['#434453','#373e4c','#373a41','#463e38','#283444'])
   const mood=q.pick(['#b9afa7','#b5b4b6','#a9bdc3','#b6bfcf','#bbc2c4','#cbbca7'])
   const base=40+q()*34
   rect(0,0,s,s,fade(0,s,'#323840',mood,'#373d42'))
   rect(0,base,s,142,fade(base,base+151,'#969496',color,'#a2a1a3'))
   rect(0,0,s,base,fade(0,base,'#50555d','#949a9e','#dbd7ca'))
   poly([[0,0],[31,base],[31,179],[0,216]],'#343a4669')
   poly([[256,0],[232,base],[232,179],[256,216]],'#53586658')
   for(let i=0;i<4;i++){
      const y=4+base*(1-1/(1+.88*i))
      rect(0,y,256,1,'#3842586e')
   }
   if(!apartment){
      for(let j=0;j<2;j++){
         const y=19+j*19
         for(let i=0;i<3;i++){
            const x=18+i*94+q()*16
            rect(x-2,y-1,62,6,'#525c6698')
            rect(x,y,59,4,color)
            shade(x+26,y,39,'#fff6e796')
         }
      }
      rect(0,base,256,3,'#474e53')
      for(let j=0;j<5;j++)rect(12+j*55,base,2.5,118,'#34364265')
   }
   const wallq=q()
   if(wallq<.36){
     const x=q()*130+6
     rect(x,base+21,87,53,ink);rect(x+2,base+23,83,49,shop?'#ca815b':'#7f969c')
     rect(x+5,base+25,44,46,'#efede6')
     for(let j=0;j<4;j++)rect(x+8,base+31+5*j,16+22*q(),2.3,'#777d89')
   }else if(wallq<.82){
     const x=q()*156
     rect(x,base+6,68,129,ink)
     rect(x+4,base+12,30,118,'#8e9b9f');rect(x+36,base+12,28,118,'#a7b4bb')
   }
   rect(0,181,256,75,fade(181,256,'#64666d',mood,'#585c60'))
   if(shop){
      const brand=q.pick(['#cc4732','#42a0a8','#d59a45','#5277a8','#e05633'])
      const line=(k-48)>>2,variant=k&3
      const warm='#ffe6ad'
      function disc(x,y,r,c){
         ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,6.28319);ctx.fill()
      }
      const dark='#2b303e',bronze='#82513b'
      const wall=fade(48,181,...[['#472d2b','#ae896b','#664536'],['#49332c','#dec5a1','#956946'],
        ['#212133','#56506e','#231e31'],['#65525d','#bea99c','#635362']][line])
      rect(0,47,256,138,wall)
      for(let n=0;n<15;n++)rect(n*19,49,1,136,'#20172845')
      rect(0,46,256,9,ink);rect(0,54,256,2,warm)
      if(line===0){
         for(let n=0;n<3;n++){
           const x=n*97+q()*24-15
           rect(x,85,75,91,'#515258')
           for(let i=0;i<4;i++){
              rect(x+3,88+i*21,69,19,'#dfd1ba')
              for(let j=0;j<8;j++){
                 const h=7+q()*11
                 rect(x+5+j*8,106+i*21-h,6,h,q()<.47?brand:q.pick([ink,'#f1e4cb','#ba7048','#856749']))
              }
              rect(x+3,88+i*21,69,2,'#ffffce')
           }
         }
         rect(0,58,256,15,brand);rect(0,73,256,3,warm)
      }else if(line===1){
         // Brass downlights, handwritten menu board, pastry carousel.
         rect(42,63,172,56,bronze);rect(45,65,166,50,'#274040')
         for(let j=0;j<3;j++){
            rect(51+55*j,71,34,4,warm)
            for(let i=0;i<5;i++){
               rect(51+55*j,80+i*6,14+q()*15,1.5,'#eee5c7')
               rect(85+55*j,80+i*6,6,1.5,'#eee5c7')
            }
         }
         for(let j=0;j<3;j++){
            const X=54+j*72+(variant-1)*7,H=54+q()*41
            rect(X,16,2,H-18,dark)
            poly([[X-4,H-9],[X+4,H-9],[X+14,H+4],[X-14,H+4]],j%2?ink:brand)
            disc(X,H+5,3.9,warm);shade(X,H+9,52,'#fff2bbab')
         }
         rect(0,142,256,46,bronze)
         for(let i=1;i<39;i++)rect(i*7,142,2,46,'#dda577')
         rect(0,139,256,6,ink)
         const dx=18+variant*27
         rect(dx,111,125,53,'#244454');rect(dx+2,113,121,49,'#fff3d894')
         for(let j=0;j<3;j++){
            for(let i=0;i<7;i++){
               const x=dx+10+16.9*i,y=124+16*j
               disc(x,y,5+q()*2,i%2?'#d57941':'#e4ad5a')
               rect(x-6,y-2,11,2,warm)
            }
            rect(dx+1,125+16*j,121,2,warm)
         }
         const e=dx<76?182:24
         rect(e,114,42,24,brand);rect(e+4,123,34,14,ink)
         for(let j=0;j<4;j++){rect(e+3+j*10,107,8,7,q()>.33?'#e5e2d3':warm);disc(e+7+j*10,118,1.6,warm)}
      }else if(line===2){
         // Hi-fi test wall, record sleeves and coloured accent fixtures.
         for(let j=0;j<2;j++){
            const x=41+j*171
            rect(x-23,68,46,107,dark)
            for(const y of [86,118,155]){
               const r=y===86?8:15
               disc(x,y,r+1.8,'#aaa594');disc(x,y,r,'#242133')
               disc(x,y,r*.379,y===86?brand:'#777485')
            }
         }
         for(let n=0;n<3;n++)for(let j=0;j<3;j++){
            const x=75+n*35,y=72+j*33
            rect(x,y,31,31,q.pick(['#c86b57','#4498ae','#e7d984','#f0ece4',ink]))
            disc(x+16,y+15,11,dark);disc(x+16,y+15,3,warm)
            rect(x,y+30,32,1,'#ffb583')
         }
         for(const x of [9,68,181,245])rect(x,63,1.85,110,variant%2?'#68dfee':'#ff8ab3')
         shade(127,68,88,'#c97aff91')
      }else{
         rect(36,82,184,4,ink)
         for(const x of [37,216])rect(x,82,4,99,ink)
         for(let i=0;i<7;i++){
            const X=55+i*24,Y=98+q()*4,H=37+q()*34
            const t=q.pick([ink,brand,'#ede7df','#324554','#829eaf'])
            rect(X,85,1,13,'#c49363')
            poly([[X-4,Y-3],[X+4,Y-3],[X+15,Y+5],[X+12,Y+23],[X+8,Y+19],[X+9,Y+H],
               [X-9,Y+H],[X-8,Y+19],[X-13,Y+23],[X-15,Y+5]],t)
            poly([[X-4,Y-3],[X+4,Y-3],[X,Y+7]],'#ceb793')
            rect(X+1,Y+7,.9,H-8,'#21213759')
         }
         rect(101,159,98,32,'#c2b29a')
         for(let j=0;j<4;j++)rect(128,153-j*5,54,5,j%2?brand:ink)
      }
      for(let j=0;j<4;j++)shade(q()*256,108,133,'#fff4dc84')
   }
   if(apartment){
     const x=22+101*q()
     rect(x,146,108,51,ink);rect(x+4,148,100,34,'#907c73')
     rect(x-5,172,119,23,'#735249')
     const lamp=x<64?197:34
     rect(lamp,122,4,65,'#30251c')
     poly([[lamp-9,102],[lamp+12,102],[lamp+23,129],[lamp-21,129]],'#ffdd98')
     shade(lamp,125,88,'#fff7bd')
   }else{
     for(let j=0;j<(shop?1:3);j++){
       const x=91*j+q()*21-30,y=147+q()*34
       rect(x,y,77,7,ink)
       rect(x+4,y,5,34,ink);rect(x+72,y,4,34,ink)
       if(shop){rect(x,y+2,74,38,'#b8a590');continue}
       const screen=x+11+q()*25
       rect(screen,y-31,36,24,ink)
       if(q()<.61)rect(screen+2,y-29,32,19,q()<.5?'#adcfe5':'#c5d6d3')
       rect(screen+16,y-14,3,16,ink)
       const seat=x+23+q()*39
       rect(seat,y-12,20,21,ink);rect(seat+8,y+8,4,24,ink)
     }
   }
   if(q()<.74){
      const x=q()<.5?23+q()*45:172+q()*63
      rect(x,166,16,23,ink)
      for(let j=0;j<8;j++){
         const t=38+q()*44
         poly([[x+8,169],[x-15+q()*47,166-t],[x+10+q()*6,160]],q.pick(['#384437','#485642','#4f684e']))
      }
   }
   if(q()<.51){
     const x=20+q()*164
     rect(x,22,9+q()*21,197,fade(27,209,'#555966','#717986','#3b4050'))
   }
   if(apartment||q()<.28){
     const w=7+q()*65
     for(const x of [0,256-w]){
       rect(x,0,w,256,'#b5a99cdd')
       for(let u=0;u<w;u+=6)rect(x+u,0,3,256,'#faf0d65c')
     }
   }
   if(!shop&&q()<.44){
     const h=25+q()*113
     rect(0,0,256,h,'#b9bcbac5')
     for(let y=3;y<h-2;y+=3.83)rect(0,y,256,1,'#666667ae')
     rect(0,h,256,3,ink)
   }
   rect(0,0,256,256,fade(0,256,'#36394541','#fff6d812','#1b212c4e'))
   ctx.restore()
 }
 return canvas
}
export function rooms(){
 if(roomMaps)return roomMaps
 const texture=roomMaps=printedSheet(raster)
 texture.name='白汐市 · 室内纵深 / 64'
 texture.flipY=false;texture.colorSpace=T.SRGBColorSpace
 texture.wrapS=texture.wrapT=T.ClampToEdgeWrapping
 texture.anisotropy=4;texture.needsUpdate=true
 return texture
}

// Rasterize structural sections, not parcels. Height (2.5 m steps),
// owner, coating family + azimuth, and coverage fit the old RGBA8 map.
// Independent of the camera, draw distance and loaded detail groups.
export function envelopeField(plan,oldTown=[],volumes=null){
 const W=2048,H=1536,stride=4.5
 const bytes=new Uint8Array(W*H*4)
 let stamp=0,coat=0,updates=0,surveyed=0
 function write(i,j,y){
   const h=min(255,Math.ceil(y/2.5)),k=4*(i+j*W)
   if(h<=bytes[k])return
   bytes[k]=h;bytes[k+1]=stamp;bytes[k+2]=coat;bytes[k+3]=255;updates++
 }
 function scan(a,b,c){
   const x=a[0],z=a[2],u=b[0]-x,v=b[2]-z,p=c[0]-x,q=c[2]-z
   const D=u*q-v*p
   if(abs(D)<.001)return
   const ux=q/D,uz=-p/D,vx=-v/D,vz=u/D
   const ay=a[1],dy=b[1]-ay,dh=c[1]-ay
   const x0=max(0,Math.ceil((min(x,b[0],c[0])+4096)/stride-.50001))
   const x1=min(W-1,Math.floor((max(x,b[0],c[0])+4096)/stride-.49999))
   const z0=max(0,Math.ceil((min(z,b[2],c[2])+5376)/stride-.50001))
   const z1=min(H-1,Math.floor((max(z,b[2],c[2])+5376)/stride-.49999))
   for(let j=z0;j<=z1;j++){
     const dz=stride*(j+.5)-5376-z
     for(let i=x0;i<=x1;i++){
       const dx=stride*(i+.5)-4096-x
       const U=ux*dx+uz*dz,V=vx*dx+vz*dz
       if(U>=-.00001&&V>=-.00001&&U+V<=1.00001)write(i,j,ay+dy*U+dh*V)
     }
   }
 }
 for(const entries of [oldTown,plan.sites])for(const q of entries){
   if(!(q.h>3&&q.w>2&&q.d>2))continue
   const key=(q.seed??((q.x*414+q.z*171)|0))>>>0,yaw=q.yaw||0
   stamp=key%251+1
   coat=((q.pal??(key>>>7))&7)*32+((Math.round(yaw*64/Math.PI)%32)+32)%32
   const spans=volumes?.get(q),before=updates
   if(spans?.length){
     for(const {a,b} of spans){
       for(let i=2;i<b.length;i++)scan(b[0],b[i-1],b[i])
       for(let i=0,j=b.length-1;i<b.length;j=i++){
         if(a[i][0]===b[i][0]&&a[i][2]===b[i][2]&&a[j][0]===b[j][0]&&a[j][2]===b[j][2])continue
         scan(a[j],a[i],b[i]);scan(a[j],b[i],b[j])
       }
     }
     if(updates!==before){surveyed++;continue}
   }
   // Old town buildings do not all have structural sections.
   const c=cos(yaw),s=sin(yaw)
   const rx=(abs(c)*q.w+abs(s)*q.d)*.5,rz=(abs(s)*q.w+abs(c)*q.d)*.5
   const x0=max(0,Math.floor((q.x+4096-rx)/stride)),x1=min(W-1,Math.ceil((q.x+4096+rx)/stride))
   const z0=max(0,Math.floor((q.z+5376-rz)/stride)),z1=min(H-1,Math.ceil((q.z+5376+rz)/stride))
   for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){
      const x=(i+.5)*stride-4096-q.x,z=(j+.5)*stride-5376-q.z
      const u=abs(x*c-z*s)/q.w,v=abs(x*s+z*c)/q.d
      if(u<=.473&&v<=.473)write(i,j,q.h+(q.y||0))
   }
 }
 const t=new T.DataTexture(bytes,W,H)
 t.name='白汐 · 实体轮廓与幕墙寻址'
 t.userData.surveyed=surveyed
 t.magFilter=t.minFilter=T.LinearFilter;t.generateMipmaps=false;t.needsUpdate=true
 return t
}
