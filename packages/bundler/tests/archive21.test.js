import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {gzipSync} from 'node:zlib'
import ship from '../src/pack/ship.cjs'
import {packFile, findPython, MAX_PAYLOAD_BYTES, expandLZ} from '../src/index.js'
const hold = 'document.currentScript.__assets;'
async function decode(boot) {
  const errors = []
  let objects
  const context = vm.createContext({
    TextDecoder, Uint8Array,Uint16Array,Blob,DecompressionStream,Response,
    console:{error:e=>errors.push(String(e))},addEventListener(){},removeEventListener(){},
    requestAnimationFrame(fn){fn()},
    document:{ currentScript:{remove(){}},getElementById:()=>null,createElement:()=>({remove(){}}),
      body:{append(node){assert.equal(node.textContent,hold);objects=node.__assets}} }
  })
  await vm.runInContext(boot,context)
  return {objects,errors}
}
for (const gzip of [true,false]) {
  test('ArcForge 2.1 large deterministic binary pages: '+(gzip?'gzip':'LZMA1'),async t=>{
    if(!gzip&&!findPython())return t.skip('needs Python LZMA1')
    const big=Buffer.alloc(MAX_PAYLOAD_BYTES+7325)
    for(let j=0;j<big.length;j+=11)big[j]=j*3
    const small=Buffer.from([42,2,199,34])
    const rows=[['A',big],['B',small]]
    const pack=assets=>packFile({assets,title:'ArcForge',source:hold,gzip,lzma:!gzip})
    const {output,stats}=pack(rows)
    assert.equal(stats.dataBytes,big.length)
    assert.equal(stats.dataPages,5)
    assert.equal(stats.raw,stats.coreBytes+stats.stored+stats.dataBytes)
    assert.equal(stats.packed,stats.corePacked+stats.stored+stats.dataPacked)
    assert.equal(pack([...rows].reverse()).output===output,true)
    const boot=[...output.matchAll(/<script>([\s\S]*?)<\/script>/g)].at(-1)[1]
    const {errors,objects}=await decode(boot)
    assert.deepEqual(errors,[])
    assert.ok(Buffer.from(objects.A).equals(big))
    assert.ok(Buffer.from(objects.B).equals(small))
    const payload=/"[^"<\\]{1024,}"/.exec(boot)
    assert.ok(payload)
    const bytes=ship.bytes92(payload[0].slice(1,-1),ship.chars,stats.packed)
    const header=offset=>assert.deepEqual(Array.from(bytes.subarray(offset,offset+3)).concat(bytes[offset+9]),[31,139,8,255])
    if(gzip)header(0)
    let offset=stats.corePacked+stats.stored
    for(let from=0;from<big.length;from+=8388608){
      header(offset)
      offset+=gzipSync(big.subarray(from,from+8388608),{level:6}).length
    }
    assert.equal(offset,stats.packed)
    const k=payload.index+payload[0].length-79
    const corrupt=await decode(boot.slice(0,k)+(boot[k]==='Q'?'A':'Q')+boot.slice(k+1))
    assert.ok(corrupt.errors.length>0)
    assert.equal(corrupt.objects,undefined)
    assert.throws(()=>expandLZ(new Uint8Array(64),big.length,3),/header/)
  })
}

test('embedded renderer kernels work without opening arbitrary script evaluation',()=>{
  const script=(s)=>packFile({title:'Loader',source:s,gzip:true}).stats.csp
  assert.doesNotMatch(script('console.log("AGFzbQEAAAA=")'),/wasm-unsafe-eval/)
  assert.doesNotMatch(script('WebAssembly.compile(new Uint8Array())'),/wasm-unsafe-eval/)
  const header=script('WebAssembly.compile(Uint8Array.from(atob("AGFzbQEAAAA="),c=>c.charCodeAt(0)))')
  assert.match(header,/wasm-unsafe-eval/)
  assert.doesNotMatch(header,/'unsafe-eval'/)
})
