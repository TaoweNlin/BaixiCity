import * as T from 'three';
import {paints} from '../wall.js';

const swatch=new T.Color();
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
function rgb(v,otherwise){
  if(Array.isArray(v)||ArrayBuffer.isView(v))return [Number(v[0]),Number(v[1]),Number(v[2])];
  if(v?.isColor)return v.toArray();
  return typeof v==='number'||typeof v==='string'?swatch.set(v).toArray():otherwise;
}
const defaultWall=[.374,.352,.309],empty=[0,0,0];
// The two yaw words of a tilted box hold four signed 12-bit quaternion
// components. Every encoded integer fits exactly in f32. The ordinary
// upright case retains its original, full-precision cosine and sine.
export const tiltedBasis=/* wgsl */`
fn bxTilt(v:vec3f,c:f32,s:f32)->vec3f{
  let d=vec2u(vec2f(c,abs(s)))-2u;
  let packed=vec4u(d.x&4095u,d.x>>12u,d.y&4095u,d.y>>12u);
  let q=normalize(vec4f(packed)-2047.);
  let u=select(q.xyz,-q.xyz,s>0.);
  return v+2.*cross(u,cross(u,v)+q.w*v);
}
`;
const pair=(a,b)=>2+(2047+Math.round(a*2047))+4096*(2047+Math.round(b*2047));
function box(p,rank=1){
  const yaw=p.yaw||0,c=Math.cos(yaw),s=Math.sin(yaw);
  const x=p.x,z=p.z,hw=Math.abs(p.w)*.5,hd=Math.abs(p.d)*.5;
  const hh=Math.max(.006,Math.abs(p.h||.02)*.5),y=(p.y??0)+hh;
  if(!(hw>.002&&hd>.002)||![x,y,z,c,s,hw,hd,hh].every(Number.isFinite))return null;
  const tilt=p.tilt?.inverse?.isQuaternion?p.tilt:null;
  const pad=tilt ? .00053*Math.hypot(p.w,p.h,p.d) : 0;
  const dx=Math.abs(c)*hw+Math.abs(s)*hd+pad,dz=Math.abs(s)*hw+Math.abs(c)*hd+pad;
  const paint=rgb(p.albedo??p.color,defaultWall),lamp=rgb(p.emission,empty);
  if(!paint.every(Number.isFinite)||!lamp.every(Number.isFinite))return null;
  return {x,y,z,c,s,hw,hh,hd,lo:[x-dx,y-hh-pad,z-dz],hi:[x+dx,y+hh+pad,z+dz],
          rho:paint.map(v=>clamp(v,0,.97)),lamp:lamp.map(v=>clamp(v,0,9)),
          night:clamp(p.nightBoost??0,0,1),rank,tilt};
}
const glassNames=new Set(['glass.curtain','白汐湾 · 弧形低反射幕墙']);
const signs=new Set(['街屋 / 一层店招图集','转角立屏与环屏','转角 / 入口和机台','街屋 / 纵深陈列']);
const artColours={
  '街屋 / 一层店招图集':[0x18534b,0x853c29,0x2a6954,0x16374c,0x952c43,0x147c6c,0x653e32,0x243960],
  '转角立屏与环屏':[0xf74c23,0x4b8dcc,0xf76339,0x197367,0xf65b27,0xfbb046,0xe97267,0xec4244,0x214560,0xf07425,0x227452,0xf7574c,0xff721e,0xdd614c],
  '街屋 / 纵深陈列':[0xe7ad75,0x9cc3be,0xde9362,0xe0a878,0x80b76a,0x6f9fb9,0xd28b68,0x779e81],
  '转角 / 入口和机台':[0x8556df,0xf49a58,0x457afb,0xdd48b7]
};
const tileSwatches=new WeakMap();
function diffuseSample(m){
  if(!m.userData?.finish)return null;
  const data=m.map?.image?.data;
  const orm=m.metalnessMap?.image?.data;
  if(!data||!orm)return null;
  const previous=tileSwatches.get(m);
  if(previous&&previous.version===m.map.version)return previous.tint;
  // ORM materials use metalness=1 as a *map multiplier*, even on stone.
  // Sample a small lattice of real linear diffuse values on the CPU once.
  const {width:w,height:h}=m.map.image,tint=new T.Color(0,0,0);
  for(let y=0;y<11;y++)for(let x=0;x<11;x++){
    const k=4*(Math.floor((y+.5)*h/11)*w+Math.floor((x+.5)*w/11));
    swatch.setRGB(data[k]/255,data[k+1]/255,data[k+2]/255,m.map.colorSpace);
    tint.add(swatch.multiplyScalar((1.-orm[k+2]/255)/121));
  }
  tileSwatches.set(m,{version:m.map.version,tint});
  return tint;
}
function coating(m,col){
  const name=m.name;
  if(name==='街屋 / 窗洞与实墙'){
    const id=clamp(Math.round(col.r)-1,0,6),zone=Math.floor(Math.round(col.b)/256);
    const t=zone===2?1:zone===1?.82:.714;
    return {albedo:swatch.set(paints[id]).multiplyScalar(t).toArray()};
  }
  if(signs.has(name)){
    const palette=artColours[m.name];
    const slot=Math.abs(Math.round(col.r))%palette.length;
    const stripe=m.name==='街屋 / 一层店招图集';
    if(stripe&&Math.round(col.r)>=32)return {albedo:[.113,.123,.139]};
    const boost=stripe?.691:.586;
    const hue=swatch.set(palette[slot]).lerp(new T.Color(0xfff5ce),stripe?.14:.112);
    return {albedo:[.044,.049,.067],emission:hue.multiplyScalar(boost).toArray(),nightBoost:.626};
  }
  if(glassNames.has(name)){
    return {albedo:[.066,.116,.151],emission:[.083,.064,.043],nightBoost:.91};
  }
  const tint=col.clone();
  if(m.color)tint.multiply(m.color);
  if(m.isMeshBasicMaterial){
    // Static luminous panels are area sources. Small strips already have
    // equivalent point anchors in the scene and are omitted below.
    return {albedo:[.047,.056,.06],emission:tint.multiplyScalar(.31).toArray(),nightBoost:.687};
  }
  const tile=diffuseSample(m);
  if(tile)return {albedo:tint.multiply(tile).toArray()};
  const reflectance=1.-clamp(m.metalness||0,0,.91);
  return {albedo:tint.multiplyScalar(reflectance).toArray(),
    emission:m.emissive?.clone().multiplyScalar(m.emissiveIntensity??1).toArray()};
}
function readScene(root,put,water,visited){
  if(!root?.traverse)return;
  const local=new T.Matrix4(),world=new T.Matrix4(),color=new T.Color();
  root.updateWorldMatrix(true,true);
  root.traverse(o=>{
    if(!o.isMesh||o.isSkinnedMesh||o.userData?.gi===false||visited.has(o))return;
    visited.add(o);
    const m=o.material,g=o.geometry;
    if(!m||Array.isArray(m)||!g)return;
    const plane=g.type==='PlaneGeometry',solid=g.type==='BoxGeometry';
    const pond=m.name==='water/river'||m.name==='water/coast';
    if(m.transparent&&!pond)return;
    const curved=(g.name||'').startsWith('横向层板 ');
    const post=g.type==='CylinderGeometry';
    if(!plane&&!solid&&!curved&&!post)return;
    const p=g.parameters||{},sizeX=p.width??1,sizeY=p.height??1,sizeZ=p.depth??1;
    const count=o.isInstancedMesh?o.count:1;
    for(let j=0;j<count;j++){
      if(o.isInstancedMesh){o.getMatrixAt(j,local);world.multiplyMatrices(o.matrixWorld,local);}
      else world.copy(o.matrixWorld);
      const a=world.elements;
      const axisX=Math.hypot(a[0],a[2]),axisY=Math.abs(a[5]),axisZ=Math.hypot(a[8],a[10]);
      // Fit a true 3-D box to a knee brace, girder or vertical column.
      // A round shaft gets an equal-area square, without its game collider.
      const slanted=Math.abs(a[1])>.024*axisX||Math.hypot(a[4],a[6])>.024*axisY;
      if(post||(solid&&slanted)){
        if(m.isMeshBasicMaterial||m.alphaTest>0)continue;
        const side=post?Math.min(p.radiusTop,p.radiusBottom)*Math.sqrt(Math.PI):1;
        const w=Math.hypot(a[0],a[1],a[2])*(post?side:sizeX);
        const h=Math.hypot(a[4],a[5],a[6])*sizeY;
        const d=Math.hypot(a[8],a[9],a[10])*(post?side:sizeZ);
        if(Math.min(w,h,d)<.116||Math.max(w,h,d)<1.27||Math.max(w*d,w*h,h*d)<.849)continue;
        if(post&&Math.min(w,d)<.235)continue;
        if(o.instanceColor)o.getColorAt(j,color);else color.setScalar(1);
        const point={x:a[12],z:a[14],...coating(m,color)};
        if(!slanted){
          put({...point,y:a[13]-h*.5,w,h,d,yaw:Math.atan2(-a[2],a[0])},4);
          continue;
        }
        const rot=new T.Quaternion(),pos=new T.Vector3(),scale=new T.Vector3();
        world.decompose(pos,rot,scale);rot.normalize();
        const extent=k=>Math.abs(a[k])*(post?side:sizeX)+Math.abs(a[k+4])*sizeY+Math.abs(a[k+8])*(post?side:sizeZ);
        const height=extent(1);
        const tilt={w,h,d,a:pair(rot.x,rot.y),b:pair(rot.z,rot.w),inverse:rot.conjugate()};
        put({...point,y:a[13]-height*.5,w:extent(0),d:extent(2),h:height,tilt},3);
        continue;
      }
      if(axisX<.001||Math.abs(a[1])>.024*axisX)continue;
      const floor=plane&&Math.abs(a[5])<.018;
      if(!floor&&(axisY<.001||Math.hypot(a[4],a[6])>.024*axisY))continue;
      const h=floor?.032:sizeY*axisY,w=sizeX*axisX;
      const d=floor?sizeY*Math.hypot(a[4],a[6]):plane?.052:sizeZ*axisZ;
      const area=Math.max(w*h,w*d,h*d);
      if(pond){
        water.push({x:a[12],z:a[14],w,d,yaw:Math.atan2(-a[2],a[0])});
        continue;
      }
      const art=signs.has(m.name);
      if(area<(art?1.55:3.41)||w*h*d<.037||Math.max(Math.min(w,h),Math.min(d,h),Math.min(w,d))<.397)continue;
      if(plane&&!floor&&!art&&!m.isMeshBasicMaterial)continue;
      if(floor&&(m.isMeshBasicMaterial||area<4.5))continue;
      if(!plane&&Math.min(w,d,h)<.056&&!art)continue;
      // Curved floors use an inscribed rectangle. A circumscribed hull would
      // cover the street near rounded shop corners.
      const inset=curved?.913:1;
      if(o.instanceColor)o.getColorAt(j,color);else color.setScalar(1);
      put({x:a[12],y:a[13]-h*(floor?1:.5),z:a[14],w:w*inset,d:d*inset,h,
           yaw:Math.atan2(-a[2],a[0]),...coating(m,color)},area>11?3:1);
    }
  });
}

