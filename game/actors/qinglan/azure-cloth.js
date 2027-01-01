import {BufferAttribute,Vector3} from 'three';
// Keep all garments in the existing three material batches. Each strip
// receives a response from the source mesh, independent of base colour.
export function addTextileFields(geometry,info,side){
 const {position}=geometry.attributes;
 const entry=info?.batches.find(o=>o.region===(side||'core'));
 const params=new Uint8Array(position.count*4),regions=new Uint8Array(position.count);
 if(entry){
  const occ=Uint8Array.from(atob(entry.occlusion),v=>v.charCodeAt(0));
  if(position.count!==entry.vertices||occ.length!==entry.vertices)throw Error('Incompatible cloth data');
  let k=0;
  for(const [n,id,region] of entry.spans){
   const [nap,gloss,coat]=info.profiles[id].map(x=>Math.round(x*255));
   for(let i=0;i<n;i++,k++){
    params[k*4]=nap;params[k*4+1]=gloss;params[k*4+2]=coat;
    params[k*4+3]=Math.round(occ[k]*(255/63));regions[k]=region;
   }
  }
  if(k!==position.count)throw Error('Unassigned cloth vertices');
 }else{
  for(let k=0;k<position.count;k++){params[k*4]=182;params[k*4+1]=71}
 }
 geometry.setAttribute('finish',new BufferAttribute(params,4,true));
 geometry.setAttribute('drapeZone',new BufferAttribute(regions,1));
}
const nodes=['RightUpperArm','RightLowerArm','RightHand','LeftUpperArm','LeftLowerArm','LeftHand',
 'Chest','Hips','Head','HairMainD','HairMainF','HairMainG'];
export function bindTextiles(rig){
 const slots=nodes.map(()=>new Vector3());
 rig.mats.paint.uniforms.blocks={value:slots};
 const refs=nodes.map((name,i)=>{
   const j=rig.skeleton.bones.findIndex(b=>b.name===name);
   if(j<0)throw Error('Missing shadow pivot '+name);
   const rest=new Vector3().setFromMatrixPosition(rig.skeleton.boneInverses[j].clone().invert());
   return {point:slots[i],matrix:rig.world[j],rest};
 });
 const set=pose=>{
   for(const {point,matrix,rest} of refs)if(pose)point.setFromMatrixPosition(matrix);else point.copy(rest);
 };
 set(false);return set;
}
