// CPU-only. Verify fixed-step callback ordering and absolute-time decorative
// poses, including an interrupted sequence immediately before a menu/cut.
import assert from 'node:assert/strict'
import test from 'node:test'
import {Group} from 'three'
import {CellSet,clockPresentation} from '../game/pipeline/sectors.js'
import {pathOf} from '../game/metro/viaduct.js'
import {setPriority,constants} from 'node:os'
setPriority(0,constants.priority.PRIORITY_BELOW_NORMAL)

test('registered simulation callbacks keep their order and current model across LOD and deactivation',()=>{
  const cells=new CellSet(new Group()),log=[],models=[0,1,2,3].map(id=>({root:new Group(),id}))
  const run=(m,dt,t,v,n,d)=>log.push([m.id,dt,t,v.x,n,d])
  const add=(id,object,run)=>cells.add({id,x:0,z:0,object,run,base:1})
  add('a',models[0],run)
  add('static',models[1],null)
  add('b',models[2],run)
  const [a,,b]=cells.cells
  a.distance=13;b.distance=9;a.versions[0]=models[3]
  cells.activate(b,1);cells.activate(a,1)
  const advance=t=>cells.update(1/60,t,{x:t+1},true)
  advance(1)
  cells.activate(a,0);advance(2)
  cells.activate(b,-1);advance(3)
  assert.deepEqual(log,[[0,1/60,1,2,true,13],[2,1/60,1,2,true,9],
    [3,1/60,2,3,true,13],[2,1/60,2,3,true,9],[3,1/60,3,4,true,13]])
  cells.dispose();advance(4)
  assert.equal(log.length,5)
})

test('expressway matrices are bit-identical at every presented pose and interrupted partial frame',()=>{
  const routes=[pathOf(true),pathOf(false)]
  const n=1024,reference=new Float32Array(n*16),result=new Float32Array(n*16)
  function publish(out,t){
    for(let j=0;j<n;j++){
       const dir=j&1?1:-1,path=routes[(j>>1)&1]
       const s=path.length*j/n+t*(j%5?17.56:26.353)*dir
       path.write(out,j*16,s,-dir*(j%5?6.576:2.423),dir)
    }
  }
  let count=0,sim=0,time=0
  const clock=clockPresentation(t=>{count++;publish(result,t)})
  const costs=[0,0]
  for(let frame=0;frame<400;frame++){
    const steps=[1,2,3,1,2,1][frame%6],interrupt=frame%19===0
    for(let s=0;s<steps;s++){
       sim++;time+=1/60
       const a=performance.now()
       publish(reference,time)
       const b=performance.now()
       clock.stage(time,!interrupt&&s===steps-1)
       costs[0]+=b-a;costs[1]+=performance.now()-b
    }
    const t=performance.now()
    clock.flush();clock.flush()
    costs[1]+=performance.now()-t
    assert.equal(count,frame+1)
    assert.deepEqual(result,reference)
  }
  console.log({sourceSubmissions:sim,stagedSubmissions:count,sourceMs:costs[0],stagedMs:costs[1]})
})

test('sparse update list exercises the same active clocks as the full registry',()=>{
  const cells=new CellSet(new Group())
  const holder={dispose(){}}
  let sum=0
  const run=(_m,_dt,t)=>{sum+=t}
  for(let i=0;i<4200;i++){
    cells.add({id:'p'+i,x:i,z:-i,object:holder,run:i%211===0?run:null})
    if(i%4)cells.cells[i].active=holder
  }
  const reference=t=>{
    for(const c of cells.cells)if(c.run&&c.active)c.run(c.active,1/60,t,null,false,c.distance)
  }
  const next=t=>cells.update(1/60,t,null,false)
  for(let i=0;i<120;i++){reference(i);next(i)}
  const sample=fn=>{
    sum=0
    const t=performance.now()
    for(let i=0;i<1800;i++)fn(i)
    return {sum,ms:performance.now()-t}
  }
  const a=sample(reference),b=sample(next)
  assert.equal(a.sum,b.sum)
  console.log({cells:cells.cells.length,ticking:cells.updaters.length,sourceMs:a.ms,indexedMs:b.ms})
  cells.dispose()
})
