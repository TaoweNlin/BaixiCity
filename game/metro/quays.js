import {accessRoutes} from '../estuary/periphery.js'
import {enabled as inlet} from '../estuary/plan.js'
import * as T from 'three'
import {profile,coast,mountain,fringe,land,step,lerp,hypot,min,max,abs,seed,sin,cos,PI,extent,core} from './region.js'
import {MeshBook,linear,dye} from './mesh.js'
import {under,spanHeight} from './decks.js'
import {approaches} from './viewpads.js'

const steel=0x344755,blue=0x306881,tar=0x313c46
const ice=0x86d8ff,amber=0xffc077,light=0xf4eadd
const edgeMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.74,side:T.DoubleSide})
edgeMaterial.name='白汐 · 海堤与亲水台地'
edgeMaterial.userData.quays=true

// Vertical line / oriented rectangle intersections. A shoreline section can
// use the residual land up to the *first* building, road or planted square.
// Calculate intervals per X column instead of visiting all lots for each tree.
function landUse(plan){
 const split=64,bins=new Map()
 function insert(x,z,w,d,yaw=0,kind=0){
   const c=cos(yaw),s=sin(yaw),r=(abs(c)*w+abs(s)*d)*.5
   const q={x,z,w:w*.5,d:d*.5,c,s,r,kind}
   for(let i=Math.floor((x-r)/split);i<=Math.floor((x+r)/split);i++){
      if(!bins.has(i))bins.set(i,[])
      bins.get(i).push(q)
   }
 }
 for(const q of plan.sites)insert(q.x,q.z,q.w+4.3,q.d+4.3,q.yaw)
 for(const q of plan.landscape?.all||[])insert(q.x,q.z,q.w+1.18,q.d+1.18,q.yaw)
 for(const r of plan.roads)if(!r.pass){
    const yaw=Math.atan2(r.a.z-r.b.z,r.b.x-r.a.x)
    insert((r.a.x+r.b.x)*.5,(r.a.z+r.b.z)*.5,r.length+6,r.w+(r.bridge?16.7:10.4)+2*Math.abs(r.bend?.gain||0),yaw,r.bridge?2:1)
 }
 // The quay's inland paths and planting must turn with the connector.
 // Reserve each swept segment. A single large bounding rectangle would
 // amputate the pocket parks on the outside of both river bends.
 if(inlet)for(const r of accessRoutes)if(r.access)for(const p of r.curve.lines){
    if(p.z< -538)continue
    insert(p.x+.5*p.u*p.len,p.z+.5*p.v*p.len,p.len+5.7,r.w+2*r.apron+2.1,Math.atan2(-p.v,p.u),1)
 }
 for(const [name,id,ward,x,z] of approaches){
    const q=plan.icons.find(b=>b.name===name)
    if(!q)continue
    const yaw=Math.atan2(q.x-x,q.z-z)
    insert(x+sin(yaw)*12,z+cos(yaw)*12,16.38,36.71,yaw)
 }
 function room(x,z,sign,span){
   let available=span,bridge=false
   for(const q of bins.get(Math.floor(x/split))||[]){
      const dx=x-q.x
      if(abs(dx)>q.r+.0001)continue
      let lo=-Infinity,hi=Infinity
      if(abs(q.s)>.00001){
         const m=dx*q.c/q.s,s=abs(q.w/q.s)
         lo=m-s;hi=m+s
      }else if(abs(dx*q.c)>q.w)continue
      if(abs(q.c)>.00001){
         const m=-dx*q.s/q.c,s=abs(q.d/q.c)
         lo=max(lo,m-s);hi=min(hi,m+s)
      }else if(abs(dx*q.s)>q.d)continue
      if(lo>hi)continue
      const a=(q.z+lo-z)*sign,b=(q.z+hi-z)*sign
      if(max(a,b)<0)continue
      if(q.kind===2&&min(a,b)<3.17)bridge=true
      available=min(available,max(0,min(a,b)))
   }
   return {available,bridge}
 }
 return room
}
const sample=(x,side)=>side===2?coast(x):side===0?profile(x).north:profile(x).south
const tangent=(x,side)=>(sample(x+1.8,side)-sample(x-1.8,side))/3.6
const slot=(p,u,h)=>[p.x,h,p.z+u*p.k]
// All profile rows use the same chainage. Even at a road gap the submerged
// toe remains closed, and the pedestrian deck follows the dry bank datum.
function ribbon(b,p,q,a,c,d,e,f,g,h,j,color,kind){
 if(abs(a-g)+abs(c-h)+abs(d-f)+abs(e-j)<.00001)return
 const n=b.p.length/3,v=kind*512+94,t=linear(color)
 const add=(z,u,y)=>b.add(slot(z,u,y),t,z.s,v+(kind===1?z.tide:u))
 add(p,a,c);add(q,d,e);add(q,f,j);add(p,g,h)
 if(p.k<0)b.i.push(n,n+1,n+2,n,n+2,n+3)
 else b.i.push(n,n+3,n+2,n,n+2,n+1)
}
function profileRow(b,p,q){
 const span=(a,c,d,e,f,j,g,h,color,kind=3)=>ribbon(b,p,q,a,c,d,e,f,g,h,j,color,kind)
 const u=p.cap,v=q.cap
 const front=(a,dh,d,dh2,t,k=1)=>span(a,u+dh,a,v+dh,d,v+dh2,d,u+dh2,t,k)
 span(-.156,p.tide-1.13,-.156,q.tide-1.13,-.156,v-.268,-.156,u-.268,0x717877,1)
 front(-.156,-.268,-.31,-.209,tar)
 front(-.31,-.209,-.31,-.046,0x454f5b)
 front(-.31,-.046,-.21,.034,0xb2afa4,2)
 front(-.21,.034,.486,.034,0xa5a59d,2)
 front(.486,.034,.557,.001,0x4c5353,2)
 const emit=p.lit
 if(emit>0)front(-.348,-.193,-.348,-.094,emit===2?ice:amber,9)
 // A low sea parapet. Open bays and major bridge landings interrupt it.
 if(p.guard&&q.guard){
    front(-.212,.025,-.212,.425,0x727d83,1)
    front(-.212,.425,.169,.425,0xa7aca6,2)
    front(.169,.425,.169,.026,0x636970,1)
 }
 span(.555,u,.555,v,q.walk,q.y,p.walk,p.y,p.wood?0xa6815c:0xaa9f8d,p.wood?4:3)
 const belt=(a,z,c,k=5)=>span(p[a],p.y,q[a],q.y,q[z],q.y,p[z],p.y,c,k)
 belt('walk','edge',0x4a595f,2)
 belt('edge','near',p.turf)
 if(q.stop||p.stop)belt('near','far',p.turf)
 else belt('near','far',p.sea?0xb6ab99:0x9c7563,p.sea?3:4)
 belt('far','back',p.turf)
 belt('back','w',p.rim,3)
}
function crossSections(side,a,b,room,rand){
 const sea=side===2,sign=side===1?1:-1
 const nodes=[]
 let x=a,length=0,block=0
 while(true){
    const z=sample(x,side),m=tangent(x,side),k=sign*hypot(1,m)
    if(nodes.length){const last=nodes.at(-1);length+=hypot(x-last.x,z-last.z)}
    const tide=sea?-.86:lerp(-3.11,-.86,step(0,396,fringe(x,-342)))
    const toward=side===1?coast(x)-z:sea?z-profile(x).south:440
    const maxZ=min(sea?325:94,(side===1?.398:.562)*max(0,toward-4))
    const {available,bridge}=room(x,z,sign,maxZ)
    const w=max(0,available/abs(k)-.712)
    if(length>=block)block=length+55+rand()*112
    const mature=sin(block*.37)
    const opening=bridge||w<1.31
    const arch=opening?-.163:-.003
    const s=length
    const station=fracture(side,s)
    const q={x,z,k,s,m,side,tide,cap:arch,w,sea,bridge,
       guard:!opening&&(station>.164&&station<.652),
       wood:!sea&&station>.682&&station<.998,stop:false,
       lit:!opening&&station<.342?station<.157?2:1:0,
       turf:dye(sea?0x64834d:0x527d4c,.928+.166*mature),rim:sea?0x999283:0x798387}
    nodes.push(q)
    if(x>=b)break
    x=min(b,x+min(7.24,max(2.11,7.33/abs(k))))
 }
 // Build transitions over physically plausible lengths; no abrupt 60 m
 // sideways jumps of a path when the nearest lot changes.
 for(const sense of [1,-1]){
   const first=sense===1?0:nodes.length-1
   for(let i=first+sense;nodes[i];i+=sense){
      const p=nodes[i-sense],q=nodes[i],l=abs(q.s-p.s)
      q.w=min(q.w,p.w+l*(sea?2.241:1.321))
   }
 }
 for(const p of nodes){
    const s=p.s,w=max(.566,p.w)
    p.w=w;p.y=w<.721?-.172:-.0034
    const bent=.627*sin(s*.012+side*.942)+.343*sin(s*.0571)+.193*cos(s*.0265)
    const walk=min(w,sea?5.69+1.716*bent:4.78+1.267*bent)
    const edge=min(w,walk+.472)
    const lane=min(max(0,(w-edge-12)*.102),3.89)
    const spine=edge+max(0,(w-edge)*(.427+.171*bent)-lane*.5)
    p.walk=walk;p.edge=edge;p.near=spine;p.far=min(w,spine+lane)
    p.back=max(p.far,w-min(2.176,(w-edge)*.114))
    p.stop=lane<.871
 }
 return nodes
}
function fracture(side,s){
 return .536+.267*sin(s*.0163+side*2.441)+.172*sin(s*.0271+side+.741)+.112*cos(s*.0417)
}

