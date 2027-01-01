import * as T from 'three';

// Extra small pieces (rails, the enamel crest, printed fabrics) use
// materials intentionally outside the shared skyline batcher's whitelist.
// Keep their real material names and their own shader dispatch contracts.
const groups=new WeakMap(),indexed=new WeakMap();
const extra=new Set(['wood','canvas','rubber','grate','stone','signage.neon']);
function letters(g){
 if(indexed.has(g))return indexed.get(g);
 const v=[],n=[],uv=[],order=[],points=new Map(),a=g.attributes;
 for(let k=0;k<a.position.count;k++){
   const x=a.position.getX(k),y=a.position.getY(k),z=a.position.getZ(k);
   const nx=a.normal.getX(k),ny=a.normal.getY(k),nz=a.normal.getZ(k);
   // These channel glyphs use local Z for lighting. Never weld the rim
   // into the flat face, even when their positions are exactly equal.
   const key=[x,y,z,nx,ny,nz].join('/');
   let j=points.get(key);
   if(j===undefined){
     j=v.length/3;points.set(key,j);v.push(x,y,z);n.push(nx,ny,nz);
     uv.push(a.uv.getX(k),a.uv.getY(k));
   }
   order.push(j);
 }
 const out=new T.BufferGeometry();
 out.setAttribute('position',new T.Float32BufferAttribute(v,3));
 out.setAttribute('normal',new T.Float32BufferAttribute(n,3));
 out.setAttribute('uv',new T.Float32BufferAttribute(uv,2));out.setIndex(order);
 out.name=g.name;out.computeBoundingBox();out.computeBoundingSphere();indexed.set(g,out);return out;
}
function compile(rows,metric,label){
 let nv=0,ni=0;
 for(const r of rows){
   const n=r.geo.attributes.position.count;
   nv+=n*r.m.length;ni+=(r.geo.index?.count??n)*r.m.length;
 }
 const pos=new Float32Array(3*nv),nor=new Float32Array(3*nv),uv=new Float32Array(2*nv),rgb=new Float32Array(3*nv);
 const Element=nv>65535?Uint32Array:Uint16Array,indices=new Element(ni);
 const X=new T.Vector3(),N=new T.Vector3(),D=new T.Vector3(),C=new T.Color(),normalMatrix=new T.Matrix3();
 let offset=0,head=0;
 for(const r of rows){
   const g=r.geo,a=g.attributes,count=a.position.count;
   for(let k=0;k<r.m.length;k++){
     const m=r.m[k];
     C.set(r.c[k]);normalMatrix.getNormalMatrix(m);D.setFromMatrixScale(m);
     for(let j=0;j<count;j++){
       const index=offset+j;
       X.fromBufferAttribute(a.position,j).applyMatrix4(m).toArray(pos,index*3);
       N.fromBufferAttribute(a.normal,j);
       const sx=Math.abs(N.x)>.91?D.z:D.x;
       const sy=Math.abs(N.y)>.91?D.z:D.y;
       uv[index*2]=a.uv.getX(j)*(metric?sx*.5:1);
       uv[index*2+1]=a.uv.getY(j)*(metric?sy*.5:1);
       N.applyNormalMatrix(normalMatrix).toArray(nor,index*3);C.toArray(rgb,index*3);
     }
     if(g.index)for(const j of g.index.array)indices[head++]=j+offset;
     else for(let j=0;j<count;j++)indices[head++]=j+offset;
     offset+=count;
   }
 }
 const out=new T.BufferGeometry();out.setAttribute('position',new T.BufferAttribute(pos,3));
 out.setAttribute('normal',new T.BufferAttribute(nor,3));out.setAttribute('color',new T.BufferAttribute(rgb,3));
 out.setAttribute('uv',new T.BufferAttribute(uv,2));out.setIndex(new T.BufferAttribute(indices,1));
 out.name='洄湾里 / 构件合批 '+label;out.computeBoundingBox();out.computeBoundingSphere();return out;
}
export function batchDecor(build,revision){
 const byMat=new Map();
 for(const [key,row] of build.batches){
   const m=row.mat;
   if(m.name==='signage.channel'&&!row.geo.index){
     row.geo=letters(row.geo);continue;
   }
   if(!extra.has(m.name)||m.transparent||m.vertexColors||m.bxNativeSurface)continue;
   if(!byMat.has(m))byMat.set(m,[]);
   byMat.get(m).push({key,row});
 }
 for(const [m,list] of byMat){
   if(list.length<2)continue;
   let group=groups.get(m);
   if(!group){
     const material=m.clone();material.vertexColors=true;
     if(m.userData.surface)material.userData.repeat=-1;
     group={material,cache:new Map()};groups.set(m,group);
   }
   let geometry=group.cache.get(revision);
   if(!geometry){
     // Unusual seeds may still be added after a district has streamed in.
     // Preserve the source instances instead of retaining an unbounded cache.
     if(group.cache.size>=12)continue;
     geometry=compile(list.map(item=>item.row),!!m.userData.surface,revision+' / '+m.name);
     group.cache.set(revision,geometry);
   }
   for(const item of list)build.batches.delete(item.key);
   build.put(geometry,0,0,0,1,1,1,0xffffff,group.material);
 }
}
