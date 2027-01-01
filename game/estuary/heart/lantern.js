// The arcade facing the tram has a convex entrance, a covered north link
// at 5.65 m and an elliptic daylight lantern over the food market.
import {Mill,Walk,scale,oval,spin,point,unit,plus,sub,lerp,clamp,sin,cos,P,T,
  pearl,stone,satin,lit,tube,white,blue,navy,aqua,orange,bronze} from './form.js'
import {gallery,arcBand} from './promenade.js'
import {guard,planters} from './sail.js'
import {cutGlass,door,letters,vitrines} from './retail.js'

function lantern(m,cx,z,y,r,q,h){
 const {lod}=m
 const n=lod===0?48:lod===1?24:15
 const base=oval(cx,z,r,q,n).reverse()
 const next=oval(cx,z,r*.87,q*.87,n).reverse()
 const top=oval(cx,z,r*.36,q*.36,n).reverse()
 const iris=oval(cx,z,r*.139,q*.139,n).reverse()
 const band=m.page(),glass=m.page(satin)
 band.loft(base,next,y,y+.61,white)
 glass.loft(next,top,y+.61,y+h-.36,0x339eb8)
 band.loft(top,iris,y+h-.36,y+h,white)
 glass.cap(iris,y+h,0x76e5fd)
 if(lod===2)return
 for(let i=0;i<n;i++){
    const a=point(next[i],y+.63),b=point(top[i],y+h-.31)
    m.pipe(a,b,lod?.087:.061,white,pearl,4)
    if(!lod){
     const j=(i+1)%n
     for(const k of [.25,.59]){
       const v=point(next[j],y+.63),t=point(top[j],y+h-.31)
       const x=a.map((u,f)=>lerp(u,b[f],k)),X=v.map((u,f)=>lerp(u,t[f],k))
       m.pipe(x,X,.053,k<.5?0xfccea3:0xd8e8f4,pearl,4)
     }
    }
 }
}
function ringWord(m,w,s,y){
 const b=m.b,lod=m.lod
 const yy=4.44
 w.panel(m.page(satin),.39,y-yy*.5,yy,0x235a87,s-11.09,s+11.09,{smooth:true})
 for(const side of [-1,1])w.panel(m.page(tube),.431,y+side*2.04,.084,0x78e7ff,s-11.09,s+11.09)
 for(const [i,k] of Array.from('星环百货').entries()){
   const q=w.base(b,s-4.83+i*3.213,.962)
   letters(q,k,0,y,.0,2.712,2.742,white,.31,lod)
 }
 if(lod)return
 for(let i=0;i<12;i++){
   const a=w.pos(s+7.124+i*.255,.547,y+1.174-.208*i)
   const c=w.pos(s-7.124-i*.255,.547,y-1.174+.208*i)
   m.pipe(a,plus(a,[0,.176,0]),.099,orange,tube,5)
   m.pipe(c,plus(c,[0,.176,0]),.099,orange,tube,5)
 }
}
export function lightwell(m){
 const {b,h,lod}=m,w=new Walk(h.outline),entry=w.nearest(...h.entry)
 const level=18.702
 // Retreat both shoulders independently so the recessed north connection
 // keeps its full outside width on the upper floors.
 const arc=new Walk(w.loop.map(([x,z])=>{
   const k=clamp((-z-22.17)/10.83)
   const u=x<=34?31.58+(x-34)*.698:
       x>=47?49.63+(x-47)*.649:31.58+(x-34)*(18.05/13)
   return [lerp(39+(x-39)*.818,u,k),-17+(z+17)*.76]
 }))
 const yCup=27.54
 if(lod===2){
   // One continuous skin per riser keeps the recessed north notch intact.
   cutGlass(m,w,0,0,level,4,2.64,0x399dca)
   cutGlass(m,arc,0,level,yCup,2,2.33,0x54a4be)
   m.cap(w.loop,level,white)
   m.cap(arc.loop,yCup,0xe8e6d9)
   w.panel(m.page(),.044,level-.912,.91,white)
   arc.panel(m.page(),.026,yCup-.936,.93,white)
   w.panel(m.page(),.11,5.103,.576,white)
   lantern(m,41,-14,yCup,13.43,9.64,3.285)
   return
 }
 gallery(m,w,entry,31,false,'星环光庭')
 cutGlass(m,w,0,5.642,level,3,2.65,0x2189b9)
 cutGlass(m,arc,0,level,yCup,2,2.294,0x55a1bb)
 // The north portal shares its floor level with the elevated walkway.
 const north=b.at(40,5.651,-33.17,P)
 door(north,4.281,.0,navy,aqua,3.292,lod)
 north.box(0,3.461,.56,5.65,.327,.959,white,'coat')
 letters(north,'北连廊',0,3.503,1.063,2.591,.316,navy,.057,lod)
 const base=m.page()
 if(lod===1){
    for(const y of [10.023,14.27,18.05])w.panel(base,.163,y-.23,.542,white)
    arc.panel(base,.084,22.943,.496,white)
    arc.panel(base,.098,26.94,.652,white)
    w.panel(m.page(tube),.172,18.013,.099,aqua)
 }else{
    for(const y of [10.023,14.27])arcBand(m,w,y-.31,.575,.536,white)
    arcBand(m,w,level-.887,1.102,.887,white)
    arcBand(m,arc,22.869,.652,.476,white)
    arcBand(m,arc,yCup-.536,.782,.536,white)
    const pillarCount=59
    for(let i=0;i<pillarCount;i++){
       const s=w.L*i/pillarCount
       if((s>3&&s<25)||(s>155&&s<168))continue
       const q=w.base(b,s,.109)
       q.box(0,12.073,0,.172,12.92,.246,white,'coat')
       if(i%3===0)q.box(0,12.12,.13,.081,12.83,.041,0xffb647,'lit')
    }
    for(let i=0;i<37;i++){
       const s=arc.L*i/37
       arc.base(b,s,.059).box(0,23.119,0,.119,8.713,.166,white,'coat')
    }
    // Two layers of anodized metal orbit a luminous glazed drum over
    // the concourse. Skip only the recessed connection on the north.
    for(let j=0;j<2;j++){
       const offset=j===0?1.628:1.284
       const f=s=>11.58+3.128*sin(s/w.L*2*T+.842)+j*.936
       w.profile(base,[[.196,s=>f(s)-.131],[offset,s=>f(s)-.071,0x90acb8],
          [offset,s=>f(s)+.451,white],[.161,s=>f(s)+.477,white]],26,149)
       w.band(m.page(tube),offset+.014,s=>f(s)+.224,offset+.014,s=>f(s)+.316,j?aqua:0xffb868,26,149)
       w.band(base,.193,s=>f(s)-.131,offset,s=>f(s)-.071,0xd3e6ef,172,216)
       w.band(base,offset,s=>f(s)-.071,offset,s=>f(s)+.451,white,172,216)
       w.band(base,offset,s=>f(s)+.451,.193,s=>f(s)+.477,white,172,216)
    }
    guard(m,w,0,w.L,level,-.11)
    for(const [a,c] of [[3,25],[34,57],[87,103],[123,139],[184,207]])planters(m,w,a,c,level,-.59,Math.round(a))
 }
 ringWord(m,w,entry,12.07)
 m.cap(w.loop,level,0xebeadf)
 m.cap(arc.loop,yCup,0xd6e4de)
 lantern(m,41,-14,yCup,13.43,9.64,3.285)
 if(lod===0){
   const bb=b.at(59.5,yCup,-29,.54)
   bb.box(-1.5,.911,-.2,5.9,1.822,5.997,0xf5f4ec,'ribs')
   bb.box(-1.5,2.004,-.2,6.2,.37,6.331,white,'coat')
   bb.box(-1.5,.97,2.811,1.292,1.945,.173,0x527888,'coat')
 }
}

