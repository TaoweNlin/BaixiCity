import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {makeArena} from '../game/raid/core/arena.js'
import {makePositions} from '../game/raid/ai/positions.js'
import {wallPoint,station,separation} from '@arcforge2/gameplay'
const bounds={west:696,east:818,north:86,south:118,y:.32}
const mark=(p,h)=>new Vector3(p.x,h+.32,p.z)
for(const high of [true,false])for(const yaw of [0,.383,1.795,-2.353]){
 test((high?'standing':'kneeling')+' post hides from the target and opens a real lane at '+yaw,()=>{
  const cover={x:717,z:102,y:.32,w:.97,d:3.3,yaw,h:high?2.32:1.063,
    kind:high?'high':'low',zone:0,id:'pier',cover:true,active:true}
  const arena=makeArena({},[cover],bounds)
  const rest=arena.coverGraph.owners.get(cover)[0]
  const target=mark(wallPoint(rest,.07,-11.53),1.39)
  const enemy={...wallPoint(rest,.12,3),zone:0,alive:true,observed:target,c:{spacing:11.5},lane:-1}
  const orders=[]
  const plan=makePositions({arena,people:[enemy],rand:()=>.5,feet:{
    order(m,point,job){orders.push(job);m.dest=point;return true},stop(m){m.dest=null}
  }})
  assert.ok(plan.seek(enemy,0))
  const p=enemy.post
  assert.equal(p.face,rest)
  assert.ok(separation(p.face,p.rest)>.5&&separation(p.face,target)<-1)
  assert.ok(Math.abs(station(p.face,p.rest))<p.face.span)
  const hiding=arena.segment(mark(p.rest,high?1.46:.81),target,.01)
  const aiming=arena.segment(mark(p.peek,1.37),target,.01)
  assert.equal(hiding?.body.ref,cover);assert.equal(aiming,null)
  Object.assign(enemy,p.rest)
  assert.ok(plan.shift(enemy,2,true))
  if(high)assert.equal(orders.at(-1),'reveal')
  arena.sync(true)
  assert.ok(plan.valid(enemy))
  cover.active=false;arena.sync()
  assert.equal(plan.valid(enemy),false)
  assert.equal(plan.seek(enemy,3),false)
 })
}