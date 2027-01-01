// The east side of the fountain court deliberately has a second active
// frontage. On the upper floors the bakery and studio have sculptural
// logos which can be read without text from the promenade.
import {Matrix4} from 'three'
import {Walk,P,T,sin,cos,lerp,plus,scale,pearl,satin,tube,white,navy,stone} from './form.js'
import {cutGlass,letters,door} from './retail.js'
import {squareBrands,display,marque} from './collective.js'
import {canopy} from './portico.js'

const gold=0xf8bb5d,rose=0xd6475c,shell=0xfff3df,milk=0xfff8e8
const level=4.521
function booths(m,w,brand){
 const {b,h,lod}=m
 const {id,name,dark,accent,light}=brand
 const service=w.nearest(...h.entry)
 const square=w.nearest(id===19?492:536,h.z)
 const period=w.L/(id===16?10:id===19?14:12)
 const n=Math.round(w.L/period)
 if(lod===2){
   cutGlass(m,w,0,0,level,1,2.284,0x447796)
   w.panel(m.page(),.014,level-.658,.652,dark)
   return square
 }
 const lo=.281,hi=3.576
 w.panel(m.page(stone),0,0,lo,dark)
 for(let i=0;i<n;i++){
    const s=service+i*period,a=s-period*.5,c=s+period*.5
    if(i%3===1&&(id!==19||i%2===0))cutGlass(m,w,0,lo,hi,1,1.966,0x5697ae,a,c)
    else display(m,w,a,c,lo,hi-lo,id)
    w.base(b,a,.051).box(0,hi*.5,0,.151,hi,.177,dark,'metal')
    if(!lod&&Math.abs(w.delta(s,service))>2&&Math.abs(w.delta(s,square))>2){
       w.base(b,s,.047).box(0,1.936,0,.056,3.241,.083,dark,'metal')
    }
 }
 const g=m.page()
 w.profile(g,[[0,hi],[.182,hi,0x77859a],[.182,level-.138,milk],[.026,level,milk],[0,level,milk]])
 w.panel(m.page(satin),.193,3.611,.081,accent)
 if(lod===0){
    w.panel(m.page(satin),.054,2.814,.072,gold)
    w.panel(m.page(tube),.197,level-.209,.048,light)
 }
 for(const s of [service,square]){
    const f=w.base(b,s,.087)
    door(f,s===service?2.311:2.101,0,dark,light,3.103,lod)
    const wide=id===17?5.551:5.183
    f.box(0,4.119,.269,wide,.657,.313,dark,'coat')
    letters(f,name,0,4.145,.516,wide-.976,.496,white,.097,lod)
    for(const k of [-1,1]){
       f.box(k*(wide*.5-.09),4.131,.444,.082,.474,.112,accent,'metal')
       f.box(k*1.582,1.808,.028,.199,3.613,.322,white,'coat')
       if(!lod)f.box(k*1.582,1.834,.201,.071,3.196,.057,gold,'brass')
    }
    canopy(m,w,s,id===16?5.961:6.436,3.798,id===19?1.427:1.837,brand,id===16,.281)
 }
 if(!lod)for(let k of [-1,1]){
   const center=service+k*w.L*.25
   w.panel(g,.244,3.737,.673,dark,center-2.591,center+2.591)
   marque(m,w,center,4.845,3.768,.581,.267,id)
 }
 return square
}
function shellBand(m,core,brand){
 const {h,b,lod}=m
 const {id,accent,dark,light}=brand
 const roof=h.h-.881
 const frost=id===16
 const tint=frost?0x60a2b2:id===17?0x2f6d9d:0x2872ac
 const g=m.page(),edge=frost?milk:white
 cutGlass(m,core,0,level,roof,1,2.046,tint)
 if(lod===2){
   core.panel(g,.063,roof-.601,.601,white)
 }else{
   core.profile(g,[[0,roof-.576],[.526,roof-.576,0xbb9a7e],[.687,roof-.445,edge],[.687,roof-.129,edge],
         [.547,roof,edge],[0,roof,edge]])
   core.panel(m.page(satin),.706,roof-.344,.067,accent)
   core.panel(m.page(),.228,level,.273,edge)
   const count=frost?14:18
   for(let j=0;j<count;j++){
      const s=core.L*j/count,q=core.base(b,s,.066)
      const y=(roof+level)*.5
      q.box(0,y,0,.177,roof-level-.318,.224,edge,'coat')
      if(!lod)q.box(0,y,.135,.051,roof-level-.357,.048,gold,'metal')
   }
 }
 m.cap(core.loop,roof,frost?0xeed9b6:0xb7d5dd)
 const inner=new Walk(scale(core.loop,h.x,h.z,.67,.557))
 inner.panel(g,0,roof,h.h-roof-.11,dark)
 m.solid(inner.offset(.123),h.h-.147,h.h,white)
 if(!lod){
   const front=core.nearest(...h.entry)
   if(id!==19)canopy(m,core,front,4.727,roof-.783,1.037,brand,frost,.606)
   if(id!==19)for(let k of [-1,1]){
     const q=core.base(b,front+core.L*.234*k,.194,level)
     q.box(0,.706,.0,4.183,.284,.531,shell,'coat')
     q.box(0,1.498,.134,4.106,.064,.076,light,'metal')
     for(let i=-3;i<=3;i++)q.box(.643*i,1.119,.117,.058,.792,.053,dark,'metal')
   }
 }
}
function camera(m,w,s,brand){
 const {b,lod}=m
 const {dark,accent}=brand
 const q=w.base(b,s,.236,6.628)
 q.box(0,.0,.049,5.728,2.624,.628,dark,'coat')
 q.box(0,.918,.357,5.731,.521,.142,0xe1e9eb,'metal')
 q.box(.39,1.346,.116,1.718,.563,.479,dark,'coat')
 q.rod(.216,-.043,.411,1.167,.316,0x23344e,'metal',P*.5,0,true)
 q.rod(.216,-.043,.642,1.063,.246,gold,'brass',P*.5,0,true)
 q.rod(.216,-.043,.786,.947,.118,0x106b9e,'glass',P*.5,0,true)
 if(lod)return
 q.box(-1.987,.906,.449,.831,.226,.129,0xffeedd,'lit')
 q.box(1.958,.916,.434,.483,.189,.138,0x143c52,'coat')
 q.rod(-1.968,1.427,.092,.237,.251,accent,'coat')
 q.rod(-1.968,1.573,.092,.205,.083,0xd94e38,'lit')
 q.put('ring',.216,-.043,.874,1.872,1.872,1.573,0xd5ecec,'metal')
 for(let i=0;i<4;i++)q.box(2.109+i*.119,-.482,.357,.052,1.205,.069,0x40588b,'coat')
 const g=m.page(satin)
 const p=w.pos(s,.236,6.628),f=w.frame(s)
 const at=(t,d)=>{
    const u=.216+d*cos(t)
    return [p[0]+u*f.u-.927*f.v,p[1]-.043+d*sin(t),p[2]+u*f.v+.927*f.u]
 }
 for(let j=0;j<8;j++){
    const a=T*j/8,c=T*(j+1)/8
    g.quad(at(a+.46,.337),at(a,.826),at(c,.826),at(c+.46,.337),j%2?0x107ab7:0x25a2c1)
 }
 q.rod(.216,-.043,.911,.348,.185,navy,'glass',P*.5,0,true)
 q.put('ball',.36,.064,1.016,.191,.191,.054,0xdcffff,'lit')
}
function pastry(m,w,s){
 const {b,lod}=m
 const q=w.base(b,s,.06,6.547)
 q.box(0,0,.037,4.286,3.472,.214,0x9d3951,'coat')
 if(!lod)q.put('ring',0,0,.221,3.696,3.696,3.362,gold,'brass')
 else q.rod(0,0,.214,1.781,.137,gold,'brass',P*.5,0,true)
 const cake=q.at(0,-.197,.622)
 cake.xf.multiply(new Matrix4().makeRotationX(.303))
 cake.rod(0,-.674,0,1.317,.131,gold,'brass',0,0,true)
 for(let j=0;j<3;j++){
   cake.rod(0,-.416+.377*j,0,1.033,.293,0xe49458,'coat',0,0,true)
   cake.rod(0,-.251+.377*j,0,1.062,.12,milk,'coat',0,0,true)
 }
 if(lod)return
 for(let j=0;j<12;j++){
    const a=T*j/12,x=.798*cos(a),z=.798*sin(a)
    cake.put('ball',x,.641,z,.354,.316,.354,milk,'coat')
    if(j%2===0){
      cake.put('ball',x,.837,z,.288,.365,.286,rose,'coat',-.28,0,.176)
      cake.put('ball',x+.037,1.002,z,.327,.092,.167,0x68a65c,'coat',.16*j)
    }
 }
 cake.put('ball',0,.826,0,.634,.661,.634,0xe43a5a,'coat')
 cake.line([0,1.108,0],[.181,1.381,-.101],.037,0x52874c,'coat')
}
export function clockshop(m){
 const h=m.h,w=new Walk(h.outline),brand=squareBrands.get(h.name)
 const square=booths(m,w,brand)
 m.cap(w.loop,level,white)
 const core=new Walk(scale(w.loop,h.x,h.z,.928,.969))
 shellBand(m,core,brand)
 if(m.lod===2)return
 const [x,,z]=w.pos(square)
 const s=core.nearest(x,z)
 if(brand.id===16)pastry(m,core,s)
 else if(brand.id===17)camera(m,core,s,brand)
 else manta(m,core)
}

