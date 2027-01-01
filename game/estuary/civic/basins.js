// Public waterworks. Every coping follows the surveyed outline; none of
// the pools is rescaled to fit an arbitrary rectangle. The inland tanks
// use the same optical paths and gravity units as the waterfront show.
import {Build,seeded,TAU,PI} from '../../library/kit.js'
import {drawing,ground,dimension} from '../plan.js'
import {Walk,Mill,pearl,satin,stone,tube,lit,leaf,white,navy,aqua,bronze} from '../heart/form.js'
import {Water,fill,surface} from '../heart/hydraulics.js'
import {ellipse} from './stencil.js'
import {rainHarp,spray,reedIslands,swim} from './waterworks.js'
const except=new Set(['P124','P135','P170','S063','S065','S015'])
const rustic=new Set(['P160','P191','P196','P197','P204','P205','P216','P221','S010','S134','S137'])
export const hasPool=h=>(h.k==='pool'||h.k==='fountain')&&!except.has(h.id)
const {abs,sin,cos,max,min,ceil}=Math
function bowl(b,w,depth,top){
 const {x0,x1}=dimension(w.loop)
 const n=Math.min(32,Math.max(5,ceil((x1-x0)/1.21)))
 const step=(x1-x0)/n
 for(let k=0;k<n;k++){
    const x=x0+(k+.5)*step
    let lo=Infinity,hi=-Infinity
    for(const f of w.frames){
       if((f.x>x)===(f.next.x>x))continue
       const z=f.z+(x-f.x)*f.v/f.u
       lo=min(lo,z);hi=max(hi,z)
    }
    if(hi>lo)b.solid(x,(lo+hi)*.5,step+.027,hi-lo,depth+top,-depth,'pool.wall')
 }
 for(const f of w.frames){
   w.base(b,f.s+f.w*.5,-.121).solid(0,0,f.w+.036,.251,depth+top,-depth,'pool.rim')
 }
}
function cityEdge(m,w,width,depth){
 const s=m.page(stone),alloy=m.page(satin)
 const a=-width
 w.profile(s,[[-.09,-depth],[-.09,.097,0x395679],[-.035,.132,0x536b75],[-.035,.276,0x267386],
   [0,.339,white],[0,.426,white],[-.037,.459,white],[a+.052,.459,0xfbf4df],[a,.421,white],[a,.102,0x197491]])
 if(m.lod<2){
    w.band(alloy,-.072,.462,-.115,.462,bronze)
    w.band(alloy,a+.108,.462,a+.074,.462,navy)
    w.panel(alloy,-.027,.156,.046,0xe4ba71)
    w.panel(m.page(tube),a-.007,.365,-.037,aqua)
    if(!m.lod){
       const count=ceil(w.L/1.783)
       for(let i=0;i<count;i++){
          const s=w.L*i/count
          w.band(alloy,-.039,.463,a+.046,.463,0x738497,s,s+.011)
          if(i%5===2){
             const q=w.base(m.b,s+.179,a*.51,.463)
             for(let j=-2;j<=2;j++)q.box(j*.065,.004,0,.021,.009,width*.414,0xa28152,'brass',.312)
          }
       }
    }
 }
 const n=max(3,Math.round(w.L/12.1))
 for(let i=0;i<n;i++){
    const q=w.base(m.b,(i+.5)*w.L/n,a-.182,.21)
    if(m.lod<2){
       q.rod(0,.031,0,.126,.074,navy,'metal',0,0,true)
       q.rod(0,.075,0,.105,.021,i%3===0?0xfde3ac:0x65f7ff,'lit')
    }
    if(i%2===0)q.anchor('light',0,.36,0,0,{fixture:'neon',reach:3.89,power:2.091,color:0x4ee7fb})
 }
}
function hillside(m,w,width,depth,h,y){
 const a=-width
 // A continuous retaining wall rises to the same spill level, even if
 // the planted walk falls a few metres along the outside of the pond.
 const rock=m.page(stone)
 w.profile(rock,[[-.048,-depth],[0,.173,0x836f61],[-.024,.39,0xbfb7a1],
  [-.102,.431,0xd4cbbc],[a,.431,0xddd1af],[a,.059,0x4c747d]])
 if(m.lod===2)return
 const random=seeded(8501+Number(h.id.slice(1)))
 const n=ceil(w.L/1.89)
 for(let i=0;i<=n-1;i++){
    const s=i*w.L/n,[x,_,z]=w.pos(s)
    const base=ground(x+h.x,z+h.z)-y
    const p=w.base(m.b,s,-.219)
    const H=.469-base
    if(H>1.02){
      const levels=ceil(H/.543)
      for(let k=0;k<levels;k++){
         const row=H/levels
         const C=[0x707973,0x908880,0x869486,0xa3967e][(i+k*3)%4]
         const dy=.318-k*row
         p.box(k%2===1?.281:0,dy,.031,w.L/n+.058,row-.031,.576,C,'stone',random()*.052,.011*random())
         if(k>0&&random()<.62){
           p.put('frond',.147,dy+.187,.316,.9+random()*.842,.32+random()*.284,.64,0x588048,'green',-.361,random()*.385)
           if(!m.lod)p.put('frond',.223,dy-.066,.553,.321,.603,.292,0x6ba74b,'green',.107,0,.052)
         }
      }
    }
    if(random()>.74&&width>.361){
       p.put('frond',.076,.386,-.097,.819,.402+random()*.377,.681,0x838e7d,'stone',0,random()*.881)
       if(!m.lod)for(let k=0;k<6;k++){
         p.put('frond',.287+.185*cos(k),.517,.034+sin(k)*.169,.131,.352+random()*.31,.154,k%2?0x799d36:0xabc561,'green',sin(k)*.56,1.2*k,.511)
       }
    }
 }
}
function build(b,h,lod){
 const {x,z,id}=h,outline=h.outline.map(([X,Z])=>[X-x,Z-z])
 const walk=new Walk(outline)
 const bounds=dimension(outline)
 const mountain=rustic.has(id),small=Math.min(bounds.w,bounds.d)
 const width=min(small*.097,mountain?.461:id==='P050'?.823:.588)
 const edge=h.outline.map(([X,Z])=>ground(X,Z))
 const y=max(h.y,...edge),depth=y-min(...edge,h.y)+.33
 const local=b.at(x,y,z),m=new Mill(local,h,lod)
 if(mountain)hillside(m,walk,width,depth,h,y)
 else cityEdge(m,walk,width,depth)
 const inside=walk.offset(-width+.007)
 fill(m,inside,.067,'bed')
 fill(m,inside,surface)
 if(lod===2)bowl(local,walk,depth,.465)
 if(id==='P050')rainHarp(m)
 else if(id==='P032')swim(m)
 else if(id==='P100'||h.k==='fountain'||id==='P025'||id==='P173')spray(m,bounds)
 else if(mountain||id==='P130'||id==='P132'||id==='P148'||id==='S008')reedIslands(m,walk,bounds)
 else{
   const water=new Water(m,31)
   const n=4
   for(let i=0;i<n;i++){
     const x=(i-1.5)*bounds.w*.184
     const src=[x,surface+.055,-.423],dst=[x,surface,.462]
     water.nozzle(src);water.stream(src,dst,.306+.422*sin(i*PI/3),.042)
   }
 }
 m.put()
}
export function pools(t){
 for(const h of [...drawing.spaces,...drawing.icons]){
    if(!hasPool(h))continue
    const {w,d}=dimension(h.outline),r=Math.hypot(w,d)*.5
    const make=lod=>{
      const b=new Build()
      build(b,h,lod)
      return b.finish({name:'水岸 · '+h.name})
    }
    t.store(t.cells.add({id:'wateryard.'+h.id,x:h.x,y:h.y+1.714,z:h.z,radius:r+5,base:2,make,
      skyline:r>11,reach:r>7.45?512:364,high:r>11?71:51,mid:164}))
 }
}