// Numeric identities avoid building dozens of temporary strings per box.
// Two independent quantised hashes are combined within Number's 53 bits.
function signature(v,seed=0){
 let a=0x811c9dc5^(seed|0),b=0x9832abe1^Math.floor(seed/1048576);
 for(let k=0;k<v.length;k++){
   const n=Math.round(v[k]*4096);
   a=Math.imul(a^n,0x01000193);
   b=Math.imul(b+n,0x45d9f3b)^(a>>>13);
 }
 return (a>>>0)*1048576+(b&1048575);
}

// Partition around a median without sorting or allocating child arrays.
// Every iteration shrinks the interval, including coincident wall centres.
function divide(items,start,end,mid,field){
 let left=start,right=end-1;
 while(left<right){
   const pivot=items[(left+right)>>1][field];
   let i=left,j=right;
   while(i<=j){
     while(items[i][field]<pivot)i++;
     while(items[j][field]>pivot)j--;
     if(i<=j){
       const swap=items[i];items[i++]=items[j];items[j--]=swap;
     }
   }
   if(mid<=j)right=j;
   else if(mid>=i)left=i;
   else break;
 }
}
export function staticWorld(input={}){
  if(Array.isArray(input))input={proxies:input};
  if(input?.isObject3D)input={root:input};
  const list=[],holes=[],seen=new Set(),visited=new WeakSet();
  const supports=new Set(),models=new Set();
  let visual=true;
  const station=p=>Math.round(p.x*20)*1048576+Math.round(p.z*20);
  function put(p,rank){
    const b=box(p,rank);if(!b)return;
    const tag=signature([b.x,b.y,b.z,b.hw,b.hh,b.hd,b.c,b.s],b.tilt?signature([b.tilt.a/4096,b.tilt.b/4096]):0);
    if(seen.has(tag))return;
    b.key=signature([b.rho[0],b.rho[1],b.rho[2],b.lamp[0],b.lamp[1],b.lamp[2],b.night],tag);
    if(visual&&((b.hh>.42&&b.hw>.11&&b.hd>.11)||(b.hw>1.5&&b.hd>4&&b.hh>.124)))supports.add(station(b));
    seen.add(tag);list.push(b);
  }
  for(const p of input.proxies||[]){
    if(p.hole||p.id==='water')holes.push(p);else put(p,6);
  }
  const before=list.length;
  for(const cell of input.cells||[]){
    if(cell.id==='promenade.skywalk'||cell.id?.startsWith?.('bridge.')){
      const model=cell.versions?.[cell.base];
      const stable=model?.root??model;
      if(!stable?.traverse)continue;
      models.add(stable);
      // A visible LOD and its persistent shell may coexist during a
      // handoff. Only one geometry owns the transport volume.
      for(const lod of cell.versions){
        const node=lod?.root??lod;
        if(node&&node!==stable)node.traverse?.(o=>visited.add(o));
      }
    }
  }
  for(const root of input.roots||[input.root])models.add(root);
  for(const root of models)readScene(root,put,holes,visited);
  visual=false;
  const hasGraphics=list.length>before;
  for(const p of input.contacts||input.colliders||[]){
    if(p.id==='water'||p.hole){holes.push(p);continue;}
    if(p.mask===2||p.dynamic||p.id?.startsWith?.('door-'))continue;
    const shop=/^(side|front|back|ceiling|lintel|wall)(-?1)?$/.test(p.id||'');
    const structure=/^(skywalk\.(leg|soffit|slab|panel)|bridge-(pier|tower)|entry-(canopy|pillar)|atrium-column)$/.test(p.id||'');
    if(structure&&supports.has(station(p)))continue;
    // Gameplay volumes (for example a walkable upper floor or an entire
    // shopping arcade) must never overrule a more accurate visual shell.
    if(hasGraphics&&!structure&&!shop&&!p.albedo&&!p.emission)continue;
    if(!structure&&!shop&&Math.max(p.w*p.h,p.d*p.h,p.w*p.d)<2)continue;
    put(p,shop||structure?4:2);
  }
  const regions=holes.map(p=>box({...p,y:0,h:.08},0)).filter(Boolean);
  for(const h of regions)h.key='w/'+[h.x,h.z,h.hw,h.hd,h.c,h.s].join('/');
  const grid=new Map(),large=[];
  const scale=32;
  function cells(x0,x1,z0,z1,callback){
    for(let x=Math.floor(x0/scale);x<=Math.floor(x1/scale);x++)
      for(let z=Math.floor(z0/scale);z<=Math.floor(z1/scale);z++)callback(x*65536+z);
  }
  for(const b of list){
    if((b.hi[0]-b.lo[0])*(b.hi[2]-b.lo[2])>scale*scale*60||
       b.hi[0]-b.lo[0]>1024||b.hi[2]-b.lo[2]>1024){large.push(b);continue;}
    cells(b.lo[0],b.hi[0],b.lo[2],b.hi[2],k=>{
      let bucket=grid.get(k);if(!bucket){bucket=[];grid.set(k,bucket);}
      bucket.push(b);
    });
  }
  return {list,regions,anchors:input.anchors||[],
    local(x,y,z,range,limit){
      const found=new Set(large);
      cells(x-range,x+range,z-range,z+range,k=>{
        const bucket=grid.get(k);if(bucket)for(const b of bucket)found.add(b);
      });
      function distance(b){
        return Math.max(0,b.lo[0]-x,x-b.hi[0],b.lo[1]-y,y-b.hi[1],b.lo[2]-z,z-b.hi[2]);
      }
      const picks=Array.from(found).filter(p=>distance(p)<=range);
      const total=picks.length;
      if(total>limit){
        for(const b of picks)b.score=distance(b)-b.rank*4;
        divide(picks,0,total,limit,'score');picks.length=limit;
      }
      const holes=regions.filter(b=>distance(b)<=range).sort((a,b)=>distance(a)-distance(b)).slice(0,48);
      return {picks,holes,rejected:total-picks.length};
    }
  };
}

