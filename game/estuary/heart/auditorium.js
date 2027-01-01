import {Walk,curtain,P,T,sin,cos,lerp,plus,blend,unit,sub,pearl,satin,stone,tube,white,navy,aqua,bronze} from './form.js'
import {moonSeal,musicStaff} from './lunette.js'
import {poster} from './programme.js'
import {cutGlass,letters,door} from './retail.js'

// A recital hall in the existing crescent. The inner and outer strings
// share the same radial divisions: the roof and portal columns spring
// from those divisions, even when corners are not parallel in world space.
const roofGlass=[0x14b6d5,0x31abc0,0x367dc5,0x2093cc,0x44c6d1,0x378cc6]
function hall(m,w){
 const {lod,b}=m,N=w.loop.length/2-1
 const frame=m.page(pearl),glass=m.page(satin)
 const low=4.96
 const base=t=>11.36+5.04*sin(P*t)+1.83*cos(t*T*2+.24)
 const station=(i,v,y)=>{
    const a=w.loop[i],q=w.loop[2*N+1-i]
    return [lerp(a[0],q[0],v),y,lerp(a[1],q[1],v)]
 }
 const roof=(i,u,v,h=0)=>{
    const y=lerp(base(i/N),base((i+1)/N),u)
    const wave=sin(P*u)
    const crown=wave*(1.23+1.342*sin(P*v)+.161*sin(i*1.937))+
          .752+1.214*sin(P*v)+.146*cos(T*v)
    const roofY=y+crown+h
    const a=station(i,v,roofY),q=station(i+1,v,roofY)
    return [lerp(a[0],q[0],u),roofY,lerp(a[2],q[2],u)]
 }
 const ceiling=(i,u,v,h=0)=>{
    const y=lerp(base(i/N),base((i+1)/N),u)+h
    const a=station(i,v,y),q=station(i+1,v,y)
    return [lerp(a[0],q[0],u),y,lerp(a[2],q[2],u)]
 }
 const extent=[-.138,1.109]
 const uSteps=lod===2?3:lod===1?5:10
 const rad=lod===2?[0,.5,1]:lod===1?[0,.16,.558,.84,1]:[0,.082,.164,.279,.378,.49,.603,.735,.854,.929,1]
 const vSteps=rad.map(t=>lerp(extent[0],extent[1],t))
 for(let i=0;i<N;i++){
   const lo=base(i/N),hi=base((i+1)/N)
   const lower=lod===2?0:low
   // The main lights are tinted glass below a dark bronze acoustic veil.
   for(const side of [0,1]){
     const a=station(i,side,lower),b=station(i+1,side,lower),c=station(i+1,side,hi),d=station(i,side,lo)
     const panel=m.page(curtain,0x44a7cb)
     const u=i*3,v=i*3+3,uv=[[u,0],[v,0],[v,(hi-lower)/3.26],[u,(lo-lower)/3.26]]
     if(side)panel.quad(b,a,d,c,white,[uv[0],uv[1],uv[3],uv[2]])
     else panel.quad(a,b,c,d,white,uv)
   }
   if(!i||i===N-1){
     const j=i?N:0,y=i?hi:lo
     const a=station(j,0,lower),b=station(j,1,lower),c=station(j,1,y),d=station(j,0,y)
     if(i)frame.quad(a,b,c,d,white)
     else frame.quad(b,a,d,c,white)
   }
   if(lod<2){
     frame.quad(ceiling(i,0,extent[0]),ceiling(i,0,extent[1]),ceiling(i,1,extent[1]),ceiling(i,1,extent[0]),0xe3c093)
   }
   for(let j=0;j<uSteps;j++){
      const a=j/uSteps,c=(j+1)/uSteps
      for(let r=1;r<vSteps.length;r++){
        const low=vSteps[r-1],up=vSteps[r]
        // Centred ribbon skylights. The amber seams and cross-bars are
        // attached to these exact cell boundaries at every level of detail.
        const run=lod===2||r>1&&r<vSteps.length-1
        const centre=lod===0?j===4||j===5:j===Math.floor(uSteps*.5)
        const pane=run&&centre&&(lod!==2||i%2===0)
        const tint=roofGlass[(i+(r>vSteps.length*.5?2:0))%roofGlass.length]
        const shade=pane?tint:(j<.5*uSteps?white:0xe1f0f8)
        const finish=pane?glass:frame
        const A=roof(i,a,low),B=roof(i,c,low),C=roof(i,c,up),D=roof(i,a,up)
        finish.quad(A,B,C,D,shade)
        if(pane&&!lod){
           const edge=j===4?A:B,end=j===4?D:C
           m.pipe(plus(edge,[0,.039,0]),plus(end,[0,.039,0]),.069,0xffcf7d,satin,4)
           if(j===4)m.pipe(plus(B,[0,.03,0]),plus(C,[0,.03,0]),.039,0x83ecff,tube,4)
           m.pipe(plus(A,[0,.017,0]),plus(B,[0,.017,0]),.038,white,pearl,4)
        }
      }
      for(const side of [0,1]){
        const v=extent[side],A=ceiling(i,a,v),B=ceiling(i,c,v)
        const C=roof(i,c,v),D=roof(i,a,v)
        const ridge=(1<=j&&j<uSteps-1&&Math.abs((a+c)*.5-.5)<.211)
        const fascia=ridge?roofGlass[i%roofGlass.length]:white
        if(side)frame.quad(B,A,D,C,fascia)
        else frame.quad(A,B,C,D,fascia)
        if(lod===0){
           m.pipe(C,D,.059,bronze,satin,5)
           m.pipe(plus(A,[0,.045,0]),plus(B,[0,.045,0]),.059,0xffcb69,tube,5)
        }
      }
   }
   if(!i||i===N-1){
     const t=i?1:0
     for(let r=1;r<vSteps.length;r++){
       const a=ceiling(i,t,vSteps[r-1]),b=ceiling(i,t,vSteps[r])
       const c=roof(i,t,vSteps[r]),d=roof(i,t,vSteps[r-1])
       if(i)frame.quad(a,b,c,d,white)
       else frame.quad(b,a,d,c,white)
     }
   }
   if(lod===0){
      for(let r=1;r<vSteps.length;r++){
       const a=roof(i,0,vSteps[r-1],.071),c=roof(i,0,vSteps[r],.071)
       m.pipe(a,c,.067,0xffe2ab,satin,5)
      }
   }
   musicStaff(m,ceiling,i,N)
   if(lod===2)continue
   // Diagonal tapering piers on the inner sweep suggest harp strings.
   const inc=(side,steps)=>{
      const out=side?1.032:-.042
      for(let k=0;k<steps;k++){
         const degree=(k+.5)/steps
         const end=ceiling(i,degree,out)
         const start=ceiling(i,lerp(degree,.5,.426),out)
         start[1]=low
         const light=k===0
         m.pipe(start,end,light?.111:.05,light?white:0xcb945c,light?pearl:satin,lod?4:6,.073)
         if(!lod&&k%2===1){
           // The luminous insert follows the taper of the bronze support.
           // A world-Y offset would place part of it behind the inclined rod.
           const ray=unit(...sub(ceiling(i,degree,1),ceiling(i,degree,0)))
           const line=t=>plus(blend(start,end,t),ray,(side?1:-1)*lerp(.048,.071,t))
           const pulse=.5+.5*sin(T*(i+degree)/N*4+.471)
           m.pipe(line(.109+.157*pulse),line(.767-.199*pulse),.024,aqua,tube,5)
         }
      }
   }
   inc(0,lod?1:4);inc(1,lod?2:7)
   for(const v of [0,1]){
     const depth=v?1.018:-.025
     const axis=station(i,depth,0)
     const middle=station(i,depth,low)
     m.pipe(axis,middle,.151,white,pearl,lod?4:7,.227)
     if(!lod){
       m.pipe(plus(axis,[0,.24,0]),plus(axis,[0,.68,0]),.221,bronze,satin,6)
       const hinge=ceiling(i,0,depth)
       m.pipe(middle,hinge,.205,white,pearl,6,.246)
       m.pipe(plus(hinge,[0,-2.1,0]),ceiling(i,.224,depth+(v?.062:-.083)),.077,white,pearl,5)
     }
     if(i===N-1){
       const foot=station(N,depth,0),corner=station(N,depth,hi)
       m.pipe(foot,corner,.129,white,pearl,lod?4:6,.183)
       if(!lod)m.pipe(plus(foot,[0,.24,0]),plus(foot,[0,.68,0]),.159,bronze,satin,6)
     }
   }
 }
}

