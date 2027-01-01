import {listLoads} from './load.js'
import {socketBlock} from './socket.js'
import {vec,axes,clamp,rad} from './skeleton.js'
import {row,solve,dot,add} from './algebra.js'
import {envelopes,makeLimitJacobian} from './limits.js'
const [X,Y,Z]=axes
const near=(a,b)=>a<b?a:b
const sides=['R','L']
const delta=vec(),d1=vec(),d2=vec(),point=vec(),next=vec(),normal=vec(),temp=vec()
function closest(A,B,C,D){
  d1.subVectors(B,A);d2.subVectors(D,C);delta.subVectors(A,C)
  const a=d1.dot(d1),b=d1.dot(d2),c=d2.dot(d2),d=d1.dot(delta),e=d2.dot(delta)
  const det=a*c-b*b
  let u=det>1e-11?clamp((b*e-c*d)/det,0,1):0
  let v=c>1e-10?(e+b*u)/c:0
  if(v<0||v>1||c<1e-10){
     v=clamp(v,0,1)
     u=a>1e-10?clamp((v*b-d)/a,0,1):0
  }
  point.copy(A).addScaledVector(d1,u)
  next.copy(C).addScaledVector(d2,v)
  return normal.subVectors(point,next).length()
}
export function capsules(rig){
 const {byName:B,profile:p}=rig,links={},pairs=[]
 function link(id,end,r,t=0,u=1){
   const a=B[id],b=B[end]
   links[id]={body:a,from:a.pos,to:b.pos,t,u,r,a:vec(),b:vec()}
 }
 function pair(a,b){pairs.push([links[a],links[b]])}
 link('pelvis','lumbar',.093);link('lumbar','chest',.087,.093,.72)
 link('chest','neck',.109,.0,.74);link('neck','head',.106,.72,1)
 for(const k of sides){
   link('arm'+k,'fore'+k,p.upper*.211,.398)
   link('fore'+k,'hand'+k,p.lower*.199)
   link('hand'+k,'hand'+k,.046,.09,.926)
   links['hand'+k].palm=vec(0,-.125,.014)
   link('thigh'+k,'shin'+k,.066,.12,.88)
   link('shin'+k,'foot'+k,.049)
   link('foot'+k,'foot'+k,.054)
 }
 for(const side of sides){
   const other=side==='L'?'R':'L'
   for(const part of ['arm','fore','hand']){
     const a=part+side
     for(const leg of ['thigh','shin'])for(const s of sides)pair(a,leg+s)
     for(const body of ['pelvis','lumbar'])pair(a,body)
     if(part!=='arm')for(const body of ['chest','neck'])pair(a,body)
   }
   pair('thigh'+side,'shin'+other)
 }
 for(const k of ['thigh','shin','foot','fore','hand'])pair(k+'R',k+'L')
 const all=Object.values(links)
 // Carried geometry moves with its real anchor. Include the front of
 // the jacket and the chin. These are not sockets or invisible walls.
 const pads=[
   ['head',vec(0,-.056,.063),vec(0,.013,.044),.057],
   ['chest',vec(-.049,-.071,.066),vec(.049,-.071,.066),.079],
   ['chest',vec(-.065,-.169,.037),vec(.065,-.169,.037),.053],
   ...p.surfaces
 ].map(([name,from,to,r])=>({body:B[name],from,to,r,a:vec(),b:vec()}))
 for(const side of sides){
   const id='fore'+side
   // Sleeve volume tapers from the elbow to a fitted glove cuff.
   const lengths=[[.018,.58,.056],[.56,.825,.045],[.81,.936,.032]]
   for(const [a,b,r] of lengths)pads.push({body:B[id],from:vec(0,-p.lower*a),to:vec(0,-p.lower*b),r,a:vec(),b:vec()})
 }
 const guards=all.filter(l=>!l.palm&&!l.body.id.startsWith('fore')).concat(pads)
 const from=vec(),to=vec(),site=vec(),touch=vec(),dir=vec(),grasp=vec()
 function equipment(add,item,extent){
   const b=B[item.body]
   // For a guided tool the handle follows the socket while another
   // controller transports its orientation. In this case the other end
   // of the contact Jacobian is the grasp, not the end of the tool.
   if(item.guidance){
      if(item.at)rig.point(b,item.at,grasp)
      else grasp.copy(b.pos)
   }
   for(const shape of pads){
      rig.point(shape.body,shape.from,shape.a);rig.point(shape.body,shape.to,shape.b)
   }
   for(const l of guards){
      if(l.body===b)continue
      let best=.017
      let valid=false
      // Keep a single contact manifold point for a body capsule,
      // regardless of the number of overlapping compound primitives.
      for(const s of item.shapes){
         if(s.only&&!s.only.has(l.body.id)||s.skip?.has(l.body.id))continue
         if(item.guidance){
            from.copy(s.from).applyQuaternion(item.guidance).add(grasp)
            to.copy(s.to).applyQuaternion(item.guidance).add(grasp)
         }else{rig.point(b,s.from,from);rig.point(b,s.to,to)}
         const d=closest(l.a,l.b,from,to),gap=d-extent*(l.r+s.radius)
         if(gap>=best||d<1e-7)continue
         best=gap;valid=true
         dir.copy(normal).multiplyScalar(1/d)
         site.copy(point).addScaledVector(dir,-extent*l.r)
         touch.copy(next).addScaledVector(dir,extent*s.radius)
      }
      if(valid)add(l.body,site,dir,best,b,item.guidance?grasp:touch,true)
   }
 }
 return function self(add,load,planning=false){
   for(const l of all){
     const to=l.palm?rig.point(l.body,l.palm,temp):l.to
     l.a.copy(l.from).lerp(to,l.t)
     l.b.copy(l.from).lerp(to,l.u)
   }
   for(const [a,b] of pairs){
      const d=closest(a.a,a.b,b.a,b.b),gap=d-a.r-b.r
      if(gap>.032||d<1e-7)continue
      normal.multiplyScalar(1/d)
      add(a.body,point,normal,gap,b.body,next)
   }
   if(load)for(const item of listLoads(load)){
      if(!item?.shapes)continue
      const activation=planning?item.clearance??item.contact:item.contact
      const extent=clamp(activation??(item.mass>0?1:0),0,1)
      if(extent>0)equipment(add,item,extent)
   }
 }
}
// Use the identical rocker and contact sites for momentum planning,
// forward impulse integration and pressure diagnostics.
export function soleSites(rig,foot,visit){
 const p=rig.profile,{x,y,z,w}=foot.q
 const yY=1-2*(x*x+z*z),zY=2*(y*z-w*x)
 for(let part=0;part<2;part++){
    let low=Infinity,station=null
    for(const pt of p.sole){
       if((pt.z>.045)!==!!part)continue
       const u=pt.y*yY+pt.z*zY
       if(u<low){low=u;station=pt}
    }
    if(!station)continue
    const width=p.soleWidth*clamp(1.21-10*Math.max(0,station.z-.135),.26,1)
    for(let s=-1;s<=1;s+=2){
       temp.copy(station).setX(width*s)
       rig.point(foot,temp,point)
       visit(point,part,s)
    }
 }
}
// Velocity constraints at q alone let the chord of a bent leg
// ratchet a standing foot backwards. 1/2 dt Jdot v is the second-order
// term at a fixed material point of the body, including spin bias.
const radius=vec(),centripetal=vec(),bias=vec()
export function contactBias(body,site,h){
 radius.subVectors(site,body.com)
 centripetal.crossVectors(body.omega,radius).cross(body.omega).negate()
 return bias.crossVectors(body.angularBias,radius).add(centripetal).add(body.linearBias)
    .multiplyScalar(.5*h).clampLength(0,.024)
}
export function constraints(rig){
 const {dims:n,zeros,byName:B,profile:p}=rig
 const warm=new Map(),cache=[],self=capsules(rig),lo=zeros(),hi=zeros(),jac=makeLimitJacobian(rig),actual=[]
 const blocks=[],links=[]
 let count,L,v,h,scene
 function create(){
    let r=cache[count]
    if(!r)r=cache[count]={J:zeros(),z:zeros(),at:vec(),normal:vec()}
    count++
    r.J.fill(0);r.lambda=0;r.ty=r.tx=null;r.slave=false;r.mu=0;r.memory=null
    return r
 }
 function addRow(r,goal,soft=0){
    solve(L,r.J,r.z)
    r.k=1/Math.max(1e-10,dot(r.J,r.z)+soft)
    r.soft=soft;r.goal=goal
 }
 function bound(gap){return gap<0?Math.min(1.6,-gap*.41/h):-gap/h}
 function unilateral(body,pos,dir,gap,b,q){
   const r=create()
   row(rig,body,pos,dir,r.J)
   if(b)row(rig,b,q,dir,r.J,-1)
   const goal=bound(gap)
   if(gap>0&&dot(v,r.J)>goal+.27){count--;return}
   addRow(r,goal,b?.033:.001)
   r.id=body.id;r.at.copy(pos);r.normal.copy(dir);r.gap=gap;r.other=b?.id??'wall'
   actual.push(r)
 }
 function support(body,pos,gap,id,mu,corner=0){
   if(gap>.042)return
   const r=create()
   row(rig,body,pos,Y,r.J)
   const drift=contactBias(body,pos,h)
   const goal=bound(gap)-drift.y
   if(gap>.004&&dot(v,r.J)>goal+.27){count--;return}
   r.at.copy(pos);r.normal.copy(Y);r.id=id;r.other='ground';r.gap=gap
   addRow(r,goal,.00015)
   actual.push(r)
   if(!mu)return
   r.mu=mu
   // Persistent manifold impulses cancel resting forces before the
   // iterations start. A fresh contact starts with zero tangential load.
   const key=id+corner
   r.seed=scene.reactions?.get(key)
   let mem=warm.get(key)
   if(!mem){mem={x:0,z:0,y:0,frame:-1};warm.set(key,mem)}
   r.memory=mem
   const surface=scene.groundMotion
   for(let k=0;k<2;k++){
     const axis=k?Z:X,t=create()
     row(rig,body,pos,axis,t.J)
     const speed=surface?surface.dot(axis)+(k?pos.x:-pos.z)*(scene.turnRate||0):0
     addRow(t,speed-drift.dot(axis),.00012)
     t.slave=true
     if(k)r.ty=t;else r.tx=t
   }
 }
 function terrain(){
   const base=scene.floor??0,friction=scene.friction??.87
   for(const side of sides){
     const foot=B['foot'+side]
     soleSites(rig,foot,(point,part,s)=>support(foot,point,point.y-base,side+(part?' toe':' heel'),friction,s))
     const knee=B['shin'+side]
     point.copy(knee.pos);point.y-=p.kneeRadius
     support(knee,point,point.y-base,side+' knee',friction*.83)
     for(const k of ['fore','hand']){
        const b=B[k+side]
        point.copy(b.pos);point.y-=k==='fore'?.052:.041
        support(b,point,point.y-base,k+side,friction*.61)
     }
   }
   for(const body of [B.pelvis,B.lumbar,B.chest,B.head]){
      point.copy(body.com);point.y-=body.radius
      support(body,point,point.y-base,body.id,friction*.55)
   }
 }
 function walls(){
   for(const plane of scene.planes){
     const axis=plane.normal
     for(const b of rig.nodes){
       if(plane.skip?.has(b.id))continue
       const site=b.com,dist=site.dot(axis)-plane.constant-b.radius
       if(dist>.049||site.y-b.radius>(plane.top??Infinity))continue
       if(plane.test&&!plane.test(site,b.radius))continue
       point.copy(site).addScaledVector(axis,-b.radius)
       unilateral(b,point,axis,dist)
     }
   }
 }
 function limits(q){
   envelopes(rig,q,lo,hi,jac)
   for(let i=6;i<n;i++){
     const a=q[i]-lo[i],b=hi[i]-q[i]
     const sign=a<b?1:-1,gap=near(a,b)
     const j=a<b?jac.lower[i]:jac.upper[i],rate=a<b?jac.lo[i]:jac.hi[i]
     const speed=v[i]-v[j]*rate
     if(gap>.035+h*Math.abs(speed))continue
     if(gap>.003&&speed*sign>bound(gap)+.38)continue
     const r=create()
     r.J[i]=sign
     if(j)r.J[j]=-sign*rate
     addRow(r,bound(gap))
   }
   for(const side of sides){
      const i=B['arm'+side].first,a=q[i],b=q[i+1]
      const l=Math.hypot(a,b)
      if(l<150*rad)continue
      const r=create()
      r.J[i]=-a/l;r.J[i+1]=-b/l
      addRow(r,bound(166*rad-l))
   }
 }
 function update(r,lambda){
   const d=lambda-r.lambda
   if(Math.abs(d)>1e-12)add(v,r.z,d)
   r.lambda=lambda
 }
 function iterate(reverse){
   if(reverse)for(let k=links.length-1;k>=0;k--)blocks[k].solve(v)
   for(let order=0;order<count;order++){
      const j=reverse?count-order-1:order
      const r=cache[j]
      if(r.slave)continue
      const d=(r.goal-dot(r.J,v)-r.soft*r.lambda)*r.k
      update(r,Math.max(0,r.lambda+d))
      if(r.tx){
         const a=r.tx,b=r.ty
         const x=a.lambda+(a.goal-dot(a.J,v)-a.soft*a.lambda)*a.k
         const z=b.lambda+(b.goal-dot(b.J,v)-b.soft*b.lambda)*b.k
         const f=Math.min(1,r.lambda*r.mu/Math.max(1e-10,Math.hypot(x,z)))
         update(a,f*x);update(b,f*z)
      }
   }
   if(!reverse)for(let k=0;k<links.length;k++)blocks[k].solve(v)
 }
 let frame=0
 function enforce(matrix,s,opts,dt){
   L=matrix;scene=opts;v=s.v;h=dt;count=actual.length=0
   limits(s.q)
   if(opts.floor!==false)terrain()
   if(opts.planes)walls()
   if(opts.self!==false)self(unilateral,opts.load)
   links.length=0
   if(opts.links)for(const link of opts.links){
      if(!link||link.maxForce<=0)continue
      const block=blocks[links.length]??=socketBlock(rig)
      links.push(block.open(L,link,h))
   }
   for(const c of actual){
      const m=c.memory
      if(c.seed&&m){
        update(c,c.seed[1]);update(c.tx,c.seed[0]);update(c.ty,c.seed[2])
        continue
      }
      if(!m||frame===0||m.frame!==frame||c.gap>.0019)continue
      const keep=.91*clamp(dt/m.dt,.65,1.35)
      update(c,m.y*keep);update(c.tx,m.x*keep);update(c.ty,m.z*keep)
   }
   frame++
   for(let k=0;k<(opts.iterations??16);k++)iterate(k&1)
   // Coupled ankle stops and corners of the same sole can have a slow
   // normal convergence. Spend extra sweeps only on unresolved impacts.
   for(let i=0;i<4;i++){
      let unresolved=false
      for(const c of actual)if(c.other==='ground'&&dot(c.J,v)<c.goal-.029){
         unresolved=true;break
      }
      if(!unresolved)break
      for(let j=0;j<12;j++)iterate(j&1)
   }
   for(const c of actual)if(c.memory){
      const m=c.memory
      m.frame=frame;m.dt=dt;m.x=c.tx.lambda;m.z=c.ty.lambda;m.y=c.lambda
   }
   return actual
 }
 enforce.links=links
 enforce.reset=()=>{warm.clear();frame=0;links.length=0}
 return enforce
}
