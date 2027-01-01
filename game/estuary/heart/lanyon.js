// The record label headquarters. At night a pair of restrained navigation
// lights marks the lifted canopy tips and the recessed roof monitor traces
// a small circular score, visible from cruise altitude over the bay.
import {Walk,P,T,sin,cos,lerp,point,oval,white,pearl,satin,tube,bronze,clearPane} from './form.js'
import {Shaft,station} from './riser.js'
import {lobby,entrance,offset,goldWave,glassrail} from './concourse.js'
import {cutGlass,letters} from './retail.js'
import {planters,foliage} from './sail.js'

const floor=4.788,base=10.023,monitor=54.956
const gold=0xffca78,ice=0x5ad7e8,dark=0x103465
const ridge=u=>59.741+3.349*cos(2*T*u-1.184)+.068*sin(T*u*3-.321)
function profile(u,y,d){
 const t=(y-base)/(monitor-base)
 const lift=sin(P*t),angle=.029+.147*t
 const wave=.579*sin(T*u*3+.487)
 return station(u,d,287.802+1.033*t,-231.41-.781*lift,
   11.719-1.231*t+wave,11.435-1.739*t+wave,.811+.061*t,angle,y)
}
function podium(m,w){
 const {b,lod}=m
 const west=w.nearest(274,-231.67)
 const s=lobby(m,w,floor,0x2b688d,gold,white,west,2.717)
 entrance(m,w,s,0,3.692,'澜音总部',ice,3.681)
 entrance(m,w,west,0,2.89,'创意工坊',gold,3.681)
 cutGlass(m,w,0,floor,base,1,2.496,0x285c94)
 const g=m.page()
 m.cap(w.loop,base,0xe2e9df)
 if(lod===2){
   w.panel(g,.114,base-.672,.672,white)
   return
 }
 w.profile(g,[[0,base-.687],[.547,base-.687,0x8fa4c6],
   [.643,base-.573,white],[.643,base-.092,white],[.527,base,white],[0,base,white]])
 w.panel(m.page(tube),.654,base-.465,.058,0x7fc4e1)
 glassrail(m,w,0,w.L,base,-.139,0x4398bb,1.069,1.858)
 const logo=w.nearest(285.137,-217.482)
 const front=w.base(b,logo,.169)
 front.box(0,7.212,.042,11.645,2.78,.497,dark,'coat')
 letters(front,'澜音总部',1.213,7.227,.468,7.058,1.581,white,.127,lod)
 goldWave(m,w,logo-3.958,7.224,2.249,1.802,.556,gold)
 const n=lod?16:33
 for(let j=0;j<n;j++){
    const s=w.L*j/n
    if(Math.abs(w.delta(s,logo))<5.973)continue
    const q=w.base(b,s,.192)
    q.box(0,7.281,.037,.202,4.871,.429,white,'coat',.236)
    if(!lod)q.box(.084,7.268,.279,.061,3.89,.049,bronze,'metal')
 }
 if(!lod){
    for(const f of w.frames){
       if(f.w<10.76)continue
       const a=f.s+1.672,c=f.s+f.w-1.372
       planters(m,w,a,c,base,-.512,Math.round(c))
    }
 }
}
// Listening terraces occupy the three wider bays between the six long
// vertical fins. The slab returns into the glass at its two pointed ends.
function balcony(m,level,from,to,light){
 const {lod}=m
 const y=lerp(base,monitor,level/12)
 const body=m.page(),metal=m.page(satin),edge=m.page(tube)
 const panes=lod?metal:m.page(clearPane)
 const section=t=>{
   const span=sin(P*t)
   const radius=.277+1.816*span**1.18
   const u=lerp(from,to,t)
   const place=(d,h)=>profile(u,y+h,d)
   return [
     place(-.129,-.331),place(radius-.094,-.331),
     place(radius,-.207),place(radius,.063),
     place(radius-.061,.158),place(-.149,.158),
     place(radius-.131,.16),place(radius-.131,1.191),
     place(radius-.159,1.194),place(radius+.013,-.146),place(radius+.013,-.066),
     place(radius-.131,1.131),place(radius-.163,.509),place(radius-.837,.509),
     place(radius-.831,.163)
   ]
 }
 const n=[15,9,5][lod]
 let a=section(0)
 for(let j=1;j<=n;j++){
    const c=section(j/n)
    const band=(g,i,k,tint)=>g.quad(a[i],c[i],c[k],a[k],tint)
    band(body,0,1,0x7fa4b3)
    band(body,1,2,0xbecfda)
    band(body,2,3,white)
    band(body,3,4,white)
    band(body,4,5,0xe0ccb2)
    if(lod<2){
       band(panes,6,lod?11:7,lod?0x3e8ca4:0x3c90b7)
       band(edge,9,10,light)
       if(lod)band(body,11,7,white)
       else{
          m.pipe(a[8],c[8],.063,white,pearl,5)
          m.pipe(c[6],c[8],.048,0xe6b36c,satin,4)
       }
       // A planted trough sits behind the balustrade, leaving the middle
       // free. Its width retreats into the wall at each end.
       band(metal,6,12,0x6a9daa)
       band(body,12,13,0x416655)
       band(body,13,14,0xb7c8be)
    }else band(metal,6,7,0x3d83a6)
    if(j===1||j===n){
      const row=j===1?a:c
      for(let k=1;k<5;k++){
        if(j===1)body.tri(row[0],row[k],row[k+1],white)
        else body.tri(row[0],row[k+1],row[k],white)
      }
    }
    a=c
 }
 if(lod===2)return
 const plants=lod?5:10
 for(let i=0;i<plants;i++){
   const t=lerp(.186,.814,(i+.5)/plants)
   const p=profile(lerp(from,to,t),y+.446,1.816*sin(P*t)**1.18-.164)
   foliage(m,...p,lod?2.136:1.111,.568+.316*cos(i*.83+level)**2,i+level)
 }
}
function canopy(m,side){
 const n=[18,11,6][m.lod]
 const steps=m.lod===2?1:3
 const {b,lod}=m,g=m.page(),soffit=m.page(satin),light=m.page(tube)
 const curve=(t,v,h=0)=>{
    const spread=sin(P*t)
    const u=.5*side-.095+t*.359+v*.021*spread
    const width=(1.54+.92*spread)*(.412+.588*spread)
    return profile(u,ridge(u)-1.817+v*(1.636+1.248*spread)+h,-.056+v*width)
 }
 for(let j=0;j<n;j++){
   const a=j/n,c=(j+1)/n
   for(let i=0;i<steps;i++){
      const l=i/steps,r=(i+1)/steps
      const A=curve(a,l),B=curve(c,l),C=curve(c,r),D=curve(a,r)
      const strip=i===1&&steps>1&&j>1&&j<n-2
      const upper=strip?soffit:g
      upper.quad(D,C,B,A,strip?(j%4===0?0x49b4dc:0x278db9):i===steps-1?white:0xe2f0f2)
      if(lod===2)continue
      const p=curve(a,l,-.243),q=curve(c,l,-.243),u=curve(c,r,-.243),v=curve(a,r,-.243)
      soffit.quad(p,q,u,v,i===0?0xd09a56:i===1?0x4a7fad:0x9dc7de)
      if(strip&&!lod)m.pipe(C,D,.041,0xf5dfb0,satin,4)
      if(j===0)g.quad(p,v,D,A,white)
      if(j===n-1)g.quad(u,q,B,C,white)
      if(lod===0&&i===0)m.pipe(q,curve(c,1,-.267),.062,gold,satin,5)
   }
   const A=curve(a,1,-.243),B=curve(c,1,-.243)
   g.quad(A,B,curve(c,1),curve(a,1),white)
   // Keep the underwing strip in every LOD. It is the sole bright line
   // on the upper assembly at skyline distance.
   light.quad(curve(a,1.012,-.226),curve(c,1.012,-.226),
              curve(c,1.012,-.066),curve(a,1.012,-.066),side?0x74ccff:0x73f3eb)
   if(!lod&&j%3===0){
      const base=curve(a,0,-1.692)
      m.pipe(base,curve(a,.821,-.23),.121,white,pearl,6,.062)
   }
 }
 const peak=curve(.49,.961,-.03)
 const t=[peak[0],65.22,peak[2]]
 m.pipe(peak,t,.067,dark,satin,lod?4:6)
 if(!lod)b.rod(t[0],t[1]-.149,t[2],.21,.116,0xc98341,'metal')
 b.put(lod?'globe':'ball',...t,.311,.373,.311,side?0xff6943:0xffb766,'neon')
 b.anchor('light',...t,0,{fixture:'neon',color:side?0xff6f4a:0xffc373,power:.943,reach:2.49})
}
function roofLight(m,shaft){
 const n=[40,22,12][m.lod],x=288.762,z=-231.425
 const y=monitor
 const loop=r=>oval(x,z,r,r,n).reverse()
 m.cap(shaft.loop(y),y,0x7f9bb6)
 const g=m.page(),glass=m.page(satin),light=m.page(tube)
 const a=loop(6.621),b=loop(6.328),c=loop(3.682),d=loop(3.221)
 g.loft(a,b,y,y+.621,white)
 glass.loft(b,c,y+.621,y+2.682,0x1e81b2)
 light.loft(c,d,y+2.682,y+2.726,0x7bc8eb)
 g.cap(d,y+2.726,0x263d61)
 if(m.lod===2)return
 const line=loop(7.272)
 const inner=loop(7.188),outer=loop(7.357)
 glass.loft(outer,outer,y,y+.111,dark)
 glass.loft(outer,inner,y+.111,y+.111,dark)
 glass.loft(inner,inner,y+.111,y,dark)
 for(let i=0;i<n;i++){
   const j=(i+1)%n
   m.pipe(point(b[i],y+.672),point(c[i],y+2.69),.046,white,pearl,4)
   m.pipe(point(line[i],y+.144),point(line[j],y+.144),.066,i%4===0?gold:ice,tube,4)
   if(!m.lod&&i%2===0){
      const direction=k=>[x+(line[i][0]-x)*k,y+.091,z+(line[i][1]-z)*k]
      m.pipe(direction(.939),direction(1.129+.075*sin(i*.437)),.057,white,pearl,4)
   }
 }
 if(!m.lod){
    const high=y+2.759
    for(let i=-4;i<=4;i++){
       const X=x+.544*i,L=.631+.787*cos(i*.537)
       m.pipe([X,high,z-L],[X,high,z+L],.072,i?0x6dd1db:gold,tube,5)
    }
 }
}
export function labelTower(m){
 const {h,lod}=m
 podium(m,new Walk(h.outline))
 const shaft=new Shaft(m,profile,[46,26,15][lod])
 const g=m.page(),silver=m.page(satin)
 const tier=lerp(base,monitor,.5),rows=lod===2?1:lod?3:6
 shaft.skin(0x184c97,41,6,rows,base,tier)
 shaft.skin(0x459abb,41,6,rows,tier,monitor)
 shaft.skin(0x459abb,41,2,lod?1:3,monitor,ridge)
 shaft.band(silver,ridge,-.251,monitor,-.251,0x4d8299)
 shaft.band(g,offset(ridge,-.548),.188,ridge,.188,white)
 shaft.band(g,ridge,.188,ridge,-.251,white)
 if(lod<2){
   // On a low approach the far wing is seen from within the crown.
   // Finish its reverse face as a fluted acoustic wall and a bronze lip.
   shaft.band(silver,offset(ridge,-.119),-.287,offset(ridge,-.397),-.287,0xe5ae65)
   shaft.band(m.page(tube),offset(ridge,-.407),-.311,offset(ridge,-.521),-.311,ice)
   for(let j=0;j<shaft.n;j++){
      if(lod&&j%2)continue
      const u=j/shaft.n
      const h=ridge(u)
      const p=profile(u,monitor,-.309),q=profile(u,h-.551,-.309)
      m.pipe(p,q,j%3===0?.108:.064,j%3===0?0x92bfd8:0x7e99be,satin,4)
   }
 }
 for(let j=1;j<=12;j++){
    const y=lerp(base,monitor,j/12)
    if(j%3===0){
       shaft.band(g,y-.459,.223,y,.223,white)
       if(!lod){
         shaft.band(g,y,.223,y,0,white)
         shaft.band(silver,y-.459,.018,y-.459,.223,0x6495bd)
       }
    }else if(!lod)shaft.band(silver,y-.119,.064,y+.061,.064,0x80b4db)
 }
 for(const u of [.127,.213,.445,.531,.801,.921]){
    const axis=t=>u+.038*sin(P*t+.462)
    shaft.sweep(axis,.0057,base,offset(ridge,-.423),.466,white,lod===2?4:lod?7:13,ice)
 }
 if(!lod)for(let j=0;j<21;j++)shaft.sweep((j+.361)/21,.000827,base,offset(ridge,-.602),.098,
      0x65a5c6,11,null,-.035,satin)
 balcony(m,3,.972,1.068,gold)
 balcony(m,6,.585,.787,ice)
 balcony(m,9,.254,.442,gold)
 roofLight(m,shaft)
 canopy(m,0)
 canopy(m,1)
}
