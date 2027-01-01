import test from 'node:test'
import assert from 'node:assert/strict'
import {depthRangeSquared,resolveCoverageMode,splitOpaqueEntries} from '@arcforge2/animation/coverage'

test('coverage selection keeps the depth stream optional',()=>{
 assert.equal(resolveCoverageMode(),3)
 assert.equal(resolveCoverageMode('0'),0)
 assert.equal(resolveCoverageMode(2),2)
 assert.equal(resolveCoverageMode(3,false),2)
 assert.equal(resolveCoverageMode(false,false),0)
 const frame={height:1440,eye:{},proj:{elements:[0,0,0,0,0,2]}}
 assert.equal(depthRangeSquared(frame,360,1.5),36)
 assert.equal(depthRangeSquared(frame,720,1.5),9)
 assert.equal(depthRangeSquared(frame,0),0)
 assert.equal(depthRangeSquared({}),0)
})

test('opaque entry points share all shading work and leave other materials untouched',()=>{
 const coat='@fragment fn coat(p:Vertex)->@location(0) vec4f{return p.albedo;}'
 const trim='@fragment fn trim(v:Vertex)->@location(0) vec4f{return v.albedo;}'
 const source=coat+'\n'+trim,split=splitOpaqueEntries(source,['coat'])
 assert.equal((split.match(/p\.albedo/g)||[]).length,1)
 assert.ok(split.includes(trim))
 assert.ok(split.includes('fn opaque_coat('))
 assert.ok(split.includes('fn coat('))
 assert.equal((split.match(/return surface_coat\(p\);/g)||[]).length,2)
 assert.equal(splitOpaqueEntries(source,[]),source)
 assert.throws(()=>splitOpaqueEntries(source,['absent']))
 assert.throws(()=>splitOpaqueEntries(source,['coat','coat']))
})
