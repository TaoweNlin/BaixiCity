import assert from 'node:assert/strict'
import test from 'node:test'
import {Bone,Group,Matrix4,Quaternion,Skeleton,Vector3} from 'three'
import {compileSkinLinks,inverseSkinMatrix,bindSkinOrder} from '../src/index.js'

function build(){
 const parent=new Group(),bones=Array.from({length:53},()=>new Bone())
 const plan=bones.map((b,i)=>{
    const k=i?(i-1)>>1:-1
    b.matrixAutoUpdate=false
    ;(k<0?parent:bones[k]).add(b)
    return [String(i),k]
 })
 return {plan,sk:new Skeleton(bones),parent}
}
test('compiled hierarchy reproduces every full matrix including non-uniform scales',()=>{
 const {plan,sk}=build()
 const w=sk.bones.map(()=>new Matrix4()),inv=w.map(()=>new Matrix4())
 const solve=compileSkinLinks(sk,w,inv,plan)
 let next=3
 const random=()=>((next=(Math.imul(1664525,next)+1013904223)>>>0)/2147483648-1)
 const v=()=>new Vector3(random(),random(),random())
 for(let t=0;t<40;t++){
    for(const m of w)m.compose(v(),new Quaternion().setFromAxisAngle(v().normalize(),random()*3),v())
    if(t%2)w[2].elements[15]=.78
    if(t%3)w[1].makeScale(0,1,1)
    if(t%5)w[3].elements[11]=.93
    solve()
    for(const [i,b] of sk.bones.entries()){
       const k=plan[i][1],expected=k<0?w[i]:w[k].clone().invert().multiply(w[i])
       assert.ok(b.matrix.equals(expected))
       assert.ok(inv[i].equals(w[i].clone().invert()))
       assert.ok(b.matrixWorldNeedsUpdate)
    }
 }
 assert.ok(inverseSkinMatrix(new Matrix4(),new Matrix4()).equals(new Matrix4()))
 sk.dispose()
})
test('native flat chain detaches on a new socket child or joint reparenting',()=>{
 const {sk}=build(),top=sk.bones[0]
 assert.equal(bindSkinOrder(sk),true)
 assert.deepEqual(top.afDrawJoints,sk.bones)
 const bag=new Group()
 sk.bones[8].add(bag)
 assert.equal(top.afDrawJoints,undefined)
 assert.equal(bindSkinOrder(sk),false)
 bag.removeFromParent()
 assert.equal(bindSkinOrder(sk),true)
 sk.bones[10].removeFromParent()
 assert.equal(top.afDrawJoints,undefined)
 assert.equal(bindSkinOrder(sk),false)
 sk.dispose()
})