// Sweep the actual wet and dry banks separately. Raised features never
// cross the bridge approach. On the outer bays a second path meanders down
// the middle of the park, leaving clusters of mature trees and clear lawns.
function nursery(plant,room){
 const cells=new Map(),key=(i,j)=>i*4096+j
 return (p,u,scale,kind,stream)=>{
    if(u<p.edge+1.053||u>p.back-1.478||p.bridge)return
    if(!p.stop&&u>p.near-1.347&&u<p.far+1.347)return
    const jitter=(stream()-.5)*3.468/abs(p.k)
    const x=p.x+jitter,z=p.z+u*p.k+jitter*p.m
    if(!land(x,z,3.53)||fringe(x,z)<4||under(x,z))return
    // Jitter may carry a seed across an oblique end face. Re-evaluate
    // both sides of the root at its final coordinate.
    if(room(x,z,1,2).available<.61||room(x,z,-1,2).available<.61)return
    const y=mountain(x,z)
    if(y>.431)return
    const i=Math.floor(x/9),j=Math.floor(z/9),r=2.502*scale
    for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
       const a=cells.get(key(i+dx,j+dz))
       if(a?.some(t=>(x-t.x)**2+(z-t.z)**2<(t.r+r)**2))return
    }
    const h=key(i,j)
    if(!cells.has(h))cells.set(h,[])
    cells.get(h).push({x,z,r})
    plant.push({x,z,y:max(y,-.047),size:scale,kind})
 }
}
function park(p,stream,place){
 if(p.w<8.1)return
 const k=fracture(p.side,p.s)
 const lively=sin(p.s*.073)+.38*cos(p.s*.271-.013*p.x)
 const species=cos(p.s*.0421+.287*p.side)>.911?'golden':k<.204?'cherry':k>.48?'camphor':'elm'
 const crown=stream()>.918?'elm':species
 const u=p.edge+2.671+.886*stream()
 if(lively>-.691||k>.42)place(p,u,.817+.858*stream(),crown,stream)
 const n=p.w>42?.923:.756
 for(let v=u+4.42+3.129*stream();v<p.back-1.442;v+=4.417+5.839*stream()){
    const f=.364*sin(p.s*.0589+v*.1243)+.311*cos(p.s*.013+v*.09322)
    if(stream()>n+f)continue
    place(p,v,.682+.991*stream(),f>.42?'camphor':stream()>.923?'golden':'elm',stream)
 }
}
// Folded tensile canopies on a concourse at the foot of the piers.
function sail(b,cx,cz,h,angle,width,depth,r,stats){
 b.frame(cx,cz,angle,h)
 const sailColor=r.pick([0xf7e6ce,0xdbc5a1,0xc7d4cf,0xd1d2c5])
 const tint=r()>.661?ice:amber
 const peak=5.9+4.62*r(),N=11
 const pt=(u,v)=>[width*.5*u,
   3.72+.896*v*v+(peak-4.616)*(.5+.34*v*u+.16*u*u)+.723*(u*u-.5),
   depth*.5*v*(1.-.116*(1.-u*u))]
 for(let j=0;j<N;j++){
    const u=j*2/N-1,n=u+2/N
    for(let k=0;k<4;k++){
       const v=k*.5-1,e=v+.5
       const A=pt(u,v),B=pt(n,v),C=pt(n,e),D=pt(u,e)
       b.quad(b.point(...A),b.point(...D),b.point(...C),b.point(...B),dye(sailColor,.934+.059*(j%2)))
       if(j%4===0)b.tube(A,D,.093,steel,-1,4)
    }
    for(const side of [-1,1])b.tube(pt(u,side),pt(n,side),.118,side<0?tint:steel,side<0?-2:-1)
 }
 for(const j of [-1,1])for(const k of [-1,1]){
    const d=pt(j,k),toe=[j*width*.405,-.037,depth*.39*k]
    b.tube(toe,d,.237,steel,-1,6)
    b.tube([toe[0],.638,toe[2]],pt(j*.613,k*.316),.147,0xadbec4)
 }
 b.frame(0,0,0)
 stats.quaySails++
}
// A row of compact moored tenders. The hull tapers to the bow in plan
// and rolls in at the chine. Breakwaters stand outside the navigation line.
function tender(b,x,z,h,angle,L,r,stats){
 const w=L*(.264+.083*r()),t=r.pick([0xf2efe4,0xede8d5,0xcfdfe5,0x25637c,0xc96644])
 b.frame(x,z,angle,h)
 const step=(v,y,round)=>{
    const contour=[[-.42,-.46],[.42,-.46],[.496,-.302],[.487,.086],[.401,.298],[.194,.446],[0,.526],[-.194,.446],[-.401,.298],[-.487,.086],[-.496,-.302]]
    return contour.reverse().map(([u,a])=>b.point(w*v*u,y+round*max(0,a),L*v*a))
 }
 const A=step(.78,-.422,0),B=step(.96,.166,.241),C=step(1,.773,.634)
 b.skin(A,B,tar,-1);b.skin(B,C,t,-1);b.polygon(C,0xc8af89)
 const mini=w*.761
 b.solid(0,.797,-L*.027,mini,.37,L*.521,light,-1,.397,light)
 b.solid(0,1.122,-L*.071,mini*.943,.866,L*.367,blue,-6,.376,light)
 b.solid(0,1.994,-L*.071,mini*1.021,.149,L*.411,light,-1,.369,light)
 b.solid(0,1.336,L*.099,mini*.685,.233,.164,amber,-2)
 if(r()>.486){
    const y=L*(.769+.236*r())
    b.tube([0,1,.121*L],[0,y,.121*L],.076,0xb7bec6)
    b.tube([0,y,.121*L],[0,y+.356,.121*L],.098,0xff5a33,-2)
    b.tube([0,y*.634,L*.121],[0,.929,L*.409],.037,light)
    b.tube([0,y*.913,L*.121],[0,.843,-L*.417],.039,light)
 }
 b.frame(0,0,0)
 stats.quayBoats++
}
function pier(b,p,L,spread,r,stats){
 const theta=Math.atan(-p.m)+(p.k<0?0:PI)
 const q=p.tide+.461
 b.frame(p.x,p.z,theta,q)
 const deck=0x926f53
 const plank=(x,z,w,d)=>{
    b.solid(x,-.55,z,w,.551,d,steel,-1,.063,deck)
    b.solid(x,.01,z,w+.23,.128,d+.238,0xab9f8e,-1,.063,0xb59169)
 }
 const centre=L*.536
 plank(0,centre,4.11,L)
 plank(0,L,spread,3.786)
 const n=2+Math.floor(spread/15.4)
 for(let j=0;j<=n;j++){
    const x=(j/n-.5)*spread
    if(j%2===0)plank(x,L+5.443,1.098,11.727)
    for(const h of [L-.628,L+.748]){
       b.solid(x,-1.376,h,.35,2.56,.35,0x58626a,-1,6,tar)
       b.solid(x,1.171,h,.397,.277,.397,j===0?0xff6841:ice,-2,6,light)
    }
    if(j===n||r()<.193)continue
    const o=b.point(x+spread/n*.5,-.461,L+9.483)
    tender(b,o[0],o[2],o[1],theta+(r()-.5)*.108+(r()<.44?PI:0),8.13+4.217*r(),r,stats)
    b.frame(p.x,p.z,theta,q)
 }
 for(const s of [-1,1]){
    b.solid(s*1.904,.291,centre,.057,.144,L,steel)
    b.solid(s*1.904,.964,centre,.083,.077,L,amber,-2)
    for(let z=2.037;z<L-1.79;z+=3.53)b.solid(s*1.904,.046,z,.119,.906,.119,steel)
 }
 for(let j=0;j<2;j++){
   const x=(j-.5)*3.139
   b.tube([x,p.y-q+.074,-.711],[x,.057,L*.108],.186,steel)
 }
 b.frame(0,0,0);stats.quayPiers++
}
function landing(b,nodes,i0,i1,opts,r,stats){
 const {sea}=nodes[i0]
 const mid=nodes[(i0+i1)>>1],length=nodes[i1].s-nodes[i0].s
 const scale=opts==='jetty'?1.08:opts==='steps'?.633:opts==='shore'?.5:.816
 const size=(sea?17.91:10.746)*scale*(.926+.394*r())
 const cone=t=>Math.min(1.,max(0.,t))
 const easing=q=>cone((q.s-nodes[i0].s)/(length*.162))*cone((nodes[i1].s-q.s)/(length*.16))
 const color=r.pick([0xac9b87,0x707e86,0x978e7c,0x938a7a,0x696e70])
 const lit=r()<.422?ice:amber
 const dash=opts==='steps'?8:4
 for(let i=i0;i<i1;i++){
    const p=nodes[i],q=nodes[i+1]
    const a=size*easing(p),c=size*easing(q)
    const X=(x,y,h0,h1,col,k)=>{
       ribbon(b,p,q,-.16-x*a,h0(p),-.16-x*c,h0(q),-.16-y*c,-.16-y*a,h1(p),h1(q),col,k)
    }
    if(opts==='shore'){
      const deck=q=>q.tide-.244
      X(1,0,deck,q=>q.y-.087,0xc1a881,6)
      continue
    }
    for(let j=0;j<dash;j++){
       const f=j/dash,n=(j+1)/dash,w=1-f
       const wet=opts==='steps'?.057:.526
       const high=q=>lerp(q.cap-.034,q.tide+wet,w)
       const next=q=>lerp(q.cap-.034,q.tide+wet,w-1/dash)
       const low=j===0?q=>q.tide-.438:high
       if(j===0)X(w,w,low,high,steel,1)
       const g=(i+j)%3===1?1.019:.968
       const wood=j===0&&opts!=='steps'
       X(w,1-n,high,high,wood?0xa07e61:dye(color,g),wood?4:8)
       X(1-n,1-n,high,next,j===1&&i%7<4?lit:tar,j===1&&i%7<4?9:1)
    }
 }
 if(opts==='jetty'){
    const l=(sea?31.8:20.78)+size
    pier(b,mid,l,min(.724*length,30+41*r()),r,stats)
 }
 if(opts==='hall'||opts==='jetty'){
    const p=slot(mid,-.473*size,mid.tide+.632)
    const h=lerp(mid.cap-.034,mid.tide+.526,.344)
    const a=Math.atan(-mid.m)+(mid.k<0?0:PI)
    sail(b,p[0],p[2],h,a,min(42.,length*.481),size*.821,r,stats)
 }
 stats.quayLandings++
}

