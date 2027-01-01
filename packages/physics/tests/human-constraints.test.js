import assert from 'node:assert/strict'
import {test} from 'node:test'
import {Vector3} from 'three'
import {humanProfile,makeSkeleton,createDynamics,elasticPanel} from '../src/human/index.js'
import {envelopes,makeLimitJacobian} from '../src/human/limits.js'
const V=(x=0,y=0,z=0)=>new Vector3(x,y,z)
test('joint boundaries have the correct instantaneous sensitivity to their neighbours',()=>{
 const k=makeSkeleton(humanProfile()),q=k.zeros(),l=k.zeros(),u=k.zeros(),l2=k.zeros(),u2=k.zeros()
 const deriv=makeLimitJacobian(k),eps=1e-6
 let nonzero=0
 for(let value=.18;value<2.43;value+=.29){
   q.fill(value,6)
   envelopes(k,q,l,u,deriv)
   for(let i=6;i<k.dims;i++){
     for(const [id,gradient,current,next] of [[deriv.lower,deriv.lo,l,l2],[deriv.upper,deriv.hi,u,u2]]){
       const j=id[i]
       if(!j)continue
       q[j]+=eps;envelopes(k,q,l2,u2);q[j]-=eps
       const v=(next[i]-current[i])/eps
       assert.ok(Math.abs(v-gradient[i])<.000013,k.dofs[i].name+' gradient '+v+' / '+gradient[i])
       if(Math.abs(v)>.0001)nonzero++
     }
   }
 }
 assert.ok(nonzero>42)
})
test('a free body is not constrained to a world upright, even with hand loads',()=>{
 const rig=makeSkeleton(humanProfile()),m=createDynamics(rig),q=rig.zeros()
 q[1]=4;q[4]=1.18;q[5]=1.17
 m.reset(q)
 const load=['L','R'].map(id=>({body:'hand'+id,mass:2.14,at:V(0,-.054,0)}))
 const a=m.state.q.slice(),dt=.005
 for(let i=0;i<70;i++)m.advance(dt,{}, {floor:false,self:false,load})
 assert.ok(Math.abs(m.state.q[4]-a[4])<1e-9&&Math.abs(m.state.q[5]-a[5])<1e-9)
 assert.ok(Math.abs(m.record.mass-61.28)<1e-7)
 assert.ok(Math.abs(m.state.v[1]+70*dt*9.81)<.000001)
 assert.ok(m.motor.slice(0,6).every(v=>v===0))
})
test('step impulses and dual hand masses obey momentum balance',()=>{
 const rig=makeSkeleton(humanProfile()),m=createDynamics(rig),q=rig.zeros()
 q[1]=1.4
 const g=V(0,-9.81,0),load=[{body:'handR',at:V(0,-.05),mass:3},{body:'handL',at:V(0,-.05),mass:4.5}]
 m.reset(q)
 const impulse=V(1.29,.82,-.93)
 m.push('lumbar',impulse)
 const dt=.000001
 m.advance(dt,{}, {floor:false,self:false,viscous:false,gravity:g,load})
 const s=m.system.calc(m.state.q,m.state.v,g,load)
 const p=s.velocityCenter.clone().multiplyScalar(s.mass)
 const want=impulse.clone().addScaledVector(g,s.mass*dt)
 assert.ok(p.distanceTo(want)<.00005)
 assert.throws(()=>m.advance(.01,{}, {load:{body:'handL',mass:-3}}),/mass/)
})
test('elastic garment respects pinned vertices, supports strain and can reset',()=>{
 const p=new Float32Array([0,0,0,.02,0,0,.01,.025,0]),indices=new Uint16Array([0,1,2])
 const f=elasticPanel(p,indices,new Float32Array([0,1,1]),{max:1.11,min:.75,travel:.072})
 const target=p.slice();target[3]*=2.5
 const d=f.relax(target,1/60)
 assert.equal(d[0],0);assert.equal(d[1],0);assert.equal(d[2],0)
 assert.ok(d[3]<-.012)
 f.reset()
 assert.ok(f.relax(p,1/60).every(v=>Math.abs(v)<1e-6))
})