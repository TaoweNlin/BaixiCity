import * as T from 'three';
import {V} from './motion.js';
import {clamp} from '@arcforge2/core';
import {compileSkinLinks} from './skin-links.js';
export {compileSkinLinks,inverseSkinMatrix,bindSkinOrder} from './skin-links.js';

// The same piecewise linear shape-key drivers run in Blender and the game.
export function kneeWeights(weights,angles,bend){
 weights.fill(0);
 const j=angles.findIndex(a=>bend<=a);
 if(j<0){weights[angles.length-1]=1;return}
 const start=j===0?0:angles[j-1],k=clamp((bend-start)/(angles[j]-start),0,1);
 weights[j]=k;if(j>0)weights[j-1]=1-k;
}

// One descriptor per compatible rig. Geometry is shared only inside this type.
export function createSkinType({layout,packed,pilotMaterials,HandRig,HairRig,exclude=[],twistChains=[],compiledLinks=false}){
// Read the geometry, rest transforms and four normalized influences from
// Blender's editable meshes once. Keep one shared GPU buffer per material.
let buffers=null;
const id=layout.joints.map(j=>j[0]);
const excluded=new Set(exclude.map(n=>id.indexOf(n)).filter(i=>i>=0));
const boneIndex=Object.fromEntries(id.map((n,i)=>[n,i]));
const matrices=()=>id.map(()=>new T.Matrix4());
// Roll guides are sampled between two frames sharing the same bind pivot.
// Interpolation is in joint space, before linear skinning. The guide's
// own rest offset is reapplied so every ring follows the same anatomical axis.
const rollGuides=twistChains.map(({from,to,bones,preserveRadius=false})=>{
 const a=boneIndex[from],b=boneIndex[to];
 if(a===undefined||b===undefined)throw Error('Missing twist driver '+from+' / '+to);
 const bind=new T.Matrix4().fromArray(layout.joints[a][2]);
 const members=bones.map((key,i)=>{
   const j=boneIndex[key];
   if(j===undefined)throw Error('Missing twist guide '+key);
   const inverse=new T.Matrix4().fromArray(layout.joints[j][2]);
   return {j,offset:bind.clone().multiply(inverse.invert()),t:(i+1)/(bones.length+1)};
 });
 return {a,b,members,preserveRadius};
});
const firstPoint=V(),lastPoint=V(),firstSize=V(),lastSize=V();
const firstFrame=new T.Quaternion(),lastFrame=new T.Quaternion();
function driveRolls(world){
 for(const {a,b,members,preserveRadius} of rollGuides){
   world[a].decompose(firstPoint,firstFrame,firstSize);
   world[b].decompose(lastPoint,lastFrame,lastSize);
   // Linear blending between two roll frames narrows a circular ring
   // by cos(half the angular gap). Correct just the intermediate guides
   // perpendicular to the Y axis. The rigid ends and segment length stay put.
   const theta=preserveRadius?firstFrame.angleTo(lastFrame)/(members.length+1):0;
   const compensate=1+Math.min(.0097,1.058*(1/Math.cos(theta*.5)-1));
   for(const {j,t,offset} of members){
     point.lerpVectors(firstPoint,lastPoint,t);
     tipScale.lerpVectors(firstSize,lastSize,t);
     tipScale.x*=compensate;tipScale.z*=compensate;
     half.slerpQuaternions(firstFrame,lastFrame,t);
     world[j].compose(point,half,tipScale).multiply(offset);
   }
 }
}
const createBones=()=>{
 const bones=id.map(name=>{const b=new T.Bone();b.name=name;b.matrixAutoUpdate=false;return b});
 const inverse=layout.joints.map(([,parent,values],i)=>{
    if(parent>=0)bones[parent].add(bones[i]);
    return new T.Matrix4().fromArray(values)
 });
 return new T.Skeleton(bones,inverse);
};
function skinBuffers(){
 if(buffers)return buffers;
 const bytes=typeof packed==='string'?Uint8Array.from(atob(packed),v=>v.charCodeAt(0)):packed;
 const dv=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 let offset=0;
 if(bytes.byteLength!==layout.bytes)throw new Error('Invalid pilot mesh length');
 buffers=layout.parts.map(([kind,vCount,nIndices,fold])=>{
   const pos=new Float32Array(vCount*3),nor=new Float32Array(vCount*3),col=new Float32Array(vCount*3);
   const js=new Uint8Array(vCount*4),ws=new Uint8Array(vCount*4);
   for(let i=0;i<vCount;i++,offset+=20){
      for(let j=0;j<3;j++){
        pos[3*i+j]=dv.getInt16(offset+j*2,true)/15000;
        nor[3*i+j]=dv.getInt8(offset+6+j)/127;
        col[3*i+j]=(bytes[offset+9+j]/255)**2;
      }
      for(let k=0;k<4;k++){
        js[i*4+k]=bytes[offset+12+k];ws[i*4+k]=bytes[offset+16+k];
      }
   }
   const g=new T.BufferGeometry();
   for(const [key,val,width] of [['position',pos,3],['normal',nor,3],['color',col,3],['skinIndex',js,4],['skinWeight',ws,4]])
     g.setAttribute(key,new T.BufferAttribute(val,width,key==='skinWeight'));
   g.setIndex(new T.BufferAttribute(new Uint16Array(bytes.buffer,bytes.byteOffset+offset,nIndices),1));
   offset+=nIndices*2;
   if(fold){
     const delta=[],surface=[];
     for(const degrees of fold.angles){
        const p=new Float32Array(pos.length),n=new Float32Array(nor.length);
        for(const [,at,size] of fold.sections){
           const end=(at+size)*3;
           for(let v=at*3;v<end;v++,offset+=2)p[v]=dv.getInt16(offset,true)*1e-5;
           for(let v=at*3;v<end;v++,offset++)n[v]=dv.getInt8(offset)/127-nor[v];
        }
        const a=new T.BufferAttribute(p,3),b=new T.BufferAttribute(n,3);
        a.name=b.name=fold.side+'_Knee_'+String(degrees).padStart(3,'0');delta.push(a);surface.push(b);
     }
     g.morphAttributes.position=delta;g.morphAttributes.normal=surface;
     g.morphTargetsRelative=true;
   }
   if(kind==='hair'&&layout.fibreStream){
     const data=new Float32Array(vCount*3),tangent=new Float32Array(vCount*3);
     for(let i=0;i<vCount;i++,offset+=6){
        data[3*i]=dv.getInt8(offset)/127;data[3*i+1]=bytes[offset+1]/255;data[3*i+2]=bytes[offset+2]/48;
        for(let j=0;j<3;j++)tangent[i*3+j]=dv.getInt8(offset+3+j)/127;
     }
     g.setAttribute('fiber',new T.BufferAttribute(data,3));g.setAttribute('strandAxis',new T.BufferAttribute(tangent,3));
   }
   if(offset%2)offset++;
   if(excluded.size){
     // Rigid attachments are separate triangles. Keep the same attributes
     // and knee morphs so the unarmed outfit shares the authored rest pose.
     const keep=[],index=g.index.array;
     for(let k=0;k<index.length;k+=3){
       if([0,1,2].some(i=>excluded.has(js[4*index[k+i]])))continue;
       keep.push(index[k],index[k+1],index[k+2]);
     }
     g.setIndex(keep);
   }
   return {g,kind,fold}
 });
 if(offset!==bytes.byteLength)throw Error('Invalid skin record');
 return buffers;
}
const identity=new T.Matrix4();
function attach(group,skeleton,mats,material){
 const folded=[];group.add(skeleton.bones[0]);
 for(const {kind,g,fold} of skinBuffers()){
    const solid=kind!=='led'&&kind!=='energy';
    if(!g.index.count||material&&!solid)continue;
    const layer=(m,outline=false)=>{
       const item=new T.SkinnedMesh(g,m);
       item.name='Q07.'+(outline?'edge':kind);
       item.bind(skeleton,identity);item.frustumCulled=false;
       if(fold)folded.push({weights:item.morphTargetInfluences,tag:fold.side==='Right'?'R':'L',angles:fold.angles});
       item.renderOrder=material?3:0;
       item.castShadow=!outline&&!material&&solid;
       item.receiveShadow=!!m.isMeshStandardMaterial;
       group.add(item)
    };
    layer(material||mats[kind]);
    if(!material&&solid&&kind!=='trim')layer(mats.edge,true);
 }
 return folded;
}
const unitScale=V(1,1,1);
const limbNames=['Right','Left'].map((name,i)=>({name,tag:i?'L':'R'}));
const half=new T.Quaternion(),point=V(),change=V(),tipScale=V();
const secondaries=layout.joints.filter(([n])=>n.endsWith('Volume')).map(([n])=>{
 const s=n.startsWith('Left')?'L':'R';
 return [n,s,n.includes('Elbow')];
});
let commonFace=null;
class FlightSkin{
 constructor(){
   this.root=new T.Group();
   this.mats={
     enamel:new T.MeshStandardMaterial({vertexColors:true}),glass:new T.MeshStandardMaterial({vertexColors:true}),
     weave:new T.MeshStandardMaterial({vertexColors:true}),
     trim:new T.MeshStandardMaterial({vertexColors:true,metalness:.54,roughness:.32,side:T.DoubleSide}),
     led:new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,side:T.DoubleSide}),
     energy:new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,side:T.DoubleSide})
   };
   pilotMaterials(this.mats,commonFace);
   commonFace=this.mats.face.uniforms.decal.value;
   this.skeleton=createBones();this.folds=attach(this.root,this.skeleton,this.mats);
   this.hands=new HandRig();this.hairRig=new HairRig();
   this.world=matrices();this.inverses=matrices();
   this.writeLinks=compiledLinks?compileSkinLinks(this.skeleton,this.world,this.inverses,layout.joints):null;
   this.writeTransform=(n,p,q,k=unitScale)=>this.world[boneIndex[n]].compose(p,q,k);
 }
 echo(node,mat){
   const skeleton=createBones(),folds=attach(node,skeleton,null,mat);
   return {
    capture:()=>{
       for(let i=0;i<id.length;i++)skeleton.bones[i].matrix.copy(this.skeleton.bones[i].matrix);
       for(const {weights,tag} of folds){
          const source=this.folds.find(f=>f.tag===tag);
          for(let i=0;i<weights.length;i++)weights[i]=source.weights[i];
       }
    },
    release:()=>skeleton.dispose()
   }
 }
 set(s,cold,a,clock,dt,menu){
   const set=this.writeTransform;
   set('Hips',s.base,s.hipsQ);set('Spine',s.waist,s.spineQ);
   set('Chest',s.chest,s.bodyQ);set('Neck',s.neck,s.headQ);set('Head',s.head,s.headQ);
   for(const {name,tag} of limbNames){
      const leg=tag==='L'?s.left:s.right,arm=tag==='L'?s.o:s.a;
      set(name+'UpperArm',arm.sh,s.frames['arm'+tag]);
      set(name+'LowerArm',arm.elbow,s.frames['fore'+tag]);
      set(name+'Hand',arm.hand,s.frames['hand'+tag]||s.frames['fore'+tag]);
      set(name+'UpperLeg',leg.hip,s.frames['thigh'+tag]);
      set(name+'LowerLeg',leg.knee,s.frames['shin'+tag]);
      set(name+'Foot',leg.ankle,leg.q);
   }
   for(const {weights,angles,tag} of this.folds){
      kneeWeights(weights,angles,s.frames['thigh'+tag].angleTo(s.frames['shin'+tag])*180/Math.PI);
   }
   for(const [name,tag,elbow] of secondaries){
      const pivot=elbow?(tag==='L'?s.o:s.a).elbow:(tag==='L'?s.left:s.right).knee;
      half.copy(s.frames[(elbow?'arm':'thigh')+tag]).slerp(s.frames[(elbow?'fore':'shin')+tag],.5);
      set(name,pivot,half);
   }
   this.hands.animate(s,a,clock,dt,menu,set);
   if(rollGuides.length)driveRolls(this.world);
   if(boneIndex.RightElbowVolume!==undefined&&!a.freeHands){
     const right=this.hands.track[0];
     set('RightElbowVolume',right.elbow,half.copy(right.armQ).slerp(right.foreQ,.5));
   }
   this.hairRig.animate(s,a,clock,dt,menu,set);
   point.copy(s.mount);
   if(s.seat>.15)point.add(change.copy(s.a.hand).sub(s.grip).clampLength(0,.11));
   set('Dock',point,s.axisQ);
   // The palm socket keeps a constant cross-section. Only the light
   // effect collapses into the mount during the return animation.
   set('LightStroke',s.a.hand,a.freeHands?s.frames.stroke:this.hands.stroke);
   if(a.freeHands)set('LightField',s.a.hand,s.frames.stroke);
   else set('LightField',point.copy(s.a.hand).addScaledVector(this.hands.axis,.112*s.seat),this.hands.stroke,tipScale.set(1,1-.999*s.seat,1));
   if(this.writeLinks)this.writeLinks();
   else for(let i=0;i<id.length;i++){
      const parent=layout.joints[i][1],b=this.skeleton.bones[i];
      this.inverses[i].copy(this.world[i]).invert();
      if(parent>=0)b.matrix.multiplyMatrices(this.inverses[parent],this.world[i]);
      else b.matrix.copy(this.world[i]);
      b.matrixWorldNeedsUpdate=true;
   }
   this.mats.energy.color.set(cold?0x8ae9ff:0xffbb65);
 }
 dispose(){this.modularSkin?.dispose();this.skeleton.dispose()}
}
return {FlightSkin,skinBuffers};
}