// Complete the approach and the heel of each bridge. Pier stations are the
// same ratios as the respective arch, delta and suspension support spans.
// This also closes the view through the carriageway from water level.
function caissons(b,r,stats,sources){
 const {a:x,b:y,length:L}=r
 const yaw=Math.atan2(y.x-x.x,y.z-x.z)
 b.frame(x.x,x.z,yaw)
 const W=r.w*.5+3.138
 const id=+r.key.slice(1),arch=id===30||id===8
 const ports=arch?[.231,.769]:id===33||id===11?[.226,.774]:id===5||id===36||id===39?[.484]:[.26,.5,.74]
 const width=arch?41.6:ports.length===1?47.4:ports.length===3?27:46
 const steelwork=arch?0xaf4635:0x466477
 const limestone=0xa8aea9,lightTint=arch?0xffbe7d:0x72c4f5
 const beam=(a,d,k,c=steel)=>b.tube(a,d,k,c,-1,4)
 const layer=(s,t,h,u,z0,z1,c)=>{
    b.quad(b.point(s,h,z0),b.point(s,u,z1),b.point(t,u,z1),b.point(t,h,z0),c)
 }
 const pieces=max(4,2*Math.ceil(L/13))
 const H=t=>spanHeight(t)-1.164
 for(let i=0;i<pieces;i++){
    const s=i/pieces,t=(i+1)/pieces
    const h=H(s),u=H(t)
    layer(-W,W,h,u,L*s,L*t,steel)
    for(const side of [-1,1]){
       const X=W*side
       const pt=(v,x,y)=>[X+x*side,H(v)+y,L*v]
       const foot=(x,y)=>[pt(s,x,y),pt(t,x,y)]
       const edge=(x,y,z,w,c,k=-7)=>{
          const [a,d]=foot(x,y),[f,g]=foot(z,w)
          b.quad(b.point(...a),b.point(...d),b.point(...g),b.point(...f),c,k)
       }
       edge(.081,.368,.207,.301,limestone)
       edge(.207,.301,.207,.176,0x4a6074)
       edge(.207,.176,.113,.101,steelwork)
       edge(.113,.101,-3.794,-1.577,0x596979)
       edge(-3.794,-1.577,-5.21,-1.577,steel)
       edge(-5.21,-1.577,-5.21,-.009,tar)
       if(i%2===1){
          beam(pt(s,-.173,.041),pt(s,-4.167,-1.439),.212,0x8a979e)
          beam(pt(s,-4.167,-1.439),pt(t,-.173,.041),.236,arch?0x80554b:0x6a818e)
       }
    }
 }
 const stations=[.111,1-.111]
 for(const t of stations){
    const z=L*t,cs=t<.5?1:-1
    const h=H(t)
    b.solid(0,-3.39,z,W*2+.271,h+3.55,4.14,0x788890,-7,.098,steel)
    b.solid(0,h-.58,z,W*2+.539,.751,4.61,limestone,-7,.094,limestone)
    for(const sign of [-1,1]){
       const X=W*sign
       const tip=z-cs*.071*L
       const start=z+cs*1.927
       const face=(offset,top)=>b.point(X+sign*offset,top,start)
       const elbow=(offset,top)=>b.point(X+sign*(offset+1.114),top,tip)
       b.quad(elbow(0,-2.17),face(0,-2.17),face(0,h+.85),elbow(0,-.13),0x777f81,-7)
       b.quad(elbow(0,-.13),face(0,h+.85),face(.518,h+.85),elbow(.518,-.13),0xb7baae)
    }
 }
 for(const t of ports){
    const z=t*L,H0=spanHeight(t)-1.421,half=width*.5
    b.solid(0,-.333,z,width+5.51,.533,10.157,0x314451,-7,.225,0x5a6061)
    b.solid(0,.197,z,width+5.364,.342,10.067,0x77848b,-7,.212,limestone)
    b.solid(0,H0-.714,z,width+.74,.892,7.259,0x819097,-7,.136,0xbbbbb1)
    for(const sign of [-1,1]){
       const q=sign*(half+1.267)
       // Bollard clusters and black rubber rubbing strips at the waterline.
       for(const j of [-1,1])b.solid(q,-.971,z+j*2.357,2.41,1.943,1.038,0x172838,-3,.214,steel)
       b.solid(q,.481,z,.756,1.667,.806,steel,-1,6)
       b.solid(q,2.087,z,.924,.413,.92,sign>0?0x42eee2:0xff4d2f,-2,6)
       b.solid(sign*(half-.638),2.464,z,1.499,.196,6.889,tar,-7,.072,tar)
       b.solid(sign*(half+.131),1.387,z,.318,.235,5.821,lightTint,-2)
       const station=b.point(q,2.166,z)
       sources.push({x:station[0],y:station[1],z:station[2],color:lightTint,power:37,reach:10.11})
       if(arch){
          const X=sign*19.187
          b.solid(X,H0-.288,z,5.71,7.467-H0,6.27,0x919496,-7,.342,limestone)
          b.solid(X,7.167,z,5.148,.584,5.978,steelwork,-1,.31,steel)
          b.solid(X,7.714,z,4.563,.703,5.521,0x455460,-1,.328,tar)
          for(const j of [-1,1])beam([X+sign*1.714,7.809,z+j*1.479],[X+sign*1.212,11.734,z+j*1.197],.256,steelwork)
       }
    }
    const N=Math.floor(width/6.49)
    for(let k=0;k<N;k++)for(const sign of [-1,1]){
       const X=(k-(N-1)*.5)*5.623
       b.solid(X,.834,z+sign*3.264,.783,max(1.042,H0-1.384),.539,0x939b99,-7,.22,limestone)
       b.solid(X-.421,.943,z+sign*3.29,.168,max(.819,H0-1.661),.233,0x4b5c65,-7)
    }
    stats.quayCaissons++
 }
 b.frame(0,0,0)
}

