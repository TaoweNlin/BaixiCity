import * as T from 'three'
import {MeshBook,linear,dye} from './mesh.js'
import {cos,sin,PI,seed,max,min,abs,hypot} from './region.js'
import {drawOnce,decalText} from '../library/kit.js'
const white=0xece9de,grey=0x8c9aa5,pearl=0xd3dcd9,ink=0x202d40,steel=0x43576b
const copper=0xb8723a,orange=0xe77632,ice=0x77e2ef,flare=0xff4937,yellow=0xffce82,glass=0x234460
const tau=PI*2
const next=(a,b,f)=>a+(b-a)*f
const swing=(a,r,y=0)=>[r*sin(a),y,r*cos(a)]
function bezel(b,r,y,h,t,segments=64,inner=false){
 b.solid(0,y,0,r*2,h,r*2,t,inner?-2:-1,segments,t,0,inner?ink:steel)
}
function rail(b,r,y,n=64,gate=false){
 for(let i=0;i<n;i++){
   if(gate&&(i===0||i===n-1))continue
   const u=i*tau/n,v=(i+1)*tau/n
   b.tube(swing(u,r,y),swing(u,r,y+1.19),.064,steel)
   for(const h of [.45,1.19])b.tube(swing(u,r,y+h),swing(v,r,y+h),.067,h<1?grey:pearl)
 }
}
function roundLobby(b,R,y,h,n=48){
 const floor=b.ring(0,y,0,2*R,2*R,n)
 const roof=b.ring(0,y+h,0,2*R,2*R,n)
 b.skin(floor,roof,glass,1)
 for(let i=0;i<n;i++){
    const a=tau*(i+.5)/n
    const [x,,z]=swing(a,R+.059)
    b.solid(x,y,z,.208,h,.35,i%6===1?orange:ink,-1,0,ink,a)
    b.tube(swing(a,R+.152,y+h*.71),swing(a+tau/n,R+.152,y+h*.71),.064,grey)
 }
}
function tubeEnd(b,p,q,r,t,segments=16){
 b.tube(p,q,r,t,-1,segments)
 const A=new T.Vector3(...p),B=new T.Vector3(...q),axis=B.clone().sub(A).normalize()
 const X=new T.Vector3(1,0,0).cross(axis).normalize(),Y=axis.clone().cross(X)
 const pts=Array.from({length:segments},(_,j)=>{
    const phi=j*tau/segments,u=cos(phi)*r,v=sin(phi)*r
    return b.point(q[0]+X.x*u+Y.x*v,q[1]+X.y*u+Y.y*v,q[2]+X.z*u+Y.z*v)
 })
 b.polygon(pts,t)
}
function telescope(b,R,Y,tilt){
 const at=f=>[0,Y+sin(tilt)*R*f,cos(tilt)*R*f]
 for(const [a,c,t,w] of [[-.43,.14,ink,.148],[.08,.884,0x29394e,.119],[.156,.412,white,.123],[.46,.563,grey,.124],[.589,.62,orange,.127],[.714,.883,0x18202f,.137],[.846,.882,grey,.144]]){
    b.tube(at(a),at(c),w*R,t,-1,20)
 }
 tubeEnd(b,at(.82),at(.859),R*.112,0x234269,20)
 tubeEnd(b,at(.858),at(.86),R*.071,0x131f3d,20)
 const mark=at(.862);mark[0]+=.79
 b.tube(mark,at(.863),.089,0x76b7c8,-2,8)
}
export function dome(b,x,y,z,R,yaw,site,small=false){
 const a=site.yaw,px=site.x+x*cos(a)+z*sin(a),pz=site.z-x*sin(a)+z*cos(a)
 b.frame(px,pz,a+yaw,site.y+y)
 const col=small?.692:.642,Y=R*col
 b.solid(0,-3.49,0,R*2.038,3.81,R*2.038,0x596373,-1,56,grey)
 bezel(b,R*1.001,.24,.053*R,ink)
 roundLobby(b,.971*R,.049*R,.227*R,small?28:52)
 bezel(b,1.044*R,.271*R,.057*R,pearl)
 bezel(b,1.049*R,.272*R,.012*R,ice,56,true)
 bezel(b,.927*R,.313*R,Y-.324*R,white)
 bezel(b,.932*R,Y-.19*R,.043*R,orange)
 bezel(b,.985*R,Y-.102*R,.095*R,ink)
 bezel(b,1.011*R,Y-.061*R,.034*R,grey)
 rail(b,R*1.018,.324*R,small?32:64)
 const n=small?19:33,m=small?13:19
 const latch=small?.046:.182
 // Two independently built dome leaves. Their slot edges follow a constant
 // Cartesian separation all the way over the zenith.
 for(const s of [-1,1]){
   const roof=(i,j,dr=0)=>{
      const theta=next(latch,PI*.5-.0003,i/m)
      const phi=j*PI/n,R0=R+dr
      return [s*sin(theta)*R0,Y+sin(phi)*cos(theta)*R0,cos(phi)*cos(theta)*R0]
   }
   const Q=(...p)=>b.point(...roof(...p))
   for(let j=0;j<n;j++){
     for(let i=0;i<m;i++){
       const u=i+(s>0?0:1),v=i+(s>0?1:0)
       const t=dye(white,.894+.063*(i%2)+.038*sin(j*11.746+i*7.91))
       b.quad(Q(u,j),Q(v,j),Q(v,j+1),Q(u,j+1),t)
       b.quad(Q(u,j+1,-R*.056),Q(v,j+1,-R*.056),Q(v,j,-R*.056),Q(u,j,-R*.056),ink)
       if(i%4===0&&i>0)b.tube(roof(i,j,.014),roof(i,j+1,.014),.052,0x9faeb4,-1)
       if(j%5===2&&i<m-1)b.tube(roof(i,j,.019),roof(i+1,j,.019),.04,0xb5c1c5)
     }
     const start=s>0?j:j+1,end=s>0?j+1:j
     b.quad(Q(0,start),Q(0,end),Q(0,end,-R*.056),Q(0,start,-R*.056),steel)
     b.tube(roof(0,j,.061),roof(0,j+1,.061),R*.017,grey,-1,6)
     b.tube(roof(.36,j,.081),roof(.36,j+1,.081),R*.0057,j%3?steel:orange,-1)
     if(j%6===1)b.tube(roof(0,j,.13),roof(.64,j,.13),.128,ink)
   }
   for(const k of [-1,1]){
      const z0=k*.978*R
      b.solid(s*R*latch,Y-R*.079,z0,R*.062,R*.104,R*.057,steel)
   }
 }
 if(small){
    for(let i=0;i<n;i++){
       const a=i*PI/n,v=(i+1)*PI/n
       b.tube([0,Y+sin(a)*R,cos(a)*R],[0,Y+sin(v)*R,cos(v)*R],.68,steel)
    }
 }else{
   telescope(b,R,Y,.438)
   for(let j=0;j<28;j++){
      const a=tau*j/28
      const [tx,,tz]=swing(a,R*.951)
      b.solid(tx,Y-.142*R,tz,.263,.067*R,.301,steel,-1,0,ink,a)
      if(j%4===2)b.solid(tx,Y-.068*R,tz,.411,.286,.56,yellow,-2,0,yellow,a)
   }
 }
}
export function dish(b,q,scale=1,tilt=.812){
 // Scale the entire local instrument frame. World coordinates, planted
 // terraces, distances between buildings and optical axis stay independent.
 const point=b.point
 b.point=function(x,y,z){return point.call(this,x*scale,y*scale,z*scale)}
 b.frame(q.x-3*q.c-2*q.s,q.z+3*q.s-2*q.c,q.yaw-.363,q.y)
 bezel(b,16.372,-2.628,3.523,steel)
 roundLobby(b,15.188,.872,4.21,42)
 bezel(b,16.441,5.04,.77,white)
 bezel(b,16.458,5.106,.147,ice,54,true)
 bezel(b,12.74,5.652,2.156,ink)
 bezel(b,12.886,7.26,.489,copper)
 rail(b,16.176,5.827,50)
 const R=26.624,H=31.441
 const dishPoint=(a,f,delta=0)=>{
    const u=cos(a)*f*R,v=sin(a)*f*R
    const bow=8.613*f*f+delta
    return [u,H+v*cos(tilt)+bow*sin(tilt),-v*sin(tilt)+bow*cos(tilt)]
 }
 const P=(a,f,d)=>b.point(...dishPoint(a,f,d))
 for(const j of [-1,1]){
    const x=j*7.321
    b.solid(x,7.706,.381,3.74,8.56,13.38,white,-1,.235,grey)
    for(const s of [-1,1]){
      b.tube([x,12.8,s*5.211],[j*6.295,H-1,-3.154],1.919,steel,-1,8)
      b.tube([x+j*1.46,12.67,5.16*s],[j*7.876,H-1,-3.154],.41,orange)
    }
    b.tube([x,11.76,-4.42],[x,H-4.521,9.472],.55,steel,-1,6)
    b.tube([x,H-4.521,9.472],[x,H,-1.372],.61,grey,-1,6)
 }
 b.tube([-9.437,H-1.,-3.151],[9.437,H-1.,-3.151],2.824,steel,-1,12)
 const N=72
 for(let i=0;i<N;i++){
    const a=i*tau/N,c=(i+1)*tau/N
    for(let j=0;j<12;j++){
       const u=j/12,v=(j+1)/12
       const k=dye(white,.866+.104*(j%2)+.036*(i%2))
       b.quad(P(a,u),P(a,v),P(c,v),P(c,u),k)
       b.quad(P(c,u,-.17),P(c,v,-.17),P(a,v,-.17),P(a,u,-.17),pearl)
       if(i%2===0)b.tube(dishPoint(a,u,.021),dishPoint(a,v,.021),.046,0xa7b0ae)
       if(i%3===0)b.tube(dishPoint(a,u,-.24),dishPoint(a,v,-.24),.131,steel)
       if(j%2===1)b.tube(dishPoint(a,v,.027),dishPoint(c,v,.027),.054,grey)
    }
    b.tube(dishPoint(a,1),dishPoint(c,1),.293,pearl,-1,6)
    b.tube(dishPoint(a,.992,-.481),dishPoint(c,.992,-.481),.163,copper)
    if(i%3===0){
      const pitch=a+tau/24
      const A=dishPoint(a,.571,-4.982)
      b.tube([-3*cos(a),H-2,-3.151],A,.256,ink)
      b.tube(A,dishPoint(a,.991,-.221),.17,steel)
      b.tube(A,dishPoint(pitch,.571,-4.982),.161,steel)
      b.tube(A,dishPoint(pitch,.809,-.247),.117,grey)
      b.tube(A,dishPoint(a,.43,-.216),.157,steel)
    }
    if(i%18===5){
       for(const j of [-1,1]){
         const s=a+j*.161
         b.tube(dishPoint(s,.857),dishPoint(a,.021,21.41),.164,steel,-1,6)
         b.tube(dishPoint(s,.858,.103),dishPoint(s,.851,1.212),.226,orange)
       }
    }
 }
 const joint=dishPoint(0,0,21.362)
 tubeEnd(b,dishPoint(0,0,19.711),joint,1.384,ink,14)
 tubeEnd(b,joint,dishPoint(0,0,22.591),.851,orange,14)
 tubeEnd(b,dishPoint(0,0,22.5),dishPoint(0,0,22.813),.491,flare,14)
 b.point=point
}

