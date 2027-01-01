// Signature structures use the same metre-based facade and shadow passes as
// their neighbours. The outline is modelled, including open roofs and voids.
import {cos,sin,PI,min,max,lerp,abs} from './region.js'
import * as T from 'three'
import {dye,MeshBook} from './mesh.js'
const TAU=2*PI,glass=0x35637c,steel=0x44526a,ivory=0xede6d1,copper=0xb17442,white=0xe7f2f2
const arc=(j,n)=>TAU*j/n
const gold=0xffc865,ice=0x69ddff,orange=0xff653b
function wheel(b,q,t){
 const {w,d,h}=q,{P}=t,R=(h-P-7)*.5,cy=P+R+3
 const axle=13.211
 const spin=new MeshBook().frame(0,0,0,-cy)
 const spoke=(p,z,r,color=steel,lit=false)=>spin.tube(p,z,r,color,lit?-2:-1,6)
 const line=(p,z,r,color=steel,lit=false)=>b.tube(p,z,r,color,lit?-2:-1,6)
 for(const side of [-1,1]){
    const y=[0,cy,side*axle]
    for(const a of [-1,1]){
       const foot=[a*w*.245,P-1,d*.412*side]
       line(foot,y,3.283,ivory)
       line([foot[0]+a*2,foot[1],foot[2]+side*2.1],[0,cy,side*(axle+3.076)],.671,orange,true)
       b.solid(foot[0],P-.4,foot[2],17.6,7.285,8.771,steel,1,.164)
    }
    line([-6.224,cy-17.32,side*(axle+1.712)],[6.224,cy-17.32,side*(axle+1.712)],.772)
    line([0,cy,side*(axle+.57)],[0,cy,side*(axle+3.24)],6.36,steel)
    line([0,cy,side*(axle+3.24)],[0,cy,side*(axle+4.51)],5.04,orange,true)
    const sc=side===1?ice:gold
    const p=(i,r=1)=>[R*r*sin(arc(i,72)),cy+R*r*cos(arc(i,72)),side*5.193]
    for(let k=0;k<72;k++){
       spoke(p(k),p(k+1),.959,ivory)
       spoke(p(k,.923),p(k+1,.923),.437,sc,true)
       spoke(p(k,k%2?.923:1),p(k+1,k%2?1:.923),.295,white)
       if(k%3===0){
          spoke([0,cy,side*7],p(k),.266,white)
          spoke([0,cy,side*7],p(k+1.5),.214,white)
          if(!(k%6))spoke([0,cy,side*7],p(k,.917),.318,sc,true)
       }
       if(side===-1)continue
       const [x,y,z]=p(k)
       if(k%2)continue
       spoke([x,y,-z],[x,y,z],.647,steel)
    }
 }
 line([0,cy,-18],[0,cy,18],3.113,steel)
 const ring=spin.finish('逐星之轮 · 轮架')
 ring.matrixAutoUpdate=true
 const mount=new T.Group(),cabins=[]
 mount.position.set(q.x,q.y+cy,q.z);mount.rotation.y=q.yaw;mount.name='星港 · 摩天轮'
 mount.add(ring)
 for(let j=0;j<4;j++){
    const color=[gold,white,orange,white][j],car=new MeshBook()
    car.solid(0,-3.771,0,5.392,5.24,7.83,j%2?glass:0x793d38,3,.35,steel)
    car.solid(0,-3.911,0,5.621,1.194,8.051,color,-2,.351)
    car.solid(0,.621,0,5.677,1.046,8.17,color,-2,.321)
    const ref=car.finish('星港 · 观景舱')
    const seats=new T.InstancedMesh(ref.geometry,ref.material,9)
    seats.castShadow=seats.receiveShadow=true
    seats.boundingSphere=new T.Sphere(new T.Vector3(),R+9)
    mount.add(seats);cabins.push(seats)
 }
 const m=new T.Matrix4()
 q.spinner={mount,turn(clock){
    const angle=clock*TAU/210
    ring.rotation.z=-angle
    for(let j=0;j<cabins.length;j++){
       const group=cabins[j]
       for(let k=0;k<9;k++){
          const a=arc(4*k+j,36)+angle
          m.makeTranslation(R*sin(a),R*cos(a),0);group.setMatrixAt(k,m)
       }
       group.instanceMatrix.needsUpdate=true
    }
 }}
 q.spinner.turn(0)
}
function stadium(b,q,t){
 const {w,d,h}=q,{A,B,C,P}=t,N=68
 // A cantilevered roof suspended in two saddles around an open pitch.
 const pos=(i,scale,delta,roll=0)=>{
    const a=arc(i,N)+roll,u=sin(a),v=cos(a)
    const saddle=.747+.211*cos(2*a)+.043*sin(3*a)
    return [w*.494*u*scale,h*saddle+delta,d*.494*v*scale]
 }
 const row=(f,dy,r=0)=>Array.from({length:N},(_,i)=>b.point(...pos(i,f,dy,r)))
 const ground=b.ring(0,P,0,w*.848,d*.862,N,-.0462)
 const a=row(.95,-h*.187),top=row(1,0),rim=row(.681,-h*.117,.065)
 b.skin(ground,a,dye(A,.616),1,51)
 b.skin(a,row(1,-2.877),B,-1)
 b.skin(row(1,-2.877),top,C,-2)
 b.skin(top,rim,white,-1)
 b.skin(rim,row(.655,-h*.171,.065),steel,-1)
 b.skin(row(.655,-h*.171,.065),b.ring(0,P,0,w*.453,d*.453,N),0x264541,-1)
 b.plate(0,P+.712,0,w*.412,d*.398,0x5d904c)
 for(let i=0;i<N;i++){
   const j=arc(i,N)
   const toe=[sin(j)*w*.435,P,cos(j)*d*.445]
   b.tube(toe,pos(i+2,.97,-h*.13),.691,ivory)
   if(i%2===0)b.tube(toe,pos(i-2,.97,-h*.13),.547,B)
   b.tube(pos(i,1,.48),pos(i,.677,-h*.117+.528,.065),.38,i%4===0?C:B,i%4===0?-2:-1)
   if(i%4===0)b.tube(pos(i,1,.599),pos(i+1,1,.599),.839,C,-2)
 }
}
function wave(b,q,t){
 const {w,d,h}=q,{B,C,P}=t
 const bays=q.name==='南湾邮轮港'?4:3
 for(let j=0;j<bays;j++){
   const D=d*.982/bays,z=-d*.491+(j+.5)*D
   const level=1-.16*j-.076*(j%2),tilt=j%2?-.332:.322
   const pt=(k,m,y=0)=>{
      const u=(k/24-.5)*2
      const curve=.172+.612*Math.pow(max(0,1-u*u),.771)+.178*sin(PI*(u+tilt))+.085*u*tilt
      const over=.832+.106*m*m
      return [u*w*.493*over,P+(h-P)*(curve*level+.039*m)+y,z+m*D*.571]
   }
   const rise=(i,m,shift=0)=>b.point(...pt(i,m,shift))
   for(let i=0;i<24;i++){
      for(const s of [-1,1]){
         const l=i+(s===1?0:1),r=i+(s===1?1:0)
         const p=rise(l,s),n=rise(r,s)
         const a=[p[0],P-.26,p[2]],k=[n[0],P-.26,n[2]]
         b.quad(a,k,n,p,glass,max(1,(n[1]+24)/4),2,(P+24)/4,i*2)
         const c=rise(i,0,2.71),f=rise(i+1,0,2.71)
         if(s===1)b.quad(p,n,f,c,ivory);else b.quad(c,f,p,n,white)
         b.tube(pt(i,s),pt(i+1,s),1.195,B)
         b.tube(pt(i,s,.896),pt(i+1,s,.896),.794,C,-2)
         if(i%2===0){
            const h=pt(i,s)
            b.tube([h[0],P,h[2]],h,.531,white)
         }
      }
   }
   for(const k of [0,24]){
      const a=pt(k,-1),c=pt(k,1),z=pt(k,0)
      b.solid(z[0]*.85,P,z[2],w*.116,max(1,min(a[1],c[1])-P),D,steel,3,.158)
      for(const p of [a,c])b.tube([p[0],P,p[2]],p,1.17,B)
   }
 }
}
function garden(b,q,t){
 const {w,d,h}=q,{A,B,C,P,stack}=t
 // Staggered legs. A single cantilever ties the glass volumes together.
 for(let i=-1;i<=1;i++){
   const X=i*w*.284,m=i===0?.81:1
   const W=.237*w,D=.544*d
   const path=[[P,W*1.14,D*1.16,X,d*i*.122],[h*.54,W*.926,D,i*w*.309,-i*d*.048],[h*.825,W*.89,D*m,i*w*.316,-i*d*.124],[h*.921,W*.837,D*.883,i*w*.322,-i*d*.128]]
   stack(path,.162,i?dye(A,.912):dye(A,.643))
   for(const s of [-1,1])for(const dir of [-1,1]){
      for(let k=1;k<path.length;k++){
         const point=([y,W,D,x,z])=>[x+W*.427*s,y,z+D*.504*dir]
         b.tube(point(path[k-1]),point(path[k]),1.21,B)
      }
   }
   if(i===0)continue
   for(let j=1;j<4;j++){
      const X=i*w*.141,Y=h*(.161*j+(i>0?.066:.211))
      b.solid(X,Y,0,w*.231,4.26,d*.248,steel,1,.085,B,0,steel)
      b.solid(X,Y-.389,0,w*.232,1.071,d*.251,C,-2,.085)
   }
 }
 const roof=h*.902
 b.solid(0,roof,0,w,4.94,d*.746,steel,-1,14,steel,0,steel)
 b.solid(0,roof+1.112,0,w*1.012,1.97,d*.756,C,-2,14,C)
 b.solid(0,roof+4.801,0,w*.923,h-roof-7.1,d*.613,glass,1,14)
 b.solid(0,h-3.14,0,w*.967,3.14,d*.725,B,-1,14,0x408b60,0,B)
 for(const i of [-1,1]){
    b.solid(i*w*.187,h+.119,0,w*.112,3.13,d*.42,ivory,-1,.15)
    for(let j=0;j<6;j++)b.solid((j-2.5)*w*.124,h-.39,i*d*.154,7.16,4.72,5.4,j%2?0x598d48:0x346045,-1,7,0x83aa56)
 }
}
function deco(b,q,t){
 const {w,d,h}=q,{B,C,P,stack,mast}=t
 const H=h-24,T=H-P
 for(const i of [-1,1]){
    const width=w*.29
    const p=i*w*.287
    const col=i===1?0x546576:0x67645c
    b.solid(p,P,0,width,H*.512,d*.704,col,1,.142)
    b.solid(p,P+H*.508,0,width*.896,H*.164,d*.561,col,1,.226)
    b.solid(p,P+H*.664,0,width*.92,2.056,d*.593,B,-1,.093)
    for(const k of [-1,1]){
       for(let j=0;j<4;j++){
          const X=p+width*(j-1.5)*.219,off=d*k*.357
          b.solid(X,P,off,1.447,H*.512,1.608,ivory,-1,.14)
       }
    }
 }
 let y=P
 for(const [a,f] of [[.57,.53],[.153,.466],[.107,.411],[.079,.322],[.046,.258],[.045,.18]]){
    const r=T*a
    b.solid(0,y,0,w*f,r,d*f*1.56,0x524e47,1,.247)
    b.solid(0,y+r-2.11,0,w*f+1,2.14,d*f*1.56+1.4,copper,-1,.247)
    for(let j=0;j<8;j++){
       const c=arc(j,8),u=sin(c),v=cos(c)
       const F=max(abs(u),abs(v))>.96?1:1.251
       b.solid(w*f*.497*u*F,y,d*f*.785*v*F,2.155,r,2.272,j%2?copper:ivory,-1,.243)
       if(j%2===0||y>P+T*.66)b.solid((w*f*.5*F+1)*u,y,(d*f*.789*F+1)*v,.869,r,.884,gold,-2,.147)
    }
    y+=r
 }
 mast(0,H,0,24,1.23)
}
function halo(b,q,t){
 const {w,d,h}=q,{A,B,C,P,stack}=t
 const R=min(w*.419,h*.237),cy=h-R-3,F=cy-R*.717
 const n=56
 stack([[P,w*.866,d*.866],[h*.478,w*.671,d*.661],[F,w*.79,d*.708]],.221,A)
 for(let j=1;j<5;j++){
    const f=j/5,y=P+(F-P)*f
    const W=.719+.58*(f-.5)**2
    b.solid(0,y,0,w*W,2.23,d*W,j%2?B:steel,-1,.209)
 }
 for(const s of [-1,1]){
    const point=(i,m,z=1)=>[R*m*sin(arc(i,n)),cy+R*m*cos(arc(i,n)),s*d*.122*z+R*.19*sin(arc(i,n))]
    const pts=(m,z=1)=>Array.from({length:n},(_,i)=>b.point(...point(i,m,z)))
    // Annulus is open all the way through.
    const a=pts(1),c=pts(.742)
    if(s===1)b.skin(c,a,B,-1);else b.skin(a,c,B,-1)
    for(let j=0;j<n;j++){
       b.tube(point(j,.983,1.034),point(j+1,.983,1.034),1.48,C,-2,6)
       b.tube(point(j,.782,1.034),point(j+1,.782,1.034),.772,white,-2)
       if(j%2===0)b.tube(point(j,1,1.027),point(j+1,.736,1.027),.865,steel)
    }
    for(const j of [-1,1]){
       const u=[j*w*.314,P,s*d*.429],v=[j*w*.263,h*.478,s*d*.338],end=[j*w*.345,F+12,s*d*.238]
       b.tube(u,v,1.988,B);b.tube(v,end,1.975,B)
       b.tube([u[0],P,u[2]+2*s],[v[0],v[1],v[2]+s*2],.651,C,-2)
    }
    const f=pts(1),g=pts(.742)
    const p=pts(1,-1),z=pts(.742,-1)
    if(s===1){b.skin(p,f,steel,-1);b.skin(g,z,glass,-1)}
 }
}
function yacht(b,q,t){
 const {w,d,h}=q,{P,A,B,C,stack}=t
 const rows=[],n=13
 for(let i=0;i<=n;i++){
   const v=i/n,T=v*v,W=w*(.516-.372*T),D=d*(.782-.45*T)
   const cx=-w*.171+w*.462*T,cz=d*(.05-.126*T)
   const y=P+(h-P)*v
   rows.push([y,W,D,cx,cz,-.145*v])
   if(i>0){
      b.solid(cx,y-2.1,cz,W+3.28,2.122,D+4.629,ivory,-1,16,B,-.145*v,steel)
      if(i%4===0)b.solid(cx,y-1.77,cz,W+3.52,1.27,D+4.8,C,-2,16,B,-.145*v)
   }
 }
 stack(rows,16,A)
 for(const s of [-1,1]){
   const tip=[.261*w,h-3,d*.113*s]
   const root=[w*.392,P,d*.24*s]
   b.tube(tip,root,1.942,B)
   for(let j=0;j<=n;j+=2){
      const [Y,W,D,X,Z]=rows[j]
      const v=j/n
      b.tube([X+W*.346,Y-1.2,Z+s*D*.313],[lerp(root[0],tip[0],v),Y,s*d*lerp(.24,.113,v)],.894,white)
   }
 }
}
function facet(b,q,t){
 const {w,d,h}=q,{A,B,C,P,stack}=t,N=10
 q.roofTurn=.79;q.roofFit=.821;q.roofRise=1.127;q.capInset=.801
 const levels=[[P,.76,0],[h*.241,.876,.192],[h*.573,.932,.419],[h*.811,.641,.637],[h,.309,.79]]
 stack(levels.map(([y,v,r])=>[y,w*v,d*v,0,0,r]),N,A)
 for(let i=0;i<N;i++){
    const point=([y,v,r],j)=>[sin(arc(j+.5,N)+r)*w*v*.501,y,cos(arc(j+.5,N)+r)*d*v*.501]
    for(let k=0;k<levels.length-1;k++){
       const a=point(levels[k],i),z=point(levels[k+1],i)
       b.tube(a,z,1.085,(i+k)%3===0?C:B,(i+k)%3===0?-2:-1)
       const u=point(levels[k],i+1)
       b.tube(a,u,.951,k%2===0?B:C,k%2===0?-1:-2)
       b.tube(u,z,.775,white)
    }
 }
 b.solid(0,h-.713,0,w*.324,1.84,d*.32,C,-2,N,B,.79)
}
function keel(b,q,t){
 const {w,d,h}=q,{A,B,C,P,stack}=t
 // The two concave sides are held apart above the roof by split fins.
 const shape=(v,s)=>[w*s*(.354-.165*sin(PI*v)+.054*v),P+(h-P)*v,d*.088*sin(PI*v)]
 for(const j of [-1,1]){
    const rows=[]
    for(let i=0;i<=16;i++){
       const a=i/16,[x,y,z]=shape(a,j),f=sin(PI*a)
       const D=d*(.718-.239*a+.047*f),W=w*(.237+.127*f-.124*a)
       rows.push([y,W,D,x,z+j*d*.048,j*.232*f])
       if(i===0)continue
       for(const k of [-1,1]){
         const end=([y,W,D,x,z,a])=>[x+sin(a)*k*D*.493,y,z+cos(a)*k*D*.493]
         const p=end(rows[i-1]),n=end(rows[i])
         b.tube(p,n,2.371,B)
         p[2]+=k*1.56;n[2]+=k*1.56
         b.tube(p,n,.822,C,-2)
       }
    }
    stack(rows,12,A)
 }
 stack([[P,w*.67,d*.482],[h*.627,w*.369,d*.398],[h*.886,w*.57,d*.322]],.244,dye(A,.611))
 for(const v of [.277,.558,.832,.902]){
    const [x,y,z]=shape(v,1)
    b.solid(0,y,z,2*x+2.461,v>.85?9.726:4.715,d*.366,steel,1,.168,B,0,steel)
    b.solid(0,y+.625,z,2*x+3.143,1.366,d*.391,C,-2,.168)
 }
}
function loom(b,q,t){
 const {w,d,h}=q,{A,B,C,P,stack,mast}=t
 const N=22,W=w*.778,D=d*.777
 const rows=[[P,.991],[h*.337,.741],[h*.48,.68],[h*.762,.952],[h*.89,.839],[h*.952,.637]]
 stack(rows.map(([y,f])=>[y,W*f,D*f]),N,A)
 for(const [y,f]of rows.slice(1)){
   b.solid(0,y-.893,0,W*f+3.52,2.62,D*f+3.52,B,-1,N)
   b.solid(0,y+.862,0,W*f+3.73,1.285,D*f+3.73,C,-2,N,B)
 }
 const band=(i,k,s)=>{
    const [y,f]=rows[k],a=arc(i,11)
    return [W*f*sin(a)*.537,y,D*f*cos(a)*.537]
 }
 for(let j=0;j<11;j++)for(let k=1;k<rows.length;k++){
    const p=band(j,k-1),f=band(j+1,k),a=band(j,k),l=band(j+1,k-1)
    b.tube(p,f,1.147,ivory);b.tube(a,l,1.026,B)
 }
 // A pitched circular sky lobby, held clear of the faceted crown.
 const ring=Array.from({length:56},(_,i)=>{
   const a=arc(i,56)
   return [w*.493*sin(a),h*(.761+.121*sin(a+.82)),d*.492*cos(a)]
 })
 for(let j=0;j<ring.length;j++){
   const p=ring[j],q=ring[(j+1)%ring.length]
   b.tube(p,q,4.567,steel,-1,8)
   b.tube([p[0],p[1]+4,p[2]],[q[0],q[1]+4,q[2]],1.798,C,-2,6)
   if(j%4===0)b.tube(p,[p[0]*.661,p[1]-11,p[2]*.661],1.717,B)
 }
 mast(0,h*.95,0,h*.05,1.823)
}
function beacon(b,q,t){
 const {A,B,P,C,stack}=t
 const h=q.h
 stack([[P,60,63],[47,48,48],[82,31,31],[121,25,25],[135,46,46],[145,53,53]],28,A)
 for(let k=0;k<12;k++){
    const a=k*PI/6
    const row=[[P,31],[51,27],[97,18],[126,23],[149,28]]
    for(let j=1;j<row.length;j++){
       const point=i=>[sin(a+i*.127)*row[i][1],row[i][0],cos(a+i*.127)*row[i][1]]
       b.tube(point(j-1),point(j),1.039,B)
       if(k%3===0)b.tube([point(j-1)[0]*1.036,row[j-1][0],point(j-1)[2]*1.036],[point(j)[0]*1.036,row[j][0],point(j)[2]*1.036],.378,gold,-2)
    }
 }
 b.solid(0,138,0,57,25,57,glass,1,36,B)
 for(const y of [138,141,153,161]){
    b.solid(0,y,0,59.136,2.18,59.136,steel,-1,36,ivory,0,steel)
    b.solid(0,y+1.23,0,59.426,.811,59.426,y>147?gold:ice,-2,36,steel)
 }
 b.solid(0,h-2.21,0,49.1,2.21,49.1,B,-1,36,0x597486)
}
const methods={beacon,keel,loom,wheel,wave,stadium,garden,halo,facet,deco,yacht}
export function signature(b,q,t){
 const fn=methods[q.style]
 if(!fn)return false
 fn(b,q,t)
 return true
}
