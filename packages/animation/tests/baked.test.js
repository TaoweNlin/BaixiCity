import test from 'node:test'
import assert from 'node:assert/strict'
import {bakeChannels,bindChannels,bakeContactCloud,bindContactCloud,bakeSupportHull,compilePosePalette,bindReach} from '@arcforge2/animation/baked'
import {Matrix4,Quaternion,Vector3,Euler} from 'three'

test('bounded channels reproduce cubic controls with independent storage',()=>{
 const clip=bakeChannels({width:2,steps:12,start:-1,end:2,evaluate:(u,a)=>{
   a[0]=u*(u-1)*(u+1);a[1]=2*u+1
 }})
 const out=new Float64Array(9).fill(7)
 const sampler=bindChannels(clip)
 for(let i=-16;i<=64;i++){
   const t=i/10,u=Math.max(-1,Math.min(t,2))
   assert.equal(sampler.sample(t,out,4),out)
   assert.ok(Math.abs(out[4]-u*(u-1)*(u+1))<1e-13)
   assert.ok(Math.abs(out[5]-2*u-1)<1e-13)
   assert.equal(out[3],7);assert.equal(out[6],7)
 }
 assert.throws(()=>sampler.sample(0,out,8))
 assert.throws(()=>sampler.sample(NaN,out))
})
test('quaternion tracks stay normalized across sign inversions and full-turn seams',()=>{
 const track=bindChannels(bakeChannels({width:5,steps:128,quaternions:[1],loop:true,evaluate:(u,a)=>{
   const s=u>.4?-1:1
   a.set([Math.sin(2*Math.PI*u),0,Math.sin(Math.PI*u)*s,0,Math.cos(Math.PI*u)*s])
 }}))
 const v=new Float64Array(5)
 for(let i=-513;i<524;i++){
   const t=i/219
   track.sample(t,v)
   assert.ok(Math.abs(Math.sin(2*Math.PI*t)-v[0])<3e-8)
   assert.ok(Math.abs(v[2]**2+v[4]**2-1)<1e-13)
   assert.ok(Math.abs(v[2]*Math.cos(t*Math.PI)-v[4]*Math.sin(t*Math.PI))<1e-8)
 }
})
test('invalid channel layouts and discontinuous loops fail at bake time',()=>{
 const options={width:4,evaluate:(t,a)=>a.set([1,0,0,t])}
 assert.throws(()=>bakeChannels({...options,loop:true}))
 assert.throws(()=>bakeChannels({...options,quaternions:[0,1]}))
 assert.throws(()=>bakeChannels({...options,steps:0}))
 assert.throws(()=>bakeChannels({...options,width:6}))
 assert.throws(()=>bakeChannels({width:4,quaternions:[0],evaluate:(t,a)=>a.fill(0)}))
})
test('support reduction retains the first minimizing pad, including ties',()=>{
 const points=[]
 for(const w of [0,.37,1])for(let y=-3;y<=3;y++)for(let z=-3;z<=3;z++)points.push({y,z,w})
 const hull=bakeSupportHull(points)
 assert.ok(hull.length<points.length)
 const all=points.map((_,i)=>i)
 for(let j=0;j<200;j++){
   const sine=Math.sin(j*.061),cos=Math.cos(j*.061)
   const project=i=>{const {y,z,w}=points[i];return y*cos+z*sine+w*(y*sine-z*cos)}
   const minimum=indices=>indices.reduce((k,i)=>project(i)<project(k)?i:k)
   assert.equal(minimum(hull),minimum(all))
 }
})
function expected(rows,matrices,probes,side){
 const out=new Float64Array(probes.length/4).fill(-.014)
 for(const [x,y,z,weights] of rows){
   const dst=[0,0,0]
   for(const key of Object.keys(weights)){
      const m=matrices[key]
      for(let j=0;j<3;j++)dst[j]+=weights[key]*(m[j]*x+m[4+j]*y+m[8+j]*z+m[12+j])
   }
   const [a,b,c]=dst.map(Math.fround)
   for(let i=0;i<out.length;i++){
      const h=4*i,r=probes[h+3],dy=b-probes[h+1],dz=c-probes[h+2]
      const rem=r*r-dy*dy-dz*dz
      if(rem>0)out[i]=Math.max(out[i],a*side-probes[h]+Math.sqrt(rem))
   }
 }
 return out
}
test('SIMD projection keeps deformed boundaries exact with 1-4 influences and odd tails',()=>{
 const weights=[{a:1},{d:.12,a:.88},{b:.06,c:.83,d:.11},{c:.37,b:.13,a:.22,d:.28}]
 const matrices={}
 for(const [i,key] of ['a','b','c','d'].entries()){
   const t=.37*i
   matrices[key]=[Math.cos(t),0,Math.sin(t),0,0,1,0,0,-Math.sin(t),0,Math.cos(t),0,.07*i,.01*i,.046*i,1]
 }
 const rows=Array.from({length:149},(_,n)=>[.24*Math.sin(n*.6),.29*Math.cos(n),.32*Math.sin(n),weights[n%4]])
 const chart=bakeContactCloud(rows),bind=name=>({origin:{x:0,y:0,z:0},matrix:matrices[name]})
 const cloud=bindContactCloud(chart,bind,8)
 const extra=Array.from({length:13},()=>bindContactCloud(chart,bind))
 for(const c of extra.reverse())c.dispose()
 const probes=new Float64Array(32)
 for(let step=0;step<40;step++){
   matrices.b[12]=Math.sin(step)
   const side=step%2===1?1:-1
   cloud.deform(side)
   for(let i=0;i<8;i++)probes.set([.013*i,.16*Math.cos(i+step*.03),.15*Math.sin(i),.041+i*.028],4*i)
   assert.deepEqual(cloud.query(probes,-.014),expected(rows,matrices,probes,side))
   probes[1]+=.008
   assert.deepEqual(cloud.query(probes,-.014),expected(rows,matrices,probes,side))
 }
 cloud.dispose();cloud.dispose()
 assert.throws(()=>cloud.deform())
 assert.throws(()=>cloud.query(probes))
})
test('zero-area tangencies and empty clouds produce no penetration',()=>{
 const bind=()=>({matrix:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],origin:{x:0,y:0,z:0}})
 for(const chart of [bakeContactCloud([]),bakeContactCloud([[1,.125,0,{joint:1}]])]){
    const cloud=bindContactCloud(chart,bind,1)
    cloud.deform(1)
    assert.equal(cloud.query(new Float64Array([.1,0,0,.125]))[0],0)
    cloud.dispose()
 }
})
test('compiled local, absolute and inherited channels agree with complete graded inverse binds',()=>{
 const layout=Array.from({length:67},(_,i)=>({
   parent:i===0?-1:Math.floor((i-1)/2),mode:i%6===0?'absolute':i%5===0?'inherit':'local',
   offset:new Vector3(.001*i,.1,-.004*i),
   inverse:new Matrix4().makeScale(1.003+.0003*i,.99,1.11).setPosition(-.04*i,.03,.13).elements
 }))
 const slab=new Float64Array(8*layout.length)
 const bank=compilePosePalette(layout,slab),expected=new Float32Array(16*layout.length)
 const scale=new Vector3(1,1,1)
 for(let t=0;t<12;t++){
   const joints=[]
   for(let j=0;j<layout.length;j++){
      const {parent,mode,offset,inverse}=layout[j],a=j*.04+t*.17
      const q=new Quaternion().setFromEuler(new Euler(.18*Math.sin(a),a,.14,'YXZ'))
      const p=new Vector3(j*.09,.7,.001*t)
      p.toArray(slab,8*j);q.toArray(slab,8*j+4)
      if(mode!=='absolute'){
         p.copy(offset).applyQuaternion(joints[parent].q).add(joints[parent].p)
         if(mode==='local')q.premultiply(joints[parent].q)
         else q.copy(joints[parent].q)
      }
      joints.push({p,q})
      new Matrix4().compose(p,q,scale).multiply(new Matrix4().fromArray(inverse)).toArray(expected,j*16)
   }
   assert.deepEqual(bank.solve(),expected)
   for(let i=0;i<joints.length;i++){
      assert.deepEqual([...slab.subarray(i*8,i*8+3)],joints[i].p.toArray())
      assert.deepEqual([...slab.subarray(i*8+4,i*8+8)],joints[i].q.toArray())
   }
   if(t===0)compilePosePalette(Array.from({length:1024},()=>layout[0])).dispose()
 }
 bank.dispose();bank.dispose()
 assert.throws(()=>bank.solve())
 assert.throws(()=>compilePosePalette([{...layout[0],mode:'local'}]))
})
test('fitted two-link collision moves the elbow radially without stretching either segment',()=>{
 const row=[.14,.7,0,{joint:1}]
 const cloud=bindContactCloud(bakeContactCloud([row]),()=>({origin:new Vector3(),matrix:new Matrix4().elements}))
 const base=new Vector3(.16,1,0),upper=new Vector3(0,-.3,0),fore=new Vector3(0,-.27,0)
 const layout={side:1,upper,fore,reach:new Vector3(0,-1,0),lengths:[.3,.27],
   radii:[.08,.03,.03,.03,.07,.05,.05],forearm:[.5,.3,.7],extension:[.07,.12],influence:[.66,.48,.6],span:[-.8,.9],slack:-.014}
 const solve=cloud.bindLimb(layout)
 const a=new Quaternion(),b=new Quaternion()
 solve(base,a,b,new Quaternion(),1)
 const elbow=upper.clone().applyQuaternion(a).add(base)
 assert.ok(elbow.x>.214)
 assert.ok(Math.abs(elbow.distanceTo(base)-.3)<1e-13)
 assert.ok(Math.abs(fore.clone().applyQuaternion(b).length()-.27)<1e-13)
 assert.throws(()=>cloud.bindLimb(layout))
 cloud.dispose()
 assert.throws(()=>solve(base,a,b,new Quaternion(),1))
})
test('articulation keeps both segment lengths, wrist roll state and collision lifetime',()=>{
 const layout=Array.from({length:10},(_,i)=>({
    parent:[-1,0,0,1,3,-1,5,5,6,6][i],
    offset:new Vector3(0,i===6?-.279:i>=8?-.258:0,i===4?.12:0),
    inverse:new Matrix4().elements
 }))
 const cloud=bindContactCloud(bakeContactCloud([]),()=>{throw Error('Unexpected joint')})
 const links=cloud.bindLimb({side:1,upper:layout[6].offset,fore:layout[8].offset,
   reach:new Vector3(0,-1,0),lengths:[.279,.258],radii:[.08,.03,.03,.03,.07,.05,.05],
   forearm:[.5,.3,.7],extension:[.07,.12],influence:[.66,.48,.6],span:[-.8,.9],slack:-.014})
 const q=new Quaternion(),chain={joints:[0,1,2,3,4,5,6,7,8,9],contact:links,
   lengthA:.425,lengthB:.432,floor:.061,spinA:q,spinB:q,rayA:q,rayB:q,
   axis:new Vector3(0,-1,0),twistGain:.207,twistLimit:3.47,initialLimit:2.7,unwrapLimit:4.45}
 const bank=compilePosePalette(layout,undefined,[chain])
 const a=bank.transforms,c=bank.constraints,p=i=>new Vector3().fromArray(a,i*8)
 for(let t=0;t<20;t++){
   a.set([.1,.94,0],0)
   a.set([.1,.09,.08*Math.sin(t)],3*8)
   a.set([.19,1.34,.01],5*8)
   for(const j of [5,6,8])q.setFromEuler(new Euler(.03*t,.012*t*j,.01*j)).toArray(a,j*8+4)
   c.set([.12,.01,1])
   const skin=bank.solve(true)
   assert.ok(skin.every(Number.isFinite))
   assert.equal(c[4],1)
   assert.ok(Number.isFinite(c[3]))
   for(const [i,j,d] of [[0,1,.425],[1,3,.432],[5,6,.279],[6,8,.258],[6,7,0],[8,9,0]])
     assert.ok(Math.abs(p(i).distanceTo(p(j))-d)<1e-13)
 }
 cloud.dispose()
 assert.throws(()=>bank.solve(true))
 bank.dispose()
})
test('reach constraints consume the current requested pose and preserve elbow continuity',()=>{
 const joint={shoulder:new Vector3(.2,1.32,0),priorShoulder:new Vector3(),priorElbow:new Vector3(),priorWrist:new Vector3(),
   target:new Vector3(),pole:new Vector3(),elbow:new Vector3(),upper:new Quaternion(),fore:new Quaternion(),
   spinA:new Quaternion(),spinB:new Quaternion(),lengths:[.279,.258],range:[.164,.5368],
   turnRate:7.713,bendRate:5.864,poleRate:8.846,jointRate:42,anchorHeight:.103,liveHeight:.127}
 const {shoulder,priorShoulder,priorElbow,priorWrist,target,pole,elbow,upper,fore}=joint
 const arm=bindReach(joint)
 for(let i=0;i<46;i++){
    target.set(.31+.13*Math.sin(.17*i),.94+.25*Math.cos(.17*i),i>25?-.47:.46)
    pole.set(.463,-.414,-1)
    arm.solve(1/60,3.057)
    assert.ok(Math.abs(shoulder.distanceTo(elbow)-.279)<1e-12)
    assert.ok(Math.abs(elbow.distanceTo(target)-.258)<1e-12)
    assert.ok(Math.abs(upper.length()-1)<1e-12&&Math.abs(fore.length()-1)<1e-12)
    if(i>0)assert.ok(target.distanceTo(priorWrist)<3.057/60+1e-12)
    priorShoulder.copy(shoulder);priorElbow.copy(elbow);priorWrist.copy(target)
 }
 arm.dispose()
 assert.throws(()=>arm.solve(1/60,3.057))
})