// Clusters of low woody understory along the park edge. The path and
// road openings use the same sections as the tree-spacing solver.
function thickets(list,p,r,stats,room){
 if(p.bridge||p.w<10.42||p.near-p.edge<3.35)return
 const bias=sin(p.s*.0719+1.815*p.side)+.532*cos(p.s*.186+.117)
 if(bias<.27)return
 const length=2.34+2.48*r(),depth=1.146+.448*r()
 const mid=p.edge+1.581,cz=p.z+mid*p.k
 if(under(p.x,cz)||mountain(p.x,cz)>.117)return
 const count=2+(r()*3|0),len=hypot(p.m,1),before=list.length
 for(let j=0;j<count;j++){
    const u=((j+.5)/count-.5)*length,v=(r()-.5)*depth
    const x=p.x+(u-p.m*v)/len,z=cz+(p.m*u+v)/len
    if(under(x,z)||!land(x,z,3.618)||room(x,z,1,2).available<1.1||room(x,z,-1,2).available<1.1)continue
    // A small lower crown with the stem buried makes a low shrub. Keep the
    // curved boughs, transmitted light and cutout foliage of the tree library.
    const size=.157+.127*r()
    list.push({x,z,y:-4.678*size,size,kind:'camphor',shrub:true})
 }
 if(list.length>before)stats.quayScrub++
}
function lampPost(b,p,warm){
 const a=Math.atan(-p.m)+(p.k<0?0:PI)
 const [x,y,z]=slot(p,.92,p.y)
 b.frame(x,z,a,y)
 const tint=warm?amber:ice
 b.solid(0,.023,0,.159,4.987,.166,steel)
 b.solid(0,4.681,0,.336,.491,.321,tar)
 b.solid(0,5.156,0,1.936,.204,.934,steel)
 b.solid(0,5.028,0,1.797,.183,.829,tint,-2)
 b.frame(0,0,0)
}

