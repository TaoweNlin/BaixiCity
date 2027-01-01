import {Vector3} from 'three'
const V=(...a)=>new Vector3(...a),up=V(0,1,0),east=V(1,0,0),tau=Math.PI*2
const sat=v=>Math.min(1,Math.max(0,v))
const smooth=x=>{x=sat(x);return x*x*(3-2*x)}
function radiusAt(o,t){
 const {rank,r0,r1,swelling}=o
 const power=rank===0?1.18:rank===4?.83:.805
 const fade=rank===0?1+.352*Math.exp(-34*t):1+.082*Math.exp(-12*t)
 return (r1+(r0-r1)*(1-t**power))*fade*(1+swelling*Math.sin(t*18+.461)*Math.exp(-t*2.4))
}
// Each socket is shared by the parent trunk and its offshoot. Both sides
// use the same tangent and radial distance to generate the branch collar.
export function limbBuilder(wood){
 const stems=new WeakMap()
 return function add(path,r0,r1,rank,swelling=0,parent=null,t=0){
  const item={path,r0,r1,rank,swelling,children:[],socket:null,phase:wood.length*.723}
  wood.push(item);stems.set(path,item)
  if(parent){
   const anchor=parent.getPoint(t),axis=parent.getTangent(t),dir=path.getTangent(.041)
   const tangent=dir.clone().addScaledVector(axis,-dir.dot(axis))
   const opening=Math.max(.284,tangent.length())
   tangent.normalize()
   const root=stems.get(parent),R=radiusAt(root,t)
   const s={t,anchor,axis,dir,tangent,opening,R,r:r0,root:rank===4}
   root.children.push(s);item.socket=s
  }
  return path
 }
}
const p=V(),q=V(),delta=V(),radial=V(),normal=V(),surface=V(),sideNormal=V(),parentN=V(),tip=V()
function samples(item,level){
 const {rank,path,children}=item
 const segments=[[52,13,5,2,9],[25,7,3,2,5],[13,4,2,2,3]][level][rank]
 const t=Array.from({length:segments+1},(_,i)=>i/segments)
 if(rank===0&&item.flares){
   t.push(.025,.045,.063,.089)
   if(level===0)t.push(.037,.056,.079,.11,.13,.145)
 }
 if(level>1||rank>1)return t.sort((a,b)=>a-b)
 if(item.socket){
  const a=item.socket
  // Additional loops where a limb exits the parent circumference.
  const h=Math.max(.08,path.getLength())*a.opening
  for(const k of [-.82,-.14,.52,1.26,2.23]){
    const f=(a.R+k*a.r)/h
    if(f>.018&&f<.74)t.push(f)
  }
 }
 if(!level&&rank===0){
  for(const a of children){
   const k=a.t+(a.root?-.019:.017)
   for(const d of [-.024,-.009,0,.014,.03])if(k+d>=.0&&k+d<=1.)t.push(k+d)
  }
  t.push(.013,.021,.028,.031,.04,.057,.071,.092)
 }
 return t.sort((a,b)=>a-b).filter((v,i,arr)=>i===0||i===arr.length-1||v-arr[i-1]>.0027)
}
function grainRing(t,a,rank){
 const folds=.052*Math.cos(a*3+.47*t*tau)+.036*Math.sin(a*5+4.18*t)
 if(rank!==0)return folds
 return folds+.041*Math.sin(a*8+t*6.76+.896*Math.cos(t*9.01))+.017*Math.cos(a*13-8.1*t)+.037*Math.sin(a*3-t*3.49)
}
function collar(item,c,n,dir,t,nominal,level){
 const joint=item.socket
 if(!joint||level===2)return 0
 const {R,r,axis,anchor}=joint
 delta.subVectors(c,anchor)
 const height=delta.dot(axis)
 parentN.copy(delta).addScaledVector(axis,-height)
 const gap=parentN.length()-R
 if(gap>3.7*r||gap< -R*.97)return 0
 parentN.normalize()
 const under=Math.max(0,-n.dot(axis))
 const span=r*(1.38+.847*under)
 const join=1.-smooth(gap/span)
 const flange=join*(.128+.289*under+.113*Math.abs(n.dot(joint.tangent)))
 const spread=Math.min(nominal,r)*flange
 c.addScaledVector(n,spread)
 c.addScaledVector(axis,-under*spread*1.29)
 n.lerp(parentN,join*.88).normalize()
 const crease=1.-smooth(Math.abs(gap+.03*r)/(.48*r))
 return Math.max(0,Math.min(.44,.16*join+.213*crease*(.63+.37*n.dot(up))))
}
function shoulders(item,c,n,center,at){
 let ao=0
 for(const socket of item.children){
   if(Math.abs(socket.t-at)>(item.rank===0?.159:.338))continue
   const {anchor,dir,tangent,axis,r,R,root}=socket
   const facing=Math.max(0,n.dot(tangent))
   if(facing<.073)continue
   delta.subVectors(c,anchor)
   const along=delta.dot(dir)
   if(along<-.53*r||along>R*2.4+r*1.77)continue
   surface.copy(delta).addScaledVector(dir,-along)
   const d=surface.length()/Math.max(.002,r)
   const h=delta.dot(axis)
   const below=Math.max(0,-h)/(R+r)
   const breadth=1.47+.421*below
   const swelling=(1.-smooth(d/breadth))*(root?.86:.617)
   const saddle=(1.-smooth(d/(2.157+below)))*facing
   if(saddle<=.0&&swelling<=.0)continue
   const ridge=(1.-smooth(Math.abs(d-1.07)/.537))*saddle
   c.addScaledVector(n,r*(.371*saddle+.228*swelling+.116*ridge))
   if(!root)c.addScaledVector(axis,-.129*r*below*saddle)
   if(d>.0004)n.lerp(surface.normalize(),.487*saddle).normalize()
   ao=Math.max(ao,.183*ridge+.227*saddle)
 }
 return ao
}
// Buttresses are cross-section displacements of the living stem. A few
// broad flutes wind down and narrow as they dive into the soil. The shape
// and the normals are continuous across the whole circumference.
function flare(item,point,center,ray,radius){
 const y=Math.max(0,center.y-.018)
 const angle=Math.atan2(ray.z,ray.x)
 let lift=0,shade=0
 for(const root of item.flares){
   const x=y/root.height
   const turn=root.a+root.twist*(1.-Math.exp(-x))+.04*Math.cos(19*y+root.phase)
   const arc=1.-Math.cos(angle-turn)
   const w=root.width*(1.+.423*Math.sin(Math.min(x,1.9)))
   const height=root.haul*Math.exp(-arc/(w*w)-x*1.29)
   lift+=height
   shade=Math.max(shade,height/root.haul)
 }
 const fade=1.-smooth((y-.093)/.487)
 const norm=Math.hypot(ray.x,ray.z)
 const scale=(radius+lift*fade)/norm
 let x=center.x+scale*ray.x,z=center.z+scale*ray.z
 // A root returns underground before the retaining ring of the grate.
 const d=Math.hypot(x,z),b=Math.max(0,d-.321)
 const cap=(d-b+.058*Math.tanh(b/.058))/d
 x*=cap;z*=cap
 point.x+=(x-point.x)*fade
 point.z+=(z-point.z)*fade
 point.y+=(center.y-point.y)*fade
 return .113*(1.-shade)*Math.exp(-8.*y)
}
function footNormals(dst,ring,B,origin){
 const {P,N}=dst,row=B+1
 const d=V(),h=V(),actual=V()
 const span=(out,i,j)=>out.set(P[j]-P[i],P[j+1]-P[i+1],P[j+2]-P[i+2])
 for(let j=0;j<ring.length-1;j++){
   const head=origin+j*row
   if(P[head*3+1]>.64)break
   for(let i=0;i<=B;i++){
     const at=(head+i)*3
     const a=(head+(i+B-1)%B)*3,b=(head+(i+1)%B)*3
     span(d,a,b)
     span(h,j?at-row*3:at,at+row*3)
     actual.crossVectors(d,h).normalize()
     const w=.868*(1.-smooth((P[at+1]-.234)/.408))
     h.set(N[at],N[at+1],N[at+2]).normalize().lerp(actual,w).normalize()
     N[at]=127*h.x;N[at+1]=127*h.y;N[at+2]=127*h.z
   }
 }
}
export function buildLimb(dst,item,lod){
 const {path,r0,r1,rank,phase=0}=item
 const ring=samples(item,lod)
 const B=[[42,11,5,3,10],[22,7,4,3,6],[12,5,3,3,4]][lod][rank]
 const origin=dst.P.length/3,vertical=rank===0
 if(vertical&&lod===0)item.surface={ring,B,origin}
 const orient=V(),side=V(),dir=V(),last=V()
 let total=0
 for(let j=0;j<ring.length;j++){
   const t=ring[j],center=path.getPoint(t,p)
   const length=last.distanceTo(center)
   dir.copy(path.getTangent(t))
   if(j===0)side.crossVectors(dir,Math.abs(dir.x)>.92?up:east).normalize()
   else {side.addScaledVector(dir,-side.dot(dir)).normalize();total+=length}
   orient.crossVectors(dir,side).normalize()
   const rad=radiusAt(item,t)
   const rootWave=vertical&&!item.flares?.136*Math.exp(-Math.max(0,center.y)*4.07):0
   const taper=vertical?.031:rank===4?.157:rank===1?.037:.022
   for(let i=0;i<=B;i++){
     const a=i/B*tau,co=Math.cos(a),si=Math.sin(a)
     radial.copy(side).multiplyScalar(co).addScaledVector(orient,si)
     sideNormal.copy(orient).multiplyScalar(co).addScaledVector(side,-si)
     const bark=grainRing(t,a+phase,rank)
     const rootLip=rootWave*Math.pow(.5+.5*Math.cos(a*7+.714+t*21.),2.3)
     q.copy(center).addScaledVector(radial,rad*(1+bark+rootLip))
     if(rank===4){
       q.y=center.y+(q.y-center.y)*.729
     }
     const flute=vertical?(.087*Math.cos(a*5+4.18*t)-.113*Math.sin(a*8+t*5.2)):.079*Math.cos(a*5+t)
     normal.copy(radial).addScaledVector(sideNormal,flute).addScaledVector(dir,taper).normalize()
     let ao=collar(item,q,normal,dir,t,rad,lod)
     if(item.flares&&center.y<.595)ao+=flare(item,q,center,radial,rad*(1+bark))
     if(rank<=1&&item.children?.length&&lod<2)ao=Math.max(ao,shoulders(item,q,normal,center,t))
     const atFoot=Math.exp(-Math.max(0,q.y)*4.78)
     const streak=.034*Math.sin(a*9+4.719*t+phase)+.041*Math.cos(a*3-t*7)
     const tint=Math.max(.256,Math.min(.995,(vertical?.886+.057*t:rank===3?.612:.849)+bark*.557+streak-.301*atFoot-ao))
     const width=vertical?1:Math.max(.035,r0*6.27)
     const twist=vertical?.016*Math.sin(total*3.34):.003
     const uvU=(i/B)*width+twist+phase*.037
     const uvV=total*(vertical?.667:.881)+.008*Math.sin(a*2+phase)
     dst.point(q,normal,uvU,uvV,tint,tint*(.991+.047*atFoot),tint*.973)
     if(i&&j){
       const h=origin+j*(B+1)+i
       dst.F.push(h-B-2,h-B-1,h-1,h-1,h-B-1,h)
     }
   }
   last.copy(center)
 }
 if(item.flares)footNormals(dst,ring,B,origin)
 // Seal terminal cuts. The main stem tapers out under the upper crown.
 if(rank===1||rank===2){
   const base=origin+(ring.length-1)*(B+1)
   for(let k=1;k<B-1;k++)dst.F.push(base,base+k,base+k+1)
 }
}
function scar(dst,stem,t,az,radius,stretch,rough){
 const center=stem.path.getPoint(t),axis=stem.path.getTangent(t)
 const dir=V(Math.cos(az),0,Math.sin(az))
 dir.addScaledVector(axis,-dir.dot(axis)).normalize()
 const side=V().crossVectors(axis,dir).normalize()
 const wood=radiusAt(stem,t),anchor=center.clone().addScaledVector(dir,wood*.974)
 const count=12,offset=dst.P.length/3
 // Raised cambium, recessed amber scar, torn lower edge. The outside skirt
 // penetrates the bole to keep small scars closed on lopsided flutes.
 const layers=[[1.32,-.47,.594],[1.06,.163,.827],[.862,.283,.979],[.706,.227,.693],[.646,.109,.457],[.167,.142,.775]]
 for(let j=0;j<layers.length;j++){
   const [span,relief,tone]=layers[j]
   for(let i=0;i<=count;i++){
    const a=i/count*tau,x=Math.cos(a),y=Math.sin(a)
    const irregular=1+.088*Math.sin(a*3+az)+.046*Math.cos(a*5-4*t)
    const sx=radius*span*x*irregular,sy=radius*span*y*irregular*(stretch+.22*Math.max(0,-y))
    const h=radius*relief-.601*sx*sx/Math.max(.021,wood)+rough*radius*.122*Math.sin(4*a+az)
    q.copy(anchor).addScaledVector(dir,h).addScaledVector(axis,sy).addScaledVector(side,sx)
    const lip=j<2?.677:j>2&&j<5?-.403:.13
    normal.copy(dir).addScaledVector(axis,y*lip).addScaledVector(side,x*lip).normalize()
    const v=tone*(.929+.053*y)
    dst.point(q,normal,.127+sx,.38+sy,v,j<4?v*.944:v*.764,j<4?v*.896:v*.523)
    if(i&&j){
      const k=offset+j*(count+1)+i
      dst.F.push(k-count-2,k-count-1,k-1,k-1,k-count-1,k)
    }
   }
 }
 const from=offset+(layers.length-1)*(count+1)
 for(let j=1;j<count-1;j++)dst.F.push(from,from+j,from+j+1)
}
export function oldCuts(dst,stem,seed){
 flaking(dst,stem,seed)
 const yaw=seed*2.891
 for(let i=0;i<5;i++){
  const u=.132+i*.071+.016*Math.sin(i*8+seed)
  scar(dst,stem,u,yaw+i*2.384,stem.r0*(i%2?.141:.184),i===3?1.63:1.217,.761)
 }
}