// A shared observation court, instrument operations annex and warm low-level
// lighting. Keeps the front of both optical systems clear for the public walk.
export function observatories(town,p,emission){
 const b=new MeshBook(),site=p.type==='dome',R=site?88.937:76.114
 const place=(x,z)=>[p.x+x*p.c+z*p.s,p.z+z*p.c-x*p.s]
 const offset=(x,z,a=0)=>{const [X,Z]=place(x,z);b.frame(X,Z,p.yaw+a,p.y)}
 const solid=(x,z,w,d,h,yaw=p.yaw)=>{
   const [X,Z]=place(x,z)
   town.contacts.push({x:X,z:Z,w,d,y:p.y-.21,h,yaw,id:'metro.station'})
 }
 const post=(a,r,z=3.3)=>{
   const [x,,v]=swing(a,r)
   const t=a+PI*.5
   b.solid(x,.061,v,.176,z,.187,ink,-1,0,grey,a)
   b.solid(x,z-.571,v,.349,.541,.333,yellow,-2,0,pearl,a)
   b.solid(x,z-.028,v,.417,.086,.392,ink,-1,0,steel,a)
   const y=place(x,v)
   emission.push({x:y[0],z:y[1],y:p.y+z-.252,color:0xffbe79,power:29.61,reach:9.97})
 }
 offset(0,0)
 const N=96
 bezel(b,R,-5.153,5.146,0x58656b,N)
 for(const t of [R-10.67,R-6.731,R-1.763,R-.649]){
    for(let i=0;i<N;i++){
       const a=tau*i/N,c=a+tau/N
       const h=.033
       b.tube(swing(a,t,h),swing(c,t,h),t>R-1?.093:.047,t>R-2?copper:grey)
    }
 }
 for(let i=0;i<N;i++){
   if(i%6===0)post(i*tau/N,R-1.57,i%12===0?3.364:1.137)
   const u=i*tau/N,a=swing(u,R-6.713,.016),c=swing(u,R-.739,.016)
   b.tube(a,c,.038,steel)
   if(i%4===1)b.tube(swing(u,R-1.938,.024),swing(u,R-1.118,.024),.068,white,-2)
 }
 rail(b,R-.346,.024,N,true)
 const ap=site?-6:-3,z=site?-11:-2
 if(site){
   dome(b,ap,0,z,59.917,.214,p)
   solid(ap,z,108.15,108.15,92.16)
   offset(ap,z)
   for(let n=0;n<36;n++){
      const a=tau*n/36
      const [x,,z]=swing(a,56.2)
      b.solid(x,19,z,.729,14.27,2.18,n%6===1?copper:grey,-1,0,steel,a)
      if(n%3===0)b.solid(x,28.17,z+cos(a),.421,4.17,.741,ice,-2,0,ice,a)
   }
 }else{
   dish(b,p,2.556,.727)
   solid(-3,-2,73.26,73.26,50.81)
 }
 const x=site?62.49:50.94,d=site?25:26
 offset(x,5.97)
 b.solid(0,-1,0,14.3,7.47,d,glass,1,.158,pearl)
 b.solid(0,6.25,0,14.932,.711,d+.91,pearl,-1,.169,0x70848c,0,ink)
 b.solid(0,5.884,0,14.63,.283,d+.732,ink,-1,.166,ink)
 b.solid(0,1.227,0,14.73,.197,d+.406,orange,-1,.16)
 for(const j of [-1,1]){
    const X=j*7.294
    for(let i=0;i<7;i++){
       const u=(i/6-.5)*d*.881
       b.solid(X,.113,u,.583,6.152,.298,i%3===2?copper:pearl)
    }
    b.solid(j*4.39,.0,d*.495,.748,6.37,1.041,pearl)
 }
 for(let i=0;i<3;i++){
    b.solid(-1.196,6.738,-d*.288+2.489*i,5.934,1.735,1.786,steel,-1,0,grey)
    for(let k=0;k<6;k++)b.solid(-1.197,7.081+k*.191,-d*.288+2.489*i+.88,5.826,.129,.083,ink)
 }
 b.solid(.713,3.721,d*.571,9.36,.378,4.499,pearl,-1,0,grey,0,ink)
 b.solid(.713,3.67,d*.654,9.4,.121,.259,ice,-2)
 b.solid(0,.038,d*.494,5.55,3.66,.533,ink)
 for(const i of [-1,1])b.solid(i*1.231,.143,d*.51,2.342,3.164,.154,0x395c6b,1)
 solid(x,5.97,14.27,d,6.78)
 // The orange tracking mast is deliberately slender against the white dome.
 offset(site?-68.036:-52.329,site?-32.203:-23.2)
 const height=site?47.687:39.13
 for(const i of [-1,1])for(const j of [-1,1]){
    b.tube([i*1.496,.0,j*1.496],[i*.173,height,j*.173],.112,pearl,-1,6)
    for(let l=0;l<9;l++){
       const y=l*height/9,r=1.496-1.323*l/9,q=r-1.323/9
       b.tube([i*r,y,j*r],[i*q,y+height/9,-j*q],.081,l%2?white:orange)
       if(i<0)b.tube([i*r,y,j*r],[-i*q,y+height/9,j*q],.078,steel)
    }
 }
 b.solid(0,height-.37,0,.439,3.716,.441,steel)
 bezel(b,.388,height+3.149,.576,flare,10,true)
 // Cast lettering on a short façade panel, kept in its own texture batch.
 const title=site?'望 海 天 文 台':'银 弧 射 电 站'
 const face=drawOnce('mount-id-'+p.type,1024,184,(g,w,h)=>{
    g.fillStyle='#132841';g.fillRect(0,0,w,h);g.fillStyle=site?'#ffa64b':'#62e8ec';g.fillRect(0,0,20,h)
    decalText(g,title,w*.516,64,86,'#fff8d9',956,900)
    decalText(g,site?'BAIXI   •   OPTICAL   OBSERVATORY':'BAIXI   •   RADIO   ASTRONOMY',w*.51,144,33,'#9de0df',919,700,'Arial')
 },{bright:1.42})
 const sign=new T.Mesh(new T.PlaneGeometry(9.866,1.779),face)
 sign.rotation.y=p.yaw
 const [xx,zz]=place(x,5.97+d*.508+.24)
 sign.position.set(xx,p.y+5.102,zz)
 sign.userData.skipTide=true;town.cells.scene.add(sign)
 b.frame(p.x,p.z,p.yaw,p.y)
 // Finish panels and radial joints in the exterior observation walk.
 for(const j of [-1,1]){
    const y=j*6.11
    b.solid(y,.012,R*.681,.116,.034,R*.437,copper)
 }
 const o=b.finish(title)
 return o
}
