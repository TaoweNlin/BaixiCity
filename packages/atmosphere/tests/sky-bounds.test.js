import test from 'node:test';
import assert from 'node:assert/strict';
import { createCloudLayerWGSL } from '../src/sky/clouds.js';
import { createSky } from '../src/sky/index.js';
import { brickMax, brickHalo, tightBrickMax } from '../src/sky/weather-bounds.js';
import { probe } from '../src/sky/probe.js';

// Test the conservative bound, including irregular packet tails and the
// eight taps of the trilinear footprint. Keep the calculation independent
// of any WebGPU implementation so this also runs in CPU-only CI.
const f = Math.fround;
const fract = x => x - Math.floor(x);
const hit = (r,mu,d) => {
  const m=f(r*mu), k=f(f(d-r)*f(d+r));
  return f(k/f(f(f(Math.sqrt(Math.max(0,f(f(m*m)+k))))+m)+.00001));
};
function insideHalo(position, mid, dimension, side=4) {
  const cell = Math.floor(fract(mid)*(dimension/side));
  const first = Math.floor(fract(position)*dimension-.5);
  for (let j=first;j<=first+1;j++) {
    const brick = Math.floor(((j+dimension)%dimension)/side);
    const delta = Math.abs(cell-brick);
    if (Math.min(delta,dimension/side-delta)>1) return false;
  }
  return true;
}

test('all original cloud samples fit their max-field halo across quality, wrapping and camera altitude', () => {
  let rays=0, samples=0, wraps=0, tails=0;
  const lengths=new Set();
  for (const [quality,run] of [[1,8],[.522,4],[.281,2]]) {
    const dt=1.329*(run/2-.5+.0655)/quality;
    const lateral=dt*12.86/222*1.643*Math.sqrt(1+.22*.22)*192/32;
    const vertical=dt*(4.718/134+2*12.86*.00007848*12.86/222)*56/3.59;
    assert.ok(Math.max(lateral,vertical)+.5 < 4);
    for (const altitude of [.002,.586,1.495,1.501,2.981,4.717]) {
      const r=f(6371+altitude);
      for (let row=0;row<80;row++) {
        const mu=f(Math.cos(Math.PI*(row+.5)/160));
        const start=r>=f(6371+1.496)?0:hit(r,mu,f(6371+1.496));
        const finish=r>=f(6371+4.718)?0:Math.min(f(12.86),hit(r,mu,f(6371+4.718)));
        if(finish<=start)continue;
        const range=f(finish-start), march=f(Math.min(222,Math.max(134,f(range*46)))*f(quality));
        const steps=Math.floor(march);
        for(let col=0;col<9;col++){
          rays++;
          const azimuth=col*2.39996+row*.013, mag=Math.sqrt(1-mu*mu);
          const dx=f(mag*Math.sin(azimuth)), dz=f(-mag*Math.cos(azimuth));
          const x=f(col===0?511:8.4*Math.cos(col)), z=f(row%2?-491.1:.16);
          const drift=f(col===1?-511:112.39*Math.sin(row*1.2));
          const jitter=f(fract(f(52.982*fract(col*.06711056+row*.00583715))));
          const uv=u=>{
            const t=f(start+f(f(range*u)*f(.671+f(.329*u))));
            const px=f(f(x+f(t*dx))+f(-.39+f(.843*drift)));
            const pz=f(f(z+f(t*dz))+f(1.8-f(.466*drift)));
            const h=f(f(altitude+f(mu*t))+f(t*t*(1-mu*mu)*.00007848));
            return [
              f(f(1.643*f(px+f(.22*pz)))/32+.453),
              f(f(1.643*f(pz-f(.22*px)))/32+.036),
              Math.max(.016,Math.min(.984,f((h-1.19)/3.59))),
            ];
          };
          const hor=f(Math.max(Math.abs(dx+.22*dz),Math.abs(dz-.22*dx))*9.859);
          const vert=f((Math.abs(mu)+.0021)*15.6);
          const rate=f(f(Math.max(hor,vert)*f(range/march))*f(1.3291));
          const packets=rate<=.399?8:rate<=.905?4:rate<=2.5?2:1;
          assert.ok(rate*(packets/2-.5+.0655)+.5<1.94);
          lengths.add(packets);
          for(const side of [4,2]){
           const n=side===4?run:packets;
           for(let i=0;i<steps;i+=n){
            const end=Math.min(steps,i+n);
            const mid=uv(f((i+end)*.5/march));
            if(end-i!==n)tails++;
            for(let j=i;j<end;j++){
              const u=f(f(j+.5+f(.131*(fract(f(jitter+f(.618034*j)))-.5)))/march);
              const pos=uv(u);
              samples++;
              for(let axis=0;axis<3;axis++){
                if(Math.floor(pos[axis])!==Math.floor(mid[axis]))wraps++;
                if(!insideHalo(pos[axis],mid[axis],axis<2?192:56,side)) {
                  assert.fail('missing footprint '+JSON.stringify({quality,altitude,row,col,i,j,pos,mid}));
                }
              }
            }
           }
          }
        }
      }
    }
  }
  assert.ok(samples>1000000&&rays>1000&&wraps>0&&tails>0);
  assert.deepEqual([...lengths].sort(),[1,2,4,8]);
});

