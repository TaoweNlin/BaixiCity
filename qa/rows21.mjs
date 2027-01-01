// Run from the project root. The optional baseline is a read-only sibling.
// node qa/actor-submit21.mjs --baseline=../19.5
// Exercise native CPU collection, upload bytes and replayed command order.
// No browser, GPU, shader interpretation or timing claims.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import * as T from 'three'
import {createCharacterPass} from '../game/actors/research/index.js'

const base=process.argv.find(a=>a.startsWith('--baseline='))?.slice(11)
const legacy=base?(await import(pathToFileURL(resolve(base,'game/actors/research/index.js')))).createCharacterPass:createCharacterPass
Object.assign(globalThis,{
  GPUBufferUsage:{STORAGE:1,COPY_DST:2,UNIFORM:4,VERTEX:8,INDEX:16},
  GPUTextureUsage:{TEXTURE_BINDING:1,COPY_DST:2,RENDER_ATTACHMENT:4},
  GPUShaderStage:{VERTEX:1,FRAGMENT:2}
})

// Run strict byte comparison first, then compare the active shader path.
// Only the two certified identity flags may differ in a pose record.
// The independent near depth draws are checked by qa/skin21.mjs.
function recordingDevice(coverage=0){
  let jobs=null;let uid=0,vertexSets=0,bundleExec=0
  const uploads=[],trace=[]
  const resource=value=>value?.buffer?.key??value?.key??'-'
  function encoder(label,records){
    let state,ib=null
    const buffers=[],groups=[]
    function draw(indexed,values){
      if(label==='mip')return
      const depth=state.fragment==null
      assert.ok(state.vertex.buffers.length<=buffers.length)
      const used=depth?[buffers[0],buffers[state.vertex.buffers.length===2?1:2]]:buffers
      if(coverage===3&&state.label==='actor/opaque near depth'){
        assert.ok(state.fragment.targets.every(t=>t.writeMask===0))
        return
      }
      const passName=coverage===3?state.label.replace(/^actor\/opaque_(clothPixel|facePixel|crowdPixel|hairPixel)$/,'actor/$1'):state.label
      records.push([passName,used.join('/'),indexed?ib:'-',...groups,...values].join(','))
    }
    return {
      setBindGroup(i,group){groups[i]=group.key},
      setPipeline(p){state=p},
      setViewport(){},setScissorRect(){},
      setIndexBuffer(b,type){ib=b.key+type},
      setVertexBuffer(i,b){vertexSets++;buffers[i]=b.key},
      drawIndexed(...v){draw(true,v)},draw(...v){draw(false,v)},
      end(){},finish(){return records},
      executeBundles(bundles){
        for(const b of bundles){records.push(...b);bundleExec++}
        state=ib=null;groups.length=buffers.length=0
      }
    }
  }
  const device={
    queue:{
      writeBuffer(b,offset,data,at=0,size){
        assert.ok(!b.dead)
        const raw=ArrayBuffer.isView(data)
          ?new Uint8Array(data.buffer,data.byteOffset+at*data.BYTES_PER_ELEMENT,(size??data.length-at)*data.BYTES_PER_ELEMENT)
          :new Uint8Array(data,at,size)
        let bytes=raw
        if(b.key.includes('-actor/draws #'))jobs=new Uint32Array(raw.slice().buffer)
        if(coverage===3&&b.key.includes('-actor/draws #')){
           bytes=raw.slice()
           const u=new Uint32Array(bytes.buffer),f=new Float32Array(bytes.buffer)
           assert.equal(u.length%72,0)
           for(let i=0;i<u.length;i+=72){
              for(const [flag,j]of [[0x80000000,i],[0x40000000,i+16]]){
                 if(u[i+35]&flag)for(let k=0;k<16;k++)assert.ok(f[j+k]===(k%5===0?1:0))
              }
              u[i+35]&=0x3fffffff
           }
        }
        uploads.push([b.key,offset,raw.length,createHash('sha256').update(bytes).digest('hex')])
      },
      writeTexture(){},submit(){}
    },
    createBuffer({size,label}){
      const key=String(++uid)+'-'+label
      return {key,size,getMappedRange:()=>new ArrayBuffer(size),destroy(){this.dead=true},unmap(){}}
    },
    createTexture({label,size}){
      const key='tex'+(++uid)+label
      return {key,width:size[0],height:size[1],createView:()=>({key}),destroy(){}}
    },
    createRenderPipeline:s=>({...s,getBindGroupLayout:()=>({})}),
    createSampler:()=>({key:'sampler'}),createBindGroupLayout:()=>({}),createPipelineLayout:()=>({}),createShaderModule:()=>({}),
    createBindGroup:({entries})=>({key:entries.map(e=>resource(e.resource)).join('.')}),
    createCommandEncoder:()=>({beginRenderPass:()=>encoder('mip',[]),finish(){}}),
    createRenderBundleEncoder:desc=>{
      assert.equal(desc.depthStencilFormat,'depth32float')
      return encoder(desc.label,[])
    }
  }
  return {get jobs(){return jobs},device,uploads,trace,pass:()=>encoder('view',trace),
    get vertexSets(){return vertexSets},get bundleExec(){return bundleExec}}
}

