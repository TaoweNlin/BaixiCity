import assert from 'node:assert/strict'
import test from 'node:test'
import {setPriority,constants} from 'node:os'
import {createPacketKernel} from '../src/packet-kernel.js'
import {safePlanes,packetMask} from '../src/pass-mask.js'
import {ResidentDraws,sealDrawPage} from '../src/resident.js'
import {binary} from '../src/packet-kernel-binary.js'
try{setPriority(0,constants.priority.PRIORITY_BELOW_NORMAL)}catch{}

function planes(angle,r,d){
  const s=Math.sin(angle),c=Math.cos(angle)
  return new Float64Array([c,-0,s,r-d,-c,0,-s,r+d,0,1,0,r,0,-1,0,r,s,0,-c,r-d,-s,0,c,r+d])
}
function refit(k,pages,f,sums,n=pages.length){
  const d={table:new Uint32Array(0)},io=k.stage(f,n,sums.length)
  let jobs=0
  const expected=new Uint32Array(n*4),totals=new Uint32Array(sums.length)
  for(let i=0;i<n;i++){
    const p=pages[i],mask=f?packetMask(p.bounds,f):31
    const j=i*4
    io[j]=p.packet;io[j+2]=p.slot;io[j+3]=p.band
    expected[j]=jobs+p.jobs;expected[j+1]=p.first-jobs
    expected[j+2]=p.slot;expected[j+3]=p.band
    jobs+=p.jobs
    for(let l=0;l<p.additions.length;l+=2){
      const index=p.additions[l]
      totals[index]+=p.additions[l+1]
      totals[index+1]|=mask
    }
  }
  assert.equal(k.commit(sums,d),true)
  assert.equal(d.count,jobs)
  assert.equal(d.size,n)
  assert.deepEqual(d.table.subarray(0,n*4),expected)
  assert.deepEqual(sums,totals)
  return d
}

test('embedded kernel is import-free and exact at guard boundaries, invalid frusta and high-bit ownership',()=>{
  const module=new WebAssembly.Module(Uint8Array.from(atob(binary),x=>x.charCodeAt(0)))
  assert.deepEqual(WebAssembly.Module.imports(module),[])
  const k=createPacketKernel()
  assert.ok(k)
  const n=234,rows=[],sums=new Uint32Array((n+1)*2)
  const cut=-.005/(1-2e-6)
  for(let i=0;i<n;i++){
    const x=i<7?cut+(i-3)*Number.EPSILON:i*11-1100,y=(i%31)-9,z=37*(i%21)-296
    const p={first:n-i,jobs:i%17+1,slot:i%3?524288+i:1,band:(0xfc000000+i)>>>0,
      bounds:i%11?[x,y,z,x+(i<7?0:8),y+39,z+17]:null,
      additions:new Uint32Array([i*2,4,n*2,0xffffffff-i])}
    p.packet=k.register(p);rows.push(p)
  }
  for(let t=0;t<66;t++){
    const a=planes(0,0,0);for(let i=1;i<6;i++)a[i*4+3]=2000
    const f=[a,planes(t*.021,117,11),new Float32Array(planes(-t*.33,311,62)),planes(t,84,55),planes(-t*.119,3,71)]
    if(t%2)f[1]=null
    if(t%3===0)f[2][5]=Number.NaN
    if(t%5===0)f[3][3]=Infinity
    if(t%7===0)f[4]=f[4].slice(0,12)
    if(t%11===0)f[2]=[...f[0],123]
    refit(k,rows,f.map(safePlanes),sums)
  }
  refit(k,rows,null,sums)
  assert.equal(k.stats.fallbacks,0)
  k.dispose()
})

test('slab growth never detaches public output and released records can be safely reused above 64k pages',()=>{
  const k=createPacketKernel(),sums=new Uint32Array(64)
  const make=i=>{
    const p={first:i*7,jobs:3,slot:i,band:i*11,bounds:null,additions:new Uint32Array([(i%32)*2,4])}
    p.packet=k.register(p)
    return p
  }
  const pages=Array.from({length:80},(_,i)=>make(i))
  const table=refit(k,pages,null,sums).table
  const saved=table.slice()
  const ptr=pages[30].packet
  k.release(pages[30]);pages[30]=make(121)
  assert.equal(pages[30].packet,ptr)
  for(let i=80;i<65539;i++)pages.push(make(i))
  assert.deepEqual(table,saved)
  refit(k,pages,null,sums)
  assert.equal(k.stats.reused,1)
  assert.ok(k.stats.bytes>65536)
  const a=sums.slice()
  k.release(pages[39])
  const row=k.stage(null,1,sums.length)
  row[0]=pages[39].packet
  assert.equal(k.commit(sums,{table:new Uint32Array(4)}),false)
  assert.deepEqual(a,sums)
  k.dispose();k.dispose()
  assert.equal(k.stats.bytes,0)
})

