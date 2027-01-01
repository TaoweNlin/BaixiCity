import {frontageSteps,wallContacts,retailContacts} from '../../../assets/street/frontage.js'
import {accent} from './crest.js'
import {rooftop,rooftopPhysics,deck} from './rooftop.js'
import {Build,PI} from '../../library/kit.js'
import {Skin,ring} from '../../estuary/shell.js'
import {blockWall,faceMeta,grid} from '../blocks/skin.js'
import {condenser} from '../../library/architecture.js'
import {finish} from '../../pipeline/finish.js'
import {market} from '../../library/market/index.js'
import {lightbox} from './fixtures.js'
import {flowers} from './wares.js'
import {label} from './print.js'
import {glowTube} from '../../library/letters.js'
const cream=0xfff1d7,dark=0x223341,black=0x182334,bronze=0xaf884d,walnut=0x784b31,silver=0xa8afae
const storeys={library:6,loft:1,stage:4,pop:4,balcony:2,sill:0}
function railing(q,w,y,color,lod){
 const t=q.at(0,y,0)
 t.box(0,0,.482,w,.181,1.077,color,'paint')
 t.box(0,.966,.917,w+.052,.078,.089,bronze,'metal')
 t.box(0,.319,.913,w,.116,.078,color,'metal')
 if(lod){t.box(0,.48,.919,w,.784,.038,color,'grate');return}
 for(let i=0,n=Math.ceil(w/.179);i<=n;i++)t.box(w*(i/n-.5),.501,.913,.028,.909,.031,dark,'metal')
 for(let s of [-1,1]){
    t.box(s*.496*w,.49,.456,.044,.914,.905,color,'metal')
    t.box(s*.496*w,.972,.456,.064,.069,.946,bronze,'metal')
 }
}
function penthouse(q,p,e,lod){
 const {height:H,levels:n,base,pitch,brand}=p
 const {wall,structure,trim,accent}=brand
 const w=e.L
 const id=storeys[trim],library=trim==='library'
 if(n<1)return
 const {n:count,ww,hh}=grid(id,w),u=w/count
 const total=pitch*n
 q.box(0,base+total*.5,-.133,w+.046,total,.277,faceMeta(id,n,p.seed),blockWall())
 const feature=e.shop&&e.L>3.1
 if(lod===2||w<1.13)return
 const brick=trim==='loft',gala=trim==='stage'
 for(let j=0;j<=count;j++){
    const x=(j-count/2)*u,side=!j||j===count
    const a=brick?.324:library?.306:.211
    if(side||feature){
       q.box(x,base+total*.5,.04,a,total+.02,.279,brick?structure:wall,brick?'paint':'stucco')
       if(!lod&&(brick||library||gala)){
          q.box(x,base+total*.51,.198,a*.57,total-.141,.151,structure,brick?'metal':'wood')
          q.box(x,base+total*.5,.28,.034,total-.364,.026,brand.accent,'brass')
       }
    }
 }
 for(let j=0;j<n;j++){
   const y=base+pitch*j
   const color=brick?structure:brand.base
   q.box(0,y+.047,.043,w+.053,.171,.283,structure,'paint')
   q.box(0,y+.109,.198,w+.081,.054,.107,accent,'metal')
   if(!feature&&j>1)continue
   const W=u*ww,h=pitch*hh,m=y+pitch*.5
   for(let i=0;i<count;i++){
      const x=(i+.5-count*.5)*u
      if(!lod){
         const a=q.at(x,m,.013)
         for(const s of [-1,1]){
            a.box(s*W*.501,0,.029,.089,h+.124,.135,color,'paint')
            a.box(0,s*h*.5,.047,W+.116,.087,.121,color,'paint')
         }
         a.box(0,-h*.5,.127,W+.193,.139,.406,cream,'stone')
         a.box(0,h*.5,.151,W+.202,.156,.392,brick?structure:wall,'stone')
         a.box(0,.273*h,.062,W,.038,.093,color,'metal')
         if(library||brick)a.box(0,.014,.093,.031,h,.066,structure,'metal')
         if(library&&j===0){
            for(let s of [-1,1])for(let v=0;v<3;v++)a.box(s*(W*.5+.119+.072*v),0,.162,.043,h-.029,.168,walnut,'wood',s*.219)
         }
      }
      if(trim==='balcony'&&(i+j+e.i)%3!==0||library&&j===n-1&&i%3!==1){
         railing(q.at(x,0,0),u*.928,y+.228,structure,lod)
         if(!lod&&(i+j)%2===0){
            q.box(x,y+.616,.793,W*.88,.316,.351,0x875335,'wood')
            for(let l=-1;l<=1;l++)flowers(q.at(x+l*W*.284,y+.739,.729),i+e.i+l,1,.872)
         }
      }else if(feature&&trim==='pop'&&j===0&&i%2===0){
         const a=q.at(x,m,.238)
         a.box(0,0,0,W*.731,h+.23,.117,brand.base,'metal')
         label(a,p,'poster',0,0,.063,W*.713,h+.196)
      }
   }
 }
 if(!lod){
    const side=e.key%2===0?1:-1
    if(!feature||w>11){
       const x=side*(w*.5-.119)
       q.rod(x,(H+4)*.5,.42,.054,H-4,structure,'metal')
       for(let j=4.982;j<H;j+=2.06)q.rod(x,j,.42,.071,.053,bronze,'metal')
    }
    if(!feature&&w>4.567&&n>1){
       condenser(q,-w*.213,base+.668,.232,.887)
       if(n>2)condenser(q,-w*.213,base+.686+pitch,.222,.957)
       q.box(-w*.213,base+.298,.297,1.235,.077,.759,silver,'metal')
    }
 }
 if(gala&&feature){
    const h=Math.min(total-.481,6.214)
    const width=Math.min(w-.45,h*.631)
    lightbox(q,p,0,base+total*.5,.483,width,h,lod)
    for(let i=0;i<9;i++)for(let s of [-1,1])q.rod((width*.5+.128)*s,base+total*.5+h*(i/9-.45),.581,.049,.068,0xffbf6e,'lit',PI/2)
 }
 if(!e.shop&&n>1&&w>10.8&&!lod&&brick){
    for(let j=0;j<Math.min(n-1,3);j++)market(q.at(w*.22,base+.261+j*3.24,.251),{kind:'escape',lod,seed:p.seed})
    market(q.at(w*.22,base+.261+Math.min(n-1,3)*3.24,.251),{kind:'deck',lod,seed:p.seed})
 }
}
function parapet(b,p,lod){
 const {brand:a,cap,ring:loop,height:H}=p
 const lip=H-cap
 ring(b,loop,lip-.21,.265,.668,a.wall,'stone')
 ring(b,loop,lip+.016,cap-.064,.317,a.structure,'paint')
 ring(b,loop,H-.114,.112,.414,a.base,'metal')
 if(lod===2)return
 ring(b,loop,lip-.056,.068,.716,a.accent,'metal')
 ring(b,loop,H-.097,.048,.468,bronze,'brass')
 for(const e of p.edges){
    if(e.L<3.16)continue
    const q=e.local(b)
    const m=Math.ceil(e.L/1.45)
    if(!lod)for(let i=0;i<=m;i++){
       const x=(i/m-.5)*e.L
       q.box(x,lip+cap*.455,.134,.072,cap-.09,.178,bronze,'metal')
       if(a.trim==='library')q.box(x,lip-.364,.186,.192,.281,.476,walnut,'wood')
    }
 }
}
function service(q,p,e,lod){
 const w=e.L,{structure:trim,base,wall}=p.brand
 const H=p.base
 q.box(0,H*.5,-.096,w+.066,H,.281,wall,finish('facade'))
 if(w<.7||lod===2)return
 q.box(0,.373,.026,w+.032,.688,.184,trim,'stone')
 q.box(0,.702,.109,w+.032,.042,.154,silver,'metal')
 if(w<3.26)return
 const count=Math.max(1,Math.round(w/3.612))
 for(let j=0;j<count;j++){
   const l=w/count,x=(j+.5-count*.5)*l
   if(j===0&&!e.primary&&w>4.287){
      q.box(x,1.321,.083,1.61,2.633,.224,trim,'metal')
      q.box(x,1.284,.207,1.458,2.54,.065,base,'paint')
      q.box(x,.495,.259,1.32,.542,.073,steelGrey,'grate')
      q.box(x+.494,1.128,.286,.038,.396,.072,cream,'metal')
      label(q,p,'foot',x,1.68,.251,.469,.214)
      q.box(x,2.719,.219,1.866,.088,.427,trim,'metal')
      q.box(x,2.657,.299,.594,.031,.052,0xffcf86,'lit')
   }else{
      const s=Math.min(1.89,l*.678)
      q.box(x,1.974,.094,s+.212,1.719,.219,base,'metal')
      q.box(x,1.974,.211,s,1.56,.081,0x31465c,'glass')
      if(!lod){
         for(let k=-1;k<=1;k++)q.box(x+s*k*.322,1.964,.276,.045,1.561,.041,trim,'metal')
         q.box(x,2.387,.292,s,.041,.051,trim,'metal')
      }
      q.box(x,1.091,.199,s+.382,.12,.379,trim,'stone')
   }
   if(!lod&&j%3===1)condenser(q,x+.418,3.584,.299,.806)
 }
}
const steelGrey=0x4a515a
export function buildShop(b,p,lod){
 for(const _ of shopSteps(b,p,lod)){}
}
export function* shopSteps(b,p,lod){
 if(p.h.y)b=b.at(0,p.h.y,0)
 const {ring:loop,brand:a,base,height:h,cap}=p
 const solid=new Skin()
 solid.mass(loop,base-.35,.354)
 solid.mass(loop,h-cap-.076,.093)
 solid.put(b,0xe2d4ba,'stone')
 ring(b,loop,base-.413,.284,.499,a.wall,'stucco')
 for(let e of p.edges){
   const q=e.local(b)
   if(e.shop)yield* frontageSteps(q,p,e,lod)
   else service(q,p,e,lod)
   yield
   penthouse(q,p,e,lod)
   yield
 }
 parapet(b,p,lod)
 yield
 rooftop(b,p,lod)
 yield
 accent(b,p,lod)
 yield
}
// The physics shell is always taken from the survey, never an LOD variant.
// A door and all its display cases share the very same opening interval.
export function walls(t,p,contact){
 const h={...p.h,h:deck(p)}
 rooftopPhysics(t,p)
 if(!p.brand.walkIn)contact(t,h)
 else{
    contact(t,{...h,lo:h.y+p.base-.35,h:h.h})
    const b=new Build()
    for(const e of p.edges)wallContacts(e.local(b,h.y),p,e)
    t.contacts.push(...b.boxes)
 }
 const b=new Build()
 for(const e of p.edges)if(e.shop)retailContacts(e.local(b,h.y),p,e)
 t.contacts.push(...b.boxes)
 t.anchors.push(...b.points)
}