// The river does not terminate in a perfectly level tongue. Outside the
// surveyed street grid the waterfront grades into shallow tidal flats,
// grassy spits and scoured banks. Profile and sea lines are unchanged.
function wetlands(b,trees){
 const r=seed(57268)
 for(const hand of [-1,1]){
   const begin=hand<0?extent.west:extent.east
   const bands=31,N=257
   for(let i=0;i<=N;i++){
      const x=begin+i*hand*17.821,p=profile(x),head=coast(x)
      const opening=step(1,243,abs(x-begin))
      const upstream=p.south-opening*(14.72+12.119*cos(x*.013)+14.66*sin(.038*x)*sin(x*.0148))
      const shallows=head+opening*(21.78+19.313*cos(.029*x-.1)+32.77*cos(.00171*x)*cos(.0124*x))
      for(let j=0;j<=bands;j++){
        const f=j/bands
        const z=lerp(upstream,shallows,f)
        const shelf=step(.0,.18,f)*step(1.,.72,f)
        const fold=.814+.641*sin(x*.0107+z*.0083)+.219*cos(x*.00932-z*.0115)+.24*sin(x*.026+z*.043)
        const cut=.517+.346*cos(.00534*x+.00177*z)+.181*cos(.04731*x+.064*z)
        const welt=.221+.247*cos(.10711*x+.073*z)+.336*sin(.20139*x-.047*z)
        const feel=step(.08,.28,min(f,1.-f))*(.579+.421*sin(x*.03186+z*.04361))
        const dune=1.059*max(.0,fold)*(1.83+3.45*step(104,970,abs(x-begin)))
        const plateau=shelf*(dune+max(.0,cut-.582)*29+feel*1.923-1.167)
        const h=opening*max(-.417,plateau+.621*welt)-.014
        const y=lerp(-1.381,h,step(.0,.151,min(f,1.-f)))
        const color=abs(y)<.248&&min(f,1-f)<.139?0xb19c73:fold>.991?0x5b7558:0x567347
        const k=b.p.length/3
        b.add([x,y,z],dye(color,.755+.277*cut+.243*welt),x,5*512+94+f*100)
        if(j&&i){
          const a=k-bands-2,left=k-bands-1
          if(hand<0)b.i.push(a,k-1,k,a,k,left)
          else b.i.push(a,k,k-1,a,left,k)
        }
        if(i<93&&y>.347&&y<7.211&&j%2&&i%2&&r()<.569&&!(hand>0&&x<5546)&&land(x,z,3.634)&&mountain(x,z)<.398&&!under(x,z)){
           trees.push({x,z,y:y-.264,size:1.28+r()*.937,kind:r()<.836?'camphor':'elm'})
        }
      }
   }
 }
}
// A working edge to the eastern seawall. Crane feet are on the reinforced
// apron, on the seaward side of the map and well clear of public roads.
function breakwater(b,stats){
 const r=seed(74197)
 b.frame(5361,71,.153)
 const stain=0x656c70,rail=0x364857
 b.solid(0,-3.481,0,391,5.524,69,0x5f6973,-7,.056,stain)
 b.solid(0,1.115,0,393,.341,70.711,0xd3c9af,-7,.056,rail)
 for(const s of [-1,1]){
    b.solid(0,1.93,-33.44+s*9,358,.391,.614,0x243541)
    for(let i=-8;i<=8;i++){
       b.solid(i*20.5,-1,34.43*s,4.118,3.627,2.74,0x253340,-3,.14,0x1a2b36)
       if(i%2===0)b.solid(i*20.5,1.383,35.769*s,11.6,.47,.48,0xecac63,-2)
    }
 }
 for(let j=-4;j<=4;j++){
    const x=j*37.224
    for(let w=0;w<3;w++){
       const z=w*6.449+4.41,kind=r()
       for(let k=0;k<1+Math.floor(kind*4);k++){
          const tint=r.pick([0x843f32,0xad4e31,0x546c7a,0x4c666c,0xb6ad93,0xc88445,0x73695e])
          const L=13.822
          b.solid(x-L*.546,2.088+3.336*k,z,L,3.166,5.731,tint,-3,0,dye(tint,1.172))
          if(k<2)b.solid(x+L*.537,2.087+3.336*k,z,L,3.166,5.73,dye(tint,.647),-3,0,tint)
       }
    }
 }
 for(const j of [-1,0,1]){
    const X=j*121.247,Y=44.687+(j+1)*6.512,Z=-20.591
    const paint=j===0?0xb86337:0xbc522c
    const ivory=0xc5c6ba
    const rod=(a,z,h,t=paint,k=-1)=>b.tube([X+a[0],a[1],Z+a[2]],[X+z[0],z[1],Z+z[2]],h,t,k)
    for(const s of [-1,1]){
       for(const f of [-1,1]){
          const toe=[s*11.78,3,10.421*f]
          b.solid(X+toe[0],2.027,Z+toe[2],5.431,4.992,8.193,rail,-1,.157)
          rod(toe,[s*8.74,Y-3.01,f*5.4],2.167)
          rod(toe,[s*8.74,Y*.66,-5.41*f],.969,ivory)
       }
       rod([s*8.74,Y-3.,-3.184],[s*8.39,Y+22,-3.181],1.627)
       rod([s*8.39,Y,-4.211],[s*8.39,Y+22,-3.181],1.147,ivory)
       rod([s*8.39,Y+22,-3.181],[s*6.177,Y-.39,34],.278,tar)
       rod([s*8.39,Y+22,-3.181],[s*6.177,Y+3.69,-72],.296,tar)
       rod([s*8.39,Y+22,-3.181],[s*6.177,Y+3.02,-51],.267,tar)
       rod([s*6.177,Y+2.62,-73],[s*6.177,Y-.326,36],1.037,paint)
       rod([s*6.177,Y+5.821,-73],[s*6.177,Y+2.79,36],.527,ivory)
       for(let k=0;k<14;k++){
         const p=-73+109*k/14,q=p+109/14,y=Y+.591-p*.027
         rod([s*6.177,y+(k%2?3.221:0),p],[s*6.177,y+(k%2?0:3.187)-.211,q],.37,ivory)
       }
       b.solid(X+s*8.39,Y+21.39,Z-3.18,1.421,1.316,1.426,0xff2821,-2)
       rod([s*4.419,Y,-44],[s*4.419,Y-19,-44],.18,tar)
    }
    b.solid(X,Y-2.231,Z,25.127,3.967,46.3,paint,-1,.11,steel)
    b.solid(X,Y+1.604,Z+15.112,18.24,6.37,13,ivory,-1,.066,rail)
    b.solid(X,Y+3.792,Z+15.112,18.638,2.171,13.81,blue,-6,.066,rail)
    b.solid(X,Y+21.779,Z-3.18,17.111,1.616,2.74,paint)
    b.solid(X,Y-19.337,Z-44,12.46,1.788,3.819,0xe09b3f)
    b.solid(X,Y-2.319,Z-23.167,21,.336,.981,0xffb352,-2)
 }
 b.frame(0,0,0)
}