function fixture(accelerate){
  const samples=[]
  const storage={buffer:{size:32},write(a,n,offset){samples.push([offset,a.slice(0,n)]);this.buffer.size=Math.max(this.buffer.size,offset+n*4)},dispose(){}}
  const uploads={write(a,n){samples.push([-1,a.slice(0,n)])},dispose(){}}
  const c=new ResidentDraws(storage,uploads,4,false,160,accelerate)
  assert.equal(!!c.kernel,accelerate)
  const ring=Array.from({length:515},(_,index)=>({index,geo:{entry:index%4===1?{state:index%3}:null},
    mat:{live:true},shadows:true,tide:false}))
  let live=0,touched=0
  const s={ring,serial:0,assets:{lease(){live++},unlease(){live--},
    focus:{placed(){touched++}},touch(){touched++}},modelData:new Float32Array(1024*20)}
  const actors=Array.from({length:137},(_,i)=>{
    const band={word:0,flags:128},f={weight:0,cap:1},userData={afStationary:true,afTransit:f}
    const owner={afPlacementEpoch:1,userData,children:[]}
    const members=[]
    for(let j=0;j<5;j++){
      const x=50*i-2100,z=39*j+17
      const r={first:144*i+2*j,last:0,drawBounds:i%41?[x,-16,z,x+13,37,z+21]:null}
      const o={isInstancedMesh:true,count:j===0?516:2,visible:true,layers:{mask:1},receiveShadow:!!(j%2),
        userData:{afBand:band,afTransit:f},geometry:{},material:{visible:true},parent:owner}
      owner.children.push(o)
      members.push({b:ring[(i*7+j*49)%ring.length],material:o.material,o,r,u:o.userData,n:o.count,
        plain:1,tide:j?8:0,bound:j%2?{}:null})
    }
    sealDrawPage(owner)
    return {owner,members,band,f}
  })
  const unit=new Float32Array(17)
  unit[0]=unit[5]=unit[10]=unit[15]=unit[16]=1
  function next(t){
    const active=t!==28&&t!==78
    const mirror=t%18>=6
    samples.length=0
    c.begin(active,s.serial,t%19<5)
    s.filterPackets=t%12!==3
    s.assets.needCandidates=t%3!==0
    if(active)for(let i=0;i<actors.length;i++){
      const {owner,members,band,f}=actors[i]
      if(i%11===2&&t>=12&&t<71||i%9===1&&t%5===2)continue
      if(i%19===1&&t%11===4){owner.afPlacementEpoch++;sealDrawPage(owner)}
      band.word=0x99000001+t*i
      f.cap=(i+t)%17===0?.75:1
      f.weight=(i+t)%13?0:.514
      c.select(s,owner,owner.children,1,mirror,()=>({members,epoch:owner.afPlacementEpoch,jobs:7,instances:524}))
    }
    if(t===63&&c.active.length)c.drop(c.active[7])
    s.serial++
    const frame={history:t%7!==0,planes:[planes(.117*t,348,40),planes(1,111,0),
      t%4?planes(.08,270,27):new Float32Array(24),planes(.172,612,74)],
      tide:{enabled:mirror,planes:planes(-t*.09,41,73)}}
    const rows=c.emit(s,t%2?2048:0,51,4,unit,frame)
    return {rows,models:s.modelData.slice(0,rows*20),sums:c.sums.slice(),slots:c.active.map(p=>[p.slot,p.last]),
      samples,live,touched,pages:c.pages.size,built:c.built,retired:c.retired,items:c.items,jobs:c.directory.count}
  }
  return {c,next,leases:()=>live}
}

test('complete JS and Wasm paths match through history cuts, mirror changes, re-seals, pressure, release and restart',()=>{
  const a=fixture(false),b=fixture(true)
  for(let t=0;t<108;t++){
    if(t===74)b.c.usePacketKernel=false
    if(t===77)b.c.usePacketKernel=true
    assert.deepEqual(a.next(t),b.next(t),'emit tick '+t)
  }
  assert.ok(b.c.kernel.stats.frames>60)
  assert.equal(b.c.kernel.stats.fallbacks,1)
  a.c.dispose();b.c.dispose()
  assert.equal(a.leases(),0)
  assert.equal(b.leases(),0)
  const fresh=fixture(true)
  assert.equal(fresh.c.kernel.stats.frames,0)
  fresh.next(1);fresh.next(2)
  fresh.c.dispose()
  assert.equal(fresh.leases(),0)
})

test('a trapped kernel publishes no partial counts and leaves the original JS path active',()=>{
  const js=fixture(false),candidate=fixture(true)
  assert.deepEqual(candidate.next(0),js.next(0))
  candidate.c.kernel.wasm={memory:candidate.c.kernel.wasm.memory,packets(){throw new WebAssembly.RuntimeError('test trap')}}
  assert.deepEqual(candidate.next(1),js.next(1))
  assert.equal(candidate.c.kernel.stats.fallbacks,1)
  assert.deepEqual(candidate.next(2),js.next(2))
  candidate.c.dispose();js.c.dispose()
})