export function crescent(m){
 const w=new Walk(m.h.outline)
 const {b,h,lod}=m
 hall(m,w)
 moonSeal(m,w,false)
 moonSeal(m,w,true)
 if(lod<2){
   w.panel(m.page(stone),0,0,.27,navy)
   cutGlass(m,w,0,.27,4.96,1,1.78,0x4a9fbd)
   w.profile(m.page(),[[0,4.526],[.84,4.526,0xbb995e],[.84,4.96,white],[0,4.96,white]])
   w.panel(m.page(tube),.854,4.58,.082,0xffcf6d)
   const s=w.nearest(...h.entry)
   const bay=i=>w.frames[i].s+w.frames[i].w*.5
   const axis=bay(4)
   // Centre each additional portal between the tapered piers. The civic
   // address stays on the south-east road and the lobby faces the fountain.
   const entrances=[s,axis,bay(14),bay(30)]
   const N=w.loop.length/2-1
   // Foyer windows flank the real doors. The centre of the public view
   // remains unoccupied, with small illuminated playbills at the jambs.
   for(let j=0;j<w.frames.length;j++){
      const f=w.frames[j]
      if(j===N||j===w.frames.length-1||(j%3!==1&&j!==3&&j!==5))continue
      const p=f.s+f.w*.5
      if(entrances.some(u=>Math.abs(w.delta(u,p))<3.172))continue
      const id=j===3?0:j===5?3:Math.floor(j/3)%4
      poster(m,w,p,2.374,2.643,id,.246)
   }
   for(const u of entrances){
     const q=w.base(b,u,.068)
     const main=u===axis
     const spread=main?6.277:5.176
     const reach=main?2.087:1.766
     door(q,main?4.218:3.477,0,navy,0xffbd38,3.461,lod)
     q.box(0,3.696,(reach-.205)*.5,spread,.17,reach+.205,white,'coat')
     if(main){
       q.box(0,4.147,.099,5.311,.682,.283,navy,'coat')
       letters(q,'弦月厅',0,4.152,.325,1.692,.43,0xffdea4,.087,lod)
       if(!lod)for(const k of [-1,1]){
          q.box(k*1.858,4.147,.268,1.201,.036,.052,bronze,'brass')
          q.box(k*1.091,4.147,.274,.081,.081,.052,0xffee95,'lit',0,P*.25)
          q.box(k*2.487,1.816,.074,.169,3.634,.468,white,'coat')
          q.box(k*2.487,1.816,.323,.074,3.021,.031,bronze,'metal')
       }
     }
     if(!lod){
       q.box(0,3.592,reach-.091,spread-.137,.054,.093,0xffdf8a,'lit')
       for(const k of [-1,1]){
          const x=k*(spread*.5-.527)
          q.line([x,3.735,reach-.376],[x,4.492,.141],.038,bronze,'metal')
       }
     }
     q.anchor('light',0,3.237,1.362,0,{fixture:'canopy',color:0xffdea1,power:3.278,reach:5.76})
   }
   const portal=w.base(b,117.067,.112)
   portal.box(0,6.909,.089,9.65,2.71,.203,navy,'coat')
   letters(portal,'弦月厅',0,6.961,.356,6.61,1.795,0xffdf95,.181,lod)
   const title=w.base(b,axis,1.153,8.119)
   title.box(0,0,.106,15.181,2.832,.242,navy,'coat')
   if(!lod)for(const k of [-1,1]){
      title.box(0,k*1.367,.242,15.192,.069,.081,0xffcd6f,'metal')
      title.box(k*5.25,0,-.512,.183,2.331,1.057,navy,'metal')
      for(let j=0;j<4;j++)title.box(k*(6.431+j*.279),0,.271,.079,.36+.223*j,.083,j%2?0xffc059:0x62d8ed,'lit')
   }
   letters(title,'潮音艺术中心',0,.034,.391,12.341,1.641,white,.17,lod)
 }
}