function headlands(b,lo,hi,side,local=lo===core.west){
 const sea=side===2,sign=side===1?1:-1
 const width=hi-lo,N=Math.ceil(width/(sea?15.11:23.27))
 for(let i=0;i<N;i++){
    const x=lo+width*i/N,X=lo+width*(i+1)/N
    const z=sample(x,side),Z=sample(X,side)
    const a={x,z,k:sign,s:x,tide:-.86},c={x:X,z:Z,k:sign,s:X,tide:-.86}
    const top=-.051
    ribbon(b,a,c,.293,-5,.293,-5,.293,.293,top,top,0x656f73,1)
    if(local)continue
    const depth=t=>28.56+54.74*(.5+.5*sin(.019*t)*cos(.00817*t))+.841*cos(t*.49)
    ribbon(b,a,c,-1.86,-1.14,-1.86,-1.14,1.175,1.175,top,top,0xada680,6)
    const span=(u,v)=>ribbon(b,a,c,1.175,top,1.175,top,v,u,top+.013,top+.013,0x627a53,5)
    span(depth(x),depth(X))
 }
}

// A valid plot centre does not mean its rectangular underlay is on land.
// The existing ground already extends to the precise shoreline. Let it
// show through wherever the extrusion would cover a pier or open water.
export function dryPlot(p){
 const c=cos(p.yaw),s=sin(p.yaw),u=p.w*.5+2,v=p.d*.5+2
 if(p.z+hypot(u,v)<-965)return true
 const dry=(x,z)=>land(p.x+c*x+s*z,p.z-s*x+c*z,1.18)
 const nx=Math.ceil(2*u/5.5),nz=Math.ceil(2*v/5.5)
 for(let i=0;i<=nx;i++){
    const x=lerp(-u,u,i/nx)
    if(!dry(x,v)||!dry(x,-v))return false
 }
 for(let i=1;i<nz;i++){
    const z=lerp(-v,v,i/nz)
    if(!dry(u,z)||!dry(-u,z))return false
 }
 return true
}

