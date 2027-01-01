import {PI,TAU,seeded,atPoint,drawOnce,decalText} from './kit.js'
import {catenary} from './street.js'
import {powerPole} from './detail.js'
import {finish} from '../pipeline/finish.js'
import {plantBed} from '../pipeline/understory.js'
const pole=0x78848b,metal=0x5c6673,old=0x6d5441,dark=0x36352d,red=0xeb652c
// The sockets are defined in the rotating local frame of each pole. Both
// ends follow the street curve even when the terrain has a changing grade.
export function feeder(b,p,q,lod=0){
 const r=b.at(p.x,p.y,p.z,p.yaw)
 const h=p.height
 powerPole(r,{height:h,lod,terminal:true})
 if(p.lamp){
   r.line([-.22,h-2.225,-.078],[-.17,h-2.083,-.546],.042,pole)
   r.line([-.17,h-2.083,-.546],[-.17,h-2.081,-1.192],.039,pole)
   r.box(-.17,h-2.079,-1.116,.28,.117,.562,metal,'metal')
   r.box(-.17,h-2.141,-1.173,.218,.039,.419,0xffe2b1,'lit')
   r.anchor('light',-.17,h-2.241,-1.19,0,{fixture:'canopy',power:8.734,reach:8.533,color:0xffdb9d})
 }
 if(!q)return
 const len=Math.hypot(q.x-p.x,q.z-p.z)
 const point=(p,dz,dy)=>{
   const v=atPoint(p.x,p.y,p.z,p.yaw,{x:0,z:dz})
   return [v.x,v.y+p.height+dy,v.z]
 }
 for(let i=0;i<4;i++){
   if(lod===2&&i===1)continue
   const v=(i/3-.5)*1.834
   catenary(b,point(p,v,-.16),point(q,v,-.16),len*(.016+.0021*i),lod?7:12,lod?.018:.014,0x16192d)
 }
 for(const a of [-1,1]){
   const v=.435*a,y=-1.463+.068*a
   catenary(b,point(p,v,y),point(q,v,y),len*(a>0?.027:.022),lod?6:13,.02,0x131d25)
 }
}
function arrowPlate(){
 return drawOnce('rural/chevron',256,320,(g,w,h)=>{
   g.fillStyle='#212630';g.fillRect(0,0,w,h)
   g.fillStyle='#ffce49';g.beginPath()
   for(const [x,y] of [[.094,.039],[.532,.039],[.949,.5],[.532,.961],[.094,.961],[.522,.5]])g.lineTo(w*x,h*y)
   g.closePath();g.fill()
 },{unlit:false})
}
export function barrier(b,points,lod=0,side=1,seed=37){
 const r=side
 const color=seed%3===1?0xb8c6c9:0xced1c9
 for(let j=0;j<points.length;j++){
   const p=points[j],q=points[j+1],f=b.at(p.x,p.y,p.z,p.yaw)
   const end=!j||!q
   f.rod(0,.334,.166*side,.073,.842,0x818b93,'metal')
   f.rod(0,.755,.166*side,.075,.014,0x667071,'rubber')
   if(!lod){
    f.box(0,.612,.092*side,.138,.178,.169,pole,'metal')
    for(const s of [-1,1])f.rod(.058*s,.588,-side*.058,.018,.037,0x494e55,'metal',1.571)
    if(j%3===0||end){
      f.rod(0,.832,.173*side,.018,.262,pole,'metal')
      f.rod(0,.945,.173*side,.074,.053,metal,'coat',0,PI*.5)
      for(const s of [-1,1])f.rod(s*.029,.945,.173*side,.057,.014,0xffb859,'lit',0,PI*.5,true)
    }
   }
   if((j+seed)%7===0&&!end&&points.length>5){
     const a=f.at(0,0,.209*r,PI*.5)
     a.rod(0,1.174,0,.033,.961,pole,'metal')
     a.box(0,1.688,0,.482,.611,.064,metal,'coat')
     for(const s of [-1,1]){
      const t=a.at(0,1.688,.036*s,s<0?PI:0)
      t.plane(0,0,0,.464,.594,0xffffff,arrowPlate(),0,s<0?PI:0)
     }
   }
   if(end){
    const u=q?-1:1
    f.box(.048*u,.592,.016*r,.093,.301,.137,0xf49c2f,'paint')
    f.box(.124*u,.592,.082*r,.161,.283,.038,0xf9b34a,'paint',-.73*u*r)
   }
   if(!q)continue
   const l=Math.hypot(q.x-p.x,q.z-p.z),lift=q.y-p.y
   const a=b.at((q.x+p.x)*.5,(p.y+q.y)*.5,(p.z+q.z)*.5,Math.atan2(p.z-q.z,q.x-p.x))
   a.box(0,.591,.003*r,l+.057,.269,.032,color,'metal',0,Math.atan2(lift,l))
   if(lod<2)for(const k of [1,-1]){
     const v=lift/l
     const beam=a.at(0,.591+.079*k,-.024*r)
     beam.xf.elements[1]=v
     beam.box(0,.016,0,l+.032,.082,.017,color,'metal',0,0,k*r*.784)
     beam.box(0,-.019,0,l+.034,.068,.017,0x959f9f,'metal',0,0,-k*r*.712)
     if(!lod)beam.box(0,.011,-.012*r,l+.023,.018,.038,0xe9e8dc,'metal')
   }
   a.solid(0,.026*side,l+.076,.167,1.014,-.067,'fence')
 }
}
function word(panel){
 return drawOnce('rural/board/'+panel,1024,294,(g,w,h)=>{
   g.fillStyle='#173c44';g.fillRect(0,0,w,h)
   g.fillStyle='#43735f';g.fillRect(7,7,w-14,h-14)
   g.fillStyle='#154854';g.fillRect(21,21,w-42,h-42)
   g.fillStyle='#ffb64c';g.fillRect(26,23,182,h-46)
   const [code,label,en]=panel.split('/')
   decalText(g,code,118,h*.507,86,'#1b3442',158,800,'Arial')
   decalText(g,label,516,h*.401,114,'#fdedca',539,840)
   decalText(g,en,511,h*.758,48,'#b8d8bf',571,700,'Arial')
   g.beginPath();g.moveTo(843,80);g.lineTo(873,80);g.lineTo(939,148);g.lineTo(873,217);g.lineTo(842,217);g.lineTo(894,148);g.closePath()
   g.fill()
 },{unlit:false})
}
export function forkSign(b,{signs=['07/浅坂瓦院/ASAZAKA','12/云海天文台/SKY OBSERVATORY'],turn=1}={}){
 b.rod(0,.157,0,.191,.311,0x9c9182,'concrete')
 b.rod(0,1.732,0,.082,3.446,0x656b70,'metal')
 for(const [i,s] of signs.entries()){
   const p=b.at(0,2.271+.697*i,0,i*turn*.042)
   for(const x of [-1,1]){
     p.rod(0,.176*x,0,.091,.114,metal,'metal')
     p.box(0,.177*x,.104,.751,.073,.093,pole,'metal')
   }
   p.box(0,0,.184,2.228,.645,.087,0xedddc5,'paint')
   p.plane(0,0,.23,2.19,.627,0xffffff,word(s))
 }
 b.solid(0,0,.317,.317,3.122,0,'sign')
}
export function sluice(b,{seed=11,lod=0,length=21,valve=true}={}){
 const rng=seeded(seed),stone=finish('fairface')
 const n=Math.ceil(length/2.171),w=length/n
 for(const j of [-1,1]){
   if(lod)b.box(0,.087,j*.353,length,.301,.096,0xadada5,'stone')
   else for(let k=0;k<n;k++){
    const x=(k+.5)*w-length*.5
    b.box(x,.022,j*.362,w-.005,.364,.124,rng.pick([0xbbc1b9,0xd3c7b1,0xa5a9a6]),stone)
    b.box(x,.213,j*.362,w-.006,.045,.153,0xe3d3be,stone)
    if(rng()<.342)b.box(x,.131,j*.361,w*.675,.021,.132,0xb1af95,'stone')
   }
 }
 b.box(0,.012,0,length,.142,.619,0x64786a,'concrete')
 b.box(0,.092,0,length,.029,.631,0x406960,'glass')
 if(!lod)for(let j=0;j<n*3;j++)b.box(length*(rng()-.5),.111,(rng()-.5)*.596,.134+.369*rng(),.005,.017,0x8ab5a5,'coat',rng()*.114)
 if(valve){
  const a=b.at(-length*.351,0,0)
  for(const x of [-.199,.199]){
    a.box(x,.326,0,.07,.68,.979,pole,'metal')
    a.box(x,.334,0,.054,.652,.998,metal,'metal')
  }
  a.box(0,.365,0,.338,.471,.104,0x488580,'coat')
  for(const j of [-1,1])a.rod(0,.396,.378*j,.067,.892,pole,'metal')
  a.box(0,.837,0,.246,.092,.929,0x397476,'metal')
  a.rod(0,.712,0,.03,.722,metal,'metal')
  a.put('ring',0,1.079,0,.426,.426,.426,red,'coat',PI*.5)
  for(let j=0;j<3;j++)a.line([0,1.079,0],[.195*Math.cos(j*TAU/3),1.079,.195*Math.sin(j*TAU/3)],.013,red)
  a.solid(0,0,.461,.981,1.113,0,'fence')
 }
 b.solid(0,0,length,.783,.257,-.013,'fence')
}
export function windbreak(b,{length=6.613,seed=29,lod=0}={}){
 const n=Math.ceil(length/1.849),r=seeded(seed)
 for(let k=0;k<=n;k++){
  const x=(k/n-.5)*length,h=.74+r()*.203
  b.box(x,h*.444,0,.093,h,.104,dark,'wood',0,0,.035*(r()-.5))
  b.box(x,h-.063,0,.101,.032,.109,old,'metal')
 }
 for(const k of [1,-1])b.box(0,.465+.129*k,.065,length+.194,.082,.049,k===1?0x896443:0xae855a,'wood')
 if(lod<2)plantBed(b.at(0,0,-.204),{length:length-.021,kind:seed%3===0?'flower':'wild',size:.576,lod,seed})
 b.solid(0,0,length+.077,.226,.854,0,'fence')
}
