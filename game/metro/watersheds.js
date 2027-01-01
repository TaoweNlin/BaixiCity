// Landforms are a network of crests, saddles and descending spurs. The
// contours followed by the road are constraints on the terrain, not its
// source. Altitude bounds travel in both directions from each road station.
import {escarpment} from './erosion.js'
const {min,max,sqrt,abs,hypot,ceil,floor,sin,cos}=Math
const east=[
 [[-877,-321,52],[-594,-254,273],[-464,-209,367],[-291,-128,344],[-197,-49,429],[-67,-37,498],[68,-84,565],[134,-177,644],[166,-197,627],[210,-240,644],[301,-301,526],[482,-369,372],[589,-484,357],[794,-521,166]],
 [[-302,-141,336],[-333,89,453],[-367,181,422],[-523,359,367],[-548,412,277],[-769,484,135]],
 [[111,-151,563],[189,35,529],[254,111,432],[303,154,464],[477,224,374],[509,380,204],[649,594,96]],
 [[-36,-84,444],[-56,-253,392],[-197,-397,344],[-192,-448,275],[-274,-501,310],[-411,-636,166]],
 [[-177,246,441],[-103,416,367],[83,515,235],[150,607,176],[234,836,89]],
 [[-371,118,421],[-274,175,455],[-187,237,441]],
 [[413,238,312],[589,53,198],[837,64,149],[945,-9,37]],
 [[-556,383,270],[-433,585,211],[-349,644,207],[-310,893,64]]
]
const west=[
 [[-688,421,84],[-437,324,182],[-332,221,228],[-346,136,274],[-242,118,407],[-178,44,348],[-106,-57,389],[-71,-91,428],[-39,-114,385],[63,-221,471],[140,-271,401],[207,-282,387],[446,-281,133],[682,-392,72]],
 [[-114,-73,383],[-221,-193,293],[-241,-324,354],[-305,-389,294],[-541,-492,195],[-684,-434,108]],
 [[123,-259,389],[131,-354,332],[244,-461,252],[196,-675,89]],
 [[-199,71,377],[-78,211,316],[38,236,321],[117,406,218],[251,461,158],[340,677,55]],
 [[136,-213,332],[311,-84,365],[375,-107,318],[417,-75,242],[599,-123,198],[724,-119,70]],
 [[113,231,298],[230,93,315],[315,-84,347]],
 [[-350,143,254],[-509,46,217],[-619,-84,183],[-801,21,48]]
]
const clamp=t=>max(0,min(1,t))
function smooth(t){t=clamp(t);return t*t*(3-2*t)}
function skeleton(lines){
 const segments=[]
 for(const [index,line] of lines.entries())for(let i=1;i<line.length;i++){
    const [x,z,h]=line[i-1],[X,Z,H]=line[i],dx=X-x,dz=Z-z
    segments.push({x,z,h,dx,dz,dh:H-h,div:1/(dx*dx+dz*dz),
      grade:.701+.171*sin(1.47*i+1.46*index),top:max(h,H)})
 }
 return segments
}
function spurs(x,z,list){
 let level=0
 for(let j=0;j<list.length;j++){
    const q=list[j]
    if(q.top<level)continue
    const dx=x-q.x,dz=z-q.z
    const u=clamp((dx*q.dx+dz*q.dz)*q.div)
    const a=dx-q.dx*u,b=dz-q.dz*u
    const d=sqrt(a*a+b*b+36)-6
    const valley=(1+.14*sin(.0267*a+.013*b))*q.grade
    const h=q.h+q.dh*u-d*valley
    level=max(level,h)
 }
 return level
}
function travel(field,n,rate){
 const c=rate*1.41421356
 for(let j=1;j<n;j++){
   const first=j*n,last=first+n-1
   for(let i=first+1;i<last;i++)
      field[i]=min(field[i],field[i-1]+rate,field[i-n]+rate,field[i-n-1]+c,field[i-n+1]+c)
 }
 for(let j=n-2;j>0;j--){
   const first=j*n,last=first+n-1
   for(let i=last-1;i>first;i--)
      field[i]=min(field[i],field[i+1]+rate,field[i+n]+rate,field[i+n-1]+c,field[i+n+1]+c)
 }
}
export function shapeField(p,track){
 const unit=5.574,radius=ceil((p.r+113)/unit),n=radius*2+1
 const x0=p.x-radius*unit,z0=p.z-radius*unit
 const lo=new Float32Array(n*n),hi=new Float32Array(n*n),hit=new Float32Array(n*n)
 let h=new Float32Array(n*n),q=new Float32Array(n*n)
 lo.fill(1e4);hi.fill(1e4);hit.fill(1e4)
 const branches=skeleton(p.east?east:west)
 for(const a of track.stations){
    const steps=ceil(a.length/3.03)
    for(let j=0;j<=steps;j++){
       const f=j/steps,x=(a.a.x+(a.b.x-a.a.x)*f-x0)/unit,z=(a.a.z+(a.b.z-a.a.z)*f-z0)/unit
       const y=a.h0+(a.h1-a.h0)*f
       for(let i=floor(x)-2;i<=x+2;i++)for(let k=floor(z)-2;k<=z+2;k++){
          const id=i+k*n,d=(x-i)**2+(z-k)**2
          if(d>3.27||d>=hit[id])continue
          hit[id]=d;hi[id]=y;lo[id]=-y
       }
    }
 }
 // Steps below the public viewing platforms. Adjacent high points are allowed
 // on the inland side; the city view opens above the falling tree line.
 const vx=p.east?3112:-718,vz=p.east?-2629:-2247
 const angle=p.east?-.718:1.042
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=x0+i*unit,z=z0+j*unit,k=j*n+i
    const u=x-vx,v=z-vz
    const d=u*sin(angle)+v*cos(angle),w=abs(u*cos(angle)-v*sin(angle))
    if(d>14&&d<281&&w<19+.987*d)hi[k]=min(hi[k],p.high-(d-14)*.554)
    const a=x-p.x,b=z-p.z
    const t=hypot(a,b)
    if(t>p.r-29)hi[k]=min(hi[k],p.low+max(0,(p.r-t))*.54)
    const f=smooth((p.r-t)/96)
    if(f<=0)continue
    const r=sin(.012*x-.001*z)+.41*cos(.027*z-.003*x)
    const u1=.614*cos(.009*x+.011*z)+.386*sin(.019*x-.021*z)
    const height=spurs(a+24*r,b+31*u1,branches)
    const grain=1.39*escarpment(x,z,.51)
    h[k]=f*(height+grain+3.61*r+8.71*u1)
 }
 const maxRise=unit*1.043
 travel(lo,n,maxRise);travel(hi,n,maxRise)
 for(let i=0;i<n*n;i++)h[i]=min(hi[i],max(-lo[i],h[i],0))
 // Remove knife-edge ramps arising where two constraints meet. A second
 // pass with opposite signs controls slopes on either side of a ravine.
 const erode=unit*1.162
 for(let k=0;k<2;k++){
   travel(h,n,erode)
   for(let i=0;i<h.length;i++)h[i]*=-1
 }
 for(let round=0;round<8;round++){
   for(let j=1;j<n-1;j++)for(let i=1;i<n-1;i++){
      const k=j*n+i
      const average=(h[k-n]+h[k+n]+h[k-1]+h[k+1])*.25
      q[k]=hit[k]<2.?hi[k]:.66*average+.34*h[k]
   }
   ;[h,q]=[q,h]
 }
 // The same elliptic solve covers an entire road bend. Impose the road
 // and all footings together. A local relaxation on the *surface*, rather
 // than on each lot, lets a high saddle span the gaps between neighbours.
 function settle(sites){
    const hard=new Float32Array(n*n),elevation=new Float32Array(n*n)
    const reach=new Float32Array(n*n);reach.fill(1e4)
    for(const s of sites){
       if(abs(s.x-p.x)>p.r||abs(s.z-p.z)>p.r)continue
       const radius=hypot(s.w,s.d)*.5+unit*3.
       const i0=max(1,floor((s.x-radius-x0)/unit)),i1=min(n-2,ceil((s.x+radius-x0)/unit))
       const j0=max(1,floor((s.z-radius-z0)/unit)),j1=min(n-2,ceil((s.z+radius-z0)/unit))
       const round=s.type!=='villa'&&(s.round||s.type!=='annex')
       for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
         const dx=x0+i*unit-s.x,dz=z0+j*unit-s.z
         const u=abs(dx*s.c-dz*s.s),v=abs(dz*s.c+dx*s.s)
         const e=round?(hypot(u/s.w,v/s.d)-.5)*s.d:max(u-s.w*.5,v-s.d*.5)
         const k=j*n+i
         if(e>5.9||hit[k]<3.27)continue
         const f=1.-smooth((e+1.42)/7.32)
         if(f<=hard[k])continue
         reach[k]=0;hard[k]=f;elevation[k]=s.y-.105
       }
    }
    travel(reach,n,unit)
    // Keep the toe of a cut below the next road without forcing a
    // vertical drop at the downhill edge of each lot. Travel from both
    // sets of anchors, and blend the envelope into the natural hill.
    const lower=new Float32Array(n*n),upper=new Float32Array(n*n)
    lower.fill(1e4);upper.fill(1e4)
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
       const k=j*n+i
       if(hit[k]<3.27||hypot(i-radius,j-radius)*unit>p.r-26){
          upper[k]=h[k];continue
       }
       if(hard[k]>.87){
          lower[k]=-elevation[k]+1.06
          upper[k]=elevation[k]+1.51
       }
    }
    travel(lower,n,1.163*unit);travel(upper,n,1.335*unit)
    const support=new Float32Array(n*n)
    for(let k=0;k<h.length;k++){
       const floor=min(-lower[k],upper[k])
       const border=1.-smooth((reach[k]-103.)/95.)
       if(border<=0||hit[k]<3.27)continue
       const take=floor-h[k]
       if(take>0){
          h[k]+=take*border
          support[k]=h[k]
       }
    }
    // Light smoothing rounds out the joins at the next contour.
    const band=[]
    for(let k=n+1;k<n*(n-1)-1;k++){
       if(reach[k]>206.||k%n===0||k%n===n-1||hit[k]<3.27)continue
       if(hard[k]>=.9999){h[k]=elevation[k];continue}
       const hold=.00183+.315*smooth((reach[k]-15.)/119.)
       const weight=hard[k]**2
       elevation[k]=weight*elevation[k]+(1.-weight)*hold*h[k]
       hard[k]=(1.-weight)*(1.-hold)
       band.push(k)
    }
    // Symmetric Gauss-Seidel sweeps relax both sides of each saddle. The
    // mildly screened outer band restores the original ridgelines.
    for(let it=0;it<42;it++){
       for(let m=0;m<band.length;m++){
          const k=band[it&1?band.length-1-m:m]
          const near=h[k-1]+h[k+1]+h[k-n]+h[k+n]
          const far=h[k-1-n]+h[k+1+n]+h[k-n+1]+h[k+n-1]
          const target=elevation[k]+(.191*near+.059*far)*hard[k]
          h[k]=max(support[k]-.95,h[k]+1.395*(target-h[k]))
       }
    }
 }
 const sample=(x,z)=>{
   const u=(x-x0)/unit,v=(z-z0)/unit,i=floor(u),j=floor(v)
   const k=i+j*n
   const a=h[k]+(u-i)*(h[k+1]-h[k]),b=h[k+n]+(u-i)*(h[k+n+1]-h[k+n])
   return a+(v-j)*(b-a)
 }
 sample.settle=settle
 return sample
}
