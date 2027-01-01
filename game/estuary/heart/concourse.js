// Architectural hardware shared by the yacht club, hotel, gallery and
// towers. All offsets are in metres relative to each surveyed frontage.
import {P,T,sin,cos,lerp,plus,blend,white,navy,aqua,orange,bronze,pearl,satin,stone,tube,clearPane,membrane} from './form.js'
import {door,letters,cutGlass} from './retail.js'

export const offset=(v,k)=>typeof v==='function'?s=>v(s)+k:v+k
const value=(d,s)=>typeof d==='function'?d(s):d

// A rail screen is closed with fascia on both sides, so it is legible
// from the pool deck as well as from the opposite shore.
export function glassrail(m,w,from,to,y,d,tint=0x338ba9,h=1.087,spacing=1.573){
 const {b,lod}=m
 if(lod===2)return
 const stride={arcStep:lod?4.62:2.43}
 const rail=m.page()
 const top=y+h
 if(lod===1){
   w.panel(m.page(satin),d,y+.059,h-.125,0x55a4bd,from,to,stride)
   w.panel(rail,offset(d,.035),top-.095,.095,white,from,to,stride)
   return
 }
 const panes=m.page(clearPane)
 w.panel(panes,d,y+.053,h-.108,tint,from,to,stride)
 w.profile(rail,[[offset(d,-.064),top-.092],[offset(d,.061),top-.092,0x91bac9],
    [offset(d,.061),top,white],[offset(d,-.064),top,white],
    [offset(d,-.064),top-.092,white]],from,to,stride)
 w.panel(m.page(satin),offset(d,.031),y,.117,tint,from,to,stride)
 const count=Math.ceil((to-from)/spacing)
 const last=to-from>w.L-.002?count:count+1
 for(let i=0;i<last;i++){
   const s=lerp(from,to,i/count)
   const q=w.base(b,s,value(d,s),y)
   q.box(0,h*.492,.028,.061,h-.046,.064,0xadc9d8,'metal')
 }
}
export function entrance(m,w,s,y,width=3.217,title='',accent=orange,cap=3.668){
 const {b,lod}=m
 if(lod===2)return
 const front=w.base(b,s,.095,y)
 const top=cap+.085
 const wide=width+1.144
 door(front,width,0,navy,accent,cap-.175,lod)
 front.box(0,top-.099,.746,wide+.423,.164,1.674,white,'coat')
 front.box(0,top-.182,1.532,wide+.314,.061,.088,accent,'lit')
 const back=title?0x124466:0x8db9bc
 front.box(0,top+.325,.166,wide,.646,.219,back,'coat')
 if(title)letters(front,title,0,top+.321,.357,Math.min(wide-.462,.591*Array.from(title).length),.426,white,.087,lod)
 for(const side of [-1,1]){
   const x=(width*.5+.354)*side
   front.box(x,top*.49,.052,.229,top-.07,.376,white,'coat')
   if(!lod){
     front.box(x,1.324,.255,.071,2.314,.043,0x82b4bc,'metal')
     front.line([x,top+.608,.237],[x,top-.046,1.31],.033,bronze,'brass')
   }
 }
}
export function lobby(m,w,high,glass,accent,trim=white,service=-1,span=2.78){
 const {b,lod}=m
 const s=w.nearest(...m.h.entry)
 const l=lod===2?0:.285
 cutGlass(m,w,0,l,high,1,span,glass)
 if(lod===2){
   w.panel(m.page(),.088,high-.315,.317,trim)
   return s
 }
 w.panel(m.page(stone),0,0,l,navy)
 const top=high-.398
 w.profile(m.page(),[[0,top],[.313,top,0x83a3b2],[.421,top+.097,trim],[.421,high,trim],[0,high,trim]])
 w.panel(m.page(satin),.443,top+.076,.069,accent)
 const count=Math.round(w.L/span)
 for(let i=0;i<count;i++){
    const x=s+w.L*(i+.5)/count
    if(Math.abs(w.delta(s,x))<2.281||service>=0&&Math.abs(w.delta(service,x))<1.898)continue
    const q=w.base(b,x,.054)
    q.box(0,top*.5,.016,.158,top,.204,trim,'coat')
    if(!lod){
      q.box(0,top*.5,.147,.054,top-.211,.064,accent,'metal')
      if(i%2===0)q.box(0,.269,.014,.267,.537,.401,navy,'metal')
    }
 }
 if(!lod)w.panel(m.page(satin),.037,high-1.125,.073,0x5d8caa)
 return s
}
// Tapered masts stay in the same grouped geometry as the rails.
export function parasol(m,x,z,y,height,r,tint,accent,angle=0){
 const lod=m.lod
 if(lod===2)return
 const n=lod?6:10,g=m.page(membrane)
 const top=[x,y+height,z]
 const p=(i,d,k)=>[x+r*d*cos(T*i/n+angle),y+height-k,z+r*d*sin(T*i/n+angle)]
 m.pipe([x,y,z],top,.038,0xb79359,satin,5,.027)
 if(!lod)m.pipe([x,y+.006,z],[x,y+.09,z],.243,white,pearl,8,.224,true)
 for(let i=0;i<n;i++){
   const a=p(i,1,r*.423),b=p(i+1,1,r*.423)
   const c=i%2?accent:tint
   g.tri(top,b,a,c);g.tri(top,a,b,c)
   if(!lod){
     m.pipe(plus(top,[0,-.046,0]),plus(a,[0,-.061,0]),.022,white,pearl,4)
     const u=p(i,1,r*.523),v=p(i+1,1,r*.523)
     g.quad(v,u,a,b,c)
   }
 }
}
export function lounger(q,color){
 q.box(0,.439,0,.745,.153,1.93,0xf3e8cc,'coat')
 q.box(0,.549,.067,.685,.082,1.793,color,'canvas')
 q.box(0,.844,-.622,.687,.114,.872,color,'canvas',0,0,.814)
 for(const k of [-1,1])q.box(0,.204,.713*k,.556,.408,.129,0xd8c8ac,'coat')
}
export function goldWave(m,w,s,y,wide,height,d,tint){
 const n=m.lod?8:18
 for(let i=0;i<n;i++){
   const p=(t,k)=>w.pos(s+wide*(t-.5),d,y+height*(sin(T*t+.25*k)*.223+.196*k))
   for(let k=-1;k<=1;k++)m.pipe(p(i/n,k),p((i+1)/n,k),height*.039,tint,satin,5)
 }
}
