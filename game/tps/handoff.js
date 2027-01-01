import {Vector3,Quaternion,Euler} from 'three'
import {clamp,smoothstep as ramp} from '@arcforge2/core'

const {min,max,abs,sqrt}=Math
const V=()=>new Vector3()
// During a hand-off the rigid object's free directions change with the
// load at each socket. A closed palm admits rotation around its contact.
// A released palm permits translation. Both hands seated leave no freedom.
export function createCarrySpace(){
 const v=V(),offset=V(),origin=V(),inv=new Quaternion(),trial=new Quaternion(),prior=new Quaternion()
 const q=new Quaternion(),angles=new Euler(0,0,0,'YXZ')
 const oldQ=new Quaternion(),oldM=V(),contact=V(),peak=V()
 let valid=false,dt=0,muzzle=null,stock=null
 const probes=Array.from({length:25},()=>({p:V(),r:0,w:1}))
 const cache=new WeakMap()
 const segments=new Set(['foreR','armR'])
 function collision(prop,draw,weight){
    const contact=ramp(.173,.344,draw)*(1-ramp(.79,.978,draw))*weight
    if(contact<.01||!prop.shell)return null
    let item=cache.get(prop)
    if(!item){
       const a=prop.shell,shapes=[]
       // Each span ends in round caps at the real receiver's half-width.
       // A tall butt plate and a thin cut-out naturally get different pads.
       for(let i=0;i<a.length;i+=6){
          const [x,y,z,w,h]=a.subarray(i,i+5)
          if(z>.178||w<.009)continue
          const radius=Math.min(w,h+.008)+.0075
          const end=Math.max(0,h-radius)
          shapes.push({from:new Vector3(x,y-end,z),to:new Vector3(x,y+end,z),radius,only:segments})
       }
       item={body:'handR',guidance:prop.root.quaternion,shapes,mass:0}
       cache.set(prop,item)
    }
    item.clearance=contact
    return item
 }
 const result=new Float64Array(5),next=new Float64Array(5),last=new Float64Array(5)
 let shell,torque=0,travel=0,count=0,wall=0
 const emit=(a,b,t,r,w=1)=>{
    const e=probes[count++]
    e.p.copy(a).lerp(b,t).sub(origin).applyQuaternion(inv)
    e.r=r;e.w=w
 }
 function sample(p){
    count=0
    const {sh}=p.a,{elbow, wrist}=p.contacts[0]
    emit(sh,elbow,.11,.053)
    emit(sh,elbow,.39,.067)
    emit(sh,elbow,.66,.068)
    emit(sh,elbow,.9,.067)
    emit(elbow,wrist,.08,.073,1.35)
    emit(elbow,wrist,.28,.068,1.55)
    emit(elbow,wrist,.49,.064,1.55)
    emit(elbow,wrist,.69,.053,1.45)
    emit(elbow,wrist,.84,.043)
    emit(elbow,wrist,.94,.032,.61)
    emit(p.head,p.head,0,.141,5.7)
    const rear=v.set(0,.012,-.074).applyQuaternion(p.headQ).add(p.head)
    emit(rear,rear,0,.126,4.1)
    emit(p.head,p.chest,.34,.101,4.5)
    emit(p.chest,p.base,.11,.157,2.96)
    emit(p.chest,p.base,.21,.147,2.91)
    emit(p.chest,p.base,.48,.116,1.54)
    v.set(-.074,-.066,.048).applyQuaternion(p.bodyQ).add(p.chest)
    emit(v,v,0,.103,3.27)
    v.set(.074,-.066,.048).applyQuaternion(p.bodyQ).add(p.chest)
    emit(v,v,0,.103,3.27)
    emit(p.o.sh,p.o.elbow,.12,.067,1.4)
    emit(p.o.sh,p.o.elbow,.55,.067)
    emit(p.o.elbow,p.contacts[1].wrist,.1,.071)
    emit(p.o.elbow,p.contacts[1].wrist,.47,.063)
    emit(p.o.elbow,p.contacts[1].wrist,.82,.055)
    emit(p.contacts[1].wrist,p.contacts[1].centre,.47,.048)
 }
 function cost(x,limit){
    // Work in the uncorrected object's local frame. Clip a sphere
    // against the longitudinal sections baked from the visible receiver.
    q.setFromEuler(angles.set(x[0],x[1],0,'YXZ'))
    offset.set(x[2],x[3],x[4])
    let value=.011*offset.lengthSq()+.00069*(x[0]*x[0]+x[1]*x[1])
    for(let i=0;i<5;i++)value+=(i<2?.00019:.007)*(x[i]-last[i])**2
    trial.copy(prior).multiply(q)
    if(valid){
       contact.copy(offset).applyQuaternion(prior).add(origin)
       peak.copy(muzzle).applyQuaternion(trial).add(contact)
       const change=trial.angleTo(oldQ),speed=peak.distanceTo(oldM)
       value+=.16*max(0,change-21.7*dt)**2+.41*max(0,speed-21.9*dt)**2
    }
    if(wall){
      v.copy(offset).applyQuaternion(prior).add(origin)
      const {x:a,y:b,z:c,w:d}=trial
      const z1=2*(a*c-b*d),z2=2*(b*c+a*d),z3=1-2*(a*a+b*b)
      const y1=2*(a*b+c*d),y2=1-2*(a*a+c*c),y3=2*(b*c-a*d)
      let reach=max(0,v.z+z1*muzzle.x+z2*muzzle.y+z3*muzzle.z-wall+.018,
         v.z+z1*stock.x+z2*stock.y+z3*stock.z-wall+.011)
      for(let i=0;i<shell.length;i+=6){
        const X=shell[i],Y=shell[i+1],Z=shell[i+2],u=shell[i+3],v1=shell[i+4],w=shell[i+5]
        const front=v.z+X*z1+Y*z2+Z*z3+abs(z1)*u+abs(z2)*v1+abs(z3)*w
        const low=v.y+X*y1+Y*y2+Z*y3-abs(y1)*u-abs(y2)*v1-abs(y3)*w
        reach=max(reach,front-wall+.006,.031-low)
      }
      value+=60*reach*reach
    }
    q.invert()
    for(let j=0;j<count;j++){
       if(value>limit)return value
       const e=probes[j]
       v.copy(e.p).sub(offset).applyQuaternion(q)
       let depth=0
       for(let k=0;k<shell.length;k+=6){
          const z=abs(v.z-shell[k+2])-shell[k+5]
          if(z>=e.r-depth)continue
          const a=abs(v.x-shell[k])-shell[k+3]
          if(a>=e.r-depth)continue
          const y=abs(v.y-shell[k+1])-shell[k+4]
          if(y>=e.r-depth)continue
          const far=max(a,y,z)
          const d=far<=0?far:sqrt(max(0,a)**2+max(0,y)**2+max(0,z)**2)
          depth=max(depth,e.r-d)
       }
       value+=depth*depth*e.w
    }
    return value
 }
 function reset(){last.fill(0);valid=false}
 function project(p,prop,guard,draw,h){
    const {root}=prop
    shell=prop.shell
    const active=1-ramp(.594,.849,draw)
    dt=h;muzzle=prop.muzzle;stock=prop.stock
    if(!shell||active<.001||p.roll?.weight>.01){reset();return}
    origin.copy(root.position);prior.copy(root.quaternion)
    inv.copy(prior).invert()
    sample(p)
    wall=guard?.w>.94?guard.dist:0
    const loose=1-(p.humanTask?.lock?.[0]||0)
    torque=active*(.53+.135*loose)*(.31+.69*ramp(0,.156,draw))
    travel=.176*active*loose*(1-ramp(.272,.32,draw))
    const dims=travel>.0001?5:2
    result.fill(0)
    let best=cost(result,Infinity)
    const offer=()=>{
       const a=Math.hypot(next[0],next[1]),r=Math.hypot(next[2],next[3],next[4])
       if(a>torque){next[0]*=torque/a;next[1]*=torque/a}
       if(r>travel)for(let i=2;i<5;i++)next[i]*=travel/r
       const c=cost(next,best)
       if(c<best){result.set(next);best=c}
    }
    if(best>.000008){
       next.set(last);offer()
       for(let i=0;i<8;i++){
          const t=2*Math.PI*i/8
          next.fill(0);next[0]=Math.cos(t)*torque*.79;next[1]=Math.sin(t)*torque*.79;offer()
       }
       for(let scale=.715;scale>.07;scale*=.5){
          for(let i=0;i<dims;i++){
             for(const sign of [1,-1]){
                next.set(result)
                next[i]+=sign*scale*(i<2?torque:travel)
                offer()
             }
          }
       }
    }
    let length=0
    for(let i=0;i<5;i++)length+=(last[i]-result[i])**2*(i<2?.064:1)
    const rate=min(1,h*6.09/(sqrt(length)+1e-8))
    for(let i=0;i<5;i++)last[i]+=(result[i]-last[i])*rate
    const spin=Math.hypot(last[0],last[1]),move=Math.hypot(last[2],last[3],last[4])
    if(spin>torque)for(let j=0;j<2;j++)last[j]*=torque/spin
    if(move>travel)for(let j=2;j<5;j++)last[j]*=travel/move
    if(wall){
       const bound=(m)=>{
          trial.copy(prior).multiply(q.setFromEuler(angles.set(m*last[0],m*last[1],0,'YXZ')))
          const z=origin.z+offset.set(last[2],last[3],last[4]).applyQuaternion(prior).z*m
          const low=z+v.copy(stock).applyQuaternion(trial).z
          return max(low,z+v.copy(muzzle).applyQuaternion(trial).z)
       }
       if(bound(1)>wall-.004){
          const safe=max(wall-.004,bound(0))
          let lo=0,hi=1
          for(let j=0;j<7;j++){
             const m=(lo+hi)*.5
             if(bound(m)<=safe)lo=m
             else hi=m
          }
          for(let i=0;i<5;i++)last[i]*=lo
       }
    }
    root.position.add(offset.set(last[2],last[3],last[4]).applyQuaternion(prior))
    root.quaternion.multiply(q.setFromEuler(angles.set(last[0],last[1],0,'YXZ')))
    oldQ.copy(root.quaternion)
    oldM.copy(muzzle).applyQuaternion(oldQ).add(root.position)
    valid=true
 }
 return {project,reset,collision}
}