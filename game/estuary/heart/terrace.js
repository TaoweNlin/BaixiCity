// Lunch balconies. Their floor levels agree with the main facade and
// each slab tapers into a return near the next campaign lightbox.
import {P,T,sin,cos,lerp,plus,white,navy,pearl,stone,satin,tube,leaf} from './form.js'
import {glassrail,parasol} from './concourse.js'
import {foliage,terracePalm,planters,guard} from './sail.js'
import {door} from './retail.js'

const lacquer=0xffb348
const shade=[0xff7045,0x25cbbb,0xff9a2b,0xff656f]
export function diningDoor(m,w,s,y,roof=false){
 const d=roof?.162:.337,width=roof?2.284:2.316,h=roof?2.819:2.673
 const reach=roof?1.212:.721,span=roof?3.04:2.784
 const trim=roof?0xff7027:lacquer
 if(m.lod){
   const g=m.page(),a=s-span*.5,c=s+span*.5
   w.panel(m.page(satin),d+.163,y,h,0x1e4b6b,s-width*.5,s+width*.5)
   w.panel(g,d+.178,y,h,navy,s-.053,s+.053)
   w.panel(g,d+.213,y+h-.27,.086,trim,s-width*.5,s+width*.5)
   w.profile(g,[[-.043,y+h+.067],[d+reach,y+h+.067,0x89b4da],
      [d+reach,y+h+.206,white],[-.043,y+h+.206,white]],a,c)
   return
 }
 const q=w.base(m.b,s,d,y)
 door(q,width,0,navy,trim,h,0)
 q.box(0,h+.139,(reach-.063)*.5,span,.139,reach+.063,white,'coat')
 if(roof)q.box(0,h+.063,reach-.058,2.923,.038,.047,0xffe9a5,'lit')
}
function lunchTable(m,w,s,y,depth,id){
 const {b,lod}=m
 const xy=w.pos(s,depth,y)
 const tint=shade[id%4]
 parasol(m,...xy,2.899,1.237,tint,0xfff1cd,.761*id)
 if(lod)return
 const q=w.base(b,s,depth,y)
 const h=v=>plus(xy,[0,v,0])
 m.pipe(h(.718),h(.812),.569,0xe7c599,pearl,10,.584,true)
 m.pipe(h(.087),h(.744),.066,0x65839a,satin,5)
 for(const side of [-1,1]){
    const x=side*.948
    q.box(x,.471,0,.481,.105,.511,white,'coat')
    q.box(x+side*.238,.739,0,.087,.487,.484,tint,'coat',0,-side*.107)
    for(const k of [-1,1]){
       q.line([x+side*.232,.003,k*.218],[x+side*.189,.561,k*.171],.027,navy,'metal')
       q.line([x-side*.231,.003,k*.219],[x-side*.168,.448,k*.177],.027,navy,'metal')
    }
 }
}
function bed(m,w,a,c,y,depth,seed){
 const g=m.page(stone)
 const back=s=>depth(s)-1.013,front=s=>depth(s)-.322
 w.profile(g,[[front,y],[front,y+.519,white],[back,y+.519,0x437653],[back,y,0xc4d9da]],a,c)
 for(const s of [a,c]){
    const A=w.pos(s,back(s),y),B=w.pos(s,front(s),y)
    const C=plus(B,[0,.519,0]),D=plus(A,[0,.519,0])
    if(s===a)g.quad(A,B,C,D,white)
    else g.quad(B,A,D,C,white)
 }
 const n=Math.ceil((c-a)/(m.lod?2.353:.911))
 for(let j=0;j<n;j++){
   const s=lerp(a,c,(j+.5)/n)
   const p=w.pos(s,depth(s)-.672,y+.433)
   foliage(m,...p,m.lod?2.231:1.219,.737+.331*sin(2.21*j+seed),seed+j)
   if(!m.lod&&j%2===0){
      const q=w.base(m.b,s,depth(s)-.329,y+1.008+.187*sin(2.21*j+seed))
      q.put('globe',0,0,0,.34,.239,.288,j%4?0xff6c89:0xffcc4d,'coat')
   }
 }
}
function landing(m,w,a,c,y,width,id){
 const {b,lod}=m
 const at=t=>lerp(a,c,t)
 const t=s=>(s-a)/(c-a)
 const bulge=s=>Math.max(0,sin(P*t(s)))**1.117
 const depth=s=>.471+width*bulge(s)*(.917+.09*sin(T*t(s)+id))
 const bottom=s=>y-.632-.218*bulge(s)*(.71+.26*cos(T*2*t(s)))
 const g=m.page()
 const opt={arcStep:lod===2?5.186:lod?3.541:1.693}
 if(lod===2){
    w.band(g,depth,bottom,depth,y,white,a,c,opt)
    w.band(g,depth,y,-.026,y,0xd9ddce,a,c,opt)
    return
 }
 const rows=[[-.081,bottom],[s=>depth(s)-.203,bottom,0x96b6c4],
   [s=>depth(s)-.058,s=>bottom(s)+.084,0xdaecf4],
   [depth,s=>bottom(s)+.166,white],[depth,y-.087,white],
   [s=>depth(s)-.129,y,white],[-.081,y,0xd4b68f]]
 w.profile(g,rows,a,c,opt)
 const face=s=>depth(s)+.016
 w.band(m.page(tube),face,s=>bottom(s)+.229,face,s=>bottom(s)+.295,id%2?0x74efff:0xffda88,a,c,opt)
 for(const s of [a,c]){
    const v=h=>typeof h==='function'?h(s):h
    const p=rows.map(([d,ht])=>w.pos(s,v(d),v(ht)))
    for(let k=1;k<p.length-1;k++){
       if(s===a)g.tri(p[0],p[k],p[k+1],white)
       else g.tri(p[0],p[k+1],p[k],white)
    }
    const d=depth(s)-.191
    const trim=w.base(b,s,.5*d,y)
    trim.box(0,.546,0,.083,1.092,d+.139,white,'coat')
 }
 glassrail(m,w,a,c,y,s=>depth(s)-.191,0x50a8ce,1.092,1.765)
 diningDoor(m,w,at(.5),y)
 for(const side of [-1,1]){
    const left=side<0
    bed(m,w,at(left?.156:.671),at(left?.327:.844),y,depth,24+id*7+(left?1:2))
    const u=at(left?.412:.588)
    lunchTable(m,w,u,y,.495*depth(u),id*2+(left?2:1))
    if(!lod){
       const p=at(left?.273:.727)
       const toe=w.pos(p,.034,bottom(p)-1.297)
       m.pipe(toe,w.pos(p,depth(p)-.431,bottom(p)+.047),.109,white,pearl,6,.077)
    }
 }
}
export function overlook(m,w,north,first,roof,levels){
 const deck=j=>lerp(first,roof,j/levels)+.321
 if(north)landing(m,w,14.713,34.474,deck(2),2.981,3)
 else{
   landing(m,w,107.974,141.267,deck(2),3.417,0)
   landing(m,w,109.723,132.146,deck(3),3.093,1)
   landing(m,w,3.846,25.939,deck(2),2.988,2)
 }
}