// Depth-first stackless BVH. Four floats describe each bound and its skip
// index. GPU invocations never allocate a per-ray traversal stack.
export function flatten(picks,holes=[],fullRotation=false){
  const n=picks.length;
  const nodes=new Float32Array(Math.max(1,n*2-1)*8);
  const surfaces=new Float32Array(Math.max(1,n+holes.length)*16);
  const items=picks.slice();
  function store(b,j){
    const k=j*16;
    surfaces[k]=b.x;surfaces[k+1]=b.y;surfaces[k+2]=b.z;surfaces[k+3]=b.c;
    surfaces[k+4]=b.hw;surfaces[k+5]=b.hh;surfaces[k+6]=b.hd;surfaces[k+7]=b.s;
    surfaces[k+8]=b.rho[0];surfaces[k+9]=b.rho[1];surfaces[k+10]=b.rho[2];surfaces[k+11]=b.night;
    surfaces[k+12]=b.lamp[0];surfaces[k+13]=b.lamp[1];surfaces[k+14]=b.lamp[2];
  }
  let used=0,tilted=0;
  function emit(first,end){
    const at=used++*8;
    let x=Infinity,y=Infinity,z=Infinity,X=-Infinity,Y=-Infinity,Z=-Infinity;
    for(let j=first;j<end;j++){
      const b=items[j];
      x=Math.min(x,b.lo[0]);y=Math.min(y,b.lo[1]);z=Math.min(z,b.lo[2]);
      X=Math.max(X,b.hi[0]);Y=Math.max(Y,b.hi[1]);Z=Math.max(Z,b.hi[2]);
    }
    if(end-first===1){
      store(items[first],first);
      nodes[at+7]=first+1;
    }else{
      const field=X-x>Z-z?(X-x>Y-y?'x':'y'):(Z-z>Y-y?'z':'y');
      const mid=(first+end)>>1;
      divide(items,first,end,mid,field);
      emit(first,mid);emit(mid,end);
    }
    nodes[at]=x-.003;nodes[at+1]=y-.003;nodes[at+2]=z-.003;nodes[at+3]=used;
    nodes[at+4]=X+.003;nodes[at+5]=Y+.003;nodes[at+6]=Z+.003;
  }
  if(n)emit(0,n);
  for(let j=0;j<holes.length;j++)store(holes[j],n+j);
  if(fullRotation)for(let j=0;j<n;j++){
    const r=items[j].tilt;
    if(!r)continue;
    const k=j*16;
    surfaces[k+3]=r.a;surfaces[k+4]=r.w*.5;surfaces[k+5]=r.h*.5;surfaces[k+6]=r.d*.5;surfaces[k+7]=r.b;
    surfaces[k+15]=-items[j].hh;
    tilted++;
  }
  return {nodes,surfaces,count:used,n,holes:holes.length,tilted};
}
