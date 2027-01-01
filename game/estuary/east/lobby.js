import {blue,ink,mist,steel,light,frost,pane,sea,azure,sun,shell,PI,Pad} from './skin.js'
import {sign} from './livery.js'

// A glazed portal faces local +Z. No blocking geometry beyond a door's
// threshold; the slender fins cantilever from the building line.
export function portal(b,lod,w,label,color=sea,opts={}){
 const h=opts.h||3.05, canopy=opts.canopy??1.15
 if(lod===2){
   b.box(0,h*.5,.08,w,h,.16,ink,'coat')
   b.box(0,h+.31,.18,w+.13,.62,.36,color,'paint')
   return
 }
 b.box(0,(h+.38)/2,.1,w+.28,h+.38,.2,blue,'metal')
 b.box(0,h*.51,.23,w-.16,h-.16,.114,pane,'glass')
 b.box(0,h+.31,.24,w+.39,.58,.52,color,'paint')
 b.box(0,.052,.264,w+.25,.1,.545,mist,'stone')
 const pairs=w>6?4:2,run=(w-.22)/pairs
 for(let j=0;j<=pairs;j++){
   const x=(j-pairs*.5)*run
   b.box(x,h*.5,.31,j%2===0?.101:.054,h,.073,frost,'metal')
 }
 if(label)sign(b,label,0,h+.304,.516,Math.min(2.49,w-.18),.551)
 if(lod===0){
   for(const s of [-1,1]){
     const x=s*(w*.5+.036)
     b.box(x,h*.5,.337,.112,h,.117,steel,'metal')
     b.box(x,1.56,.417,.052,2.58,.046,light,'lit')
     b.box(x,1.18,.448,.18,.35,.117,blue,'rubber')
     b.box(x,1.26,.515,.149,.109,.022,light,'neon')
   }
   for(let j=0;j<pairs;j++){
     const x=(j-pairs*.5+.5)*run
     b.box(x,.187,.317,run-.11,.156,.077,mist,'metal')
     b.box(x,1.114,.31,run-.11,.052,.039,light,'lit')
     b.box(x,.993,.31,run-.11,.029,.04,frost,'paint')
     const px=x+(j%2?-.5:.5)*(run-.51)
     b.box(px,1.307,.369,.046,.59,.082,shell,'metal')
     for(const sy of [-1,1])b.box(px,1.307+sy*.26,.332,.069,.055,.112,steel,'metal')
   }
   b.box(0,h-.034,.319,w-.06,.1,.14,steel,'metal')
   b.box(0,h-.098,.359,w-.26,.021,.081,light,'lit')
 }
 if(canopy>0){
    const roofY=h+.79
    b.box(0,roofY,canopy*.5,w+.92,.196,canopy+.12,frost,'metal')
    b.box(0,roofY+.134,canopy*.5,w+.76,.09,canopy-.08,pane,'glass')
    b.box(0,roofY-.043,canopy+.076,w+.81,.09,.064,color,'coat')
    if(!lod)for(let j=0;j<=pairs;j++){
       const x=(j/pairs-.5)*(w+.81)
       b.line([x,roofY+.82,.06],[x,roofY+.169,canopy*.87],.031,steel,'metal')
       b.box(x,roofY+.174,canopy*.5,.065,.073,canopy,frost,'metal')
       b.box(x,roofY-.123,canopy*.6,.086,.056,canopy*.54,light,'lit')
    }
 }
}

export function roofPlant(b,lod,w,d,h=.98){
 b.box(0,.105,0,w+.23,.21,d+.25,steel,'metal')
 b.box(0,h*.5+.17,0,w,h,d,mist,'ribs')
 b.box(0,h+.19,0,w+.13,.112,d+.13,frost,'coat')
 if(lod)return
 const count=Math.max(1,Math.round(w/d))
 for(let i=0;i<count;i++){
    const x=(i+.5-count/2)*w/count,r=Math.min(w/count,d)*.38
    b.rod(x,h+.276,0,r,.076,ink,'grate')
    b.rod(x,h+.335,0,r*.21,.078,mist,'metal')
    for(let j=0;j<4;j++)b.box(x,h+.355,0,r*1.94,.029,.022,steel,'metal',j*PI*.25)
 }
 for(const s of [-1,1]){
   b.box(0,h*.51+.15,s*(d*.5+.01),w*.861,h*.69,.055,blue,'grate')
   for(let j=0;j<4;j++)b.box(0,(j*.155+.26)*h+.16,s*(d*.5+.06),w*.88,.039,.073,mist,'metal')
 }
}

export function balcony(b,lod,width=5,depth=.95){
 const d=depth,w=width
 b.box(0,.06,d*.5,w,.17,d,frost,'paint')
 if(lod>1)return
 b.box(0,.58,d-.045,w,.84,.071,0x2b93ac,'glass')
 b.box(0,1.04,d-.039,w+.071,.067,.092,mist,'metal')
 for(const s of [-1,1])b.box(s*(w*.5-.035),.575,d*.5,.077,1.02,d,steel,'paint')
 if(!lod){
   const n=Math.ceil(w/1.25)
   for(let i=0;i<=n;i++)b.box(w*(i/n-.5),.58,d+.013,.035,.96,.053,frost,'metal')
   b.box(0,.213,d+.009,w,.036,.039,light,'lit')
 }
}

// A pair of ground-level entrances connected with the overhead harbour walk.
export function marineLift(b,h,lod,loop){
 const west=h.name.includes('西翼')
 const signX=west?-1:1,depth=west?4:3.5
 const f=b.at(signX*depth,0,0,signX*PI/2)
 const q=new Pad()
 q.glazed(loop,0,h.h-.22,pane,1.84,true)
 q.slab(loop,h.h-.28,.24,frost,'metal')
 for(const [y,k,c]of [[.06,.35,mist],[4.05,.22,azure],[8.03,.37,frost],[11.97,.25,sea]]){
   if(y>h.h)continue
   q.ledge(loop,y,k,.186,c)
 }
 q.commit(b)
 for(const y of [0,8.4]){
   portal(f.at(0,y,0),lod,2.56,y?'right':'left',sea,{h:2.42,canopy:0})
   f.box(0,y+3.21,.319,3.84,.128,.845,frost,'metal')
 }
 for(const s of [-1,1]){
   f.box(s*2.18,h.h*.5,.06,.21,h.h,.246,frost,'paint')
   f.box(s*2.18,h.h*.5,.214,.084,h.h-.41,.073,light,'lit')
   if(lod<2)for(let j=0;j<2;j++)b.box(signX*1.53*(j*2-1),h.h*.5,s*5,.18,h.h,.21,frost,'metal')
 }
 if(lod<2){
    f.box(0,6.25,.16,4.1,1.49,.337,blue,'coat')
    sign(f,'frame',0,6.28,.343,4,.99)
    const rear=b.at(-signX*depth,0,0,-signX*PI/2)
    rear.box(0,6.42,.156,4.16,9.76,.33,blue,'ribs')
    sign(rear,'logo',0,9.42,.338,3.92,1.98)
    for(const s of [-1,1])rear.box(s*1.67,4.8,.386,.082,5.51,.121,sun,'lit')
 }
}
