// Waterfront amphitheatre and the adjacent open sail garden. Each row
// is drawn between the two surveyed arcs. The central aisle takes two
// steps per seat riser, with physical contact at each change in level.
import {P,T,sin,cos,lerp,blend,plus,white,pearl,satin,stone,tube,membrane} from './form.js'
import {garden} from './bouquet.js'

const sand=0xe5c49b,slate=0x35617a,brass=0xc18546,ice=0x6ce2ed
export function seating(m,w,points){
 const {b,lod}=m
 const end=points.length*.5-1
 const v=(i,t,y=0)=>{
    const outer=points[i],inner=points[points.length-i-1]
    return [lerp(inner[0],outer[0],t),y,lerp(inner[1],outer[1],t)]
 }
 const deck=m.page(stone),frame=m.page()
 const rise=.403
 const aisle=i=>i===8||i===9
 const row=(i,k)=>k<0?0:rise*(aisle(i)?(k+1)*.5:Math.floor(k*.5)+1)
 for(let i=0;i<end;i++){
   const move=aisle(i)
   for(let j=0;j<6;j+=move?1:2){
     const a=j/6,c=(j+(move?1:2))/6
     const height=row(i,j),start=row(i,j-1)
     const l=v(i,a,height),r=v(i+1,a,height)
     const p=v(i,c,height),q=v(i+1,c,height)
     deck.quad(l,r,q,p,move?0xeee6d9:i%2?0xd39766:0xc78e64)
     frame.quad(v(i,a,start),v(i+1,a,start),r,l,white)
     if(c===1)frame.quad(v(i+1,c),v(i,c),p,q,slate)
     if(!i)frame.quad(v(i,a),l,p,v(i,c),white)
     if(i===end-1)frame.quad(v(i+1,c),q,r,v(i+1,a),white)
     if(!move&&(i===7||i===10)){
        const edge=i===7?8:10
        const lo=height-rise*.5,t=a+.5/3
        const A=v(edge,a,lo),B=v(edge,t,lo),C=v(edge,t,height),D=v(edge,a,height)
        if(i===7)frame.quad(A,B,C,D,white)
        else frame.quad(B,A,D,C,white)
     }
     const center=blend(blend(l,r,.5),blend(p,q,.5),.5)
     const width=Math.hypot(r[0]-l[0],r[2]-l[2])
     const yaw=Math.atan2(l[2]-r[2],r[0]-l[0])
     b.solid(center[0],center[2],width+.026,(c-a)*2.993,height,0,'amphi.step',yaw)
     if(move&&lod===0)m.pipe(l,r,.023,0xffe197,tube,4)
     if(!move&&lod<2){
        m.pipe(l,r,.031,white,pearl,5)
        if(!lod)for(let k=1;k<5;k++){
          const t=lerp(a,c,k/5)
          m.pipe(v(i,t,height+.002),v(i+1,t,height+.002),.009,0x915435,satin,4)
        }
     }
     if(j===0&&!move&&i%2===1){
        const middle=blend(l,r,.5)
        const seat=b.at(middle[0],0,middle[2],yaw)
        seat.anchor('bench',0,0,-.251,0,{action:'sit',seatHeight:height,title:'看潮轮喷泉'})
     }
   }
   const top=rise*3
   const left=v(i,.943,top+.869),right=v(i+1,.943,top+.869)
   const mid=blend(left,right,.5)
   const angle=Math.atan2(left[2]-right[2],right[0]-left[0])
   b.solid(mid[0],mid[2],1.28,.117,.905,top,'amphi.rail',angle)
   m.pipe(left,right,.059,white,pearl,lod?4:6)
   if(lod===0)m.pipe(plus(left,[0,-.38,0]),plus(right,[0,-.38,0]),.031,brass,satin,5)
   if(i%2===0)m.pipe(v(i,.943,top),left,.062,slate,satin,5)
   if(i===end-1)m.pipe(v(i+1,.943,top),right,.062,slate,satin,5)
 }
}
const warm=[0xff813b,0xffad39,0xff6860,0xff9941,0xffc765,0xff8053]
function shade(m){
 const {b,lod}=m
 const n=[28,14,7][lod],k=[5,3,1][lod]
 const cloth=m.page(membrane),edge=m.page()
 const point=(t,u,under=0)=>{
    const a=(t-.5)*2.724
    const x=6.82*cos(a)*u,z=13.774*sin(a)
    const y=4.816+.88*u*u+.717*sin(a*2.106+u*.876)+.318*cos(3.413*a-u)+.548*Math.abs(u)
    return [x,y+under,z]
 }
 for(let side of [-1,1]){
   const arc=(t,u,y=0)=>point(t,side*(.097+.878*u),y)
   for(let i=0;i<n;i++){
     const a=i/n,c=(i+1)/n
     for(let j=0;j<k;j++){
       const u=j/k,v=(j+1)/k
       const paint=side===1?(i+2*j)%warm.length:(i+6-j)%warm.length
       const l=arc(a,u),r=arc(c,u),p=arc(a,v),q=arc(c,v)
       const L=arc(a,u,-.104),R=arc(c,u,-.104),A=arc(a,v,-.104),B=arc(c,v,-.104)
       const top=(a,b,c,d)=>{
         cloth.tri(a,b,c,warm[paint])
         cloth.tri(a,c,d,warm[(paint+1)%warm.length])
       }
       if(side===1){
         top(l,r,q,p);top(A,B,R,L)
       }else{
         top(p,q,r,l);top(L,R,B,A)
       }
       if(!i||i===n-1){
         const t=i===0?a:c
         const l=arc(t,u,-.104),r=arc(t,v,-.104),p=arc(t,u),q=arc(t,v)
         if((!i)===(side<0))edge.quad(l,r,q,p,white)
         else edge.quad(r,l,p,q,white)
       }
       if(lod===0&&i%2===0){
          m.pipe(L,A,.046,white,pearl,5)
          if(j%2===0)m.pipe(L,B,.022,0xffedb6,satin,4)
       }
     }
     for(const j of [0,1]){
        const top=arc(a,j),end=arc(c,j),l=arc(a,j,-.104),r=arc(c,j,-.104)
        if(!!j===(side===1))edge.quad(r,l,top,end,white)
        else edge.quad(l,r,end,top,white)
        if(lod<2){
          m.pipe(l,r,.118,white,pearl,lod?4:6)
          if(!lod)m.pipe(arc(a,j,-.219),arc(c,j,-.219),.027,0xffe384,tube,4)
        }
     }
     if(!lod&&i%3===0)m.pipe(point(a,-.097,-.071),point(a,.097,-.071),.06,white,pearl,5)
   }
   for(const t of [.23,.5,.77]){
     const toe=arc(t,.69),z=toe[2],x=toe[0]
     const root=[x,.056,z],split=blend(root,arc(t,.65,-.091),.578)
     b.solid(x,z,.556,.556,3.608,0,'sail.post')
     m.pipe(root,split,.224,white,pearl,lod?5:8,.197)
     b.put(lod===2?'globe':'ball',...split,.485,.456,.478,white,'coat')
     for(const k of [-1,1]){
       const top=arc(t+k*.071,.316,-.064)
       m.pipe(split,top,.161,white,pearl,lod?5:7,.096)
       if(lod<2)m.pipe(blend(split,top,.381),arc(t+k*.029,.917,-.113),.137,white,pearl,6,.056)
     }
     if(lod===0){
       m.pipe(root,plus(root,[0,.41,0]),.291,slate,satin,8,.266,true)
       m.pipe(plus(root,[0,.427,0]),plus(root,[0,.517,0]),.26,brass,satin,8,.238,true)
       b.anchor('light',x*.738,2.952,z,0,{color:0xffdd8e,reach:4.627,power:1.143,fixture:'canopy'})
     }
   }
 }
}
export function seaWing(m,w){
 const {b,lod}=m
 m.solid(w.offset(-.183),.022,.081,0xd7b48d,stone,true,false)
 if(!lod){
   for(let i=-13;i<=13;i++){
      const x=.441*i,L=12.874*Math.sqrt(1-(x/6.472)**2)
      b.box(x,.089,0,.018,.014,L*2,0xaf795b,'coat')
   }
 }
 shade(m)
 for(const side of [-1,1]){
   const q=b.at(side*5.274,.093,side*2.731,-side*P*.5)
   q.solid(0,0,3.19,.659,.828,0,'sail.seat')
   q.box(0,.218,0,2.976,.431,.592,white,'coat')
   q.box(0,.463,0,3.214,.096,.662,0xc78750,'coat')
   q.box(0,.721,-.249,3.182,.358,.089,0xcc8e57,'coat',0,0,-.174)
   for(let i of [-1,1])q.anchor('bench',i*.758,0,0,0,{action:'sit',seatHeight:.513,title:'在海风廊坐下'})
   if(!lod)for(let j=-2;j<=2;j++)q.box(0,.517,j*.115,3.147,.009,.008,0x8a5839,'coat')
   const tub=b.at(side*4.813,0,-side*3.078)
   tub.solid(0,0,1.313,2.711,.593,0,'sail.plant')
   tub.box(0,.336,0,1.332,.521,2.724,white,'stone')
   tub.box(0,.594,0,1.115,.069,2.552,0x405734,'stone')
   if(lod<2)for(let j=-1;j<=1;j++)garden(m,side*4.813,.573,-side*3.078+j*.861,.675,.652+.141*cos(j*2.6+side),23+j,side===1?1:0)
 }
}