function geometry(type,n){
  const g=type==='hair'&&n===0?new T.PlaneGeometry(.105,.12,20,20):new T.BoxGeometry(.161,.182,.162)
  g.translate(.003*n,1.421,0)
  const count=g.attributes.position.count
  function field(k,width=4){
    const a=new T.BufferAttribute(new Float32Array(count*width),width)
    g.setAttribute(k,a)
    return a
  }
  const weights=field('skinWeight')
  for(let i=0;i<count;i++)weights.setXYZW(i,.6,.4,0,0)
  field('skinIndex');field('color',3)
  if(type==='hair'){field('fiber');field('rootNormal');field('comb')}
  if(type==='cloth'){field('finish');field('drapeZone',1)}
  if(type==='crowd')field('weave')
  if(type==='festival'){field('pivot');field('finish');field('drapeZone',1)}
  if(type==='echo'){field('finish');field('chart')}
  if(type==='lune')field('fabric')
  if(type==='face'){
    g.morphAttributes.position=Array.from({length:6},()=>g.attributes.position.clone())
    g.morphAttributes.normal=Array.from({length:6},()=>g.attributes.normal.clone())
  }
  return g
}

function scenario(create,fastSubmit,motion,skin21=0,stableRows=0){
  const rec=recordingDevice(skin21)
  const actor=create(rec.device,{motion,skin21,fastSubmit,stableRows,library:{views:[{},{}]},fringe:true})
  const rigs=[],meshes=[],cloth=[],faces=[]
  const tex=[0,1].map(()=>new T.DataTexture(new Uint8Array(16),2,2))
  for(let i=0;i<44;i++){
    const hip=new T.Bone(),head=new T.Bone(),tail=new T.Bone()
    hip.name='Hips';head.name='Head';tail.name=i?'other':'HairMainG'
    hip.add(head,tail);head.position.y=1.58
    hip.position.set(i*.295,0,-2);hip.updateMatrixWorld()
    const skeleton=new T.Skeleton([hip,head,tail])
    rigs.push(skeleton)
    if(i%3){
      const street=skeleton.bxStreetPose={packable:true,sample:1,frame:1,version:1,parent:new T.Matrix4(),complete(){},
        writeLocal(){skeleton.update();return skeleton.boneMatrices}}
      street.parent.makeTranslation(i*.295,0,-2)
    }
    const kinds=i?['cloth','face','hair','trim','crowd']:['cloth','face','hair','trim','led','festival','echo','lune']
    for(const type of kinds){
      const g=geometry(type,i)
      if(type==='cloth')cloth.push(g)
      for(const edge of [false,true]){
        if(edge&&['trim','led','crowd'].includes(type))continue
        const uniforms={size:{value:.671}}
        if(type==='face'&&!edge)uniforms.decal={value:tex[i&1]}
        if(type==='cloth'&&!edge)uniforms.blocks={value:Array.from({length:12},(_,n)=>new T.Vector3(i,n,n+i))}
        if(type==='festival')uniforms.swing={value:Array.from({length:24},(_,n)=>new T.Vector4(i,n,i+n,.1))}
        const mesh=new T.SkinnedMesh(g,new T.MeshBasicMaterial({side:edge?T.BackSide:T.FrontSide,transparent:type==='lune'}))
        mesh.name=(type==='lune'?'lune.':'body.')+'Q07.'+(edge?'edge':type)
        mesh.material.uniforms=uniforms;mesh.bind(skeleton,new T.Matrix4())
        if(i)mesh.userData.residentTier=i%3
        mesh.castShadow=!edge
        meshes.push(mesh)
        if(type==='face')faces.push(mesh)
      }
    }
  }
  const local={attachCharacter(value){this.rig=value}}
  const frame={vp:new T.Matrix4(),proj:new T.Matrix4(),prevVP:new T.Matrix4(),jitter:new T.Vector2(.003,.004),
    eye:new T.Vector3(0,1.6,3),settings:{shadows:true},localLight:{local},quality:'high',
    cascades:[1,.034,.011].map(x=>new T.Matrix4().makeScale(x,x,x)),
    planes:Array.from({length:4},()=>new Float32Array(24)),shadowMap:{width:1024,height:1024,createView:()=>({})}}
  frame.vp.elements[15]=4
  function tick(t){
    rec.uploads.length=rec.trace.length=0
    frame.frameIndex=t;frame.history=t!==0&&t!==20;frame.time=t/60
    frame.eye.x=.11*Math.sin(.4*t)
    frame.settings.shadows=t!==26
    frame.settings.bundles=t!==25
    for(let n=0;n<4;n++){
      const p=frame.planes[n]
      p[0]=-1;p[3]=n===0?10+(t>=11&&t<18?-3:0):n*3+.25
    }
    if(t===20)frame.shadowMap={...frame.shadowMap,width:2048}
    if(t===23)tex[1].dispose()
    if(t===34)cloth[2].dispose()
    for(let j=0;j<rigs.length;j++){
      const hip=rigs[j].bones[0]
      hip.rotation.y=t*.0034+j*.112
      hip.updateMatrixWorld()
    }
    for(const m of faces)m.morphTargetInfluences[0]=.3*Math.sin(.2*t)
    if(t%8!==3){
      const a=cloth[0].attributes.position
      a.array[1]=1.39+.039*Math.sin(t*.617)
      a.addUpdateRange(0,t%2?6:3);a.needsUpdate=true
    }
    meshes[10].visible=t%13!==4
    meshes[17].userData.bxActorMask=t*17&4095
    meshes[13].userData.bxNoShadow=t>=28&&t<=31
    meshes[23].geometry.setDrawRange(0,t>=19&&t<=21?12:Infinity)
    const visible=meshes.filter(m=>m.visible&&actor.supports(m))
    actor.prepare(visible,frame)
    if(frame.settings.shadows){
      for(let i=0;i<3;i++)actor.shadow(rec.pass(),i)
      local.rig?.matrices(new Float32Array(32))
      local.rig?.draw(rec.pass(),0)
    }
    actor.fringe({beginRenderPass:rec.pass})
    actor.draw(rec.pass())
    if(t===9)actor.panels(rec.pass(),[{rigs:rigs.slice(0,5),x:0,y:0,w:160,h:90}])
    return actor.stats()
  }
  return {rec,tick,dispose:()=>actor.dispose()}
}


