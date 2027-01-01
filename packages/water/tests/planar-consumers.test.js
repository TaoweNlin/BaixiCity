import test from 'node:test'
import assert from 'node:assert/strict'
import {ResourceTracker} from '@arcforge2/gpu'
import {PlanarConsumers,planarMaskWGSL,planarConsumersWGSL} from '../src/index.js'

// Command encoder double. Exercise the dispatch grid and the exact active
// binding range, including the final odd row, without a GPU readback in play.
function makeGPU(){
  const calls=[]
  const device={
    limits:{maxStorageBufferBindingSize:16*1024*1024},
    createShaderModule:d=>d,
    createComputePipeline:d=>({...d,getBindGroupLayout:()=>({})}),
    createBindGroup:({entries})=>entries.map(e=>e.resource),
    createBuffer:d=>({...d,words:new Uint32Array(d.size/4),destroy(){this.dead=true},getMappedRange(){},unmap(){}})
  }
  let pipeline,slots
  const encoder={
    clearBuffer(buffer,offset,n){calls.push('clear');assert.equal(offset,0);assert.equal(n,4);buffer.words[0]=0},
    beginComputePass(){
      return {
        setPipeline(p){pipeline=p},
        setBindGroup(i,b){assert.equal(i,0);slots=b},
        dispatchWorkgroups(x,y){
          const code=pipeline.compute.module.code
          if(code.includes('tileHit')){
            calls.push('scan')
            const [source,{buffer:flag}]=slots
            for(let j=0;j<y*16;j+=2)for(let i=0;i<x*32;i+=2){
               if(i>=source.w||j>=source.h)continue
               for(let v=j;v<j+2;v++)for(let u=i;u<i+2;u++){
                  const kind=Math.round(source.data[Math.min(source.h-1,v)*source.w+Math.min(source.w-1,u)])&15
                  if(kind===4||kind===8)flag.words[0]=1
               }
            }
          }else{
            calls.push('mask')
            const [{buffer:flag},{buffer,size}]=slots
            const [,stride,word]=/gid.x\*(\d+)u\+(\d+)u/.exec(code)
            if(!flag.words[0])for(let i=0;i<x*128;i++){
              const k=i*Number(stride)+Number(word)
              if(k<size/4)buffer.words[k]=0
            }
          }
        },
        end(){calls.push('end')}
      }
    }
  }
  const batch=(batches,wordsPerBatch=25,instanceWord=21)=>({
    buffer:device.createBuffer({size:(batches+256)*wordsPerBatch*4,usage:0x180}),
    batches,wordsPerBatch,instanceWord,refreshDebug(){calls.push('debug')}
  })
  return {device,encoder,calls,batch}
}
function inputs(w,h){
  return {w,h,emission:{w,h,data:new Float32Array(w*h)},emissionTex:{format:'rgba16float',width:w,height:h,sampleCount:1}}
}
test('same-frame dry / single wet texel / dry on odd and exact extents',()=>{
  const {device,encoder,batch,calls}=makeGPU()
  const resources=new ResourceTracker()
  const test=new PlanarConsumers({device,resources}),commands=batch(129)
  assert.equal(resources.stats().totalCount,1)
  for(const [w,h] of [[1,1],[31,15],[32,16],[33,17],[65,49]]){
    const t=inputs(w,h)
    for(const kind of [0,4,36,19,8,72,0])for(const at of [0,w-1,w*(h-1),w*h-1,Math.floor(w*h/2)]){
       const words=commands.buffer.words
       for(let j=0;j<words.length;j++)words[j]=j+1
       t.emission.data.fill(1)
       t.emission.data[at]=kind
       assert.equal(test.encode(encoder,t,commands),true)
       const keep=[4,36,8,72].includes(kind)
       for(let j=0;j<words.length;j++){
          const masked=!keep&&j<129*25&&j%25===21
          assert.equal(words[j],masked?0:j+1)
       }
    }
  }
  assert.deepEqual(calls.slice(-5),['clear','scan','mask','end','debug'])
  assert.equal(test.encoded,175)
  test.dispose();test.dispose()
  assert.equal(resources.stats().totalCount,0)
  assert.equal(test.encode(encoder,inputs(1,1),commands),false)
})
test('bypass unsupported G-buffers, direct drawing and unfamiliar layouts',()=>{
  const {device,encoder,batch,calls}=makeGPU()
  const test=new PlanarConsumers(device),t=inputs(319,239),cmd=batch(19)
  for(const wrong of [null,batch(0),batch(20,21,16),{...cmd,batches:800},{...cmd,buffer:{size:4096,usage:0x80}}]){
    assert.equal(test.encode(encoder,t,wrong),false)
  }
  for(const changed of [{compact:true},{w:321},{emissionTex:{...t.emissionTex,sampleCount:4}},
      {emissionTex:{...t.emissionTex,format:'rgba8unorm'}}]){
    assert.equal(test.encode(encoder,{...t,...changed},cmd),false)
  }
  assert.equal(calls.length,0)
  test.dispose()
})
test('custom indirect layout and recycled command allocations',()=>{
  const {device,encoder,batch}=makeGPU()
  const test=new PlanarConsumers(device,{wordsPerBatch:10,instanceWord:6})
  const t=inputs(13,9)
  const command=batch(67,10,6)
  for(const count of [67,3,55]){
    command.batches=count
    command.buffer.words.fill(17)
    assert.ok(test.encode(encoder,t,command))
    for(let j=0;j<67*10;j++)assert.equal(command.buffer.words[j],j<count*10&&j%10===6?0:17)
  }
  assert.throws(()=>planarMaskWGSL(25,25),/Invalid/)
  assert.throws(()=>planarMaskWGSL(25,1.5),/Invalid/)
  assert.match(planarConsumersWGSL,/vec4i\(round\(raw\)\)&vec4i\(15\)/)
  assert.equal(planarConsumersWGSL.match(/textureLoad/g).length,4)
  assert.ok(!planarConsumersWGSL.includes('textureSample'))
  test.dispose()
})
