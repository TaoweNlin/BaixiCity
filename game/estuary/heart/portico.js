// Common building details of the waterside lanes. Distances below are
// developed lengths of the surveyed wall, not distances across a chord.
import {Walk,P,T,lerp,cos,sin,plus,scale,pearl,satin,tube,lit,white,navy,bronze,stone,membrane} from './form.js'
import {door,letters,cutGlass} from './retail.js'
import {brands,display,photoUV,faceplate,marque} from './collective.js'

const paintBox=[0xff7661,0xffc940,0x42deca,0xff4ba9,0xf9cc72,0xffbe4d,
  0x217bec,0xffb321,0x78d0e2,0x4ae2d1,0x147fc2,0xff92c7]
const satinWhite=0xfff7e4
const span=[4.696,6.638,6.931,6.233,5.21,6.277,4.673,4.988,4.213,4.46,6.475,4.827]
const depth=[1.806,1.591,2.104,1.797,1.415,1.724,1.426,1.786,1.211,1.528,2.02,1.542]
const podium=4.436

// A textile run has its own hem, return sides, wall rail and triangular
// support arms. It can turn a corner without leaving a triangular void.
export function canopy(m,w,s,width,y,reach,brand,striped=true,pitch=.337){
 const {id,light,dark,accent}=brand
 const g=m.page(membrane),front=y-pitch
 const n=m.lod===2?1:Math.ceil(width/.629)|1
 const a=s-width*.5,b=s+width*.5
 const r=reach
 if(m.lod===2){
    w.band(g,r,front,.127,y,accent,a,b)
    w.band(g,.127,y-.072,r,front-.072,accent,a,b)
    return
 }
 const rail=m.page(satin)
 const low=(t,i)=>front-.163-.088*sin(Math.PI*lerp(0,1,(t-a)*n/width-i))
 for(let j=0;j<n;j++){
   const u=lerp(a,b,j/n),v=lerp(a,b,(j+1)/n)
   const c=striped&&j%2?satinWhite:j%4===0?(paintBox[id]??accent):accent
   const foot=t=>striped&&!m.lod?low(t,j):front-.206
   w.band(g,r,front,.073,y,c,u,v)
   w.band(g,.073,y-.087,r,front-.087,c,u,v)
   w.band(g,r,foot,r,front,c,u,v,{arcStep:m.lod?0:.239})
   if(!m.lod){
      w.band(rail,r+.015,foot,r+.015,t=>foot(t)+.024,light,u,v,{arcStep:.239})
      const end=w.pos(u,r,front-.014)
      if(j&&(!striped||j%2===1))m.pipe(w.pos(u,.085,y+.006),end,.018,light,pearl,4)
   }
 }
 for(const t of [a,b]){
   const v=w.pos(t,r,front),p=w.pos(t,.073,y),dy=[0,-.087,0]
   if(t===a)g.quad(v,p,plus(p,dy),plus(v,dy),accent)
   else g.quad(p,v,plus(v,dy),plus(p,dy),accent)
 }
 if(m.lod)return
 for(const k of [-1,1]){
   const t=s+k*width*.439
   const v=w.pos(t,r-.097,front-.068)
   const lo=w.pos(t,.144,y-.516),hi=w.pos(t,.144,y+.027)
   m.pipe(lo,v,.033,0xd9ede8,satin,5)
   m.pipe(hi,lo,.057,dark,satin,5)
   m.pipe(v,hi,.022,bronze,satin,4)
 }
 w.panel(m.page(tube),r-.092,front-.112,.037,light,a,b)
}
// A projecting two-sided shop sign, readable looking either way along a lane.
function blade(m,w,s,y,brand,radius=.436){
 const {id,dark,light}=brand
 const arm=w.base(m.b,s,.133,y)
 const mat=m.page(faceplate())
 const d=.922,size=radius*2+.104
 arm.box(0,0,d,.137,size,size,dark,'coat')
 for(const k of [-1,1]){
   arm.box(0,k*(radius+.032),d,.173,.033,size+.034,light,'brass')
   arm.box(0,k*.262,.293,.071,.082,.691,dark,'metal')
 }
 const f=w.frame(s),v=w.pos(s,.133,y)
 const pos=(x,t,q)=>[v[0]+f.u*x-f.v*q,y+t,v[2]+f.v*x+f.u*q]
 const uv=[[0,0],[1,0],[1,1],[0,1]].map(([u,v])=>photoUV(id,u,v,true))
 for(const k of [-1,1]){
   const p=(u,t)=>pos(.082*k,radius*t,d-u*k*radius)
   mat.quad(p(-1,-1),p(1,-1),p(1,1),p(-1,1),white,uv)
 }
}
export function podiumStore(m,w,brand){
 const {h,b,lod}=m
 const {name,id,dark,accent,light,alt}=brand
 const entry=w.nearest(...h.entry)
 const compact=h.floors===1
 const y=podium
 const front=w.base(b,entry,.084)
 const depthOff=depth[id]
 const awnAt=entry+(id===0?.728:0)
 const awnWidth=span[id]
 const frame=m.page()
 if(lod===2){
   cutGlass(m,w,0,0,y,1,2.406,0x459eb7)
   w.panel(frame,.09,y-.56,.56,white)
   canopy(m,w,awnAt,awnWidth,3.847,depthOff,brand)
   return y
 }
 let count=Math.max(7,Math.round(w.L/(compact?4.18:4.964)))
 const step=w.L/count
 const base=.289,beam=3.423
 w.panel(m.page(stone),0,0,base,dark)
 const baseColor=id===3||id===6||id===8?dark:white
 w.profile(frame,[[0,beam],[.212,beam,0x98b3bf],[.212,y-.143,baseColor],[.143,y,baseColor],[0,y,baseColor]])
 w.panel(m.page(satin),.236,y-.233,.085,accent)
 if(!lod)w.panel(m.page(tube),.232,beam+.054,.041,light)
 for(let j=0;j<count;j++){
   const s=entry+step*j
   const a=s-step*.5,c=s+step*.5
   const doors=Math.min(j,count-j)
   const tag=j%3!==1?id:alt
   const service=j===Math.round(count*.5)
   const pane=j!==0&&((doors===1&&j===1)||(doors>=2&&(j+id)%3===0))
   if(service){
     w.panel(m.page(stone),0,base,beam-base,baseColor,a,c)
     const utility=w.base(b,s,.096,base)
     utility.box(0,1.282,.019,1.879,2.676,.149,dark,'metal')
     for(const k of [-1,1]){
       utility.box(.457*k,1.242,.113,.861,2.603,.078,0x527386,'metal')
       if(!lod){
         utility.box(.122*k,.843,.188,.044,.484,.095,bronze,'brass')
         for(let i=0;i<5;i++)utility.box(.458*k,.146+.062*i,.166,.646,.027,.054,navy,'coat')
       }
     }
   }else if(pane)cutGlass(m,w,0,base,beam,1,2.021,compact?0x4b8eac:0x416c8d,a,c,id+.25)
   else display(m,w,a,c,base,beam-base,tag)
   w.base(b,a,.039).box(0,beam*.5,0,.145,beam,.152,baseColor,'coat')
   if(!lod&&j>0&&!service){
      const frame=w.base(b,s,.057)
      frame.box(0,1.83,0,.051,3.154,.071,dark,'coat')
      w.panel(m.page(satin),.035,.232,.088,light,a,c)
      w.panel(m.page(satin),.04,2.79,.043,dark,a,c)
   }
   // Give a second elevation a nameplate but leave most of the lintel free.
   if((j===Math.round(count*.423)||j===count-2)&&Math.abs(w.delta(s,entry))>5.69){
     const width=Math.min(4.386,step*.93)
     w.panel(frame,.261,3.557,.731,dark,s-width*.523,s+width*.523)
     marque(m,w,s,width,3.6,.612,.288,id)
   }
 }
 const doorWidth=id===0?1.929:compact?1.975:2.323
 door(front,doorWidth,0,dark,accent,3.096,lod)
 if(!lod){
   for(const k of [-1,1]){
     const sx=k*(doorWidth*.5+.214)
     front.box(sx,1.613,.105,.094,3.156,.212,light,'metal')
     front.box(sx,2.361,.221,.061,1.352,.036,light,'lit')
   }
 }
 const straight=id===0?.427:0
 const length=Math.min(4.6,2.917+.33*(name.length-3))
 const board=w.base(b,entry+straight,.376)
 board.box(0,4.105,.024,length,.605,.181,dark,'coat')
 for(const k of [-1,1]){
   board.box((length*.5+.038)*k,4.095,.031,.088,.621,.211,accent,'coat')
   board.box(k*length*.417,4.101,-.242,.097,.137,.576,dark,'metal')
 }
 if(!lod){
   letters(board,name,0,4.12,.169,length*.757,.412,white,.081)
   blade(m,w,entry+(id===0?3.627:-.61*awnWidth-.54),3.973,brand)
 }else marque(m,w,entry+straight,length-.082,3.873,.464,.538,id)
 canopy(m,w,awnAt,awnWidth,3.858,depthOff,brand,[0,1,7,9,11].includes(id),.339)
 if(!lod&&id===7){
    for(const k of [-1,1]){
      const window=w.base(b,entry+2.217*k,.127)
      window.box(0,1.538,.052,1.297,1.743,.148,dark,'metal')
      window.box(0,1.516,.144,1.153,1.503,.043,0x427dae,'glass')
      window.box(0,1.053,.234,1.417,.116,.493,white,'coat')
      window.box(0,2.216,.211,1.248,.192,.169,accent,'metal')
    }
 }
 if(!lod&&id===8){
   const tap=w.base(b,entry+1.614,.201)
   tap.box(0,1.374,.026,.387,.716,.234,dark,'metal')
   tap.box(0,1.452,.166,.314,.402,.071,0x35c5e4,'lit')
   tap.box(0,1.189,.166,.273,.034,.067,0xff8734,'lit')
 }
 return y
}

