import * as T from 'three';
import {halo} from './halo.js';
import {grove} from './grove.js';
import {chime} from './chime.js';
import {assemble} from './packing.js';

export const beaconSpecs=Object.freeze({
  halo:{title:'星环海湾酒店',w:58,d:46,h:88},
  grove:{title:'上庭总部',w:48,d:44,h:118},
  chime:{title:'海关钟楼工坊',w:46,d:38,h:48}
});
export const beaconKinds=Object.freeze(Object.keys(beaconSpecs));
const draw={halo,grove,chime};
// Colliders stay in metres. Build.solid transforms centres but deliberately
// does not scale widths, depths or heights, so emit scaled extents here.
const hulls={
  halo:[[-.1,-1.61,51.81,34.97,11.51],[0,16.831,11.52,2.061,4.0],
        [-13.815,-2.75,19.723,24.12,68.3,11.51],[14.213,.247,18.175,22.13,56.119,11.51]],
  grove:[[0,-.765,41.743,32.67,9.15],[-4.332,15.87,14.619,1.42,5.961],
         [3.341,-5.662,10.748,9.117,100.97,9.15]],
  chime:[[10.482,-1.518,17.802,26.21,15.91],[-15.212,-2.883,11.269,23.113,12.623],
         [-4.257,8.097,9.46,9.464,32.217],[-2.113,-5.071,14.815,17.859,12.68],[-4.257,13.43,6.612,2.001,4.03]]
};

export function buildBeacon(b,{kind='halo',seed=1,w,d,h,lod=0,pack=true}={}){
 if(!Object.hasOwn(beaconSpecs,kind))throw Error('Unknown beacon '+kind);
 const ref=beaconSpecs[kind];
 w=w??ref.w;d=d??ref.d;h=h??ref.h;
 if(![w,d,h].every(v=>Number.isFinite(v)&&v>0))throw Error('Invalid beacon dimensions');
 if(![0,1,2].includes(lod))throw Error('Expected a beacon LOD of 0, 1 or 2');
 const pose=b.at(0,0,0),sx=w/ref.w,sy=h/ref.h,sz=d/ref.d;
 pose.xf.scale(new T.Vector3(sx,sy,sz));
 assemble(pose,'beacon.'+kind+'.'+lod,local=>draw[kind](local,lod,seed|0),{pack});
 for(const [x,z,width,depth,height,y=0] of hulls[kind]){
   b.solid(x*sx,z*sz,width*sx,depth*sz,height*sy,y*sy,'beacon.'+kind);
   b.boxes.at(-1).albedo=kind==='chime'?0x9f5d45:kind==='grove'?0x387475:0x708ba1;
 }
 return b;
}
export {halo,grove,chime};