export function beacon(m){
 const {b,h,lod}=m,w=new Walk(h.outline),s=w.nearest(...h.entry)
 const top=65.26,entrance=8.021,level=(top-entrance)/16
 const crown=v=>top+2.89+2.59*cos(T*v/w.L+.717)
 const band=m.page()
 if(lod===2)cutGlass(m,w,0,0,top,18,2.37,0x2477b8)
 else{
   vitrines(m,w,.271,entrance-.271,13)
   w.panel(m.page(stone),0,0,.271,navy)
   cutGlass(m,w,0,entrance,top,16,2.37,0x2477b8)
   const f=w.base(b,s,.135)
   door(f,4.46,0,navy,orange,4.1,lod)
   f.box(0,4.32,1.68,8.252,.322,3.78,white,'coat')
   f.box(0,4.149,3.539,8.244,.074,.086,0xffdc8c,'lit')
   for(const k of [-1,1]){
      f.box(k*3.432,3.871,.299,.25,7.633,.364,bronze,'metal')
      f.box(k*3.432,3.871,.514,.074,7.4,.045,white,'lit')
   }
   arcBand(m,w,7.388,.946,.633)
   for(let j=0;j<24;j++){
      const a=j*w.L/24
      if(Math.abs(w.delta(a,s))>4.2)w.base(b,a,.082).box(0,4.01,0,.146,8.02,.136,white,'coat')
   }
   letters(f,'星环酒店',0,5.811,.65,5.942,.921,white,.155,lod)
 }
 for(let j=1;j<17;j++){
    const y=entrance+level*j
    if(j%4===0){
       if(lod===0)arcBand(m,w,y-.741,.584,.741)
       else w.panel(band,.071,y-.647,.647,white)
    }else if(!lod)w.panel(m.page(satin),.076,y-.138,.24,0x8ab6cb)
 }
 for(const pos of [1.7,15.71,25.3,37.2,58.57,68.12,81.63]){
    const cap=crown(pos)-.04,q=w.base(b,pos,.242)
    q.box(0,(cap+entrance)*.5,.0,.638,cap-entrance,.719,white,'coat')
    if(lod!==2){
       q.box(0,(cap+entrance)*.5,.386,.179,cap-entrance-.327,.083,aqua,'lit')
       q.box(.518,(cap+entrance)*.5,.023,.211,cap-entrance,.248,0x799aaa,'metal')
    }
 }
 // The badge clears even the deepest belt course. Its backing and glyph
 // atlas remain in the skyline pass to avoid a dithered hole on approach.
 const sign=w.base(b,48.55,.359)
 sign.box(0,52.91,.214,3.424,18.779,.286,navy,'coat')
 for(const [j,glyph]of Array.from('星环酒店').entries())
   letters(sign,glyph,0,58.646-j*3.82,.516,2.594,2.667,0xffefd5,.253,lod?1:0)
 if(lod<2)for(const k of [-1,1]){
    sign.box(k*1.311,52.91,-.157,.139,17.793,.529,0x426689,'metal')
    sign.box(0,52.91+k*8.533,.379,2.139,.074,.064,0xffc463,'lit')
 }
 // Roof parapet is opaque from outside and baffled from the pool terrace.
 const tint=0x4c8eaf
 w.band(band,.0,top,.0,crown,tint)
 w.band(m.page(satin),-.16,crown,-.16,top,0x658aa6)
 w.band(band,.29,crown,-.16,crown,white)
 w.band(band,.29,s=>crown(s)-.364,.29,crown,white)
 w.band(m.page(tube),.303,s=>crown(s)-.165,.303,s=>crown(s)-.059,aqua)
 m.cap(w.loop,top,0xc2dbde)
 const room=b.at(75,top,-6.8,.119)
 room.box(0,.154,0,6.1,.307,13.351,white,'coat')
 room.box(0,.307,0,5.6,.132,12.856,0x38c6d9,'glass')
 if(!lod)for(let i=0;i<5;i++){
   const y=i*2.39-4.91
   room.box(4.14,.257,y,1.859,.326,.756,i%2?white:orange,'canvas')
   room.box(4.869,.422,y,.494,.636,.707,white,'canvas',0,.16)
 }
}
