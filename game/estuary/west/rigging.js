import {BufferAttribute,BufferGeometry} from 'three'
import {Panels,bar,signs,pi,tau,white,pale,silver,steel,deep,carbon,foam,
     turquoise,aqua,blue,rose,orange,lemon,porcelain,honey} from './envelope.js'
import {inkUV,printMap} from './art.js'

const rigs=[
 [[-503.24,65.28,5.94,0,.19],[-490.86,65.34,5.12,2,-.23],
  [-478.72,65.31,5.35,3,.17],[-465.08,64.95,6.37,1,-.23]],
 [[-450.82,65.19,6.47,7,.27],[-437.88,65.12,5.38,5,-.23],
  [-425.98,65.34,5.57,6,.22],[-419.36,65.57,5.23,4,-.27]]
]
const shades=[
 [[0,[-501.17,59.85,3.49],[-491.49,59.38,4.53],[0x037794,0x20c8cb,0x9aefe9,0xfff2c9,lemon]]],
 [[0,[-448.06,59.78,3.53],[-437.79,59.88,4.62],[0xfa4743,0xff7b2b,0xffb531,0xffdb65,0xfffbdd]],
  [2,[-425.52,59.22,3.62],[-417.86,58.92,4.17],[0x8a64c3,0xec5578,0xfd84a8,0xffccbd,0xfff0bd]]]
]
const attr=(g,k,data,sz)=>g.setAttribute(k,new BufferAttribute(Float32Array.from(data),sz))

// A single two-sided folded print mesh per half of the dock. UVs are
// reversed on the back so passers-by on either side can read the banners.
function placards(b,lod,masts){
 const p=[],uv=[],ix=[]
 const n=lod===2?1:lod?3:7,m=lod===2?2:lod?5:12
 for(const [x,z,h,id,yaw]of masts){
   const side=id===1||id===4?-1:1,u=Math.cos(yaw),v=Math.sin(yaw)
   const at=(a,t,d=0)=>{
     const dx=side*(.173+.978*a+.127*t*t),dy=h-.738-2.178*t+.081*a*a*t
     const dz=.194*Math.sin(t*8.41+1.64*a+id)*t+.122*t+d
     return [x+u*dx+v*dz,dy,z-v*dx+u*dz]
   }
   for(const back of signs){
     const start=p.length/3
     for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
       const a=i/n,t=j/m
       p.push(...at(a,t,back*.011))
       uv.push(...inkUV('flag'+id,back===side?a:1-a,1-t))
       if(j===m||i===n)continue
       const v0=start+j*(n+1)+i,v1=v0+1,v2=v0+n+2,v3=v2-1
       if(side===back)ix.push(v0,v2,v1,v0,v3,v2)
       else ix.push(v0,v1,v2,v0,v2,v3)
     }
   }
   if(lod===2)continue
   bar(b,[x,h-.698,z],at(1.054,0),.04,white)
   for(let j=0;j<3;j++){
      const a=.049+j*.461
      bar(b,at(a,-.018),at(a,.048),.023,silver)
   }
 }
 const g=new BufferGeometry()
 attr(g,'position',p,3);attr(g,'uv',uv,2);g.setIndex(ix);g.computeVertexNormals()
 b.put(g,0,0,0,1,1,1,white,printMap())
}

function mast(b,lod,q){
 const [x,z,h,id]=q,f=b.at(x,0,z)
 const shade=id<4?deep:orange
 f.solid(0,0,.385,.384,h,0,'lamp')
 f.box(0,h*.5,0,.122,h,.122,white,'paint')
 if(lod===2)return
 f.rod(0,.192,0,.271,.387,silver,'metal')
 f.rod(0,.626,0,.166,.558,shade,'paint')
 f.rod(0,h-.28,0,.11,.662,shade,'paint')
 f.rod(0,h+.057,0,.154,.115,white,'metal')
 f.put('globe',0,h+.197,0,.265,.27,.265,0xfff7bc,'lit')
 if(lod)return
 for(const t of [1.088,h-.651,h-.172]){
   f.rod(0,t,0,.111,.077,steel,'metal')
   for(const j of signs)f.box(0,t,j*.117,.053,.047,.057,deep,'metal')
 }
 for(let j=0;j<8;j++){
    const t=f.at(0,.391,0,j*pi*.25)
    t.rod(0,.027,.226,.019,.051,carbon,'metal')
 }
 for(let j=0;j<3;j++)f.rod(0,.987+j*.178,0,.099,.098,j%2?white:shade,'paint')
}

