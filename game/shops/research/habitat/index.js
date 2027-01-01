import * as T from 'three';
import {finishSteps} from '../../../pipeline/approach.js'
import {assembleSteps} from '../skyline/packing.js';
import {arcade} from './arcade.js';
import {residence,residenceSteps} from './residence.js';
import {resort,resortSteps} from './resort.js';
import {hamlet} from './hamlet.js';
import {depot} from './depot.js';
import {profiles} from './profile.js';
import {enrichOutlook} from './outlook.js';

export const habitatSpecs=Object.freeze({
 arcade:{title:'海角挑檐百货',w:32,d:26,h:27},
 residence:{title:'云庭精品公寓',w:28,d:24,h:33},
 resort:{title:'白帆滨海酒店',w:42,d:32,h:28},
 hamlet:{title:'浅坂瓦院',w:30,d:26,h:10.5},
 depot:{title:'旧港红砖仓库',w:40,d:31,h:17}
});
export const habitatKinds=Object.freeze(Object.keys(habitatSpecs));
const draw={arcade,residence,resort,hamlet,depot};
const reflectance={arcade:0x777979,residence:0xd4c4ae,resort:0xe2d8c2,hamlet:0xbda283,depot:0xaa5238};
// Static collision and occlusion proxies, in canonical metres. Axis-aligned
// steps approximate round corners even when x and z scales differ widely.
// Plazas, passages and the courtyard remain accessible.
const proxies={
 arcade:[[-2.603,-1.063,20.227,21.56,13.876],[10.108,-3.67,5.208,16.352,13.876],
         [9.779,5.832,4.552,2.691,13.876],[9.053,7.796,3.102,1.334,13.876],
         [8.317,8.918,1.631,.96,13.876],[-2.882,-2.512,18.322,15.96,10.879,13.876],
         [-11.434,10.846,1.516,.929,2.107],[-13.934,-6.013,2.398,6.861,14.5],[-13.324,.779,1.128,3.002,1.563]],
 residence:[[-2.693,-.771,17.575,16.676,27.48],[8.679,-.383,5.221,15.969,29.516],
            [-9.38,8.952,3.487,1.375,1.099],[.164,8.607,2.173,.608,.981],[8.922,-9.724,5.297,2.46,28.18]],
 resort:[[1.046,-4.41,32.919,16.879,10.896],[-4.089,-4.39,22.691,16.869,6.481,10.896],
         [-9.343,-4.39,12.011,16.87,6.502,17.377],[-13.318,4.322,8.299,7.014,24.216],
         [-18.023,3.783,1.089,5.461,24.186],[-13.357,8.586,5.896,1.562,24.181],
         [-3.921,-13.799,3.88,2.016,21.869],[14.051,11.739,7.991,5.916,.533],[8.069,12.788,3.782,3.848,1.026]],
 hamlet:[[-3.637,-5.733,15.082,9.413,7.982],[9.189,1.783,7.812,11.561,4.412],
         [-10.303,5.818,5.947,4.256,3.249],[-9.439,10.443,8.984,.31,1.639],
         [6.638,10.443,14.587,.31,1.639],[13.764,-7.486,.31,7.183,1.634],
         [-13.813,-1.139,.31,19.938,1.637],[2.076,6.317,.381,.359,2.493]],
 depot:[[-6.527,-2.87,20.38,22.41,12.879],[11.882,-3.367,11.46,19.78,10.815],
        [-6.527,10.118,21.387,3.826,.772],[4.983,-11.479,2.611,2.616,14.898],
        [6.665,12.704,1.269,2.139,7.936],[16.799,12.704,1.269,2.139,7.936],
        [14.361,9.349,3.572,2.694,1.624]]
};
export function buildHabitat(b,options){return finishSteps(habitatSteps(b,options))}
export function* habitatSteps(b,{kind='arcade',lod=0,w,d,h,seed=1,pack=true}={}){
 if(!Object.hasOwn(habitatSpecs,kind))throw Error('Unknown habitat '+kind);
 const spec=habitatSpecs[kind];w=w??spec.w;d=d??spec.d;h=h??spec.h;
 if(![w,d,h].every(n=>Number.isFinite(n)&&n>0))throw Error('Invalid habitat dimensions');
 if(![0,1,2].includes(lod))throw Error('Expected a habitat LOD of 0, 1 or 2');
 const pose=b.at(0,0,0),sx=w/spec.w,sy=h/spec.h,sz=d/spec.d;
 pose.xf.scale(new T.Vector3(sx,sy,sz));
 yield* assembleSteps(pose,'habitat.'+kind+'.'+lod,function* (local){
   if(kind==='residence')yield* residenceSteps(local,lod,seed|0)
   else if(kind==='resort')yield* resortSteps(local,lod,seed|0)
   else draw[kind](local,lod,seed|0)
   if(!lod)yield
   enrichOutlook(local,kind,lod,seed|0);
   if(!lod)yield
   profiles(local,lod);
   if(!lod)yield
 },{pack});
 for(const [x,z,width,depth,height,y=0] of proxies[kind]){
   b.solid(x*sx,z*sz,width*sx,depth*sz,height*sy,y*sy,'habitat.'+kind);
   b.boxes.at(-1).albedo=reflectance[kind];
 }
 if(kind==='resort')for(let k=0;k<=6;k++)b.solid((-7.21+k*4.164)*sx,6.162*sz,.465*sx,.756*sz,4.386*sy,0,'habitat.resort.pier');
 return b;
}
export {arcade,residence,resort,hamlet,depot};
