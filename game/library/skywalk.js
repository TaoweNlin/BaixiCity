import {PI,Build} from './kit.js'
import {channelLetters} from './letters.js'
import {finish} from '../pipeline/finish.js'
import {skywalk,stairRun,edgeHeight} from '../world/crossing.js'
const {h:H,span,half:A,stair:R,flight:F,landing:L}=skywalk
const D=span*.5,W=A*2,E=D+R,low=A+stairRun
const {sin,cos}=Math
const shell=0xecebe0,dark=0x192f42,steel=0x7b9197,teal=0x136661,pale=0xa9ded3,star=0xffe4b0,accent=0xee7448
const pin=(b,x,z,w,d,h,y,id,mask=7)=>{
 b.solid(x,z,w,d,h,y,'skywalk.'+id)
 b.boxes.at(-1).mask=mask
}
function rail(b,a,c,lod,horizontal=false){
 // The balusters are vertical on every flight, including the first and
 // last half-step, with a continuous rail meeting both landings.
 const [x,y,z]=a,dx=c[0]-x,dy=c[1]-y,dz=c[2]-z
 const point=(f,h)=>[x+dx*f,y+dy*f+h,z+dz*f]
 const n=Math.ceil(Math.hypot(dx,dz)/1.279)
 for(const [h,r,col,mat] of [[.109,.049,dark,'coat'],[1.082,.052,shell,'coat'],[.968,.029,teal,'metal']])
    b.line(point(0,h),point(1,h),r,col,mat,h<.16)
 if(lod===2)return
 const levels=horizontal?[.297,.472,.649,.829]:[.432,.727]
 for(const h of levels)b.line(point(0,h),point(1,h),.013,steel,'metal')
 for(let j=0;j<=n;j++){
    const [u,v,w]=point(j/n,.497)
    b.box(u,v,w,.087,1.101,.087,teal,'coat')
    b.box(u,v-.381,w,.155,.168,.155,dark,'coat')
    if(!lod)b.box(u,v+.514,w,.108,.089,.108,steel,'metal')
 }
 if(lod===0){
   if(!horizontal)for(let j=0;j<n*5;j++)if(j%5){
      b.line(point(j/(n*5),.138),point(j/(n*5),.979),.012,steel,'metal',true)
   }
   b.line(point(0,1.009),point(1,1.009),.011,star,'lit')
 }
}
function landingSigns(b,lod){
 const rail=0x194443
 for(const side of [-1,1]){
   const p=b.at(0,0,0,side>0?0:PI)
   const q=p.at(A+.632,0,D+R+.136,0)
   q.box(.164,H+2.014,-.087,3.237,.771,.118,rail,'coat')
   pin(q,.164,-.087,3.317,.189,1.066,H+1.412,'sign',2)
   q.box(-1.492,H+2.014,-.087,.087,.77,.161,accent,'coat')
   for(const x of [-1.311,1.633]){
      q.box(x,H+1.097,-.205,.074,2.36,.098,dark,'metal')
   }
   if(lod===0){
     channelLetters(q,side>0?'杏花里   /   东屿北路':'梧桐里   /   繁星街',.166,H+2.063,.017,2.764,.227,.026,0xfff7da,{weight:700})
     channelLetters(q,side>0?'BOOKS    ·    FLOWERS':'PROMENADE    ·    NORTH',.117,H+1.828,.019,2.514,.083,.019,pale,{weight:700})
   }
 }
}
function stairs(b,lod){
 const dy=H/36,dx=F/18
 // Two cantilever stringers, bridge is reversible by a half-turn.
 const stair=finish('curb')
 const beam=(z,u,k,deep,h,color,which='coat')=>{
   const ya=edgeHeight(u),yb=edgeHeight(k),d=Math.hypot(ya-yb,k-u)
   b.box((k+u)*.5,(ya+yb)*.5-deep,z,d+.038,h,.198,color,which,0,Math.atan2(yb-ya,k-u))
 }
 const flights=[[A,A+F],[A+F,A+F+L],[A+F+L,low]]
 for(const [n,[a,c]] of flights.entries()){
   const ya=edgeHeight(a),yb=edgeHeight(c),length=c-a
   const slope=Math.atan2(yb-ya,length)
   b.box((a+c)*.5,(ya+yb)*.5-.241,D,Math.hypot(ya-yb,length)+.086,.421,2*R-.092,shell,'concrete',0,slope)
   for(const sign of [-1,1]){
      const z=D+sign*R
      beam(z,a,c,.221,.633,teal)
      beam(z+sign*.052,a,c,.409,.078,shell)
      beam(z+sign*.043,a,c,.022,.064,dark)
      rail(b,[a,ya,z],[c,yb,z],lod)
      if(!lod)beam(z+.083*sign,a,c,.398,.021,star,'lit')
   }
   if(n===1){
      b.box((a+c)*.5,H*.5-.064,D,L,.128,2*R-.132,0xf8fbff,stair)
      b.box((a+c)*.5,H*.5+.008,D,.394,.017,2*R-.44,0xffffff,finish('alert'))
   }else if(lod<2){
     for(let j=0;j<18;j++){
       const u=a+dx*(j+.5),v=ya-j*dy
       b.box(u,v-dy*.52,D,dx+.012,dy*1.045,2*R-.145,0xffffff,stair)
       b.box(u+dx*.41,v+.001,D,.036,.014,2*R-.158,j%6===0?0xe09c4c:0x424f55,'metal')
       if(!lod){
         b.box(u+dx*.236,v+.002,D,.012,.009,2*R-.158,0x768489,'metal')
         if(j%3===1)for(const s of [-1,1]){
           b.box(u+dx*.5+.009,v-.084,D+s*(R-.341),.017,.041,.274,0xfbe4a6,'lit')
         }
       }
     }
   }
 }
 if(!lod){
   for(let i=0;i<2;i++){
     const x=low+.26+i*.433
     b.box(x,.011,D,.431,.022,2*R-.128,0xfaf9f2,finish('alert'))
   }
   b.box(A-.432,H+.009,D,.62,.019,2*R-.119,0xfffcf3,finish('alert'))
 }
 // The upper flight is a ceiling at street level. Under the lower flight
 // there isn't a person's headroom, so a ribbed service locker closes it.
 const service=A+F+L+.876
 const mid=A+F+.617
 b.box(mid,1.199,D,.963,2.512,1.126,shell,finish('fairface'))
 b.box(mid,2.316,D,1.524,.424,2.299,steel,'coat')
 b.box(mid,.187,D,1.222,.417,1.709,steel,'metal')
 pin(b,mid,D,1.183,1.68,2.48,0,'leg')
 const strips=19
 for(let k=0;k<strips;k++){
    const dx=F/strips,x=A+F+L+(k+.5)*dx,h=edgeHeight(x)-.223
    if(h>.04)b.box(x,h*.5-.017,D,dx+.007,h,R*2-.242,k%2?0xb6cdc9:0xacc5bf,'metal')
 }
 if(lod!==2)for(const side of [-1,1]){
   const z=D+side*(R-.102)
   b.box(service+.336,.778,z,2.333,1.023,.042,dark,'coat')
   for(let k=0;k<9;k++)b.box(service+.336,.319+k*.111,z+side*.037,2.281,.073,.097,teal,'metal')
   b.box(service+1.819,.568,z,.24,.386,.073,accent,'coat')
 }
 const closed=A+F+L
 pin(b,(low+closed)*.5,D,low-closed+.118,2*R,2.955,0,'locker',4)
 // Separate camera/vehicle occluders from the walkable risers. The side
 // rails follow the climb in short segments so their shape cannot push
 // a body sideways when walking underneath.
 for(let i=0;i<24;i++){
   const u=A+stairRun*(i+.5)/24,w=stairRun/24+.016,y=edgeHeight(u)
   pin(b,u,D,w,R*2,.511,y-.607,'soffit',6)
   for(const s of [-1,1]){
      const base=u>closed-.351?0:y-.724
      pin(b,u,D+s*R,w,.113,y+1.47-base,base,'guard',5)
   }
 }
 // A stair-end service panel and the back of the cabinet also stop
 // entry under the solid run from the high end on the ground.
 pin(b,closed-.081,D,.139,2*R,2.458,0,'panel')
}
function column(b,lod){
 // Twin precast stems plait into a Y and continue into the edge beam.
 for(const side of [-1,1]){
   const x=.866*side,z=D-1.862
   b.rod(x,2.061,z,.329,4.12,shell,'concrete',0,0,true)
   b.rod(x,.371,z,.437,.766,steel,'coat',0,0,true)
   b.rod(x,.763,z,.442,.086,accent,'coat')
   b.rod(x,.073,z,.553,.18,dark,'metal')
   for(const k of [-1,1]){
      b.line([x,3.528,z],[1.57*side,H-.493,z+1.875*k],.219,shell,'coat',true)
      b.box(side*1.587,H-.62,z+1.84*k,.588,.269,.563,teal,'coat')
      if(!lod){
         b.line([x,3.147,z],[x,4.527,z+1.879*k],.064,dark,'metal')
         b.box(side*1.587,H-.474,z+1.84*k,.421,.051,.459,steel,'metal')
      }
   }
   pin(b,x,z,.836,.827,5.147,0,'leg')
 }
 b.box(0,4.031,D-1.862,1.96,.346,.397,shell,'coat')
 if(lod===0){
    const t=b.at(0,0,D-1.862)
    t.box(0,2.376,0,1.27,2.479,.126,teal,'coat')
    pin(t,0,0,1.27,.126,2.49,1.089,'poster')
    for(const side of [-1,1]){
       const p=t.at(0,2.376,.097*side,side<0?PI:0)
       p.box(0,0,0,1.177,2.33,.063,0x124458,'coat')
       p.box(0,.71,.047,1.107,.113,.082,accent,'coat')
       channelLetters(p,'北',0,.25,.073,.611,.636,.029,0xfff4d5,{weight:620})
       channelLetters(p,'N   17',0,-.239,.073,.874,.259,.027,0xfff4d5)
       channelLetters(p,'东 屿 北 路',0,-.715,.073,.94,.201,.027,0xfff4d5)
    }
 }else pin(b,0,D-1.862,1.27,.126,2.49,1.089,'poster')
}
function arch(b,side,lod){
 const n=lod===0?56:lod===1?30:18
 const rim=(t,h=0,out=0)=>{
   const a=sin(PI*t),turn=Math.cos(PI*t)
   return [side*(A+.056+.583*a+.176*side*turn*a+out),H-.183+4.612*a*(1+.281*turn*side)+h,(t-.5)*(D*2-2.682)]
 }
 for(let i=0;i<n;i++){
   const p=i/n,q=(i+1)/n
   b.line(rim(p),rim(q),.198,shell,'coat',true)
   b.line(rim(p,-.286),rim(q,-.286),.076,teal,'coat',true)
   if(lod!==2)b.line(rim(p,-.149,.191),rim(q,-.149,.191),.024,pale,'lit',true)
 }
 for(let k=1;k<16;k++){
   const t=k/16,c=rim(t,-.248)
   if(c[1]<H+.6)continue
   const t2=[side*(A+.124),H-.113,c[2]-.794*side]
   b.line(t2,c,lod===2?.055:.038,steel,'metal')
   b.box(...t2,.313,.247,.51,teal,'coat')
   if(!lod){
     b.rod(t2[0],t2[1]+.217,t2[2],.062,.436,steel,'metal')
     b.rod(t2[0],H+.142,t2[2],.063,.092,accent,'coat')
   }
 }
 // Soft bronze medallion hung from the high side of the asymmetric arch.
 const sign=b.at(side*(A+.878),H+2.767,-2.85*side,side*PI*.5)
 sign.box(0,0,0,5.733,.987,.163,dark,'coat')
 sign.box(0,.467,.067,5.771,.079,.124,accent,'coat')
 sign.box(-2.306,-.031,.108,.917,.871,.106,teal,'coat')
 for(const x of [-2.467,0,2.467])sign.box(x,.708,-.182,.09,1.586,.118,steel,'metal')
 if(lod!==2){
    channelLetters(sign,'杏花里',-.67,.048,.137,1.876,.499,.055,0xfff7df,{weight:620})
    channelLetters(sign,'17',-2.299,.024,.193,.689,.482,.043,0xffda8e,{weight:900})
    channelLetters(sign,'N. BAY',1.476,.086,.148,1.91,.285,.047,pale)
    channelLetters(sign,'EAST  ISLET',1.441,-.221,.138,1.885,.115,.033,shell)
 }
}
export function buildWalk(b,{lod=0}={}){
 b.box(0,H-.291,0,W,.536,2*E,steel,'concrete')
 b.box(0,H-.087,0,W-.124,.173,2*E,0xf9f5e9,finish('granite'))
 b.box(0,H-.463,0,W-.416,.409,2*E-.137,teal,'coat')
 pin(b,0,0,W,E*2,.483,H-.681,'slab',6)
 for(const side of [-1,1]){
    const q=b.at(0,0,0,side>0?0:PI)
    column(q,lod);stairs(q,lod)
    q.box(0,H-.218,E,W+.332,.631,.241,teal,'coat')
    q.box(A,H-.247,0,.239,.709,E*2,teal,'coat')
    q.box(A+.056,H-.349,0,.219,.083,E*2,shell,'coat')
    if(lod<2)q.box(A+.142,H-.348,0,.054,.032,E*2,star,'lit')
    rail(q,[-A,H,E],[A,H,E],lod,true)
    rail(q,[A,H,-E],[A,H,D-R],lod,true)
    pin(q,0,E,W+.09,.137,1.693,H-.083,'guard',5)
    pin(q,A,(-E+D-R)*.5,.129,E+D-R,1.693,H-.083,'guard',5)
    pin(q,A+.291,0,.524,2*D-3.79,4.215,H+.594,'hanger',2)
    arch(b,side,lod)
    if(lod<2){
      q.box(A-.431,H+.006,0,.097,.011,E*2-1,0x379b96,'coat')
      for(let j=0;j<8;j++){
        const z=2.65*j-9.317
        q.box(A-.261,H+.009,z,.186,.013,.474,accent,'coat')
      }
      q.box(1.276,H-.671,0,.246,.078,E*2-.384,shell,'metal')
      for(const z of [-9,-4,1,6,11])q.box(1.273,H-.718,z,.141,.035,1.88,star,'lit')
    }
    for(const z of [-6.1,5.691]){
       q.anchor('light',1.292,H-.924,z,0,{color:0xffdd9f,fixture:'canopy',reach:6.771,power:5.432})
       q.anchor('light',1.619,H+1.378,z,-PI*.5,{color:0x7df5ed,fixture:'neon',reach:3.159,power:1.99})
    }
 }
 for(const t of [.293,.437,.623,.728]){
    const z=(t-.5)*(2*D-2.682),u=sin(PI*t),v=Math.cos(PI*t)
    const post=s=>[s*(A+.056+.583*u+.176*s*v*u),H-.183+4.612*u*(1+.281*v*s),z]
    b.line(post(-1),post(1),.09,shell,'coat',true)
    if(lod===0){
      b.line(post(-1),[.19,H+3.11,z],.036,steel,'metal')
      b.line(post(1),[.19,H+3.11,z],.036,steel,'metal')
      b.box(.19,H+3.11,z,1.266,.061,.182,star,'lit')
    }
 }
 landingSigns(b,lod)
 return b
}
export function footbridge(town){
 const {x,z}=skywalk
 const make=lod=>{
    const b=new Build()
    buildWalk(b.at(x,0,z),{lod})
    return b.finish({name:'东屿 · 海鸥天桥 / '+lod})
 }
 town.store(town.cells.add({id:'promenade.skywalk',x,y:4.613,z,radius:24.66,reach:345,high:49,mid:136,base:2,make}))
 for(const s of [-1,1])town.map.push({shape:'rect',kind:'quay',x:x+s*(A+stairRun*.5),z:z+s*D,yaw:0,w:stairRun,d:R*2})
 town.map.push({shape:'rect',kind:'quay',x,z,yaw:0,w:W,d:2*E})
}
