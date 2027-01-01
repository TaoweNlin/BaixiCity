// CPU-only contract and reference checks for the actual city material routes.
// This exercises shader assembly and the numerical bounds, not GPU compilation.
import assert from 'node:assert/strict'
import { recipeId, recipes, surfaceWGSL } from '../packages/materials/src/procedural/index.js'
import * as shared from '../packages/materials/src/detail-pass.js'
import * as city from '../game/renderer/native/detail-pass.js'
import { detailedGBuffer, detailedWorld } from '../game/renderer/native/mesh.wgsl.js'
import { selectMineral } from '../game/renderer/native/pavement.js'
import { selectMetro } from '../game/renderer/native/metropolis.js'
import { formTag } from '../game/renderer/native/form-baker.js'

const simple = surfaceWGSL(0,12,'fibreSampler')
const world = surfaceWGSL(2,5,'rep',true)
assert.ok(!simple.includes('afPbrTrace') && !simple.includes('frame.'))
assert.throws(() => surfaceWGSL(2,5,'badSampler;',true))
assert.equal((world.match(/@binding\(/g) || []).length,2)
for (const pass of [shared,city]) {
  assert.ok(pass.detailBindings.includes(world))
  assert.match(pass.detailFinish,/frame\.surfaceFX\.xy/)
  assert.match(pass.detailFinish,/afPbrWorld\(recipe,p,dx,dy,n,eyeDir,keyDir/)
  assert.match(pass.detailFinish,/hard&&!local&&!engineered/)
  assert.match(pass.detailFinish,/tangentNormal\(m,p,f\.normal\)/)
}
for (const meta of [0,1,4]) assert.ok(detailedWorld[meta].includes(world))
assert.ok(detailedGBuffer.includes(city.detailFinish))
assert.match(world,/textureSampleLevel\(afTone,rep,fract\(uv\),layer,lod\)\.a/)
assert.match(world,/afPbrLayers\(f,recipe,p\+hit\.metres\/mapping\.travel,dx,dy/)
assert.ok(!world.includes('frag_depth'))

const cells = []
for (const [name,kind] of [
  ['asphalt','asphalt'],['bricks','tile'],['granite','tile'],
  ['sandstone','tile'],['concrete','concrete'],
]) {
  const m = {name,userData:{}}
  const desc = selectMineral(m)
  for (const pass of [city,shared]) assert.equal(pass.surfaceRecipe(desc,m),recipeId(kind))
  if(kind!=='tile') continue
  const mode=desc.params[3]
  const anchor=mode===3 ? 'var size=vec2f(' : 'if(id=='+mode+'){size=vec2f('
  const match=desc.wgsl.split(anchor)[1]?.match(/^([.\d]+),([.\d]+)\)/)
  assert.ok(match, name+' pavement dimensions')
  assert.ok(world.includes('cell=vec2f('+match[1]+','+match[2]+')'))
  cells.push({mode,width:+match[1],height:+match[2]})
}
assert.equal(city.surfaceRecipe({id:'architecture.office'},{}),recipeId('cladding'))
assert.equal(city.surfaceRecipe({id:'architecture.office',transparent:true},{}),0)

// The city draw batches lamps, water, roads, stone and towers together.
const metro={userData:{metro:true}}
const batch=selectMetro(metro)
assert.equal(formTag({},metro,batch),5)
assert.equal(city.surfaceRecipe(batch,metro),recipeId('cladding'))
assert.match(city.detailFinish,/tag==5u\)\{recipe=bxDistrictRecipe\(m.uv.y/)
assert.ok(!shared.detailFinish.includes('bxDistrictRecipe'))
const bands=[...city.detailFinish.matchAll(/if\(v> (-[\d.]+)\)\{return (\d+)u;\}/g)]
  .map(m=>[Number(m[1]),Number(m[2])])
assert.deepEqual(bands,[[-.83,0],[-2.5,0],[-3.5,3],[-4.5,0],[-5.5,1],[-7,3]])
for(const [bound] of bands.slice(1))assert.ok(batch.wgsl.includes('uv.y> '+bound))
assert.ok(batch.wgsl.includes('return avenue('))

const sat = x => Math.min(1,Math.max(0,x))
function smooth(a,b,x) {
  const t=sat((x-a)/(b-a))
  return t*t*(3-2*t)
}
const tile = recipes[recipeId('tile')-1]
const unit = tile.x*.25
const top = 128/255+.114
// Worst-case height from generate.js after rounding to rgba8unorm.
const caps=[top+.5*(.051+.053+.022),128/255+.5*(.092+.097+.076+.038),
  128/255+.5*(.091+.038)+.083]
assert.ok(caps.every(x=>x+.5/255 < .685))
function mapped(x,w,granite) {
  const r=Math.abs(x/w)
  const fall=(1-2*r)/(1+22*r)
  const density=unit/w, stretch=(granite?4.25:3.35)-density
  const scale=density+stretch*fall*(1-2*r)
  const derivative=density+stretch*fall*(fall-4*r)
  return {position:x*scale,scale,derivative}
}
const height = x => top-.481*(1-smooth(.003,.043,Math.abs(x)/unit))
function intersect(x,ray,steps) {
  const error = t => 1-t-height(x+(1-top-t)*ray)
  const first=steps===9 ? 3 : 1
  let lo=(first-1)/steps,hi=1,a=1,b=-1,previous=1
  for(let j=first;j<=steps;j++) {
    const t=j/steps,err=error(t)
    if(err<=0){hi=t;b=err;break}
    if(a<.022 && a<previous && err>a){
      const probe=lo+.5*(previous-err)/Math.max(1e-6,previous+err-2*a)/steps
      const gap=error(probe)
      if(gap<=0){
        if(probe<lo){lo-=1/steps;a=previous}
        hi=probe;b=gap;break
      }
    }
    previous=a;lo=t;a=err
  }
  const mid=(lo+hi)/2,err=error(mid)
  if(err>0){lo=mid;a=err}else{hi=mid;b=err}
  const t=lo+(hi-lo)*sat(a/Math.max(1e-6,a-b))
  return x+(1-top-t)*ray
}

const errors=[]
let peakMm=0,profiles=0
for(const {mode,width,height:h} of cells) {
  for(const w of [width,h]){
    // Folding the chart would turn a single joint into parallel ridges.
    const at = x => mapped(x,w,mode===3)
    for(let j=-499;j<=499;j++){
      const x=j*.001*w, eps=1e-7
      const measured=(at(x+eps).position-at(x-eps).position)/(2*eps)
      assert.ok(at(x).derivative>0 && Math.abs(measured-at(x).derivative)<.0002)
    }
    for(const cosine of [.075,.1,.18,.21,.24,.29,.38,.5,.68,.86,1]) {
      profiles++
      const slope=tile.h*1.32*Math.sqrt(1-cosine*cosine)*smooth(.075,.245,cosine)/Math.max(.17,cosine)
      let wasDark=false,grooves=0,low=1,peak=0
      for(let j=-160;j<=160;j++){
        const x=j*.0001,{scale,position}=at(x)
        const raw=slope*scale, ray=raw/Math.sqrt(1+1350*raw*raw)
        const hit=intersect(position,ray,9)
        const reference=intersect(position,ray,256)
        errors.push(Math.abs(hit-reference)/scale*1000)
        assert.ok(Math.abs(hit+intersect(-position,-ray,9))<1e-10)
        const level=height(hit),dark=level<.44
        if(dark&&!wasDark)grooves++
        wasDark=dark
        if(level<low){low=level;peak=x}
        if(!slope)assert.equal(hit,position)
      }
      assert.equal(grooves,1)
      assert.ok(Math.abs(peak)<(mode===3?.0045:.0065))
      peakMm=Math.max(peakMm,Math.abs(peak)*1000)
    }
  }
}
errors.sort((a,b)=>a-b)
const p99=errors[Math.floor(errors.length*.99)]
assert.ok(p99<.05 && errors.at(-1)<.15)
console.log({profiles,samples:errors.length,peakMm,p99ErrorMm:p99,maxErrorMm:errors.at(-1)})
