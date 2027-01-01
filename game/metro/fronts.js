import {furnishedFront} from './furnished-front.js'
import {profiles} from './profiles.js'
import {hypot,max,min,abs,seed} from './region.js'
import {dye} from './mesh.js'
const steel=0x566776,iron=0x394556,shadow=0x293443,ceramic=0xd8d6c8
export function facadeSpace(f){
 const {a,b,c,d,w}=f
 const ux=(b[0]-a[0])/w,uz=(b[2]-a[2])/w
 const dx0=d[0]-a[0],dz0=d[2]-a[2]
 const scale=Math.max(.001,f.top-f.base)
 const dx=(c[0]-b[0]-dx0)/w,dz=(c[2]-b[2]-dz0)/w
 const ground=a[1]-f.base
 const yaw=Math.atan2(-uz,ux)
 const at=(x,y,front=0)=>{
    const r=(y-f.base)/scale
    return [a[0]+x*ux+r*(dx0+x*dx)-uz*front,ground+y,a[2]+x*uz+r*(dz0+x*dz)+ux*front]
 }
 return {ux,uz,yaw,at,normalX:-uz,normalZ:ux,
   mount(batch,x,y,offset,W,H,D,col,id=0){
      const t=(y-f.base)/scale,X=ux+dx*t,Z=uz+dz*t
      const U=1./max(.001,hypot(X,Z))
      batch.member(a[0]+x*ux+t*(dx0+x*dx)-uz*offset,ground+y,
         a[2]+x*uz+t*(dz0+x*dz)+ux*offset,W/U,H,D,X*U,Z*U,col,id,
         H*(dx0+x*dx)/scale,H*(dz0+x*dz)/scale)
   }}
}
// Clip horizontal trim to an oblique parapet. The raked face spans
// four different elevations so a shared rectangular mount is invalid.
export function rakeTrim(batch,q,f,layer){
 const {a,b,c,d,cols,h,w}=f
 const corners=[a,b,c,d]
 const ground=a[1]-f.base,lo=min(a[1],b[1]),hi=max(c[1],d[1])
 if(w<2.38||hi-lo<2.6)return 0
 const far=layer===0,fine=layer===2
 const [, , , , frame,sill]=profiles[f.code]
 const nx=-(b[2]-a[2])/w,nz=(b[0]-a[0])/w
 const point=(p,r,t,offset)=>[p[0]+(r[0]-p[0])*t+nx*offset,p[1]+(r[1]-p[1])*t,p[2]+(r[2]-p[2])*t+nz*offset]
 const stride=far?3:fine?1:2
 if(far||fine||q.h<=79.5){
   const radius=far?.285:fine?.069:.148
   for(let i=0;i<=cols;i+=stride){
      const u=fine?(i+.5)/cols:i/cols
      if(u>1)continue
      const foot=point(a,b,u,radius*.35),head=point(d,c,u,radius*.35)
      if(head[1]-foot[1]<1.)continue
      batch.stroke(foot,head,nx,nz,radius,radius*1.19,fine?steel:frame)
   }
 }
 if(far||(!fine&&q.h<=79.5))batch.stroke(d,c,nx,nz,.493,.521,sill)
 if(!far){
    const first=Math.ceil((lo-ground+.35)/h),thick=fine?.087:.221
    for(let k=first;ground+k*h<hi-.286;k++){
       const y=ground+k*h+(fine?-.426:0)
       let left=null,right=null
       for(let j=0;j<4;j++){
          const p=corners[j],r=corners[(j+1)%4]
          if((p[1]<=y)===(r[1]<=y))continue
          const pt=point(p,r,(y-p[1])/(r[1]-p[1]),thick*.39)
          if(!left)left=pt
          else right=pt
       }
       if(left&&right&&hypot(right[0]-left[0],right[2]-left[2])>.57)
          batch.stroke(left,right,nx,nz,thick,thick*1.47,fine?steel:sill)
    }
 }
 return 1
}
export function trim(b,q,f,fine){
 if(f.raked)return rakeTrim(b,q,f,fine?2:1)
 const {w,h,cols,base,top,code}=f
 const H=top-base
 if(w<2.71||H<2.78||h<=0)return
 const wall=facadeSpace(f)
 const beam=(...args)=>wall.mount(b,...args)
 const [,,sash,band,frame,sill,,,,plantInterval]=profiles[code]
 const wide=w/cols
 const upper=q.arcade&&base>6.8&&w>7.63
 const bronze=code===6||code===12||code===17||code===19
 const accent=bronze?0x9a6545:code===13||code===16?0x487474:sill
 const style=q.seed%47
 const district=q.stock&&q.stock!=='glass'&&f.mat!==3&&H>=6.1&&w>=6.8&&cols>=2
 if(district){
    if(!fine&&(q.h<=79.5||H<12.8))furnishedFront(b,q,f,wall,0)
    furnishedFront(b,q,f,wall,fine?2:1)
 }
 const low=base<1.4
 const bay=code===4||code===5||code===14||code===17
 const stone=code===3||code===9||code===12||code===15||code===17
 const towers=code===2||code===6||code===7||code===15
 const tint=code===6?0xb78d58:frame
 const first=Math.ceil((base+.175)/h),last=Math.floor((top-.128)/h)
 if(!fine){
   // Primary beams group storeys. The column rhythm follows the actual
   // tapered section, with frequent shadow gaps on residential balconies.
   const step=towers||stone||bay?1:code===1||code===10?4:3
   const W=code===15?.549:stone?.428:towers?.243:bay?.257:.179
   for(let j=0;j<=cols;j+=step){
     const at=j*wide,edge=j===0||j===cols
     const D=code===15?.786:towers?.563:stone?.436:bay?.347:.217
     const principal=(stone||code===11||code===14)&&j%(code===14?3:4)===0
     const width=edge?max(.226,W):principal?W*1.291:W
     const projection=principal?D*1.361:D
     beam(at,(top+base)*.5,projection*.324,width,H+.043,projection,edge?frame:tint)
     if(principal&&!edge&&H>16.23&&w>9)beam(at,(top+base)*.5,projection*.811,.074,H-.171,.084,accent)
   }
   for(let k=first;k<=last;k++){
      if(k<=0)continue
      const y=k*h
      const isSpine=k%5===0
      const plant=q.h>63&&f.mat!==3&&k%plantInterval===0
      if(plant&&y+h<top+.27){
         beam(w*.5,y+.066,.207,w+.31,.364,.584,sill)
         beam(w*.5,y+h-.148,.172,w+.254,.303,.523,frame)
         beam(w*.5,y+h*.489,.11,w,.129,.232,iron)
         continue
      }
      if(!isSpine&&(code===2||code===6||code===7))continue
      const D=bay?.607:code===10||code===19?.703:stone?.346:isSpine?.427:.248
      const hh=stone?.21:code===10||code===19?.452:isSpine?.331:.173
      beam(w*.5,y,.294*D,w+(f.orthogonal?1.588*D-.005:.23),hh,D,code===5?frame:code===1?steel:sill)
      if(isSpine&&w>7)beam(w*.5,y-.24,.118,w+.224,.183,D*.817,iron)
   }
   if(upper&&H>3.97&&(code===5||code===17||q.elevation==='gallery')){
      for(let j=0;j<Math.floor((cols+1)/3);j++){
         const x=wide*(j*3+1.461)
         if(x+wide*1.391>w)break
         beam(x,top-.697,.329,wide*2.893,.141,.788,accent)
      }
   }
   if(abs(q.h-top)<1.94&&w>4.37){
      beam(w*.5,top+.126,.046,w+(f.orthogonal?.516:.194),.597,.431,frame)
      beam(w*.5,top+.423,.154,w+(f.orthogonal?.892:.281),.084,.589,sill)
   }
   if(low&&w>3.5){
      beam(w*.5,.32,.136,w+.014,.69,.371,iron)
      if(top>4.04){
         const d=code===8?1.764:code===9?1.412:.862
         beam(w*.5,3.882,d*.444,w+.18,.357,d,frame)
         beam(w*.5,3.717,d*.484,w,.099,d*.952,shadow)
      }
   }
   return
 }
 if(abs(f.d[1]-f.c[1])>.266||abs(f.d[1]-f.a[1])<.27)return
 const r=seed(q.seed^Math.round(w*179))
 const rail=!district&&(code===4||code===5&&q.h<66||code===14||code===17)
 const glazed=code>=20&&code<28||code===0||code===1||code===8||code===11||code===16||code===18
 const cap=code===2?.214:.114
 // Chamfered reveals, slab noses and window grilles remain visible at
 // glancing angles, where a painted facade alone would look flat.
 for(let j=0;j<cols;j++){
    if(glazed||towers)beam((j+.5)*wide,(top+base)*.5,.046,.044,H,.121,tint)
    if(stone||rail){
       const inset=wide*sash
       for(const dir of [-1,1])beam((j+.5)*wide+dir*(wide*.5-inset),(top+base)*.5,.063,.072,H,.188,dir===1?iron:frame)
    }else if(j)beam(j*wide,(top+base)*.5,.056,.073,H,cap,steel)
 }
 for(let k=first;k<=last;k++){
    const y=k*h
    if(y<.5)continue
    if(q.h>63&&f.mat!==3&&k%plantInterval===0){
       for(let j=1;j<8;j++)if(y+j*h/8<top-.18)beam(.5*w,y+j*h/8,.144,w,.066,.219,frame)
       continue
    }
    const edge=band*h
    for(const s of [-1,1])if(y+edge*s>base&&y+edge*s<top){
       beam(.5*w,y+edge*s,.064,w+.017,.068,.143,s===1?sill:iron)
    }
    if((stone||code===10||code===19)&&w>6)beam(.5*w,y-.16,.18,w+.117,.105,.473,sill)
    if(rail&&k>=1&&y+1.32<top&&(code!==14||k%3===0)){
       const each=max(2,Math.min(5,cols)),length=wide*each
       for(let i=0;i<cols;i+=each){
         const L=min(length,w-i*wide)-.35
         if(L<1.5||code===5&&(i+k+style)%4===0||code===17&&(i+k+style)%3!==1)continue
         const x=i*wide+L*.5+.175
         beam(x,y,.484,L,.224,1.176,ceramic)
         beam(x,y+.606,1.012,L-.118,.843,.089,0x556977)
         beam(x,y+1.066,1.012,L,.094,.138,steel)
         for(const j of [-1,1])beam(x+(L-.112)*.5*j,y+.538,.549,.095,1.05,1.08,frame)
         if(r()<.316)beam(x-.204*L,y+1.096,.821,L*.31,.388,.244,0x4c7556)
       }
    }
 }
 // Recessed sunshades follow the actual clear bays above the sign rail.
 if(upper&&H>4.671&&cols>=4&&code!==4&&code!==5&&q.elevation!=='atrium'){
    const shade=(q.seed>>>6)%4
    const startIndex=(q.seed>>>9)%(cols-1)
    if(shade===1||shade===2){
       const x=(startIndex+1)*wide
       const open=wide*(1-2*sash)
       const y=top-.911
       const bot=Math.max(base+1.231,y-Math.min(H*.71,5.92))
       for(let j=0;j<5;j++){
          const p=x+wide*.391+open*(j-2)*.179
          beam(p,(y+bot)*.5,.331,.105,y-bot,.561,j%2===0?accent:frame)
       }
       beam(x+.391*wide,bot,.322,open+.154,.122,.621,frame)
       beam(x+.391*wide,y,.322,open+.154,.139,.63,accent)
    }
 }
 if(low&&w>4.522&&top>3.98){
   const count=Math.max(1,Math.floor(w/4.2)),p=w/count
   for(let j=0;j<=count;j++){
      const X=j*p
      beam(X,1.952,.226,.334,3.918,.611,frame)
      beam(X,1.881,.536,.061,3.244,.047,steel)
   }
   beam(w*.5,3.623,.836,w-.39,.04,.109,dye(code===8?0xffdb89:0xf4efe8,.43),1)
   const entrance=max(0,min(count-1,Math.floor(count*.5)+(q.seed%3-1)))
   const x=(entrance+.5)*p
   beam(x,2.98,.277,2.99,.282,.482,iron)
   beam(x,2.772,.365,2.782,.061,.323,dye(bronze?0xffc564:0xffe8c0,.257),1)
   beam(x,.088,.41,2.976,.138,.907,iron)
   beam(x,.158,.54,2.812,.043,.54,steel)
   for(const s of [-1,1]){
      beam(x+s*1.38,1.49,.265,.168,2.98,.346,iron)
      beam(x+s*.09,1.47,.09,.041,2.914,.215,steel)
      beam(x+s*.221,1.23,.213,.038,.741,.05,accent)
   }
 }
}
