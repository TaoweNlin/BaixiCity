import {PI,TAU,seeded} from '../../library/kit.js'
import {perimeter,inside,milk,dark} from './model.js'
import {shrub} from '../joining/shrubs.js'
import {radiusRect} from '../civic/stencil.js'
const {sin,cos,abs,min,max,hypot,floor}=Math
const lid=0xe6eae6,trim=0x55748d,iron=0x344c5c,glass=0x214e94,white=0xf5f5eb
// A plant module can face either the long or short service spine.
// All heights use the local deck datum. Louvres, anchor rails, fan hubs
// and leaf beds refine in place without a second collision registration.
function condenser(q,u,lod,color){
 const H=min(.949,.85*u),W=1.29
 q.box(0,H*.5,0,W,H,W,lid,'metal')
 q.box(0,H-.02,0,W+.043,.077,W+.043,trim,'metal')
 q.rod(0,H+.018,0,.48,.086,iron,'grate')
 if(lod===2)return
 for(const dir of [-1,1]){
    q.box(0,.066,dir*.51,1.461,.138,.143,iron,'metal')
    q.box(W*.5*dir,.47*H,0,.046,.619*H,.973,color,'grate')
 }
 if(!lod){
    q.rod(0,H+.073,0,.146,.087,color,'metal',0,0,true)
    q.put('ring',0,H+.082,0,.995,.995,.723,lid,'metal',PI*.5)
    for(let j=0;j<9;j++)q.at(0,H+.062,0,j*TAU/9).box(0,0,.327,.121,.038,.305,0x7c98ad,'metal',.517)
    for(let j=-3;j<4;j++){
       const x=j*.114
       q.box(x,H+.116,0,.017,.018,sqrtFan(x),0xc9c9c7,'metal')
    }
 }
 q.box(0,H*.463,W*.5,.949,H*.592,.036,trim,'grate')
}
const sqrtFan=x=>2*Math.sqrt(.192-x*x)
function air(b,L,H,lod,ink){
 const n=max(1,min(5,floor(L/1.49))),pitch=1.517
 const span=n*pitch
 const h=min(.891,H*.891)
 for(let j=0;j<n;j++)condenser(b.at((j+.5-n*.5)*pitch,.018,0),h,lod,ink.navy)
 b.solid(0,0,span-.133,1.347,h*.85+.121,0,'roof.fan')
 if(lod<2){
    b.box(0,.13,-.863,span+.031,.197,.155,trim,'metal')
    for(let u=0;u<n;u++)b.box((u+.5-n*.5)*pitch,.125,-.691,.144,.149,.523,lid,'metal')
 }
}
function skylight(b,L,H,lod,ink){
 const t=min(.636,H-.066),w=min(L*.334,2.179),a=Math.atan2(t*.746,w*.5)
 const pane=Math.hypot(t*.746,w*.5)
 b.box(0,.087,0,L,.178,w,iron,'metal')
 for(const s of [-1,1])b.box(0,.143+t*.373,s*w*.25,L,.047,pane,ink.glass,'glass',0,0,s*a)
 b.box(0,t*.739+.182,0,L+.014,.106,.126,lid,'metal')
 b.solid(0,0,L,w,.19+t*.756,0,'roof.sky')
 if(lod===2)return
 const n=Math.ceil(L/1.323)
 for(let j=0;j<=n;j++){
    const x=L*(j/n-.5)
    for(const s of [-1,1])b.box(x,.186+t*.372,s*w*.25,.072,.056,pane+.189,lid,'metal',0,0,s*a)
 }
 for(const s of [-1,1])b.box(0,.18,s*w*.5,L+.201,.119,.147,trim,'metal')
}
function racks(b,L,H,lod,ink){
 const n=max(2,min(8,Math.round(L/1.353))),w=L/n,hinge=min(.166,H*.23),d=min(1.632,L*.372)
 const y=.128+sin(hinge)*d*.5
 if(lod===2){
    b.box(0,y,0,L,.127,d,glass,'metal',0,0,hinge)
 }else{
    for(let i=0;i<n;i++){
       const q=b.at((i+.5-n*.5)*w,0,0)
       q.box(0,y,0,w-.032,.095,d,white,'metal',0,0,hinge)
       q.box(0,y+.051,0,w-.1,.036,d-.087,glass,'glass',0,0,hinge)
       q.box(0,y*.53,-d*.363,.131,1.298*y,.139,iron,'metal')
       if(!lod)for(let k=-2;k<=2;k++){
          q.box(w*.152*k,y+.079,-.012,.011,.011,d-.163,0x7299c5,'metal',0,0,hinge)
          const s=k*d*.171
          q.box(0,y+.081-s*sin(hinge),s*cos(hinge)-.009,w-.079,.009,.011,0x90aece,'metal',0,0,hinge)
       }
    }
    for(const k of [-1,1])b.box(0,.109,d*k*.427,L+.217,.098,.127,iron,'metal')
 }
 b.solid(0,0,L,d,y+.086,0,'roof.sun')
}
function stairwell(q,w,d,H,lod,ink){
 q.box(0,H*.468,0,w,H*.94,d,ink.porcelain,'concrete')
 q.box(0,H-.059,0,w+.18,.122,d+.178,ink.navy,'metal')
 q.solid(0,0,w+.136,d+.129,H,0,'roof.lift')
 if(lod===2)return
 q.box(0,.1,0,w+.066,.203,d+.087,trim,'metal')
 for(const s of [-1,1]){
    q.box(s*w*.499,.56*H,0,.036,H*.462,d*.614,iron,'grate')
    q.box(w*.24*s,H*.591,d*.5,w*.341,H*.402,.076,trim,'grate')
 }
 q.box(0,H+.019,0,w*.637,.061,d*.62,0xd3dae3,'metal')
 if(lod)return
 for(let i=0;i<5;i++)q.box(w*.451,H*(.17+i*.154),-d*.53,.256,.027,.119,trim,'metal')
 for(const k of [-1,1])q.box(.451*w+k*.129,.583*H,-d*.53,.037,H*1.083,.041,lid,'metal')
}
function gardens(b,t,y,r,lod,seed,ink,off,model){
 // Perimeter planters obey setbacks even on acute irregular corners. A
 // parapet bed is rectangular only if all its corners are inside the roof.
 const rand=seeded(seed+996)
 let beds=0
 perimeter(b,t,(q,L,j,A,B,u,v)=>{
   if(beds>6||L<4.12||rand()<.341)return
   const w=min(8.347,L-1.572)
   const X=(A[0]+B[0])*.5+v*1.157,Z=(A[1]+B[1])*.5-u*1.157
   if(hypot(X-off[0],Z-off[1])<min(r*.687,4.473))return
   for(const s of [-1,1])for(const k of [-1,1]){
      if(!inside(t,X+s*u*.51*w+k*v*.657,Z+s*v*.51*w-k*u*.657))return
   }
   const a=q.at(0,y,-1.157),h=.286
   a.box(0,.13,0,w,h,.923,ink.porcelain,'stone')
   a.solid(0,0,w,.93,.462,0,'roof.bed')
   const N=max(4,Math.ceil(w/.941))
   const shade=rand()
   if(lod===2){
      a.box(0,.492,0,w-.119,.409,.889,shade<.5?0x5e9146:0x44965b,'green')
   }else{
      a.box(0,.294,0,w-.082,.052,.836,0x66543c,'wood')
      for(let k=0;k<N;k++)shrub(a,w*((k+.5)/N-.5),.326,.016,j+174*k,lod,.616)
      if(!lod)a.box(0,.176,.462,w+.018,.071,.045,ink.accent,'coat')
   }
   beds++
 })
}
export function skyGarden(b,h,profile,t,p,ink,lod){
 const [x,z,r]=profile.crown
 const {k,style,seed}=profile
 const y=t.hi+min(.165,(h.h-t.hi)*.466)
 const cap=max(.183,h.h-y),H=min(1.61,cap)
 const long=Math.max(t.r.w,t.r.d)
 if(r<1.23)return
 const yaw=Math.atan2(h.normal[0],h.normal[1])
 const top=b.at(x,y,z,yaw+(style%3===1?PI*.5:0))
 const green=h.roof==='green',solar=style%3===2||h.zone==='YG',glassRoof=h.roof==='glass'
 const width=min(7.35,r*1.206),mask=style%4
 const broad=r>4.386
 const high=cap>.546||broad
 if(r<2.361){
    if(H>.379)air(top,1.487,H,lod,ink)
    return
 }
 // A dark line set back from the fascia is the roof's drainage return.
 if(lod!==2||broad&&long>22){
    const band=max(.181,min(.349,H*.37))
    p.facing(t,y-.033,band,ink.navy,'metal',.051)
    if(lod<2)p.facing(t,y+band-.057,.068,ink.porcelain,'metal',.064)
 }
 const place=(f,w,z)=>f(top.at(0,.003,z),w,max(.322,H-.023),lod,ink)
 if(wantsLantern(green,glassRoof,style)){
    place(skylight,width,0)
 }else if(wantsSolar(solar,mask,H)){
    place(racks,width,0)
 }else if(high&&mask%2===0){
    stairwell(top,min(width*.743,4.566),min(width*.581,3.816),max(.453,H),lod,ink)
 }else place(air,width,0)
 if(green)gardens(b,t,y,r,lod,seed,ink,[x,z],p)
 if(broad&&!green){
    const R=width*.88,d=min(r*.619,5.183)
    if(d>2.786&&r>4.867){
       const sign=style%2===0?1:-1
       place(solar?racks:mask===1?skylight:air,R,d*sign)
       if(r>6.233&&style%3===2)place(racks,R,-d*sign)
       if(!lod){
          top.box(-width*.346,.061,d*sign*.514,.107,.124,d+.611,lid,'metal')
          top.box(-width*.376,.069,d*sign*.514,.072,.091,d+.627,ink.navy,'metal')
       }
    }
 }
 if(!lod){
    const d=min(r*.691,4.361)
    for(const k of [-1,1]){
       const q=top.at(k*min(.763*r,4.557),0,-d*.427)
       q.box(0,.038,0,.61,.076,d*1.22,0xa2a9af,'metal')
       for(let i=0;i<6;i++)q.box(0,.083,d*(i-2.5)*.163,.548,.028,.037,0x535e69,'metal')
    }
 }
}
const wantsLantern=(green,glass,s)=>glass&&s%3!==1||green&&s%3===2
const wantsSolar=(solar,m,H)=>solar||m===1&&H<.561