test('UNORM bounds reject only zero-contribution weather parcels', () => {
  for(let cover=0;cover<=1;cover+=.005){
    const raw=x=>(x-.5)*.58106+(cover-.552)*.662;
    for(let i=0;i<=255;i++){
      const limit=i/255;
      if(raw(limit)<-.085)assert.ok(raw(Math.min(1,limit+1/255))<-.08);
    }
  }
  const bounded=createCloudLayerWGSL(true), full=createCloudLayerWGSL(false);
  assert.match(brickMax,/textureLoad\(source,base\+vec3u/);
  assert.match(tightBrickMax,/base=id\*2u/);
  assert.match(brickHalo,/pos-size/);
  assert.equal(full.match(/@binding\(/g).length,9);
  assert.equal(bounded.match(/@binding\(/g).length,10);
  // Same fraction, jitter, trilinear queries and front-to-back integration.
  const optical=s=>s.slice(s.indexOf('let fraction='),s.lastIndexOf('T*=1.-a;')+8);
  assert.ok(optical(full).length>1000);
  assert.equal(optical(bounded),optical(full));
  const dual=createCloudLayerWGSL(true,true,true);
  assert.equal(optical(dual),optical(full));
  assert.equal(dual.match(/@binding\(/g).length,10);
  assert.match(dual,/lightPair\(q\+beam\*\.134,q\+up,c,travel\)/);
  assert.match(dual,/return select\(value,d,d<vec2f\(-\.096\)\)/);
  for(const side of ['0','1']){
    assert.ok(dual.includes('let puff'+side+'=flow(a'+side+'*.61+wind)'));
    assert.ok(dual.includes('let cell'+side+'=flow(n'+side+'*1.17+wind*1.17)'));
    assert.ok(dual.includes('let small'+side+'=flow(parcel'+side+'*2.51+wind*1.71)'));
    assert.ok(dual.includes('let fine'+side+'=flow(foldAir(parcel'+side+')*5.324+vec3f(.571,.373,.471)+wind*2.02)'));
    assert.ok(dual.includes('let fray'+side+'=flow((a'+side+'+shear'+side+'+vec3f(.201,.743,.316))*14.52+wind*4.11)'));
  }
  assert.equal(dual.slice(dual.indexOf('let large=distantClouds')),full.slice(full.indexOf('let large=distantClouds')));
  const atlas=createCloudLayerWGSL(true,true,true,true);
  assert.equal(optical(atlas),optical(full));
  assert.match(atlas,/select\(lobes\.xy,lobes\.zw,i>=2u\)/);
  assert.match(atlas,/select\(lobes\.yz,lobes\.wx,i>=2u\)/);
  assert.match(atlas,/select\(even,odd,\(i&1u\)!=0u\)/);
  assert.match(atlas,/select\(value,-\.191,any\(u>=vec3f\(1\.\)\)\|\|any\(u<=vec3f\(0\.\)\)\)/);
  for(let i=0;i<4;i++){
    const even=i>=2?[2,3]:[0,1], odd=i>=2?[3,0]:[1,2];
    assert.deepEqual((i&1)?odd:even,[i,(i+1)&3]);
  }
});

test('4096 sky bakes two small immutable maxima once and streams all original stripes', () => {
  const calls=[], textures=[], state=[], released=new Set();
  const dev={
    createTexture(desc){
      textures.push(desc);
      return {createView:()=>({}),destroy(){assert.ok(!released.has(desc));released.add(desc);}};
    },
    createBuffer:desc=>({label:desc.label,getMappedRange:()=>new ArrayBuffer(desc.size),unmap(){},destroy(){}}),
    createSampler:()=>({}),
    createBindGroup:({entries})=>({entries}),
    createComputePipeline:({label})=>({label,getBindGroupLayout:()=>({})}),
    createShaderModule:()=>({}),
    queue:{writeBuffer(buffer,offset,data){if(buffer.label.endsWith('/state'))state.push(data.slice())}},
  };
  const encoder={
    beginComputePass(){
      let label,bind;
      return {
        setPipeline(p){label=p.label.split('/').at(-1)},
        setBindGroup(i,b){bind=b},
        dispatchWorkgroups(...dims){calls.push({label,dims,bindings:bind.entries.length})},
        end(){},
      };
    },
  };
  const config={width:4096,cloudWidth:4096,quality:'high',updateScale:1.41};
  const sky=createSky(dev,config);
  for(let i=0;i<83;i++){
    sky.encode(encoder,{time:i*.022,eye:[445+i*.18,3.2,-46],sun:[.3,.8,.42]});
  }
  const stats=sky.stats();
  assert.equal(stats.cloudWidth,4096);
  assert.equal(stats.cloudHeight,1024);
  assert.equal(stats.cloudCycles,2);
  assert.equal(stats.cloudStripes,82);
  assert.equal(stats.fullBuilds,1);
  const stripes=calls.filter(c=>c.label==='cumulus');
  assert.equal(stripes.length,83);
  assert.deepEqual(stripes[0].dims,[512,128,1]);
  for(let j=1;j<83;j++){
    assert.deepEqual(stripes[j].dims,[13,128,1]);
    assert.equal(stripes[j].bindings,10);
    assert.equal(state[j][14],(j-1)%41);
    assert.equal(state[j][15],41);
  }
  sky.invalidate();
  sky.encode(encoder,{time:3,eye:[-3100,469,-1300],night:1});
  assert.equal(sky.stats().pairedSkyLight,true);
  assert.equal(sky.stats().tightCloudBounds,true);
  assert.equal(sky.stats().gatherSkyAtlas,true);
  assert.equal(textures.some(t=>t.label.endsWith('/weather-bricks')),false);
  for(const label of ['tight-bricks','tight-envelope']){
    assert.equal(calls.filter(c=>c.label===label).length,1);
    assert.deepEqual(textures.find(t=>t.label.endsWith('/'+label)).size,[96,96,28]);
  }
  const initial=sky.stats(),groups=[];
  for(let i=0;i<8;i++){
    const pairedSkyLight=!!(i&1),tightCloudBounds=!!(i&2),gatherSkyAtlas=!!(i&4);
    const begin=calls.length;
    sky.encode(encoder,{time:3.04+i*.03,eye:[-3100,469,-1300],night:1,
      settings:{pairedSkyLight,tightCloudBounds,gatherSkyAtlas}});
    const work=calls.slice(begin).filter(c=>c.label==='cumulus');
    assert.equal(work.length,1);
    assert.equal(sky.stats().pairedSkyLight,pairedSkyLight);
    assert.equal(sky.stats().tightCloudBounds,tightCloudBounds);
    assert.equal(sky.stats().gatherSkyAtlas,gatherSkyAtlas);
    assert.equal(state.at(-1)[15],41);
    for(const call of work)assert.deepEqual(call.dims,[13,128,1]);
    groups.push(state.at(-1)[14]);
  }
  assert.deepEqual(groups,[0,1,2,3,4,5,6,7]);
  assert.equal(sky.stats().textureBytes-initial.textureBytes,48*48*14*8);
  assert.equal(sky.stats().fullBuilds,initial.fullBuilds);
  for(const label of ['weather-bricks','weather-envelope']){
    assert.equal(calls.filter(c=>c.label===label).length,1);
    assert.deepEqual(textures.find(t=>t.label.endsWith('/'+label)).size,[48,48,14]);
  }
  sky.dispose();sky.dispose();
  assert.equal(released.size,textures.length);
});

test('each GGX and diffuse direction is written once, in bounds, before any partial-group return', () => {
  const capacity=Number(probe.match(/directions:array<vec4f,(\d+)>/)[1]);
  assert.ok(16*capacity<=16384);
  assert.match(probe,/for\(var j=lane;j<count;j\+=64u\)/);
  for(const name of ['ggx','diffuse']){
    const body=probe.slice(probe.indexOf('fn '+name+'(')).split('textureStore(')[0];
    assert.match(body,/let count=prepareDirections\(lane,(true|false)\);\s+workgroupBarrier\(\);/);
    assert.ok(body.indexOf('workgroupBarrier()')<body.indexOf('return;'));
    assert.equal(body.split('workgroupBarrier()')[0].includes('if('),false);
  }
  for(const scale of [.517,1,1.37])for(const diffuse of [true,false])for(let level=2;level<=11;level++){
    const base=level<4?24:level<5?48:84;
    const count=Math.trunc(Math.max(12,f(f(scale)*(diffuse?208:base))));
    const samples=new Float32Array(count), writes=new Uint8Array(count);
    const a2=f((level/11)**4);
    function weight(i){
      const x=f((i+.5)/count);
      return diffuse?1:f(2*f((1-x)/Math.max(.000001,1+(a2-1)*x))-1);
    }
    assert.ok(count<=capacity);
    for(let lane=0;lane<64;lane++)for(let j=lane;j<count;j+=64){
      writes[j]++;
      samples[j]=Math.max(0,weight(j));
    }
    const original=[], tiled=[];
    for(let j=0;j<count;j++){
      assert.equal(writes[j],1);
      const w=weight(j);
      if(w>0)original.push([j,w]);
      if(samples[j]>0)tiled.push([j,samples[j]]);
    }
    assert.deepEqual(tiled,original);
  }
});
