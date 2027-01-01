// Isolated experiments only. Compile against the same source as the audit HTML.
import assert from 'node:assert/strict'
import {canopyProgram,detailedWorld,finishGBuffer} from '../game/renderer/native/mesh.wgsl.js'
import {detailVertex} from '../game/renderer/native/detail-pass.js'
import {cutoutLeaf,barkWGSL} from '../game/actors/research/foliage/index.js'

const leaf=canopyProgram(0,cutoutLeaf)
const bark=detailedWorld[0]+barkWGSL+finishGBuffer[1]
const edit=(src,key,value='')=>{
   assert(src.includes(key),'Shader source changed: '+key.slice(0,58))
   return src.replace(key,value)
}
const cut=(src,begin,end)=>{
   const a=src.indexOf(begin),b=src.indexOf(end,a+begin.length)
   assert(a>=0&&b>a,'Missing source range '+begin)
   return src.slice(0,a)+src.slice(b)
}
function neutral(code){
   code=edit(code,detailVertex)
   code=edit(code,',@builtin(vertex_index) corner:u32')
   code=edit(code,'@location(11) plate:vec3f, @location(12) tangent:vec4f,')
   code=edit(code,',plate,tangent);',');')
   code=cut(code,' if(i.plate.z>.0&&frame.optics.x>.5){',' return s;\n}')
   assert(!code.includes('i.plate.'))
   return code
}
function compact(code){
   code=edit(code,'@location(4) @interpolate(flat) dim:vec3f,')
   code=edit(code,'@location(8) finish:vec4f,')
   code=edit(code,'localNormal,sqrt(ax),v.uv,o.tint.rgb,tint,vec4f(0.),','localNormal,v.uv,o.tint.rgb,tint,')
   code=edit(code,'normalize(i.localNormal),i.dim,i.uv,i.paint,i.vertexColor,i.finish);',
         'normalize(i.localNormal),vec3f(0.),i.uv,i.paint,i.vertexColor,vec4f(0.));')
   code=edit(code,'let badge=i.finish.x;','let badge=0.;')
   code=cut(code,' if(mat.pbr.w>.5&&abs(i.finish.x-31.)<.01){',' return Packed(vec4f(sqrt(')
   return code
}
function early(code){
   // All atlas and relief derivatives still run before the cutout. The
   // subsequent surface samples are gradient-based in both versions.
   const begin=code.indexOf(' if(outOfLOD(i.clip.xy,i.portion)){discard;}')
   const end=code.indexOf(' var n=normalize(s.normal);',begin)
   assert(begin>0&&end>begin)
   const test=code.slice(begin,end).replaceAll('i.clip.xy','frag').replaceAll('i.portion','portion')
   code=code.slice(0,begin)+code.slice(end)
   code=edit(code,'fn architecture(i:SurfaceIn)','fn architecture(i:SurfaceIn,frag:vec2f,portion:u32)')
   code=edit(code,'var s=architecture(chart);','var s=architecture(chart,i.clip.xy,i.portion);')
   return edit(code,' let minor=sqrt(',test+' let minor=sqrt(')
}
function relief(code){
   const begin=code.indexOf(' let a=cross(dyW,normal);')
   const end=code.indexOf(' let thickness=',begin)
   assert(begin>0&&end>begin)
   const block=code.slice(begin,end)
   const start=block.indexOf(' let reliefWeight='),stop=block.indexOf(' let tilt=')
   assert(start>0&&stop>start)
   const weight=block.slice(start,stop)
   code=edit(code,block,weight+' var tilt=vec3f(0.);\n if(reliefWeight>0.){\n'+block.slice(0,start)+block.slice(stop).replace('let tilt=','tilt=')+' }\n')
   return code
}
function trunk(src){
   let code=neutral(src)
   code=edit(code,'if(frame.optics.x>.5){s=bakedForm(chart,s);}')
   code=edit(code,'let id=(u32(mat.features.x+.5)>>11u)&15u;','const id:u32=6u;')
   code=edit(code,'let classId=u32(round(max(0.,s.kind)))&15u;','const classId:u32=0u;')
   // Both the shape bake and primary plate are absent for neutral bark.
   code=code.replaceAll('let tag=(u32(mat.features.x+.5)>>8u)&7u;','const tag:u32=0u;')
   code=code.replaceAll('mat.features.w==','2.==')
   return compact(code)
}
const plainLeaf=neutral(leaf),smallLeaf=compact(plainLeaf)
const programs={plainLeaf,smallLeaf,earlyLeaf:early(smallLeaf),reliefLeaf:relief(smallLeaf),bothLeaf:early(relief(smallLeaf)),plainBark:neutral(bark),smallBark:trunk(bark)}
for(const [key,code] of Object.entries(programs)){
   const src=key.endsWith('Leaf')?leaf:bark
   const samples=s=>s.match(/textureSample(?:Grad|Level)?\([^\n;]+/g)
   assert.deepEqual(samples(src),samples(code))
   assert.equal((code.match(/{/g)||[]).length,(code.match(/}/g)||[]).length)
   assert(code.includes('fn meshVertex')&&code.includes('fn fragment('))
}
console.log(JSON.stringify(programs))
