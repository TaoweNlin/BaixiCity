import {Matrix4,Vector3} from 'three';
import {ClothShell} from '@arcforge2/physics';
import {ground,K,ramp} from './pattern.js';

// The apron rides the belt. Its collider instead follows the outer cut of
// the bent upper leg, including volume from the opposite side of the fold.
export function canvasGuard(rig,fabric,{start,cols},utility,from,decor){
 const first=start+cols*16,n=cols*43;
 const ids=[];
 for(let i=0;i<fabric.index.count;i+=3){
   const a=fabric.index.array[i]-first,b=fabric.index.array[i+1]-first,c=fabric.index.array[i+2]-first;
   if(a>=0&&b>=0&&c>=0&&a<n&&b<n&&c<n)ids.push(a,b,c);
 }
 const field=new ClothShell(ids,n,{cx:.098,cz:.011,step:.008,bands:66,bottom:.55,sectors:72});
 const {position,skinIndex,skinWeight}=fabric.attributes;
 const surface=new Float32Array(3*n);
 const hips=rig.skeleton.bones.findIndex(b=>b.name==='Hips');
 const leg=rig.skeleton.bones.findIndex(b=>b.name==='LeftUpperLeg');
 const restToLeg=rig.skeleton.boneInverses[leg].clone().invert(),base=rig.skeleton.boneInverses;
 const m=new Matrix4(),inv=new Matrix4(),into=new Matrix4();
 const bones=new Set();
 for(let i=first;i<first+n;i++)for(let j=0;j<4;j++)if(skinWeight.array[4*i+j])bones.add(skinIndex.array[4*i+j]);
 const maps=Array.from({length:base.length},()=>new Matrix4());
 const {position:apron}=utility.attributes;
 const rest=apron.array.slice();
 const p=apron.array,original=new Vector3(),current=new Vector3(),value=new Vector3();
 const q=new Float32Array(p.length);
 const weights=new Float32Array(apron.count);
 for(let i=from;i<apron.count;i++)weights[i]=ramp(ground-rest[i*3+1]/K,417,474);
 return function update(isRest){
   if(isRest){
     surface.set(position.array.subarray(first*3,3*(first+n)));m.identity();
   }else{
     into.multiplyMatrices(restToLeg,rig.inverses[leg]);
     for(const id of bones)maps[id].multiplyMatrices(into,rig.world[id]).multiply(base[id]);
     m.multiplyMatrices(into,rig.world[hips]).multiply(base[hips]);
     for(let i=first;i<first+n;i++){
       original.fromBufferAttribute(position,i);
       value.set(0,0,0);
       for(let j=4*i;j<4*i+4;j++){
         const weight=skinWeight.array[j];if(!weight)break;
         current.copy(original).applyMatrix4(maps[skinIndex.array[j]]);
         value.addScaledVector(current,weight);
       }
       value.toArray(surface,3*(i-first));
     }
   }
   field.update(surface);
   inv.copy(m).invert();
   for(let i=from;i<apron.count;i++)current.fromBufferAttribute(apron,i).applyMatrix4(m).toArray(q,i*3);
   field.push(q,from,from+1160,.006);
   field.push(q,from+1160,decor.foam,.011);
   field.push(q,decor.foam,decor.toggles,.014);
   field.push(q,decor.toggles,apron.count,.016);
   field.bridge(q,utility.index.array,from,.004);
   for(let i=from;i<apron.count;i++){
     current.fromArray(q,i*3).applyMatrix4(inv);
     original.fromBufferAttribute(apron,i).lerp(current,weights[i]).toArray(p,i*3);
   }
   apron.needsUpdate=true;
 };
}
