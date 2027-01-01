import test from 'node:test'
import assert from 'node:assert/strict'
import {TrafficRibbon, createTrafficKernel} from '@arcforge2/vehicles/traffic'

function fixture(gate=false){
  const size=72,step=.5,length=step*size
  const series=fn=>Float64Array.from({length:size},(_,i)=>fn(i*2*Math.PI/size))
  const crossing={cell:0,wait:2.012,pass:5,s:3,priority:1,floor:-Infinity,
    major:true,dx:false,hand:'left',passive:false,conflicts:new Map()}
  const gates=gate?[crossing]:[]
  const path={size,step,length,gates,next:()=>gates[0]??null}
  const ribbon=new TrafficRibbon({...path,x:series(t=>5*Math.cos(t)),z:series(t=>5*Math.sin(t)),
    heading:series(t=>Math.atan2(-Math.sin(t),Math.cos(t))),curvature:series(t=>.2+.01*Math.sin(t)),
    safe:series(()=>6),gradeSamples:{rise:series(t=>Math.cos(t)),pitch:series(t=>Math.sin(t)),roll:series(()=>.024)}})
  const s=gate?2:length-.019
  const car={id:7,path,ribbon,s,root:{visible:false},node:-1,laneCursor:new Float64Array(16),
    max:6,speed:6,accel:0,stopped:0,safe:6,radius:.8,halfLength:1.93,hash:0,dist:0,
    state:'free',gate:null,priority:null,signal:null,updateAt:0,brake:false,forced:false}
  ribbon.sample(s,car)
  const q={owners:[],gates,chosen:null,score:Infinity}
  const model={cars:[car],groups:gate?new Map([[0,q]]):new Map(),local:[]}
  const options={signalAt(t,o){o.ns=t<1?'red':'green'},routeMode:()=>gate?'intervals':'stations',shareRibbons:true,capacity:4}
  return {model,options,car,q,crossing,ribbon}
}

test('batch lane poses keep double station values and restore the JS cursor at handoff',()=>{
  const {model,options,car,ribbon}=fixture()
  const old=ribbon.data
  const native=createTrafficKernel(model,options)
  assert.ok(native)
  assert.notEqual(old.buffer,ribbon.data.buffer)
  assert.equal(native.stats.sharedBytes,old.byteLength)
  const viewer={x:0,z:0,status:'rider'}
  let s=car.s
  for(let i=0;i<435;i++){
    const dt=i%3?1/60:1/30
    assert.ok(native.step(dt,i*dt,viewer))
    s+=6*dt
    if(s>=ribbon.length)s-=ribbon.length
    assert.equal(car.s,s)
    const p=ribbon.sample(s,{})
    for(const field of Object.keys(p))assert.equal(car[field],p[field],field)
    assert.equal(model.local.length,1)
    assert.equal(model.local[0],car)
  }
  const heap=ribbon.data.buffer
  assert.equal(native.step(1/60,100,viewer,Array(5).fill(viewer)),false)
  assert.equal(car.s,s)
  assert.equal(native.stats.steps,435)
  native.retire();native.retire()
  assert.notEqual(ribbon.data.buffer,heap)
  assert.deepEqual(ribbon.data,old)
  assert.equal(car.laneCursor[0],old[car.node*8])
  assert.equal(native.step(1/60,101,viewer),false)
})

test('signal, reservation, zero-density and restoration preserve the original body references',()=>{
  const {model,options,car,q,crossing}=fixture(true)
  const viewer={x:61,z:21},native=createTrafficKernel(model,options)
  assert.ok(native.step(1/60,.5,viewer))
  assert.equal(car.state,'waiting')
  assert.equal(car.speed,0)
  assert.equal(car.signal,'left')
  assert.equal(car.gate,crossing)
  assert.equal(q.owners.length,0)
  assert.ok(native.step(1/60,1.5,viewer))
  assert.equal(q.chosen,car)
  assert.equal(q.owners[0],car)
  assert.equal(car.priority,crossing)
  q.owners.length=0;car.priority=null
  model.cars.length=0
  assert.ok(native.sync())
  assert.ok(native.step(1/60,1.75,viewer))
  assert.equal(q.chosen,null)
  assert.equal(model.local.length,0)
  model.cars.push(car)
  assert.ok(native.sync())
  assert.ok(native.step(1/60,2.25,viewer))
  assert.equal(q.owners[0],car)
  native.retire()
})

test('unsupported routes and duplicate owner cycles fail before a native step',()=>{
  const {model,options,car,q,crossing}=fixture(true)
  assert.equal(createTrafficKernel(model,{...options,routeMode:()=>null}),null)
  const native=createTrafficKernel(model,options)
  car.priority=crossing;q.owners.push(car,car)
  assert.equal(native.sync(),false)
  assert.equal(native.step(1/60,0,{x:0,z:0}),false)
  native.retire()
})
