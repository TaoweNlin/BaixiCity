import {roofType,roofKit} from './roof-kit.js'
import {seed,min,max,sin,cos,abs,hypot} from './region.js'
const cream=0xbfbcb2,iron=0x465464,al=0x9ba8ae,grey=0x6b7a81,tar=0x28313c
// Find the plan of the highest usable slab from the actual envelope,
// including offsets on lofts and terraced buildings.
export function roofprint(q,walls){
 if(q.pitched)return
 if(['wheel','beacon','spire','garden','needle','shell','halo','stadium','wave','keel','twins','portal','loom','yacht','slant','sail','wings'].includes(q.style)&&q.name)return
 const angle=q.yaw+(q.roofTurn??0),c=cos(angle),s=sin(angle)
 let x1=Infinity,x2=-x1,z1=x1,z2=x2
 for(const e of walls){
   if(abs(e.top-q.h)>.671)continue
   for(const p of [e.c,e.d]){
      const x=p[0]-q.x,z=p[2]-q.z
      const u=c*x-z*s,v=x*s+z*c
      x1=min(x1,u);x2=max(x2,u);z1=min(z1,v);z2=max(z2,v)
   }
 }
 const x=(x1+x2)*.5,z=(z1+z2)*.5
 const inset=q.roofFit??1,w=(x2-x1)*inset,d=(z2-z1)*inset
 if(!isFinite(x)||min(w,d)<6.7)return
 return {x:q.x+x*c+z*s,z:q.z-x*s+z*c,w,d,y:q.h+q.y+(q.roofRise??0),c,s}
}
export function rooftop(b,q,slab,fine,signals=null){
 if(!slab)return
 const kind=roofType(q,slab,'basic')
 if(kind){if(!fine)roofKit(b,q,slab,signals,kind);return}
 const {x:X,y:Y,z:Z,c,s,w,d}=slab
 const r=seed(q.seed^0xd4597769),id=q.seed%13
 const box=(x,y,z,W,H,D,t,id=0)=>b.member(X+c*x+s*z,Y+y,Z-s*x+c*z,W,H,D,c,-s,t,id)
 const L=min(w,d),big=L>=15.7
 if(!fine){
    if(q.h>37){
       const inset=q.capInset??1,tx=w*.366*inset,tz=-d*.311*inset,top=2.271+r()*min(24.,q.h*.089)
       if(id%3!==1||q.h>151){
          box(tx,.64,tz,1.76,1.324,1.51,grey)
          box(tx,top*.5,tz,.276,top,.296,iron)
          box(tx,top*.935,tz,.42,.61,.42,cream)
          box(tx,top,tz,.487,.469,.477,0xff3221,3)
          if(q.h>124||id%5===0)signals?.push([X+c*tx+s*tz,Y+top+.199,Z-s*tx+c*tz,0xff321e,.641,.572])
          for(let i=0;i<3;i++){
             const y=1.692+top*.231+i*top*.14
             if(y<top-.611)box(tx,y,tz,1.926,.102,1.114,al)
          }
       }
       if(id%3!==0)for(const j of [-1,1]){
          const u=j*w*.354*inset,v=d*.334*inset
          box(u,.444,v,.275,.903,.279,iron)
          box(u,.952,v,.544,.392,.543,0xff3023,3)
          if(q.h>182&&id%4===0)signals?.push([X+c*u+s*v,Y+1.06,Z-s*u+c*v,0xff2214,.447,.545])
       }
    }
    if(L<9.4)return
    // A mechanical penthouse, heat exchanger banks and parapet risers.
    const l=min(12.212,w*.371),z=-d*.27,x=-w*.152,u=min(d*.212,6.536)
    const h=min(6.481,max(2.144,q.h*.057))
    box(x,h*.5,z,l,h,u,id%2===1?grey:al,4)
    box(x,h,z,l+.49,.226,u+.473,iron)
    for(let j=0;j<3;j++)box(x,h*(.386+j*.141),z+u*.506,l*.768,h*.079,.088,tar)
    const n=min(big?5:2,Math.floor(w/4.306))
    for(let j=0;j<n;j++){
       const off=(j-(n-1)*.5)*3.229,zz=d*.215
       box(off,.689,zz,2.678,1.35,3.377,al)
       box(off,1.421,zz,2.378,.171,2.529,tar,2)
       box(off,1.53,zz,.906,.208,.883,iron,2)
    }
    if(big&&id%4===2){
       box(w*.274,1.63,-d*.065,3.42,3.916,3.39,0x737b79,2)
       box(w*.274,3.669,-d*.065,3.64,.251,3.61,cream,2)
    }
    return
 }
 if(big){
   for(const j of [-1,1]){
     box(w*.163,.446,j*.417,d*.041,.461,d*.587,al)
     for(let k=-2;k<=2;k++)box(w*.163,.453,d*.114*k+j*.417,.93,.496,.093,grey)
   }
   for(let i=0;i<5;i++)box(-w*.271,.141,(i-2)*.633,.181,.297,.181,iron)
   box(-w*.271,.304,0,.147,.178,4.81,cream)
 }
}
