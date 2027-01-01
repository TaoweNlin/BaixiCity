// Layout is computed once per footprint. Services keep their reserved
// envelope across detail levels and leave an aisle all the way around.
import {PI,TAU,seeded} from '../../library/kit.js'
import {finish} from '../../pipeline/finish.js'
import {pointInRing,dimension} from '../../estuary/plan.js'
import {condenser} from '../../library/architecture.js'
import {plantBed} from '../../pipeline/understory.js'
const steel=0x3e4e58,gun=0x1d3240,alloy=0xb6b8ae,dark=0x20354a,copper=0xad7645,offwhite=0xe5e3d4
export const deck=p=>p.height-p.cap+.017
const dimensions={
 glass:[6.482,4.219,1.61],lift:[3.84,3.238,2.942],
 water:[2.635,2.61,3.672],vents:[2.492,1.784,1.126],
 cell:[3.221,2.119,.928],bed:[3.617,.986,.771],mast:[1.171,1.171,3.631]
}
export function systems(p){
 if(p.roof)return p.roof
 const {x,z,w,d}=dimension(p.ring),r=seeded(p.seed+51)
 const steps=[]
 const recipes=p.brand.walkIn?['glass','lift','vents','cell','bed','bed','cell','bed']:
   p.brand.trim==='loft'?['water','lift','vents','mast','cell','vents']:
   p.levels>=2?['lift',r()>.55?'water':'cell','vents','cell','bed','mast']:
   p.levels===1?['glass','vents','cell','bed','mast']:['vents','bed','cell']
 const {u,v}=p.main
 for(const name of recipes){
    const [W,D,H]=dimensions[name]
    const a=name==='bed'?.665:1.053
    let fit=null,best=-Infinity
    for(let j=0;j<117;j++){
       const X=x+(r()-.5)*w,Z=z+(r()-.5)*d
       let ok=true
       for(const i of [-1,0,1])for(const k of [-1,0,1]){
         const dx=(W*.5+a)*i,dz=(D*.5+a)*k
         const px=X+dx*u-dz*v,pz=Z+dx*v+dz*u
         if(!pointInRing(px,pz,p.ring)||p.h.holes.some(t=>pointInRing(px,pz,t)))ok=false
       }
       if(!ok)continue
       if(steps.some(item=>{
          const dx=X-item.x,dz=Z-item.z
          return Math.abs(dx*u+dz*v)<(item.w+W)*.5+.922&&Math.abs(dz*u-dx*v)<(item.d+D)*.5+1.122
       }))continue
       const vx=X-p.main.x,vz=Z-p.main.z
       const near=Math.hypot(X-x,Z-z),away=vx*v-vz*u
       const score=name==='glass'?-near:name==='bed'?-away:name==='lift'?away+.47*near:near+.3*away
       if(score>best){fit={x:X,z:Z,w:W,d:D,h:H,name,yaw:p.main.yaw};best=score}
    }
    if(fit)steps.push(fit)
 }
 return p.roof=steps
}
export function rooftopPhysics(t,p){
 const y=p.h.y+deck(p)
 for(const {x,z,w,d,h,yaw,name}of systems(p)){
   t.contacts.push({x,z,w,d,h,y,yaw,id:'roof.'+name})
 }
 for(const e of p.edges)t.contacts.push({x:e.x,z:e.z,w:e.L+.025,d:.329,h:p.cap-.014,y,yaw:e.yaw,id:'roof.parapet'})
}
function monitor(q,lod,w,d,h){
 const slope=Math.atan2(h-.375,d*.5),span=Math.hypot(h-.375,d*.5)
 q.box(0,.182,0,w,.362,d,steel,'metal')
 for(const k of [-1,1]){
    const a=q.at(0,0,0,k===1?0:PI)
    a.box(0,(h+.351)/2,d*.25,w,.127,span,0x7291a4,'glass',0,0,slope)
    a.box(0,.493,d*.479,w,.133,.141,offwhite,'metal')
    if(lod!==2)for(let i=-4;i<=4;i++){
       a.line([w*i/8,h+.024,0],[w*i/8,.432,d*.5],.042,steel,'metal',true)
    }
    for(let j=0;j<10;j++){
       const H=(h-.411)*(1-j*.099)
       a.box(k*w*.495,.367+H*.5,(j+.5)*d*.05,.106,H,d*.052,offwhite,'metal')
    }
 }
 q.box(0,h,0,w+.197,.186,.187,steel,'metal')
}
function house(q,lod,w,d,H,p){
 q.box(0,H*.46,0,w,H*.92,d,p.brand.wall,'stucco')
 q.box(0,H-.173,0,w+.377,.302,d+.387,p.brand.structure,finish('roof'))
 if(lod===2)return
 q.box(0,1.19,d*.5,1.311,2.385,.143,steel,'metal')
 q.box(0,1.138,d*.5+.117,1.18,2.262,.146,p.brand.base,'paint')
 q.box(0,2.466,d*.5+.165,1.387,.173,.465,steel,'metal')
 q.box(0,2.368,d*.5+.305,.763,.039,.084,0xffecaf,'lit')
 q.box(.43,1.113,d*.5+.191,.055,.328,.085,copper,'brass')
 if(lod)return
 for(let s of [-1,1]){
   const a=q.at(s*w*.5,0,0,s*PI*.5)
   a.box(0,1.592,0,1.784,1.025,.126,gun,'metal')
   for(let j=0;j<11;j++)a.box(0,1.137+j*.091,.104,1.724,.043,.128,alloy,'metal',0,0,-.47)
 }
}
function tower(q,lod){
 q.rod(0,2.11,0,1.203,2.61,alloy,'metal',0,0,true)
 q.rod(0,3.474,0,.989,.142,steel,'metal',0,0,true)
 q.rod(0,3.602,0,.433,.136,copper,'paint')
 for(let s of [-1,1])for(let k of [-1,1]){
    q.box(.774*s,.498,.774*k,.105,.984,.115,steel,'metal')
    q.line([.774*s,.11,k*.734],[.774*s,.811,-k*.774],.038,steel,'metal')
 }
 if(lod===2)return
 for(let i=0;i<5;i++)q.rod(0,.922+.594*i,0,1.236,.068,gun,'metal',0,0,true)
 for(let s of [-1,1])q.rod(s*.298,1.663,1.224,.033,3.281,steel,'metal')
 for(let i=0;i<12;i++)q.rod(0,.181+.267*i,1.221,.025,.656,steel,'metal',0,PI*.5)
}
function air(q,lod){
 q.box(0,.579,0,2.381,.942,1.604,0xd1cbbb,'paint')
 for(let s of [-1,1]){
    q.box(0,.079,s*.479,2.42,.156,.261,gun,'metal')
    q.rod(s*.56,1.062,0,.477,.107,dark,'grate',0,0,true)
    if(lod===2)continue
    q.box(0,.634,s*.819,2.041,.572,.082,steel,'grate')
    q.rod(s*.56,1.123,0,.138,.032,alloy,'metal')
    for(let j=0;j<6;j++)q.box(s*.56,1.126,0,.017,.012,.969,alloy,'metal',j*PI/6)
    if(!lod)for(let j=0;j<11;j++)q.box(0,.408+j*.044,s*.863,2.033,.018,.033,alloy,'metal')
 }
}
export function rooftop(b,p,lod){
 const base=deck(p),items=systems(p)
 const r=seeded(p.seed)
 for(let [i,{x,z,w,d,h,yaw,name}]of items.entries()){
   const q=b.at(x,base,z,yaw)
   if(name==='lift')house(q,lod,w,d,h,p)
   else if(name==='glass')monitor(q,lod,w,d,h)
   else if(name==='water')tower(q,lod)
   else if(name==='vents')air(q,lod)
   else if(name==='mast'){
      q.box(0,.087,0,.851,.17,.851,gun,'metal')
      q.rod(0,1.806,0,.044,3.612,steel,'metal')
      for(let j=0;j<5;j++)q.box(.146,2.46+j*.254,0,.798-j*.073,.033,.043,alloy,'metal')
      q.put('ball',0,3.621,0,.098,.11,.098,0xff5436,'lit')
   }else if(name==='cell'){
      for(const a of [-1,1])for(const d of [-1,1])q.rod(a*1.371,d>0?.148:.344,d*.861,.05,d>0?.296:.688,gun,'metal')
      for(const j of [-1,1]){
         const a=q.at(j*.802,.506,0)
         a.box(0,0,0,1.573,.114,2.07,steel,'metal',0,0,.252)
         a.box(0,.067,.017,1.496,.021,2.002,0x20345b,'coat',0,0,.252)
         if(!lod)for(let y=-4;y<5;y++)a.box(0,.081-y*.051,y*.19,1.473,.012,.012,0x597ba2,'metal')
      }
   }else{
      q.box(0,.163,0,w,.322,d,0xbeafb0,'stone')
      q.box(0,.321,0,w+.099,.093,d+.095,p.brand.structure,'wood')
      if(lod===2)q.box(0,.541,0,w-.055,.396,d-.076,0x488058,'green')
      else plantBed(q.at(0,.377,0),{kind:'hydrangea',length:w-.093,depth:.694,seed:i+4,lod:1,mulch:true},b.root?.afWorld?.nursery)
   }
   if(!lod&&i&&name!=='bed'){
      q.line([0,.126,0],[w*.57,.126,0],.035,steel)
      q.line([w*.57,.126,0],[w*.57,.126,.771],.035,steel)
      q.box(w*.57,.106,.781,.316,.186,.263,alloy,'metal')
   }
 }
}