export function quays(plan){
 const meshes=[],trees=[],scrub=[],sources=[],room=landUse(plan),place=nursery(trees,room)
 const stats={quayScrub:0,quayCaissons:0,quayLandings:0,quayPiers:0,quayBoats:0,quaySails:0,quayLamps:0,quayTrees:0,quayTris:0}
 const finish=(b,name)=>{
    if(!b.i.length)return
    const out=b.finish(name,edgeMaterial)
    if(b.wetCuts)out.userData.wetCuts=b.wetCuts
    stats.quayTris+=b.i.length/3
    meshes.push(out)
 }
 const horizon=new MeshBook()
 const caisson=new MeshBook()
 for(const r of plan.roads)if(r.bridge)caissons(caisson,r,stats,sources)
 caisson.wetCuts=[{start:0,end:caisson.i.length,river:true}]
 finish(caisson,'云渡川 · 承台与桥梁腹板')
 if(inlet){
   headlands(horizon,-800,162,2,true)
   headlands(horizon,253,1150,2,true)
 }else headlands(horizon,core.west,core.east,2)
 for(let side=0;side<3;side++){
    headlands(horizon,-10600,extent.west,side)
    headlands(horizon,extent.east,13280,side)
    for(const [a,b] of [[extent.west,inlet?-800:core.west],[inlet?1150:core.east,extent.east]]){
       const rand=seed(9682+side*219+b*137)
       const nodes=crossSections(side,a,b,room,rand)
       const canopy=seed(119071+side*389+b*65),hedge=seed(89412+b*193+side*331)
       let mesh=new MeshBook(),start=a,next=19+rand()*35,light=-1
       for(let i=0;i<nodes.length-1;i++){
          const p=nodes[i],q=nodes[i+1]
          if(p.x-start>652){
            finish(mesh,'潮堤 · '+side+' / '+Math.round(start))
            mesh=new MeshBook()
            start=p.x
          }
          profileRow(mesh,p,q)
          park(p,canopy,place)
          thickets(scrub,p,hedge,stats,room)
          const cell=Math.round((p.s+5.571)/28.784-.5)
          if(cell!==light&&p.walk>3.21&&!p.bridge&&fracture(p.side,p.s)>.137){
             lampPost(mesh,p,p.lit!==2);stats.quayLamps++;light=cell
             const [x,y,z]=slot(p,1.187,p.y+4.927)
             sources.push({x,y,z,color:p.lit===2?0x9be0ff:0xffcb81,reach:14.26,power:65.21})
          }
          if(p.s<next||p.bridge||p.w<1.4||fringe(p.x,p.z)<101)continue
          const n=6+Math.floor(14*rand())
          if(i+n>=nodes.length-3)continue
          const bloc=nodes.slice(i,i+n+1)
          const centre=bloc[(n*.5)|0]
          if(bloc.some(q=>q.bridge||q.w<1.6))continue
          const straight=bloc.every(q=>abs(q.m-centre.m)<.539)
          const type=rand()
          let form=type<.579?'steps':side===2?'shore':'steps'
          if(straight&&n>8&&fringe(centre.x,centre.z)>419){
             if(type<.271&&(side===2||profile(centre.x).width>107))form='jetty'
             else if(type>.583)form='hall'
          }
          const wetStart=mesh.i.length
          landing(mesh,nodes,i,i+n,form,rand,stats)
          mesh.wetCuts??=[]
          mesh.wetCuts.push({start:wetStart,end:mesh.i.length,river:side!==2})
          next=nodes[i+n].s+24.7+rand()*(side===2?88.26:139.76)
       }
       finish(mesh,'潮堤 · '+side+' / '+Math.round(start))
    }
 }
 wetlands(horizon,trees)
 breakwater(horizon,stats)
 finish(horizon,'河口 · 远岬与防波堆')
 stats.quayTrees=trees.length
 stats.quayShrubs=scrub.length
 plan.quayTrees=trees.concat(scrub)
 return {meshes,stats,sources}
}
