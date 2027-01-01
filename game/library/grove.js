import {arbor} from './arbor.js'
import {plantBed} from '../pipeline/understory.js'
// Leaf and bark profiles are analytic, cutouts are procedurally painted once.
// Wind bends distal vertices, based on the tree's world-space phase.
import * as T from 'three'
import {PI,TAU,seeded,drawOnce,foot} from './kit.js'
const trunk=0x625143
function foliage(kind){
 const m=drawOnce('grove/'+kind,512,384,(g,W,H)=>{
  const r=seeded(3293)
  function leaf(x,y,a,h,s){
   g.save();g.translate(x,y);g.rotate(a)
   const light=.52+.44*r()
   const c=Math.floor(light*255)
   g.fillStyle='rgb('+Math.min(255,c+9)+','+c+','+Math.max(c-9,0)+')'
   g.beginPath();g.moveTo(0,0);g.bezierCurveTo(-s,-h*.22,-s*.56,-h*.85,-1,-h);g.bezierCurveTo(s*.62,-h*.92,s,-h*.39,.14,0);g.fill();g.restore()
  }
  function twig(x,y,a,len,n){
    const X=x+len*Math.sin(a),Y=y-len*Math.cos(a)
    g.lineWidth=Math.max(.93,n*1.33);g.strokeStyle=kind==='sakura'?'#87555a':'#847453'
    g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()
    if(n>=2){
     for(let i=-1;i<=1;i++)twig(X,Y,a+i*.743+(r()-.5)*.49,len*(.65+.21*r()),n-1)
    }else{
      for(let j=0;j<34;j++){
       const rad=Math.sqrt(r())*52,alpha=TAU*r(),px=X+Math.cos(alpha)*rad,py=Y+Math.sin(alpha)*rad*.71
       if(kind==='sakura'){
        const f=Math.floor(181+73*r())
        g.fillStyle='rgb('+f+','+Math.floor(f*(.75+.25*r()))+','+f+')'
        const w=4.5+7*r()
        for(let i=0;i<5;i++){
          g.beginPath();g.ellipse(px+Math.cos(i*1.257)*w*.53,py+Math.sin(i*1.257)*w*.53,w*.63,w*.43,i*1.257,0,TAU);g.fill()
        }
        g.fillStyle='#e4ac99';g.fillRect(px-1.5,py-1.5,3,3)
       }else leaf(px,py,a+r()*3.1-1.1,13+r()*22,8+r()*6)
      }
    }
  }
  if(kind==='palm'){
    g.strokeStyle='#eee2a8';g.lineWidth=4;g.beginPath();g.moveTo(0,192);g.lineTo(512,192);g.stroke()
    for(let i=0;i<54;i++)for(const j of [-1,1]){
     const u=i/55,x=4+474*u,y=192,sz=(.7+.27*r())*168*Math.pow(Math.max(0,Math.sin(u*PI)),.36)
     const a=x+sz*(.09+.4*u)+10*r()
     const tone=Math.floor(146+r()*102)
     g.fillStyle='rgb('+tone+','+Math.min(tone+8,255)+','+(tone-25)+')'
     g.beginPath();g.moveTo(x,y)
     g.bezierCurveTo(x+6,y+j*sz*.42,x+13,y+j*sz*.55,a,y+j*sz)
     g.bezierCurveTo(x+23,y+j*sz*.44,x+17,y+j*sz*.27,x+10,y);g.fill()
    }
   }else{
    for(const i of [-1,0,1])twig(W/2,H*.943,i*.615,84,4)
   }
 },{unlit:false})
 if(!m.userData.grove){
  m.userData.grove=true;m.alphaTest=.42;m.side=T.DoubleSide;m.shadowSide=T.DoubleSide;m.roughness=.918;m.envMapIntensity=.62
 }
 return m
}
let frond
function palmProfile(){
 if(frond)return frond
 const p=[],ix=[],uv=[],N=9
 for(let i=0;i<=N;i++)for(let j=0;j<3;j++){
   const u=i/N,v=j-1
   p.push(u,.29*Math.sin(u*PI)-.12*u-.134*Math.abs(v)*Math.pow(Math.sin(u*PI),.46),v*.243)
   uv.push(u,j/2)
   const n=i*3+j
   if(i&&j)ix.push(n-4,n-1,n,n-4,n,n-3)
 }
 frond=new T.BufferGeometry()
 frond.setAttribute('position',new T.Float32BufferAttribute(p,3));frond.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 frond.setIndex(ix);frond.computeVertexNormals();return frond
}
export function palm(b,{seed=15,height=7.76,size=1,lean=.13,blocking=true,contact=true}={}){
 const r=seeded(seed*419+56),a=r()*TAU
 let x=0,z=0,y=0
 const N=7
 for(let i=1;i<=N;i++){
  const u=i/N,X=Math.cos(a)*lean*height*u**2,Z=Math.sin(a)*lean*height*u**2,Y=u*height
  b.line([x,y-.092,z],[X,Y+.097,Z],(.246-.111*u)*size,r.pick([0x756650,0x796959,0x82715d]),'wood')
  for(let k=0;k<3;k++){
   const t=(k+1)/3
   b.rod(x+(X-x)*t,y+(Y-y)*t,z+(Z-z)*t,(.255-.108*u)*size,.048,0x5b4d3f,'solid')
  }
  x=X;y=Y;z=Z
 }
 const g=palmProfile(),m=foliage('palm')
 for(let i=0;i<17;i++){
   const pitch=-.58+i*.063+r()*.139,yaw=r()*.47+2.392*i,L=(2.61+1.42*r())*size
   b.put(g,x,y-.16+r()*.42,z,L,L,L,r.pick([0x577844,0x759653,0x748948,0x8aa74d,0x4c8448]),m,r()*.29,yaw,pitch)
 }
 for(let i=0;i<6;i++){
  const j=i*TAU/6
  b.put('globe',x+.23*Math.sin(j),y-.221,z+.23*Math.cos(j),.31,.5,.32,0x74652e,'solid')
 }
 if(blocking)b.solid(0,0,.346,.346,height*.61,0,'tree')
 if(contact)foot(b,0,0,1.892,1.67)
}
const blossom=[0xffcbd8,0xffc3d5,0xffa2bd,0xffdae0,0xf599b9,0xffeaed]
const green=[0x638745,0x75a342,0x8eac51,0x699957,0x499466,0x9dbd54]
export function crownTree(b,{seed=4,size=1,flower=false,blocking=true,detail=1}={}){
 arbor(b,{seed,kind:flower?'cherry':'elm',size:size*(flower?.892:.824),lod:detail>0?0:1,collision:blocking})
}
export function bushes(b,{length=5,size=.94,seed=9,flower=false,lod=0}={}){
 plantBed(b,{kind:flower?'flower':'wild',length,size,seed,lod})
}