function lineOfFlags(g,lod,a,c,index){
 if(lod===2)return
 const b=g.b,canvas=g.mat('canvas')
 const len=Math.hypot(a[0]-c[0],a[1]-c[1]),n=Math.ceil(len/.773)
 const line=t=>[
   a[0]+(c[0]-a[0])*t,
   a[2]+(c[2]-a[2])*t-.283-.431*4*t*(1-t),
   a[1]+(c[1]-a[1])*t+.13*Math.sin(pi*t)]
 const colours=[orange,lemon,white,0x07c8c5,blue,white,rose]
 for(let j=0;j<n;j++){
    const v=(j+.5)/n,p=line(v-.283/n),q=line(v+.283/n),r=line(v)
    if(!lod||j%2===0)bar(b,line(j/n),line(Math.min(n,j+(lod?2:1))/n),.017,carbon)
    const k=index*2+j
    const T=[r[0]+.14,r[1]-.416-.09*Math.sin(k*.728),r[2]+.117+.13*Math.cos(k*.913)]
    const C=colours[k%colours.length]
    canvas.face(p,T,q,null,C);canvas.face(p,q,T,null,C)
    if(!lod&&j%2===1){
       const [x,y,z]=line(j/n)
       b.rod(x,y-.078,z,.047,.151,carbon,'metal')
       b.put('globe',x,y-.207,z,.143,.143,.143,0xffe98e,'lit')
    }
 }
}

// Front corners hang below the festoon. The rear corners stand on narrower
// footings by the benches, with the central aisle clear at ground level.
function spinnaker(g,lod,A,C,P,Q,tints){
 const {b}=g,top=g.mat('canvas'),hem=g.mat('paint')
 const shape=(u,v,dy=0)=>{
    const mix=(x,y,t)=>x+t*(y-x)
    const span=(k)=>mix(mix(A[k],C[k],u),mix(P[k],Q[k],u),v)
    const x=span(0)+.71*(1-2*u)*4*v*(1-v)
    const z=span(1)-.733*(1-2*v)*4*u*(1-u)
    const y=mix(mix(A[2]-1.399,C[2]-1.66,u),mix(P[2],Q[2],u),v)
    return [x,y-.276*Math.sin(pi*u)*Math.sin(pi*v)+dy,z]
 }
 const nx=lod?1:3,ny=lod===2?3:lod?5:12
 for(let i=0;i<5;i++){
   top.grid(nx,ny,(u,v)=>shape((i+u)/5,v),tints[i])
   if(lod<2)top.grid(nx,ny,(u,v)=>shape((i+u)/5,v,-.043),tints[i],true)
   if(!lod&&i>0){
     for(let j=0;j<ny;j++){
       bar(b,shape(i/5,j/ny,.006),shape(i/5,(j+1)/ny,.006),.011,white)
       bar(b,shape(i/5,j/ny,-.052),shape(i/5,(j+1)/ny,-.052),.014,pale)
     }
   }
 }
 for(const k of [0,1,2,3]){
   const edge=(t,off)=>k===0?shape(t,0,off):k===1?shape(1,t,off):k===2?shape(1-t,1,off):shape(0,1-t,off)
   const n=k%2?ny:5*nx
   for(let j=0;j<n;j++){
     const s=j/n,t=(j+1)/n
     hem.face(edge(s,-.094),edge(t,-.094),edge(t,.063),edge(s,.063),pale)
     if(!lod)bar(b,edge(s,-.064),edge(t,-.064),.036,silver)
   }
 }
 for(const [u,[x,z,h]]of [[0,P],[1,Q]]){
   b.solid(x,z,.218,.219,h,0,'lamp')
   b.box(x,h*.5,z,.106,h+.03,.104,white,'metal')
   if(lod===2)continue
   b.rod(x,.166,z,.161,.326,steel,'metal')
   b.rod(x,h+.038,z,.104,.115,carbon,'metal')
   const anchor=shape(u,0,.038)
   for(const i of [0,1]){
      const [x,y,z]=shape(u,i)
      b.rod(x,y,z,.153,.111,steel,'metal')
      b.rod(x,y+.066,z,.102,.051,pale,'metal')
   }
   bar(b,[x,h-.651,z],shape(u,.814,-.04),.032,silver)
   bar(b,[anchor[0],anchor[1]-.731,anchor[2]],shape(u,.163,-.054),.035,silver)
 }
}

export function rigging(b,lod,bank){
 const poles=rigs[bank],g=new Panels(b)
 for(const p of poles)mast(b,lod,p)
 placards(b,lod,poles)
 for(let i=1;i<poles.length;i++)lineOfFlags(g,lod,poles[i-1],poles[i],i+bank*2)
 for(const [i,p,q,tints]of shades[bank])spinnaker(g,lod,poles[i],poles[i+1],p,q,tints)
 g.close()
}