for(const motion of [false,true]){
  const original=scenario(createCharacterPass,true,motion,3),current=scenario(createCharacterPass,true,motion,3,true)
  let prev=new Map(),total=0,matched=0,historical=0
  for(let i=0;i<72;i++){
    const a=original.tick(i),b=current.tick(i)
    const label='frame '+i+' motion '+motion
    for(const name of ['bones','meshes','drawCalls','triangles','shadowCalls','shadowTriangles','fringeCalls','fringeTriangles','historyDraws','culled','shadowOnly','shadowCulled','uploadBytes','writes']){
      assert.equal(b[name],a[name],label+' '+name)
    }
    const nonJob=r=>r.uploads.filter(([k])=>!k.includes('-actor/draws #'))
    assert.deepEqual(nonJob(current.rec),nonJob(original.rec),label+' uploads')
    assert.equal(current.rec.trace.length,original.rec.trace.length,label+' count')
    const mapping=new Map()
    for(let j=0;j<original.rec.trace.length;j++){
       const x=original.rec.trace[j].split(','),y=current.rec.trace[j].split(',')
       const xi=+x.pop(),yi=+y.pop()
       assert.equal(xi&3,yi&3)
       assert.equal(x.join(','),y.join(','),label+' draw '+j)
       const a=xi>>2,b=yi>>2
       if(mapping.has(a))assert.equal(mapping.get(a),b)
       else mapping.set(a,b)
       matched++
    }
    assert.equal(mapping.size,new Set(mapping.values()).size)
    const x=original.rec.jobs,y=current.rec.jobs
    assert.equal(x.length,y.length)
    assert.equal(mapping.size*72,x.length)
    for(const [ai,bi] of mapping) {
      total++
      const A=x.subarray(ai*72,ai*72+72),B=y.subarray(bi*72,bi*72+72)
      assert.equal(A.length,72);assert.equal(B.length,72)
      for(let j=0;j<72;j++){
         if(j===39){
           if(A[j]){assert.equal(prev.get(A[j]-1)+1,B[j]);historical++}
           else assert.equal(0,B[j])
         }else if(j<40+(A[35]&255)||j>=48)assert.equal(A[j],B[j])
      }
    }
    prev=mapping
  }
  console.log({motion,total,matched,historical,old:original.rec.vertexSets,stable:current.rec.vertexSets})
  current.dispose();original.dispose()
}
