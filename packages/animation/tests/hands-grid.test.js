import assert from 'node:assert/strict'
import test from 'node:test'
import {Quaternion,Vector3} from 'three'
import {createHandRig} from '../src/core/hands.js'

const v=(x,y,z)=>new Vector3(x,y,z)
function profile(){
  return {
    contactRadius:17,socket:[0,-55,37],
    digits:['Index','Middle','Ring','Little'].map((name,i)=>({
      name,base:[16-i*9,-12,0],knuckle:[30-i*19,-72+i,2],
      lengths:[37-i,24-i,16],radii:[9,8,7,6],spread:7-i*5,
      open:[11,21,14],grip:[82-i*2,53+i,38+i]
    })),
    thumb:{name:'Thumb',base:[23,-17,6],lengths:[35,29,22],radii:[14,13,11,9]}
  }
}
function pose(amount){
  const p={dir:v(0,0,1),frames:{},contacts:[]}
  for(let i=0;i<2;i++){
    const side=i?1:-1
    const fore=new Quaternion().setFromAxisAngle(v(1,0,0),amount*.8)
    const wrist=v(side*.28,1,.376)
    p.frames[i?'foreL':'foreR']=fore
    p[i?'o':'a']={elbow:v(side*.35,1.19,.103),hand:wrist}
    p.contacts.push({
      wrist,fore,radial:fore.clone(),palm:new Quaternion().setFromAxisAngle(v(0,1,0),side*amount),
      axis:v(.73*side,amount,.43).normalize(),close:amount,socket:v(0,-.054,.016),
      fingerPose:{curl:[.93,.54,.87,.86,1.08],spread:.044,thumb:-.025}
    })
  }
  return p
}
function emit(rig,pose,freeze=false){
  const rows=[]
  rig.animate(pose,{act:'idle',freeHands:true,freeze},.61,1/60,false,(key,pt,q,s)=>{
    rows.push([key,...pt.toArray(),...q.toArray(),...s?.toArray()??[]])
  })
  return rows
}
test('held frame replay and reset are idempotent for both grasping hands',()=>{
  const Hands=createHandRig(profile()),rig=new Hands(),poseA=pose(.73)
  const first=emit(rig,poseA)
  assert.equal(first.length,42)
  for(let i=0;i<4;i++)assert.deepEqual(emit(rig,poseA,true),first)
  assert.notDeepEqual(emit(rig,pose(.2)),first)
  rig.reset()
  assert.deepEqual(emit(rig,poseA),first)
})
test('interleaved actors share only fixed directions, never live contact or search history',()=>{
  const form=profile(),Hands=createHandRig(form),a=new Hands(),b=new Hands()
  const reference=new Hands()
  for(let i=0;i<56;i++){
    const frame=pose(.55+.44*Math.cos(i*.318))
    form.contactRadius=12.7+i%13
    const expected=emit(reference,frame)
    const r=form.contactRadius
    form.contactRadius=30
    emit(b,pose((i%7)/7))
    form.contactRadius=r
    assert.deepEqual(emit(a,frame),expected)
  }
})
