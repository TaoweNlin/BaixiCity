import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vector3,Quaternion} from 'three'
import {makeSkeleton,humanProfile,createDynamics,createContactFit,createTaskSolver,admissible} from '../src/human/index.js'
const V=(x=0,y=0,z=0)=>new Vector3(x,y,z)
const Q=(a,t)=>new Quaternion().setFromAxisAngle(a,t)
function specimen(){
   const k=makeSkeleton(humanProfile()),q=k.zeros()
   q[1]=1.6;q[3]=.471;q[4]=.061
   for(const tag of ['L','R']){
     const j=k.byName['arm'+tag].first
     q.set([.48,.231,-.24,1.103,.3,.0,.0],j)
     q[k.byName['shin'+tag].first]=.18
   }
   admissible(k,q);k.fk(q)
   return {k,q}
}
test('ball grip is a capped INTERNAL reaction, including an anisotropic off-axis payload',()=>{
 const {k,q}=specimen()
 const sim=createDynamics(k)
 const scene={gravity:V(),floor:false,self:false,viscous:false,
    load:{body:'handR',mass:3.2,at:V(.07,.09,-.122),frame:Q(V(1),1.19),inertia:V(.012,.103,.101)},
    links:[{body:'handL',local:V(.05,-.063),other:'handR',at:V(.07,-.028),maxForce:31}]}
 sim.reset(q)
 sim.advance(1/120,{},scene)
 const a=sim.system.A,vel=sim.state.v
 assert.ok(sim.links[0].limited)
 assert.ok(Math.abs(sim.links[0].force.length()-31)<1e-9)
 // Recreate the true mass matrix at the impulse configuration. All six
 // free-root momenta must remain zero, even when the sockets are apart.
 sim.system.calc(q,vel,V(),scene.load)
 for(let i=0;i<6;i++){
    let p=0
    for(let j=0;j<k.dims;j++)p+=vel[j]*a[Math.max(i,j)*k.dims+Math.min(i,j)]
    assert.ok(Math.abs(p)<1e-10,i+' impulse imbalance '+p)
 }
 sim.advance(1/120,{}, {...scene,links:[]})
 assert.equal(sim.links.length,0)
 sim.reset(q)
 assert.throws(()=>sim.advance(.005,{}, {...scene,load:{...scene.load,inertia:V(-1,3,0)}}),/principal/)
})
test('relative palm task is invariant under global rigid transforms',()=>{
 const {k,q}=specimen(),A=k.byName.handR,B=k.byName.handL
 const inv=A.q.clone().invert(),local=V(.017,-.059,.02)
 const target=k.point(B,local).sub(A.pos).applyQuaternion(inv)
 const orientation=inv.clone().multiply(B.q)
 q[0]+=18;q[2]-=22;q[3]-=1.245
 const goal={body:B.id,local,relativeTo:A.id,position:target,rotation:orientation,weight:500,orient:2}
 const ik=createTaskSolver(k),prior=q.slice()
 ik.fit(q,q,[goal],{bounded:true,self:false})
 assert.ok(q.every((v,i)=>Math.abs(v-prior[i])<1e-11))
 q[k.byName.foreL.first]-=.22
 ik.fit(q,prior,[goal],{bounded:true,self:false,inertia:0,passes:20})
 assert.ok(k.point(B,local).distanceTo(k.point(A,target))<.00001)
 assert.ok(B.q.angleTo(A.q.clone().multiply(orientation))<.0001)
})
test('an oriented assembly is free to translate and reports infeasible socket spans',()=>{
 const {k,q}=specimen(),fit=createContactFit(k)
 const hands=['R','L'].map(t=>({body:'hand'+t,position:k.byName['hand'+t].pos.clone().add(V(0,0,.033))}))
 const feet=['R','L'].map(t=>({body:'foot'+t,position:k.byName['foot'+t].pos.clone()}))
 const original=q.slice()
 const solved=fit.solve(q,{pins:feet,assemblies:[hands]})
 assert.deepEqual(original,q)
 assert.ok(solved.objects[0].grips.every(g=>g.gap<.0001))
 assert.ok(solved.plants.every(g=>g.gap<.0001))
 hands[1].position.x+=2.6
 const far=fit.solve(q,{pins:feet,assemblies:[hands]})
 assert.ok(far.objects[0].grips.every(g=>g.gap>.1))
 assert.ok(far.q.every(Number.isFinite))
})