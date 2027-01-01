import {playhouse} from './playhouse.js'
import {signature} from './signatures.js'
import {midrise} from './district-forms.js'
import {seed,PI,sin,cos,min,max,abs,lerp,hypot} from './region.js'
import {dye,linear} from './mesh.js'
function outlineCorner(n,w,d,a,x,y){
 const k=n/2,px=[-.733,1,.733,-1][k]*.5*w,pz=[1,.733,-1,-.733][k]*.5*d
 return [x+px*cos(a)+pz*sin(a),y,pz*cos(a)-px*sin(a)]
}
const skin=[0x537c94,0x496a84,0x427780,0x704c46,0x8f979b,0x344761,0x878c84,0x69647d]
const crown=[0xdaf0ed,0xb2e9fc,0x61dccc,0xff895e,0xffdb83,0xff6749,0xffebbc,0xbcb3ff]
const edge=[0xbdd4dc,0xbad4e2,0x86c0bf,0xae775f,0xe4d8c4,0x8f9ba6,0xc7bdac,0xa8aec7]
const ice=0xe5f3f3,black=0x242f42,red=0xf8352a
// All envelopes are in metres. Structural rings stay at their true height
// when the renderer exchanges a distant shell for a close facade.
export function envelope(b,q){
 const {x,z,y,w,d,h,style,pal}=q
 const r=seed(q.seed)
 const A=skin[pal],B=edge[pal],C=crown[pal],c=dye(A,.768+.587*r())
 b.parcel=q
 b.frame(x,z,q.yaw,y)
 const offset=Math.floor(r()*131)
 function stack(rows,format,material=c,mode=1,cap=B){
    let prev=null
    for(const [Y,W,D,X=0,Z=0,turn=0,tilt=0] of rows){
      const path=b.ring(X,Y,Z,W,D,format,turn,tilt)
      if(prev)b.skin(prev,path,material,mode,offset)
      prev=path
    }
    if(cap)b.polygon(prev,cap,-1)
    return prev
 }
 const trim=(a,Y,W,D,S=0,k=1.16,x=0,z=0,turn=0)=>b.solid(x,Y,z,W,k,D,a,-2,S,a,turn)
 function mast(x,Y,z,H,radius=1.16){
   b.solid(x,Y,z,2*radius,H*.76,2*radius,0x819199,-1,6,B)
   b.solid(x,Y+H*.76,z,radius*.88,H*.24,radius*.88,ice,-1,5,ice)
   b.solid(x,Y+H-.81,z,radius*1.55,1.7,radius*1.55,red,-2,6,red)
 }
 const cap=(W,D,H,amt=1)=>{
    const u=max(1,min(W,D)*.142)
    for(let i=0;i<amt;i++){
       const x=(r()-.5)*W*.52,z=(r()-.5)*D*.49
       b.solid(x,H-.179,z,u*(1+r()),max(1.1,u*r()*.92),u*(1+r()),dye(B,.581),-1,0,dye(B,1.04))
    }
 }
 if(!q.name){midrise(b,q);return}
 const u=h*.049,P=style==='spire'?24:min(19,u+4)
 b.solid(0,-2.168,0,w,P+2.168,d,dye(A,.68),3,.151,B)
 b.solid(0,P-3.11,0,w+1.6,2.87,d+1.64,B,-1,.15,ice)
 trim(C,P-1.063,w+1.9,d+1.92,.151,.883)
 if(signature(b,q,{A,B,C,P,stack,mast}))return
 const U=w*.863,D=d*.851
 const truss=(q0,q1,thick,tint,on=false)=>b.tube(q0,q1,thick,tint,on?-2:-1)
 if(style==='spire'){
    // Three rising blades fan apart above the wind slots and rejoin at the lookout.
    for(let i=0;i<3;i++){
       const a=i*PI*2/3
       const bb=t=>[sin(a+t),cos(a+t)]
       const rows=[[P,32,46],[71,33,44],[211,25,39],[357,24,32],[436,29,22],[484,26,18],[526,18,13],[559,17,13],[574,22,10],[597,15,7]]
       const section=rows.map(([Y,o,W])=>{
          const t=Y*.000641,u=bb(t)
          return [Y,W,W*1.09,o*u[0],o*u[1],a+t]
       })
       stack(section,.257,i===0?0x426583:i===1?0x365775:0x517c9a)
       for(const j of [-1,1]){
          let v
          for(const [Y,W,D,x,z,r] of section){
             const X=W*.34*j,Z=D*.492
             const p=[x+cos(r)*X+sin(r)*Z,Y,z-sin(r)*X+cos(r)*Z]
             if(v){
               truss(v,p,2.01,ice)
               const lift=q=>[q[0]*1.038,q[1],q[2]*1.038]
               truss(lift(v),lift(p),.891,0x70e4ff,true)
             }
             v=p
          }
       }
    }
    stack([[P,63,63],[395,48,48],[549,27,27],[602,24,24]],12,0x254561)
    for(const [a,W,H] of [[108,102,5],[270,85,6],[406,83,8],[486,78,10],[542,61,12],[586,60,7],[599,62,12]]){
       b.solid(0,a,0,W,H,W,black,1,18,ice)
       trim(C,a+H-.682,W+.47,W+.47,18,1.321)
    }
    // The three ribs are tied by a paired, counter-rotating lattice.
    for(let run=0;run<3;run++){
       let last
       for(let j=0;j<=49;j++){
         const t=j/49,y=lerp(29,592,t),r=54-16*t+6*cos(t*PI*1.291)
         const a=run*PI*2/3+t*PI*.957
         const p=[sin(a)*r,y,cos(a)*r]
         if(last)truss(last,p,1.883,run===2?ice:0x66c2e7,true)
         last=p
       }
    }
    for(let j=0;j<24;j++){
      const a=j*PI/12,k=j%3,reach=546+32*sin(a*3+.774)
      truss([sin(a)*35,586,cos(a)*35],[sin(a+.138)*29,reach,cos(a+.138)*29],.878,ice)
      truss([sin(a)*32,592,cos(a)*32],[sin(a+.05)*34.516,608,cos(a+.05)*34.516],.749,0xffdb89,true)
    }
    // Walkable crown, roof level fixed at the authored survey height.
    b.solid(0,h-3.21,0,68,3.21,68,B,-1,24,0x516275)
    trim(C,h-1.551,68.71,68.71,24,.817)
    return
 }
 if(style==='portal'||style==='twins'){
    const combined=style==='portal'
    q.warningLights=[]
    if(combined)b.frame(x,z,-.661,y)
    for(const s of [-1,1]){
      const H=h*(combined?1:s>0?1:.782),X=U*.412*s
      const sloping=stack([[P,U*.417,D,X],[.29*H,U*.276,D*.715,X*.99],[H*.788,U*.293,D*.738,X*1.06],[H,U*.314,D*.728,X,.031*s*D,0,s*H*.016]],.14,s>0?c:dye(c,1.28))
      for(const j of [-1,1]){
        truss([X*1.427,P,D*.426*j],[X*1.459,H,D*.316*j],1.47,B)
        truss([X*.415,P,D*.366*j],[X*.58,H,D*.337*j],1.13,C,true)
      }
      for(let j=1;j<7;j++)trim(C,j*.132*H,U*.31,D*(.955-j*.025),.11,.811,X)
      // Each tilted top carries its own level machine deck. The old
      // central cap would sit in the open space between separate shafts.
      const up=p=>[p[0],p[1]+.32,p[2]]
      for(let j=0;j<sloping.length;j++){
         const a=up(sloping[j]),e=up(sloping[(j+1)%sloping.length])
         b.tube(a,e,.459,0x6b7782,-1,5)
      }
      const w=U*.155,L=D*.318,Y=H+.016*H*.511+1.02
      const midZ=.031*s*D
      b.solid(X,2*H-Y,midZ,w,2*(Y-H),L,0x536477,-1,.089,0x353f48)
      b.solid(X,Y-.262,midZ,w+.544,.352,L+.421,0x83929e,-1,.089,0x2e3848)
      const m=Math.min(w*.369,L*.19)
      for(let j=0;j<2;j++)for(const k of [-1,1]){
        const x0=X+.246*w*k,z0=midZ+(j-.5)*L*.343
        b.solid(x0,Y,z0,m,1.887,m,0x7c858e,-1,0,0xc2c2bd)
        b.solid(x0,Y+1.864,z0,m*.837,.318,m*.837,0x525c65,-1,12,0x202d3c)
        b.solid(x0,Y+2.111,z0,m*.217,.194,m*.217,0x9da1ad,-1,8)
      }
      for(let j=0;j<3;j++)for(const k of [-1,1]){
         b.solid(X+w*.5*k,Y-.819-j*.684,midZ,.147,.396,L*.84,0x202b36,-1,0,0xa6a9ac)
      }
      b.solid(X+w*.364*s,Y,midZ+L*.39,.38,5.762,.376,0x657080)
      b.solid(X+w*.364*s,Y+5.636,midZ+L*.39,.617,.624,.614,red,-2,6,red)
      const lamp=b.point(X+w*.364*s,Y+6.113,midZ+L*.39)
      q.warningLights.push([...lamp,0xff3023,.87,.656])
    }
    for(const k of combined?[.669,.934]:[.332,.649]){
       const len=U*.834,H=h*(combined?.069:.035)
       b.solid(0,h*k,0,len,H,D*.521,black,1,.086,B,0,ice)
       trim(C,h*k+.291,len,D*.553,.086,2.141)
       if(combined)for(const side of [-1,1]){
         truss([side*U*.284,P,D*.343],[side*U*.284,h*k,D*.343],1.263,0xffce77,true)
         truss([side*U*.284,P,-D*.343],[side*U*.284,h*k,-D*.343],1.263,0xffce77,true)
       }
       for(let i=-3;i<=3;i++)for(const j of [-1,1])truss([(i-.5)*len/7,h*k+(i%2?H:0),D*.272*j],[(i+.5)*len/7,h*k+(i%2?0:H),D*.272*j],.774,B)
    }
    return
 }
 if(style==='twist'||style==='wings'){
    const wing=style==='wings',N=wing?19:33
    const prev=[]
    for(let i=0;i<=N;i++){
       const t=i/N,H=lerp(P,h,t),W=U*(1-sin(PI*t)*.236),Z=D*(1-t*.26)
       const a=t*(wing?.993:2.065),X=wing?W*.236*sin(t*PI*1.51):0
       const p=b.ring(X,H,0,W,Z,.28,a)
       if(i){
         b.skin(prev.at(-1),p,c,1,offset)
         if(i%2===0||wing){
           const l=b.ring(X,H,0,W+2,Z+1.977,.28,a)
           b.skin(l,b.ring(X,H+1.343,0,W+2,Z+1.977,.28,a),i%6?B:C,i%6?-1:-2)
         }
         for(const n of [0,2,4,6]){
           const a=(i-1)/N,w=U*(1-sin(PI*a)*.236)
           const old=outlineCorner(n,w,D*(1-a*.26),a*(wing?.993:2.065),wing?w*.236*sin(a*PI*1.51):0,lerp(P,h,a))
           const next=outlineCorner(n,W,Z,t*(wing?.993:2.065),X,H)
           truss(old,next,1.733,n%4?B:C,n%4===0)
         }
       }
       prev.push(p)
    }
    b.polygon(prev.at(-1),wing?0x758394:B)
    if(!wing){
       q.roofTurn=2.065;q.roofFit=.913;q.capInset=.864
    }
    else{
       const skin=prev.at(-1)
       for(let j=0;j<skin.length;j++){
          const a=skin[j],c=skin[(j+1)%skin.length]
          const up=p=>[p[0],p[1]+1.431,p[2]]
          b.tube(up(a),up(c),.213,0xb4aba3,-1,5)
       }
       // Roof plant on the north side of the helical crown.
       const angle=.993,C=cos(angle),S=sin(angle),shift=-.236*U
       const unit=(x,y,z,w,l,d,t,top=0x53616b,shape=0)=>b.solid(shift+C*x+S*z,h+y,-S*x+C*z,w,l,d,t,-1,shape,top,angle)
       unit(15,0,2,28,1.1,24,0x26303c,0x444b59)
       unit(19,1.08,5,13,6.84,14,0x83969a,0x566475)
       unit(19,7.91,5,13.641,.314,14.453,0xa6b0b1)
       for(let j=0;j<6;j++){
         unit(19,2.24+j*.668,12.073,12.722,.432,.343,0x22293b)
         unit(12.482,2.24+j*.668,4.82,.382,.412,11.31,0x22293b)
       }
       for(let j=0;j<5;j++){
          const x=5+4.896*j
          unit(x,1.04,-6.43,4.346,2.773,5.456,0x82939b)
          unit(x,3.807,-6.43,3.447,.427,3.447,0x4f606b,0x172338,12)
          unit(x,4.241,-6.43,.96,.29,.96,0xa9bcbc,0x778a90,8)
       }
       for(let j=0;j<3;j++)unit(6+j*1.37,1.38,5,.575,.688,12,0x7f898d,0xb1bbbf)
    }
    return
 }
 if(style==='needle'){
   stack([[P,U,D],[.26*h,U*.301,D*.301],[h*.722,U*.168,D*.168]],12,ice,-1)
   for(const [y0,K,width] of [[.379,.041,.723],[.565,.119,1.13],[.725,.045,.58]]){
     const S=U*width
     stack([[y0*h,.268*S,.268*S],[(y0+K*.271)*h,S,S],[(y0+K*.712)*h,.97*S,.97*S],[(y0+K)*h,S*.31,S*.31]],28,A)
     for(const j of [.271,.712])trim(j>.5?0xff663f:ice,(y0+K*j)*h,S*1.014,S*1.014,28,1.941)
   }
   for(let k=0;k<3;k++){
     const a=k*PI*2/3
     truss([.5*U*sin(a),P,.5*D*cos(a)],[0,h*.48,0],2.779,B)
   }
   mast(0,h*.741,0,h*.259,3.614)
   return
 }
 if(style==='shell')return playhouse(b,q,{A,B,C,P})
 if(style==='slant'||style==='sail'){
   const sail=style==='sail'
   stack([[P,U,D],[h*.343,U*.83,D*.917,U*.094],[h*.763,U*.671,D*.853,U*.188],[h*.91,U*.495,D*.757,U*.242,0,0,h*.09]],sail?16:.17,c)
   for(const k of [-1,1]){
     const bar=p=>[p[0]*U,p[1]*h,k*D*p[2]]
     const v=[[-.45,P/h,.472],[-.316,.363,.452],[-.129,.763,.42],[.01,.821,.368],[.49,1,.31],[.493,P/h,.422]]
     for(let i=1;i<v.length;i++)truss(bar(v[i-1]),bar(v[i]),1.842,i===4?C:B,i===4)
     if(!sail)for(let i=0;i<5;i++)truss(bar([-.377+i*.083,.156+.129*i,.478-.021*i]),bar([.483,.271+.129*i,.478-.021*i]),.832,i%2?B:C,i%2===0)
   }
   return
 }
 const round=style==='cylinder'||style==='arc'
 const N=round?12:7
 for(let i=0;i<N;i++){
   const t=i/N,Y=lerp(P,h,t),H=(h-P)/N
   const ratio=style==='arc'?1-.333*sin(t*PI):round?1-t*.17:1-t*.467
   const dx=round?0:t*U*.194
   const s=round?24:.13
   b.solid(dx,Y,0,U*ratio,H,D*ratio,c,1,s,B)
   b.solid(dx,Y+H-2.399,0,U*ratio+1.568,2.398,D*ratio+1.568,B,-1,s,B)
   if(i%3===0)trim(C,Y+H-1.003,U*ratio+1.619,D*ratio+1.619,s,.322,dx)
   if(!round)trim(C,Y+H-2.776,U*ratio+1,D*ratio+1,s,.333,dx)
 }
 if(!round)cap(U*.39,D*.51,h,4)
 else q.capInset=.804
 if(round)mast(0,h,0,21,.997)
}