function lanternRoof(m,w,y,brand){
 const {h,b,lod}=m,{id,dark,accent,light}=brand
 const cap=h.h
 const crown=cap-.082,lip=y+.236
 const angle=id===6?2:id===11?3:5
 const reach=id===11?.936:.672
 const g=m.page(),ribs=m.page(satin)
 const style=id===6?dark:white
 if(lod===2){
   w.panel(g,.06,y,cap-y,accent)
   m.cap(w.loop,cap,white)
   return
 }
 w.profile(g,[[0,y],[reach-.072,y,0x87b7bc],[reach,lip-.101,style],[reach,lip,style]])
 w.panel(m.page(tube),reach+.013,lip-.129,.042,light)
 const hub=scale(w.loop,h.x,h.z,.381)
 const eave=w.offset(reach)
 const field=[white,0xfff1cf,0xdef4ef,0xc8edfe]
 const glass=id===6?0x2378b9:id===11?0x81ddd3:0x6dd3e5
 for(let j=0;j<hub.length;j++){
   const next=(j+1)%hub.length
   const top=k=>[hub[k][0],crown,hub[k][1]]
   const rim=k=>[eave[k][0],lip,eave[k][1]]
   const k=Math.floor(j/angle)
   const panel=k%3===1?light:k%3===2&&id===6?0x7bd7f5:field[k%4]
   g.quad(rim(j),rim(next),top(next),top(j),panel)
   if(!lod&&j%angle===0)m.pipe(rim(j),top(j),.052,accent,satin,4)
 }
 ribs.cap(hub,crown,glass)
 if(!lod){
    const ring=new Walk(hub)
    ring.profile(g,[[.068,crown-.031],[.068,cap,white],[-.034,cap,white],[-.034,crown,white]])
    const entry=w.nearest(...h.entry)
    for(const side of [-1,1]){
       const at=entry+side*w.L*.31
       canopy(m,w,at,3.849,3.825,1.187,brand,side===1,.266)
    }
 }
}
function flatRoof(m,w,y,brand){
 const {h,b,lod}=m,{id,accent,dark,light}=brand
 const g=m.page(),top=h.h,lip=top-(id===7?.607:.113)
 if(lod===2){
   w.panel(g,.05,y,top-y,id===7?accent:white)
   m.cap(w.loop,top,0xc6dcdf)
   return
 }
 w.profile(g,[[0,y],[.526,y,0x8aa4a7],[.654,y+.116,white],[.654,lip,white],[0,lip,white]])
 w.panel(m.page(satin),.669,y+.152,.048,accent)
 m.cap(w.loop,lip,0xcfe3dd)
 const inner=new Walk(scale(w.loop,h.x,h.z,.666))
 inner.profile(g,[[0,lip],[0,top-.078,dark],[-.096,top,accent]])
 m.cap(inner.offset(-.096),top,id===7?0xffefbe:0x436b8c)
 if(!lod&&id===7){
   const s=w.nearest(...h.entry)
   for(const k of [-1,1])canopy(m,w,s+k*.273*w.L,4.21,3.891,1.056,brand,true,.273)
 }
}
export function seasideKiosk(m){
 const brand=brands.get(m.h.name),w=new Walk(m.h.outline)
 const y=podiumStore(m,w,brand)
 if([6,9,11].includes(brand.id))lanternRoof(m,w,y,brand)
 else flatRoof(m,w,y,brand)
}
