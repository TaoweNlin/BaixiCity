import * as THREE from 'three'
import {drawOnce,decalText,seeded} from '../../library/kit.js'
export const PI=Math.PI,H=PI*.5,T=PI*2,S=[-1,1],mix=(a,d,t)=>a+(d-a)*t
export {seeded}
export const C={red:0xea4c2c,orange:0xff7c25,gold:0xffba27,teal:0x098690,sea:0x24647c,
 navy:0x152c42,dark:0x101d2b,black:0x101721,iron:0x566778,plate:0x90a2aa,steel:0xc3d1d0,
 white:0xf3eee2,light:0xdadfd9,warm:0xffcb72,concrete:0x85939d,blue:0x0c5267,glass:0x244866}
const stock=new Map(),white=0xffffff
export function cache(id,fn){
 if(!stock.has(id))stock.set(id,fn())
 return stock.get(id)
}
export const rodShape=(sides,ratio=1,open=false)=>cache('rod/'+sides+'/'+ratio+'/'+open,
 ()=>new THREE.CylinderGeometry(.5*ratio,.5,1,sides,1,open))
export const bandShape=(r=.026,n=20)=>cache('band/'+r+'/'+n,()=>new THREE.TorusGeometry(.5,r,4,n))
export function rod(b,x,y,z,r,h,c,n=8,mat='paint',rx=0,rz=0,ratio=1){
 return b.put(rodShape(n,ratio),x,y,z,r*2,h,r*2,c,mat,rx,0,rz)
}
export function span(b,a,d,r,c=C.iron,mat='paint',square=true){
 return b.line(a,d,r,c,mat,square)
}
export function chain(b,a,d,r=.031,c=C.navy){span(b,a,d,r,c,'coat')}
export function barrier(b,x,y,z,L,n=3,h=1.02,c=C.gold,a=0){
 const q=b.at(x,y,z,a)
 for(let i=0;i<=n;i++)q.box((i/n-.5)*L,h*.5,0,.052,h,.052,c,'paint')
 for(const t of [.52,1])q.box(0,t*h,0,L,.049,.049,c,'paint')
}
export function ladder(b,x,y,z,h,angle=0){
 const q=b.at(x,y,z,angle)
 for(const s of S){
  q.box(s*.322,h*.5,.115,.062,h,.084,C.iron,'metal')
  for(let i=0;i<h;i+=2.17)q.box(s*.322,.16+i,.047,.08,.093,.172,C.plate,'metal')
 }
 for(let j=.22;j<h;j+=.312)q.box(0,j,.111,.666,.044,.068,C.gold,'paint')
}
export function pane(b,x,y,z,w,h,n=4,ry=0){
 const q=b.at(x,y,z,ry)
 q.box(0,0,0,w,h,.078,C.navy,'metal')
 q.box(0,0,.047,w-.132,h-.117,.032,0x315978,'glass')
 q.box(0,h*.39,.068,w-.14,.066,.017,0x72abb8,'glass')
 for(let i=1;i<n;i++)q.box((i/n-.5)*w,0,.073,.071,h-.072,.059,C.iron,'metal')
}
export function fenceBox(b,x,y,z,w,d){
 for(const s of S){
  barrier(b,x,y,z+s*d/2,w,Math.max(2,Math.ceil(w/2.62)))
  barrier(b,x+s*w/2,y,z,d,Math.max(2,Math.ceil(d/2.62)),1.02,C.gold,H)
 }
}
export function beacon(b,x,y,z,c=C.red){
 b.box(x,y+.06,z,.232,.12,.232,C.navy,'metal')
 b.box(x,y+.219,z,.146,.198,.146,c,'neon')
 if(y>15)b.anchor?.('navLamp',x,y+.26,z,0,{color:c===C.red?0xff2619:c,energy:.811,scale:.637})
}
export function vent(b,x,y,z,w,h,n=5,a=0){
 const q=b.at(x,y,z,a)
 q.box(0,0,0,w,h,.153,C.iron,'metal')
 q.box(0,0,.092,w-.133,h-.129,.047,C.dark,'grate')
 for(let i=0;i<n;i++)q.box(0,(h-.196)*((i+.5)/n-.5),.151,w-.196,.045,.113,C.plate,'metal',0,0,-.24)
}
const tiles=[
 ['白汐港','BAIXI  /  PORT','#136774'], ['海风货运','SEABREEZE  CARGO','#1d3f5b'],
 ['东屿物流','EAST  BAY  LOGISTICS','#127f84'],['07','C R A N E','#cf5136'],
 ['B X  -  2','PRESSURE   LINE','#1d425b'],['净空 6.4 m','C L E A R A N C E','#e68027'],
 ['01','DOCK   /   A','#20405b'],['02','DOCK   /   B','#176677'],
 ['03','DOCK   /   C','#20405b'],['T - 108','白汐港  ·  储运','#196d79'],
 ['T - 109','白汐港  ·  储运','#236682'],['CAPACITY','22 T    /    MAX','#992e23'],
 ['HARBOR','D R Y   C A R G O','#1c6172'],['C P S','C O A S T L I N E','#933d2a'],
 ['B X  4','W I N D   P O W E R','#264f62'],['','', '#ffbd32']
]
const inks=tiles.map((_,i)=>new THREE.Color((i+.5)/16,1,1))
let ink
// All painted plates, codes and hazard strips use one shared atlas and
// one instance-colour channel for the tile index.
function marks(){
 if(ink)return ink
 if(typeof document==='undefined'){ink=new THREE.MeshStandardMaterial({color:white});return ink}
 ink=drawOnce('harbor/lettering',1536,640,(g)=>{
  const w=384,h=160
  for(let i=0;i<tiles.length;i++){
   const [label,sub,bg]=tiles[i]
   g.save();g.translate((i%4)*w,Math.floor(i/4)*h);g.beginPath();g.rect(0,0,w,h);g.clip()
   g.fillStyle=bg;g.fillRect(0,0,w,h)
   if(i===15){
    for(let j=-1;j<=4;j++){
     const x=j*98;g.fillStyle='#142336';g.beginPath();g.moveTo(x,h);g.lineTo(x+51,h)
     g.lineTo(x+135,0);g.lineTo(x+84,0);g.fill()
    }
   }else{
    g.strokeStyle='#e4f0db';g.lineWidth=3;g.strokeRect(9,9,w-18,h-18)
    const mark=i<3||i===12||i===13
    if(mark){
     for(let j=0;j<2;j++){
      let x=26+j*32;g.fillStyle=j===0?'#ffb338':'#f6f4e0';g.beginPath()
      g.moveTo(x,124);g.lineTo(x+24,124);g.lineTo(x+56,38+17*j);g.lineTo(x+32,38+17*j);g.fill()
     }
    }
    const centre=mark?237:192,max=mark?223:327
    decalText(g,label,centre,65,label.length<=3?93:69,'#fff8ea',max,900)
    decalText(g,sub,centre,121,22,'#d4efee',max,750)
   }
   g.restore()
  }
 },{unlit:false})
 ink.roughness=.62;ink.metalness=.045;ink.emissive.setHex(0x070808)
 return ink
}
export function badge(b,i,x,y,z,w,h,ry=0,rx=0){b.plane(x,y,z,w,h,inks[i],marks(),ry,rx)}
export function meshGrid(rows,flip=false,normals=true){
 const p=[],uv=[],idx=[],n=rows[0].length
 for(let j=0;j<rows.length;j++)for(let i=0;i<n;i++){
  p.push(...rows[j][i]);uv.push(i/(n-1),j/(rows.length-1))
  if(i&&j){
   const a=(j-1)*n+i-1
   if(!flip)idx.push(a,a+1,a+n+1,a,a+n+1,a+n)
   else idx.push(a,a+n+1,a+1,a,a+n,a+n+1)
  }
 }
 const g=new THREE.BufferGeometry()
 g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2))
 g.setIndex(idx);if(normals)g.computeVertexNormals();return g
}
export const cargoTones=[0xd95232,0x237687,0xbdd4d4,0x257b81,0xc25e31,0x8c403a,0x244766,0x2c789a,0xe08e31]
// ISO boxes have real side corrugations, corner blocks and paired locks.
// Local +Z faces the double doors. Use b.at() to turn them onto a rack.
export function container(b,length,c,level=0,label=12){
 const w=2.438,h=2.585,d=length
 b.box(0,h*.5,0,w,h,d,c,level===2?'solid':'paint')
 if(level===2)return
 for(const s of S){
  if(level===0){
   const g=cache('freight/'+(d>8),()=>{
    const N=d>8?28:14,points=[]
    for(let i=0;i<=4*N;i++){
     const x=i/(4*N)-.5,depth=i%4<2?.015:.049
     points.push([x,0,depth])
    }
    return meshGrid([points.map(([x,y,z])=>[x,-.5,z]),points.map(([x,y,z])=>[x,.5,z])])
   })
   b.put(g,s*w*.5,h*.5,0,d-.185,h-.264,1,c,'paint',0,H*s)
   for(const y of [.078,h-.078])b.box(s*w*.5,y,0,.104,.151,d,c,'paint')
  }
  badge(b,label,s*(w*.5+.054),h*.57,-s*d*.042,Math.min(3.463,d*.58),.974,H*s)
 }
 if(level===1)return
 const z=d*.5
 for(const s of S){
  b.box(s*.577,h*.503,z+.024,1.151,h-.227,.047,C.iron,'metal')
  b.box(s*.577,h*.503,z+.053,1.066,h-.303,.042,c,'ribs')
  for(const t of S){
   const x=s*.577+.322*t
   b.box(x,1.303,z+.081,.041,2.256,.05,C.steel,'metal')
   b.box(x+.066,.823,z+.129,.177,.054,.067,C.iron,'metal')
  }
  for(const y of [.127,2.46])b.box(s*1.137,y,z+.027,.16,.158,.145,C.iron,'metal')
 }
 badge(b,11,.571,1.845,z+.093,.467,.243)
}