// Resolve a point on the exact two-triangle cell of the swept trunk.
// Flakes grow from the actual mesh and follow uneven ridges at root height.
function rootPoint(dst,grid,t,u,out,n){
 const {ring,B,origin}=grid
 let j=1
 while(j<ring.length-1&&ring[j]<t)j++
 const fy=sat((t-ring[j-1])/Math.max(.000001,ring[j]-ring[j-1]))
 const a=(u-Math.floor(u))*B,col=Math.floor(a),fx=a-col
 const id=origin+(j-1)*(B+1)+col
 const opposite=fx+fy>1
 const i=(opposite?id+B+2:id)*3,k=(id+1)*3,l=(id+B+1)*3
 const y=opposite?1-fx:fy,x=opposite?1-fy:fx,z=1-x-y
 const P=dst.P,N=dst.N
 out.set(P[i]*z+P[k]*x+P[l]*y,P[i+1]*z+P[k+1]*x+P[l+1]*y,P[i+2]*z+P[k+2]*x+P[l+2]*y)
 n.set(N[i]*z+N[k]*x+N[l]*y,N[i+1]*z+N[k+1]*x+N[l+1]*y,N[i+2]*z+N[k+2]*x+N[l+2]*y).normalize()
}
function flaking(dst,stem,seed){
 let state=(seed+329)*32417
 const r=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
 const spine=V(),n=V(),edge=V(),across=V(),dir=V()
 const length=stem.path.getLength()
 for(let j=0;j<86;j++){
   const t=.041+.674*r(),u=r()
   const circum=Math.max(.24,tau*radiusAt(stem,t))
   const horizontal=j%5!==0
   const span=(.024+.096*r())*(horizontal?1.01:1.23)
   const width=(.005+.019*r())*(horizontal?.63:1.13)
   const slip=r()-.5,lip=.0022+.0057*r(),tone=.697+.179*r()
   const from=dst.P.length/3
   stem.path.getTangent(t,dir)
   for(let k=0;k<5;k++){
     const s=k/4,d=Math.sin(Math.PI*s),shift=span*(s-.5)
     for(let i=0;i<3;i++){
       const side=i-1,off=(side*width*(.19+.84*d)+slip*shift*.371+.004*Math.sin(s*6.7+j))
       const v=t+(horizontal?off:shift)/length
       const a=u+(horizontal?shift:-off)/circum
       rootPoint(dst,stem.surface,v,a,spine,n)
       across.crossVectors(dir,n).normalize()
       const h=.0004+d*lip*[.11,1,.24][i]
       const shade=tone*[.716,1.177,.897][i]
       edge.copy(spine).addScaledVector(n,h)
       n.addScaledVector(horizontal?dir:across,(horizontal?1:-1)*side*.508).normalize()
       dst.point(edge,n,a,v*length*.667,shade,shade*(horizontal?.982:.913),shade*.907)
       if(i&&k){
         const k0=from+k*3+i
         dst.F.push(k0-4,k0-1,k0-3,k0-3,k0-1,k0)
       }
     }
   }
 }
}
