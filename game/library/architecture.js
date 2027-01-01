// Stackable fronts. The storefront occupies -9..0 on Z and 0..4.5 on Y.
// The upper stories take the same elevation datum as the store.
import * as T from 'three'
import {rooftop} from '../metro/roofs.js'
import {PI,TAU,seeded,drawOnce,decalText,foot} from './kit.js'
import {NativeSurface} from './native-surface.js'
import {sign,ledPanel,brands,streetAd} from './signals.js'
export {districtLight} from '../pipeline/sky-state.js'
let glazing=null
// Facades use per-bay UVs. Recessed rooms, curtains and ceiling strips have
// view-dependent depth without creating a window mesh on every distant tower.
export function windowGlass(){
 return glazing??=new NativeSurface({name:'glass.curtain'})
}
const dark=0x243445,base=0x647687,rail=0x899ba1
export function condenser(b,x,y,z,s=1){
 const p=b.at(x,y,z)
 p.box(0,0,0,1.14*s,.68*s,.46*s,0x99a9a8,'paint')
 p.box(-.11*s,0,.243*s,.71*s,.599*s,.022,0x2d3b45,'grate')
 p.box(.353*s,0,.234*s,.01,.64*s,.01,0x47595d)
 p.box(.435*s,.21*s,.24*s,.095,.043,.014,0x4f8c9e)
 p.rod(-.114*s,0,.268*s,.246*s,.042,0x15212e,'rubber',PI/2,0,true)
 for(let i=0;i<6;i++)p.box(-.114*s,0,.296*s,.02*s,.493*s,.015,rail,'coat',0,i*PI/6)
 for(const j of [-1,1])p.box(.39*s*j,-.365*s,0,.048,.064,.55*s,dark,'metal')
}
function balcony(p,w,y){
 p.box(0,y,.484,w,.142,1.04,0x93a0a8,'concrete')
 p.box(0,y+.35,.976,w,.7,.064,dark,'glass')
 for(let i=0;i<8;i++)p.box((i/7-.5)*(w-.08),y+.54,1,.032,1.04,.064,base,'metal')
 p.box(0,y+1.04,1,w+.074,.069,.09,rail,'metal')
 for(const s of [-1,1]){
  p.box(s*(w/2-.03),y+.42,.5,.058,.78,1,0x55657a,'paint')
  p.box(s*(w/2-.03),y+1.04,.5,.072,.07,1,rail,'metal')
 }
}
export const skins=[
 ['海蓝玻璃',0x9eb0be,0x26415d,0x53eaff],
 ['琥珀砖墙',0xa66f55,0x34394f,0xffb550],
 ['极夜金属',0x455970,0x16263b,0xf35a75],
 ['月白陶瓷',0xc1bec0,0x415269,0x84f0e9],
 ['水泥公寓',0x80867d,0x37474e,0xfa982a]
]
export function upper(b,{seed=7,style=0,floors=4,w=12,d=9,y=4.5,billboard=null,flag=null,detail=2,signage=true}={}){
 const a=b.at(0,y,0),r=seeded(seed),h=3.16*floors
 const [,fac,frame,glow]=skins[style%skins.length],mat=['paint','ceramic','ribs','tile','concrete'][style%5],urban=style%5===2||!style
 a.box(0,h*.5,-d*.5,w-.04,h,d-.02,frame,windowGlass())
 a.solid(0,-d/2,w-.04,d-.02,h,0,'upper')
 for(const m of [-1,1]){
  // Narrow band around reveals and a second skin at both corners.
  const x=m*(w/2-.24)
  a.box(x,h/2,.03,.45,h+.08,.51,fac,mat)
  a.box(x,h/2,-d+.23,.45,h,.47,fac,mat)
  if(urban)a.box(x-m*.08,h/2,.31,.042,h-.12,.075,glow,'neon')
  a.box(x,h+.5,-d/2,.256,1.06,d-.1,fac,'concrete')
 }
 a.box(0,.22,-d/2+.03,w+.22,.44,d+.86,frame,'ribs')
 a.box(0,.43,.44,w-.02,.063,.134,fac,'coat')
 a.box(0,.042,.573,w-.075,.037,.29,glow,'neon')
 a.box(0,h,-d/2,w+.26,.34,d+.5,fac,mat)
 a.box(0,h+.4,.067,w-.32,.82,.25,fac,mat)
 a.box(0,h+.4,-d+.08,w,.82,.24,frame,'coat')
 const mass=[.1,.34,.12,.21,.39][style%5]
 for(let f=1;f<floors;f++){
  const y=f*3.16
  a.box(0,y,-d/2+.08,w+.08,.22+mass,d+.42,fac,mat)
  a.box(0,y+.19+mass*.5,.225,w-.5,.065,.275,frame,'coat')
  if(style===2&&f%3===2)a.box(0,y-.057,.32,w-.23,.064,.08,glow,'neon')
  if(style===4&&f%2===1&&billboard===null)balcony(a,w-1.37,y+.28)
 }
 const posts=[4,6,3,5,4][style%5]
 for(let k=1;k<posts;k++){
  const x=(k/posts-.5)*(w-.7)
  a.box(x,h*.5,.03,.133+mass*.53,h,.22,fac,mat)
  if(urban)a.box(x+.072,h*.5,.16,.036,h-.1,.036,frame,'metal')
 }
 if(detail){
  // External plumbing and maintenance equipment shares structural anchors.
  const col=(seed%2?1:-1)*(w*.5-.78)
  for(let i=0;i<2;i++){
   const x=col+.136*i
   a.rod(x,h*.5,.36,.05-i*.017,h+.13,i?dark:rail,'metal')
   for(let j=0;j<floors;j++)a.rod(x,.84+j*3.16,.36,.074-i*.018,.082,dark,'coat')
  }
  if(style!==0&&billboard===null){
   for(let f=0;f<Math.min(4,floors);f++){
    const x=col*.793,y=f*3.16+.96
    condenser(a,x,y,.435,.83)
    if(detail>1){
     a.rod(x+.524,y+.19,.43,.021,.37,dark)
     a.line([x+.524,y+.38,.43],[col,y+.6,.33],.022,rail,'metal')
    }
   }
  }
  const side=a.at(seed%2?w/2:-w/2,0,-d*.5,seed%2?PI/2:-PI/2)
  for(let j=-1;j<=1;j++)side.box(j*d*.29,h*.5,.025,.212,h,.29,fac,mat)
  side.box(0,h-.6,.06,d-.16,.59,.23,frame,'ribs')
  if(detail>1&&signage){
   sign(side,0,1.19,.286,d*.7,1.42,r.pick(['sushi','iris','arcade','spa','frame','habit','club']))
   for(const j of [-1,1])side.box(j*(d*.5-.45),h*.5,.226,.062,h,.057,glow,'neon')
  }
 }
 a.box(w*.09,h+1.16,-d*.58,w*.51,2.26,d*.42,fac,'ribs')
 a.box(w*.09,h+2.32,-d*.58,w*.54,.144,d*.45,frame,'coat')
 a.rod(w*.2,h+4.1,-d*.58,.046,3.66,frame,'metal')
 a.rod(w*.2,h+5.95,-d*.58,.09,.143,0xff5040,'neon')
 if(detail>1){
  for(let j=0;j<4;j++)a.box(w*.2,h+3.8+j*.46,-d*.58,1.45-j*.2,.034,.034,rail,'metal')
  a.rod(-w*.36,h+1.23,-d*.24,.68,2.36,base,'metal',0,0,true)
  for(const j of [.21,1.72,2.38])a.rod(-w*.36,h+j,-d*.24,.712,.098,frame,'coat')
 }
 if(billboard!==null){
  const bh=Math.min(h-.88,(w-1.15)*1.5),bw=bh/1.5
  ledPanel(a,0,h*.5+.16,.68,bw,bh,billboard)
  for(const j of [-1,1]){
   a.box(j*(bw*.5+.21),h*.5,.46,.14,h-.52,.23,rail,'metal')
   for(let k=.85;k<h;k+=1.15)a.box(j*(bw*.5+.21),k,.265,.13,.1,.55,frame,'coat')
  }
 }else if(detail&&signage){
  sign(a,-.23,1.32,.78,Math.min(7.46,w*.64),1.42,r.pick(['brass','habit','sushi','club','wave','arcade','sun','spa','denim','milk']))
 }
 if(flag){
  const wFlag=1.47+r()*.51
  sign(a,-w*.5+.66,2.8+r()*2.1,.94+wFlag*.5,wFlag,5+r()*1.82,flag,{blade:true,yaw:-PI/2})
 }
 return h+y
}
// Keep the final setback dimensions. Plant, walkways and solid roof decks
// share the same local datum even on the compact waterfront towers.
function serviceRoof(b,w,d,h,seed,antenna,frame){
 const deck=0x475867,parapet=0x76878b
 b.box(0,h+.049,0,w-.07,.118,d-.06,deck,'solid')
 for(const s of [-1,1]){
   b.box(0,h+.351,s*(d*.5-.078),w+.153,.611,.255,parapet,'solid')
   b.box(s*(w*.5-.064),h+.347,0,.25,.618,d-.31,parapet,'solid')
 }
 if(Math.min(w,d)<9.6){
   b.box(0,h+1.074,0,w*.45,2.093,d*.511,frame,'ribs')
   b.box(0,h+2.171,0,w*.469,.153,d*.532,deck,'solid')
   if(antenna){
     b.rod(0,h+4.83,0,.136,5.369,base,'solid')
     b.rod(0,h+7.537,0,.209,.271,0xff381c,'neon')
   }
   return
 }
 // These and the regional towers share the same compact plant package.
 const cell={member(x,y,z,W,H,D,c,s,t,id){
    if(id===2)b.rod(x,y,z,.485*Math.min(W,D),H,t,'metal')
    else b.box(x,y,z,W,H,D,t,id===3?'neon':'solid')
 }}
 const slab={w:w-.419,d:d-.443,c:1,s:0,x:0,y:h+.093,z:0}
 rooftop(cell,{seed,h:antenna?h:36.99},slab,false)
 if(seed%2===0)rooftop(cell,{seed,h},slab,true)
}
export function tower(b,{seed=1,w=20,d=18,h=68,style=0,lit=true,antenna=true}={}){
 const r=seeded(seed),[,baseTint,frame,glow]=skins[style%skins.length]
 const fac=new T.Color(baseTint).lerp(new T.Color(r.pick([0x2d3f54,0xbc8f69,0x826d5a,0xa5a7b5,0x638092,0x495567])),.41)
 const steps=1+Math.floor(r()*3)
 let y=0
 for(let j=0;j<steps;j++){
  const H=(j===steps-1?h-y:h*(j===0?.57:.22))
  b.box(0,y+.5*H,0,w,H,d,frame,windowGlass())
  const edges=style%2===1
  for(let k=-1;k<=1;k+=2){
   if(!edges||!j){
    // Wrap glazed corners around all four faces; never expose a blank end wall.
    for(const z of [-d*.5+.641,d*.5-.641])b.box(k*(w*.5-.57),y+.5*H,z,1.56,H+.22,1.604,fac,'solid')
    if(lit&&k>0)b.box(k*(w*.5+.19),y+.5*H,d*.5-.43,.14,H-.6,.26,glow,'neon')
   }
   if(lit)b.box(w*.38,y+.5*H,k*(d*.5+.21),.16,H-.14,.15,glow,'neon')
   if(style!==1){
    const n=style===2?9:style===0?5:3
    for(let i=1;i<n;i++){
     b.box(k*(w*.5+.084),y+H*.5,(i/n-.5)*d,.21,H,.173,fac,'solid')
     b.box((i/n-.5)*w,y+H*.5,k*(d*.5+.073),.25,H,.17,fac,'solid')
    }
   }
  }
  b.box(0,y+H-.32,0,w+.52,.67,d+.47,fac,'solid')
  if(lit)b.box(0,y+H-1.27,0,w+.18,.12,d+.19,glow,'neon')
  for(let f=2;f<H/3.16-1;f+=style===1?1:style===3?3:7){
   b.box(0,y+f*3.16,0,w+.382,style===1?.651:.456,d+.366,style===1?fac:frame,'solid')
   if(style===1)b.box(0,y+f*3.16+.273,0,w+.613,.134,d+.588,0xa6adb4,'solid')
  }
  if(j<steps-1){
    for(const k of [-1,1]){
       b.box(0,y+H+.242,k*(d*.5-.043),w+.143,.469,.188,frame,'solid')
       b.box(k*(w*.5-.068),y+H+.248,0,.221,.479,d-.192,frame,'solid')
    }
    w*=.76+r()*.14;d*=.79
  }
  y+=H
 }
 serviceRoof(b,w,d,h,seed,antenna,frame)
}