// In skyline view each group becomes a single open fan and a stem. It
// uses the same trunk centre and pitch as the high-detail palm.
function palmSilhouette(m,base,h,angle){
 const [x,y,z]=base
 const tip=[x+.133*h*cos(angle),y+h*.708+.551,z+.133*h*sin(angle)]
 m.pipe(base,tip,.157,0x896448,stone,3,.108)
 const g=m.page(leaf)
 for(let i=0;i<5;i++){
    const a=angle+T*i/5
    const p=(t,d,r)=>[tip[0]+h*r*cos(t),tip[1]+h*d,tip[2]+h*r*sin(t)]
    const l=p(a-.392,.073,.405),r=p(a+.371,-.147,.526)
    g.tri(tip,r,l,i%2?0x82bb30:0x61aa3e)
    g.tri(tip,l,r,0x428648)
 }
}
export function roofPark(m,w,y,north){
 const {lod}=m
 const spans=north?[[8,51],[55,115],[124,167]]:[[5,57],[62,123],[133,185]]
 for(const [a,c]of spans){
   if(lod<2)planters(m,w,a,c,y,-1.03,a,true)
   const count=Math.round((c-a)/9.36)
   for(let j=0;j<count;j++){
      const s=lerp(a,c,(j+.42)/count)
      const angle=2.373*j+a
      const wave=sin(1.69*j+a)
      const high=north?3.196+.339*wave:4.569+.519*wave
      if(lod===2){
         if(a<124&&j%2===0)palmSilhouette(m,w.pos(s,-1.46,y),high,angle)
         if(a<124)foliage(m,...w.pos(s+.91,-2.362,y),3.993,1.414+.573*wave,a+j)
         continue
      }
      terracePalm(m,...w.pos(s,-1.46,y+.551),high,angle)
      if(a<124){
         const p=w.pos(s+1.136,-1.489,y+.518)
         foliage(m,...p,lod?2.836:2.516,1.513+.294*cos(angle),j+a+9)
      }
   }
 }
 if(lod===2)return
 if(lod){
   w.panel(m.page(satin),-.132,y+.084,.894,0x73b8d6)
   w.panel(m.page(),-.117,y+.978,.133,white)
 }else guard(m,w,0,w.L,y,-.13)
 // Tables tucked into the west arc stay behind the shore-side planters.
 // Leave the doors at both ends and the two wing-support lines clear.
 const tables=north?[146.561,153.126,159.743]:[162.21,168.94,175.633]
 for(const [i,s]of tables.entries())lunchTable(m,w,s,y,-4.363,2+i)
}
