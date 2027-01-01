import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {PI,TAU,foot} from './kit.js'
import {label,typeset} from './print.js'
import {channelLetters,glowTube} from './letters.js'
import {shopGlass} from './glass.js'
import {dressWindow} from './collections.js'
const steel=0x44525a,gold=0xe4b778,cream=0xfff0cd,ink=0x172b35,light=0xffdb88,walnut=0x8c5440
const casing=new RoundedBoxGeometry(1,1,1,2,.066)
const lens=new T.TorusGeometry(.5,.018,6,40)
const fold=(()=>{
 const shape=new T.Shape()
 shape.moveTo(-.5,0);shape.lineTo(.5,0);shape.lineTo(.5,-.274)
 shape.bezierCurveTo(.413,-1.166,-.413,-1.166,-.5,-.274)
 shape.closePath()
 return new T.ExtrudeGeometry(shape,{depth:.034,bevelThickness:.005,bevelSize:.007,bevelSegments:1})
})()
const fabric=(()=>{
 const v=[],u=[],idx=[]
 const n=12
 for(let j=0;j<=n;j++)for(let i=0;i<=4;i++){
    const t=j/n,f=i*.25
    v.push(f-.5,-t-.11*Math.sin(Math.PI*t)-.021*Math.cos(f*TAU),t)
    u.push(f,t)
    const k=j*5+i
    if(i&&j)idx.push(k-6,k-1,k,k-6,k,k-5,k,k-1,k-6,k-5,k,k-6)
 }
 // Separate back-face normals from the sunlit outer face.
 const a=new T.BufferGeometry()
 a.setAttribute('position',new T.Float32BufferAttribute(v,3));a.setAttribute('uv',new T.Float32BufferAttribute(u,2))
 a.setIndex(idx);const g=a.toNonIndexed();g.computeVertexNormals();return g
})()
export function lightbox(q,p,x,y,z,w,h,lod=0,cut='poster'){
 const f=q.at(x,y,z)
 f.box(0,0,0,w+.085,h+.076,.169,ink,'metal')
 label(f,p,cut,0,0,.089,w,h)
 if(lod)return
 for(let s of [-1,1]){
   f.box(s*(w/2+.017),0,.081,.026,h+.061,.043,gold,'brass')
   f.box(0,s*(h/2+.018),.081,w+.062,.024,.053,gold,'brass')
 }
 f.box(0,h/2+.061,.073,w+.118,.096,.255,ink,'paint')
 f.box(0,h/2+.008,.146,w*.87,.014,.086,light,'lit')
}
export function billboard(q,p,w=.794,lod=0){
 q.box(0,.752,-.028,w+.054,1.134,.071,p.brand.structure,'wood',0,0,-.117)
 label(q,p,'card',0,.754,.018,w-.035,1.081,0,-.117)
 for(let s of [-1,1]){
    q.box(s*w*.51,.683,0,.051,1.37,.067,walnut,'wood',0,0,-.117)
    q.box(s*w*.51,.644,-.322,.051,1.323,.058,walnut,'wood',0,0,.32)
    q.box(0,.745+.556*s,-s*.067,w+.131,.058,.105,gold,'metal')
    if(!lod){
      q.rod(s*w*.515,1.193,-.103,.046,.088,gold,'metal',0,PI/2)
      q.box(s*w*.519,.436,-.182,.023,.028,.425,gold,'brass')
    }
 }
 q.solid(0,-.228,w+.11,.671,1.34,0,'shop.board')
 if(!lod)foot(q,0,-.211,w*1.571,1.021)
}
function awning(b,p,w,y,lod,deep){
 const {base,structure,accent,awning,trade}=p.brand
 const curtain=awning==='stripe'||awning==='sail'
 const d=deep?(curtain?1.81:1.389):.91
 const boxY=y+.027
 const lip=curtain?.429:.054
 const cloth=trade==='bakery'?0xd56331:base
 const tailored=trade==='apparel'||trade==='garden'
 b.box(0,boxY,.038,w,.127,.291,structure,'paint')
 if(curtain){
    const n=Math.max(5,Math.floor(w/(awning==='sail'?.539:.341)/2)*2+1)
    for(let j=0;j<n;j++){
       const col=tailored?cloth:j%2?cream:cloth
       const x=w*((j+.5)/n-.5)
       b.put(fabric,x,boxY+.024,.041,w/n+.002,lip,d,col,'canvas')
       if(tailored){
          b.box(x,boxY-.073-lip,d+.037,w/n+.002,.196,.023,cloth,'canvas')
          if(!lod){
             b.box(x,boxY-.118-lip,d+.055,w/n,.018,.019,gold,'brass')
             if(j%2===1)b.box(x,boxY-.058-lip,d+.058,.042,.042,.022,cream,'canvas',0,PI*.25)
          }
       }else if(lod===0)b.put(fold,x,boxY+.035-lip,d+.041,w/n,.203,1,col,'canvas')
       else b.box(x,boxY-.041-lip,d+.047,w/n,.153,.046,col,'canvas')
    }
    b.box(0,boxY-lip-.011,d-.029,w,.055,.047,gold,'metal')
 }else{
    b.box(0,boxY-.051,d*.471,w,.107,d,base,'coat')
    b.box(0,boxY-.084,d*.947,w+.02,.202,.113,structure,'wood')
    b.box(0,boxY-.029,d,w+.027,.054,.045,gold,'brass')
    b.box(0,boxY-.166,d-.074,w-.137,.054,.076,light,'lit')
 }
 if(lod>0)return
 const n=Math.max(2,Math.ceil(w/(trade==='books'?1.298:1.83)))
 for(let j=0;j<=n;j++){
    const x=(j/n-.5)*(w-.294)
    if(!curtain){
      b.box(x,boxY-.162,d*.511,.135,.137,d*1.065,trade==='books'?walnut:structure,'wood')
      b.box(x,boxY-.142,d*1.04,.138,.041,.038,gold,'brass')
    }
    if(j<n){
       b.box(x+(w-.294)/(n*2),boxY-.151,.416,w/n*.647,.038,.089,light,'lit')
    }
    if(!(j%2)||j===n){
      b.box(x,boxY+.377,.101,.122,.226,.093,gold,'brass')
      if(curtain)b.line([x,boxY-.122,.078],[x,boxY-lip-.034,d-.034],.023,steel,'metal')
      else b.line([x,boxY+.387,.169],[x,boxY+.002,d-.062],.018,gold,'brass')
    }
 }
}
function medallion(b,p,x,y,lod){
 const {base,accent}=p.brand
 const q=b.at(x,y,1.59,PI/2)
 for(let s of [-1,1]){
   b.box(x,y+s*.302,.67,.137,.083,1.462,ink,'metal')
   b.box(x,y+s*.302,.051,.384,.271,.169,gold,'brass')
 }
 q.rod(0,0,0,.659,.234,base,'paint',PI/2,0,true)
 for(let s of [-1,1]){
   const m=q.at(0,0,s*.121,s>0?0:PI)
   m.rod(0,0,.006,.612,.033,base,'coat',PI/2,0,true)
   label(m,p,'button',0,0,.025,1.176,1.176)
   m.put(lens,0,0,.048,1.243,1.243,1,accent,glowTube())
   if(!lod)for(let j=0;j<10;j++)m.rod(.642*Math.sin(TAU*j/10),.642*Math.cos(TAU*j/10),.018,.017,.057,gold,'brass',PI/2)
 }
}
function blade(b,p,x,y,h,lod){
 const {base,accent,trade}=p.brand
 const w=h*.252
 const q=b.at(x,y,1.46,PI/2)
 for(let j of [-1,1]){
   const k=y+j*h*.323
   b.box(x,k,.632,.135,.106,1.468,ink,'metal')
   b.box(x,k,.113,.329,.349,.26,steel,'metal')
   if(!lod)b.line([x,k,.953],[x,k+.355,.192],.03,gold,'brass')
 }
 q.put(casing,0,0,0,w+.152,h+.132,.338,base,'paint')
 for(let j of [-1,1]){
   const m=q.at(0,0,.174*j,j<0?PI:0)
   label(m,p,'column',0,0,.012,w,h)
   for(let s of [-1,1]){
     m.box(s*(w*.5+.011),0,.023,.032,h+.05,.047,accent,glowTube())
     m.box(0,s*(h*.5+.007),.023,w+.055,.043,.067,gold,'brass')
   }
   if(!lod&&trade==='books'&&typeset()){
     m.box(0,-.047*h,.028,w*.842,h*.668,.038,base,'paint')
     channelLetters(m,p.name,0,-.047*h,.087,w*.573,h*.566,.099,cream,{vertical:true,font:'SimSun'})
   }
 }
}
export function marquee(b,p,e,lod){
 const {brand:a,base:t}=p,{base,accent,trim,trade}=a
 const w=e.L-.096
 const y=3.214
 const feature=e.primary||e.door
 const color=trade==='books'?0x133342:base
 b.box(0,y+.496,.107,w,.986,.287,color,'paint')
 const H=trim==='stage'?.95:.862
 const W=Math.min(5.696,w-.166)
 const X=feature?Math.max(-w*.5+W*.5+.022,Math.min(w*.5-W*.5-.022,e.center)):0
 if(lod===2){b.box(X,y+.492,.293,W,.47,.07,accent,'coat');return}
 if(e.full&&!(trim==='stage'&&e.door)){
    const hero=feature&&lod===0&&typeset()
    if(hero){
       const textW=Math.min(p.name.length*.771,W-.663)
       const font=trade==='books'?'SimSun':'Microsoft YaHei'
       const out=trade==='books'?.856:.316
       b.put(casing,X,y+.582,out,W+.092,H+.104,.301,color,'coat')
       if(out>.5)b.box(X,y+.572,.424,W,.835,.774,color,'paint')
       channelLetters(b,p.name,X,y+.599,out+.192,textW,.641,.149,cream,{font})
       for(let s of [-1,1]){
         label(b,p,'button',X+s*(W+textW)*.25,y+.593,out+.166,.553,.553)
         b.box(X,y+.599+s*(H*.5+.022),out+.044,W+.195,.044,.32,gold,'brass')
       }
    }else label(b,p,'band',X,y+.541,.273,W,H)
    if(w>10.5)for(let s of [-1,1]){
       const room=w*.5-s*X-W*.5-.621
       const mid=X+s*(W*.5+room*.5+.283)
       if(room>3.23&&feature&&hero){
           const len=Math.min(room*.757,p.brand.en.length*.392)
           channelLetters(b,p.brand.en,mid,y+.559,.299,len,.294,.088,trade==='books'?cream:accent,{font:trade==='books'?'Georgia':'Arial',weight:800})
           for(let j of [-1,1])b.box(mid,y+.557+j*.261,.296,len+.139,.022,.037,gold,'brass')
           if(room>7.3)for(const j of [-1,1]){
             const u=mid+j*(len/2+room*.163)
             b.box(u,y+.587,.302,.107,.107,.032,gold,'brass',0,PI*.25)
             b.box(u,y+.587,.325,.051,.051,.018,cream,'lit',0,PI*.25)
           }
       }
       else if(room>3.81)label(b,p,'foot',mid,y+.512,.279,1.388,.568)
       else if(room>1.131)for(let j=-1;j<=1;j++){
          b.box(mid+j*.224,y+.548,.269,.049,.284-.141*Math.abs(j),.045,accent,'brass',0,-.298)
       }
    }
 }
 for(let j of [-1,1])b.box(0,y+.451+j*.536,.192,w+.1,.072,.346,j===1?accent:gold,'metal')
 if(t>4.5)b.box(0,y+1.148,.147,w+.061,.157,.402,a.structure,'paint')
 awning(b,p,w,y-.028,lod,e.full)
 if(!e.full)return
 const side=e.primary?a.blade||1:-(a.blade||1)
 const spine=trade==='books'&&e.primary&&a.spine!==false
 if(w>=6.1)medallion(b,p,spine?2.39:-side*(w*.5-.794),spine?4.342:4.941,lod)
 if(p.levels&&w>6.5&&feature){
    const h=Math.min(4.658,p.height-4.987)
    blade(b,p,spine?-6.615:side*(w*.5-.839),spine?5.809:4.629+h*.495,spine?3.877:h,lod)
 }
}
function jamb(b,p,x,lod){
 const s=p.brand.structure
 b.box(x,1.615,.032,.16,3.24,.322,s,'paint')
 b.box(x,.363,.081,.192,.698,.328,0x9c9491,'stone')
 if(lod===0){
   b.box(x,1.887,.191,.059,2.339,.039,gold,'brass')
   b.box(x,.692,.124,.206,.062,.324,steel,'metal')
 }
}
function entrance(b,p,e,lod){
 const W=e.width
 const q=b.at(e.center,0,0)
 const {base,accent}=p.brand
 q.box(0,2.946,-.178,W+.134,.238,.773,base,'paint')
 q.box(0,2.779,-.145,W-.163,.041,.108,light,'lit')
 q.box(0,.024,.149,W+.38,.077,.793,0xd7c7aa,'stone')
 if(!lod){
    for(let j=0;j<3;j++)q.box(0,.066,.396-.066*j,W+.261,.014,.024,steel,'metal')
    q.box(0,2.816,.152,.331,.086,.17,ink,'metal')
    q.box(.063,2.816,.24,.071,.025,.014,0x59ffcb,'lit')
 }
 if(!e.open){
    q.box(0,1.422,-1.029,W,2.914,.088,0x142632,'paint')
    q.box(0,1.219,-.831,W-.019,.065,.147,walnut,'wood')
    q.box(0,2.408,-.831,W-.022,.071,.158,0xffcb79,'lit')
    label(q,p,'poster',0,1.421,-.942,.882,1.381)
 }
 for(let s of [-1,1]){
    const w=e.open?.321:W*.495
    const x=s*(W-w)/2
    q.box(s*W*.495,1.52,-.403,.156,3.011,1.063,base,'coat')
    jamb(q,p,s*W*.491,lod)
    q.plane(x,1.428,-.165,w-.058,2.784,0xffffff,p.brand.glass??shopGlass())
    q.box(x,1.274,-.12,w,.045,.041,gold,'brass')
    q.box(x,.186,-.148,w,.229,.085,base,'paint')
    const inner=s*(W*.5-w+.041)
    q.box(inner,1.414,-.151,.078,2.817,.087,base,'metal')
    if(!lod){
       const xh=inner+s*.116
       q.rod(xh,1.313,-.009,.024,.641,gold,'metal')
       for(let i of [-1,1])q.rod(xh,1.314+i*.22,-.075,.02,.162,steel,'metal',PI/2)
       if(!e.open)label(q,p,'button',x,1.711,-.121,.275,.275)
    }
 }
 if(e.open&&lod===0)label(q,p,'foot',W*.5+.054,1.422,.24,.456,.205)
}
export function streetFloor(b,p,e,lod){
 for(const _ of streetFloorSteps(b,p,e,lod)){}
}
export function* streetFloorSteps(b,p,e,lod){
 const {L}=e
 const {brand:a}=p
 if(!e.shop)return
 if(e.door)entrance(b,p,e,lod)
 for(let s of [-1,1]){
    b.box(s*(L*.5-.133),1.546,-.32,.261,3.114,.997,a.wall,'stucco')
    jamb(b,p,s*(L*.5-.202),lod)
 }
 for(const item of e.bays){
    const {x,w,index}=item
    const q=b.at(x,0,0)
    if(item.post){q.box(0,1.552,-.064,w+.041,3.127,.323,a.wall,'stone');continue}
    q.box(0,.201,-.397,w+.037,.441,1.071,a.base,'paint')
    q.box(0,.409,-.413,w+.069,.091,1.162,a.structure,'wood')
    q.box(0,2.978,-.394,w+.064,.223,1.28,a.base,'paint')
    q.box(0,2.833,-.563,w-.162,.056,.095,light,'lit')
    if(!a.walkIn)q.box(0,1.516,-1.005,w+.046,3.009,.115,0x262633,'paint')
    if(lod===0||item.show!=='stock'||index%2===0){
       dressWindow(q,p,item,lod)
    }else{
       label(q,p,'poster',0,1.615,-.749,1.297,2.097)
    }
    if(item.show!=='serve')q.plane(0,1.643,.007,w-.064,2.424,0xffffff,p.brand.glass??shopGlass())
    for(const s of [-1,1])q.box(s*(w*.5-.008),1.609,.056,.091,2.536,.138,a.base,'metal')
    q.box(0,2.437,.046,w,.063,.094,a.base,'metal')
    if(lod===0){
       q.box(0,.968,.04,w,.025,.069,gold,'brass')
       q.box(0,.418,.172,w,.031,.026,gold,'brass')
       if(w>2.068&&item.show==='stock'&&(index+e.key)%3===1)lightbox(q,p,w*.5-.098,1.733,.181,.546,1.038,lod)
    }
    yield
 }
 marquee(b,p,e,lod)
}