// Vitreous enamel ray on a cantilever bracket above the west alley.
// The paired wings are lofted separately and turn under at the tips.
function manta(m,w){
 const {lod,b,h}=m
 const s=w.nearest(h.x,-16)
 const q=w.base(b,s,.087,6.584)
 const sky=m.page(satin)
 q.box(0,0,.115,10.626,3.201,.451,0x112e60,'coat')
 for(const k of [-1,1]){
    q.box(0,k*1.446,.359,10.544,.061,.076,0x41d3f2,'lit')
    q.box(5.241*k,0,.353,.119,3.181,.104,gold,'metal')
 }
 const z=w.pos(s)[2]
 const surface=(t,v,a,h=0)=>{
   const width=1.997*(1-t**1.433)+.134
   const x=t*4.913*a
   const y=6.642+.623*t*t+.338*sin(T*t+.18)+(v-.5)*width
   const p=.903+.627*(1-t)*sin(P*v)+.236*(v-.5)*sin(P*t*2.39)
   return [x+482,y,z+p+h]
 }
 const steps=lod?7:16,ribs=lod?3:7
 for(let side of [-1,1]){
   for(let j=0;j<steps;j++){
     const a=j/steps,c=(j+1)/steps
     for(let i=0;i<ribs;i++){
       const u=i/ribs,v=(i+1)/ribs
       const l=surface(a,u,side),r=surface(c,u,side)
       const p=surface(a,v,side),r1=surface(c,v,side)
       const color=i===0?0xefddb0:i===ribs-1?0x50e3f6:i===ribs-2?0x177da4:0x078db5
       if(side>0)sky.quad(l,r,r1,p,color)
       else sky.quad(r,l,p,r1,color)
       if(!lod){
         const back=t=>[t[0],t[1],z+.414]
         const close=(x,y)=>sky.quad(back(x),back(y),y,x,0x07577e)
         if(!i)side>0?close(l,r):close(r,l)
         if(i===ribs-1)side>0?close(r1,p):close(p,r1)
         if(j===steps-1)side>0?close(r,r1):close(r1,r)
       }
       if(!lod&&j>1&&j%3===0&&i%2&&i>1){
          const dot=surface((a+c)*.5,(u+v)*.5,side,.042)
          b.put('ball',...dot,.152,.117,.043,0xb5fff4,'lit')
       }
       if(!lod&&i===0)m.pipe(l,r,.043,white,pearl,5)
       if(!lod&&i===ribs-1)m.pipe(p,r1,.053,0xffe7ad,satin,5)
     }
   }
   const nose=surface(.109,.73,side,.039)
   b.put('ball',...nose,.258,.299,.255,navy,'coat')
   b.put('ball',nose[0]+.029,nose[1]+.037,nose[2]+.095,.107,.134,.071,aquaSpot,'lit')
   q.box(side*3.559,.203,.647,.081,.071,.731,0x25619e,'metal')
 }
 const tail=t=>[482+1.842*t,5.696-.606*t-.258*sin(P*t),z+.816+.112*cos(t*P)]
 for(let j=0;j<8;j++)m.pipe(tail(j/8),tail((j+1)/8),.107-.009*j,0x32a8b7,satin,5,.098-.009*j)
}
const aquaSpot=0xb7ffff
