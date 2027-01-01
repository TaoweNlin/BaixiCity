import test from 'node:test'
import assert from 'node:assert/strict'
import {createDirectLightingWGSL} from '../src/index.js'
import {readGround} from '../../streaming/src/ground-field.js'
test('the built-in direct pass has no unbound virtual page register',()=>{
  const core=createDirectLightingWGSL()
  assert.doesNotMatch(core,/\bregistry\./)
  assert.match(core,/transferAmbient\(w,N,worldDistance,1\.\)/)
  const terrain=createDirectLightingWGSL({groundFieldWGSL:readGround})
  assert.match(terrain,/var<storage,read> registry:Register/)
  assert.match(terrain,/transferAmbient\(w,N,worldDistance,registry\.blend\.z\)/)
})
