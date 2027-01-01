import * as T from 'three';
// The default kit cylinder has 10/24 sectors. At the distances where a
// fastener is still legible, a 3 cm valve stem needs far fewer. Geometry
// stays shared across batches and an author can opt out per object.
const library=new Map();
function tube(n){
 if(!library.has(n)){
   const g=new T.CylinderGeometry(.5,.5,1,n);
   g.name='小五金 / '+n;library.set(n,g);
 }
 return library.get(n);
}
export function profiles(draft,lod){
 const list=Array.from(draft.batches.values());
 for(const row of list){
   if(row.geo.type!=='CylinderGeometry')continue;
   const n=row.geo.parameters.radialSegments;
   const count=row.m.length;
   if(!lod&&count<12)continue;
   let write=0;
   for(let j=0;j<count;j++){
     const m=row.m[j],v=m.elements;
     const diameter=Math.max(Math.hypot(v[0],v[1],v[2]),Math.hypot(v[8],v[9],v[10]));
     const sectors=lod===2?(diameter<.9?4:10):
                   lod===1?(diameter<.461?4:diameter<1?6:12):
                   diameter<.128?5:diameter<.282?6:n;
     if(sectors>=n){
       row.m[write]=m;row.c[write++]=row.c[j];
       continue;
     }
     const g=tube(sectors),key=g.id+':'+row.mat.id;
     let batch=draft.batches.get(key);
     if(!batch){
       batch={geo:g,mat:row.mat,c:[],m:[]};draft.batches.set(key,batch);
     }
     batch.m.push(m);batch.c.push(row.c[j]);
   }
   row.m.length=write;row.c.length=write;
   if(write===0)draft.batches.delete(row.geo.id+':'+row.mat.id);
 }
}

