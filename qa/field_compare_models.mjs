// Old and new active wardrobe comparison, no edits to the reference tree.
import {createHash} from 'node:crypto'
import {createPerson} from '../game/actors/index.js'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import '../game/bind-af2.js'
const dest=process.env.FIELD_BASE
if(!dest)throw Error('Set FIELD_BASE to the original 19.3 source root')
const url=pathToFileURL(dest+'/')
await import(new URL('game/bind-af2.js',url))
const base=await import(new URL('game/actors/index.js',url))
const a=createPerson(),b=base.createPerson()
function geometry(model){
 const h=createHash('sha256'),parts=[],used=new Set()
 model.root.traverse(node=>{
   const geom=node.geometry
   if(!geom||used.has(geom))return
   used.add(geom)
   const info={}
   for(const [key,attr] of [['index',geom.index],...Object.keys(geom.attributes).sort().map(k=>[k,geom.attributes[k]])]){
      if(!attr)continue
      const bytes=Buffer.from(attr.array.buffer,attr.array.byteOffset,attr.array.byteLength)
      h.update(bytes)
      info[key]=createHash('sha256').update(bytes).digest('hex')
   }
   parts.push({name:node.name,data:info})
 })
 return {digest:h.digest('hex'),parts}
}
try{
 const joints=b.rig.skeleton.bones.map(b=>b.name)
 assert.deepEqual(a.rig.skeleton.bones.slice(0,joints.length).map(b=>b.name),joints)
 console.log('extension',a.rig.skeleton.bones.slice(joints.length).map(b=>b.name))
 for(const [mode,count,side,forward,turn] of [['idle',12,0,0],['walk',43,0,1.5],['run',28,0,4.15],['sprint',24,0,6.56,.72],['walk',28,2.02,0],['walk',28,-2.02,0],['idle',23,0,0],['wave',12,0,0]]){
   for(let j=0;j<count;j++)for(const c of [a,b]){
      const physics={enabled:true,yaw:c.driver.yaw,vx:side,vy:0,vz:forward,x:0,y:0,z:0,turn,ground:true}
      if(mode==='run'&&j===12)physics.strike={x:.5,z:-.4,speed:4.5}
      c.update(1/60,{mode,side,forward,turn,physics,floorAt:(x,z)=>.04*x-.032*z})
      c.root.updateMatrixWorld(true)
   }
 }
 for(const id of ['relay','tide','lune','relay','festival','echo']){
    for(const c of [a,b]){
       c.setOutfit(id)
       for(let j=0;j<7;j++)c.update(1/60,{mode:'run',side:0,forward:4.15,turn:0,physics:{enabled:true,yaw:c.driver.yaw,vx:0,vy:0,vz:4.15,x:0,y:0,z:0,turn:0,ground:true},floorAt:(x,z)=>.04*x-.032*z})
    }
    const actual=geometry(a),expected=geometry(b)
    assert.equal(actual.parts.length,expected.parts.length)
    const delta=[]
    for(const [i,obj] of actual.parts.entries()){
        const other=expected.parts[i]
        assert.equal(obj.name,other.name)
        for(const [k,value] of Object.entries(obj.data))if(other.data[k]!==value)delta.push(obj.name+':'+k)
    }
    if(id==='relay'){
       assert.equal(expected.digest,'6e04621c63e464cd2f5668bea19b1a234fe257ae5cf927b958839498f4aab377')
       assert.equal(delta.length,10)
       assert(delta.every(v=>/^relay\.Q07\.(paint|led|trim):skin(Weight|Index)$/.test(v)))
    }else assert.deepEqual(delta,[])
    console.log(id,expected.digest,actual.digest,delta.join(' '))
 }
}finally{a.dispose();b.dispose()}