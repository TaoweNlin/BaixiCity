import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vector3 as V} from 'three'
import {createDynamics,makeSkeleton,humanProfile,createTaskSolver,admissible,envelopes} from '../src/human/index.js'
const h=1/120
function make(d={}){
 const p=humanProfile(d),k=makeSkeleton(p),s=createDynamics(k),q=k.zeros()
 q[1]=p.neutral-.0029
 for(const side of ['R','L']){
   q[k.joint('thigh'+side,'flex')]=.081
   q[k.joint('shin'+side,'flex')]=.162
   q[k.joint('foot'+side,'pitch')]=-.081
   q[k.joint('arm'+side,'out')]=.281
   q[k.joint('fore'+side,'flex')]=.214
 }
 s.reset(q)
 return {p,k,s,q}
}
function close(a,b,t=1e-7){assert.ok(Math.abs(a-b)<t,JSON.stringify({a,b,t}))}
test('all joint axes match finite differences, including compound swing and clavicles',()=>{
 const {q,k}=make()
 for(let i=3;i<q.length;i++)q[i]+=.29*Math.sin(i*37.3)
 k.fk(q)
 for(let i=0;i<q.length;i++){
   const rows=k.parts.filter(b=>b.chain.includes(i)).map(b=>[b,b.com.clone(),k.derivative(i,b.com)])
   const eps=1e-6;q[i]+=eps;k.fk(q)
   for(const [b,old,analytic] of rows){
       const numeric=old.sub(b.com).multiplyScalar(-1/eps)
       assert.ok(numeric.distanceTo(analytic)<.000003,k.dofs[i].name+' -> '+b.id)
   }
   q[i]-=eps;k.fk(q)
 }
})
test('free fall has no hidden world motor or energy from angular joints',()=>{
 const {q,k,s}=make()
 const start=s.state.q[1]
 for(let i=0;i<60;i++)s.advance(h,{q},{floor:false,viscous:false})
 close(s.state.v[1],-.5*9.81)
 close(s.state.q[1],start-9.81*h*h*60*61/2)
 for(let j=2;j<q.length;j++)close(s.state.q[j],q[j])
})
test('point impulse transfers momentum across rigid links and a hand-carried payload',()=>{
 for(const mass of [0,4.7]){
   const {k,s,p}=make()
   const opts={floor:false,gravity:new V(),self:false,viscous:false,load:mass?{body:'handR',mass,at:new V(0,-.05,.02)}:null}
   const impulse=new V(.57,.12,.18)
   s.push('chest',impulse)
   s.advance(.00001,{},opts)
   s.system.calc(s.state.q,s.state.v,opts.gravity,opts.load)
   const carried=s.system.velocityCenter.clone().multiplyScalar(p.mass+mass)
   assert.ok(carried.distanceTo(impulse)<.00001,'lost impulse '+carried.toArray())
   assert.ok(Math.abs(s.state.v[k.joint('lumbar','side')])>1e-6)
 }
})
test('shoe reactions support weight, Coulomb friction is bounded, shove recovers',()=>{
 const {s,k,p,q}=make()
 const initial=k.com.clone()
 let peak=0
 for(let i=0;i<280;i++){
   if(i===58)s.push('chest',new V(10,0,6))
   s.advance(h,{q},{friction:.63})
   for(const c of s.contacts){
     assert.ok(c.lambda>=0)
     if(c.tx)assert.ok(Math.hypot(c.tx.lambda,c.ty.lambda)<.63*c.lambda+1e-6)
   }
   peak=Math.max(peak,k.com.distanceTo(initial))
 }
 assert.ok(peak>.003&&peak<.07)
 assert.ok(k.com.distanceTo(initial)<.003)
 close(s.record.normal,p.mass*9.81,p.mass*.22)
})
test('out-of-range two-hand tasks do not stretch either arm or unlock a knee hinge',()=>{
 const {s,k,p,q}=make(),ik=createTaskSolver(k)
 const before=q.slice()
 ik.fit(q,before,[{body:'handR',position:new V(-2,2.1,2),weight:55},{body:'handL',position:new V(2,2.3,-2),weight:40}],{passes:16})
 const lo=k.zeros(),hi=k.zeros()
 admissible(k,q);envelopes(k,q,lo,hi)
 for(let i=0;i<q.length;i++)assert.ok(q[i]>=lo[i]-.0001&&q[i]<=hi[i]+.0001)
 for(const t of ['L','R']){
   const b=k.byName
   close(b['hand'+t].pos.distanceTo(b['fore'+t].pos),p.lower)
   close(b['fore'+t].pos.distanceTo(b['arm'+t].pos),p.upper)
   assert.equal(b['shin'+t].axes.length,1)
 }
})
