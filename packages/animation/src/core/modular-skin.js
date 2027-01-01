import {BufferAttribute,BufferGeometry,Matrix4,SkinnedMesh} from 'three';

// A section is [slot, endVertexExclusive]. A null slot stays on the body.
// Source parts never weld across slots. Reject a bad export at load time
// rather than leave a triangle stretching from a sleeve into a collar.
export function skinSection(source,sections,include,onRemap){
 const count=source.attributes.position.count;
 const index=source.index?.array;
 if(!index||index.length%3||source.groups.length)throw Error('Expected one indexed material per skin batch');
 const remap=new Int32Array(count).fill(-1),spans=[];
 let start=0,n=0;
 for(const [name,end] of sections){
   if(!Number.isInteger(end)||end<=start||end>count)throw Error('Invalid skin section '+name);
   if(include(name)){
     spans.push([start,end]);
     for(let j=start;j<end;j++)remap[j]=n++;
   }
   start=end;
 }
 if(start!==count)throw Error('Incomplete skin section table, expected '+count+' vertices');
 if(!n)return null;
 if(n===count)return source;
 let size=0;
 for(let j=0;j<index.length;j+=3){
   const a=remap[index[j]]>=0;
   if(a!==(remap[index[j+1]]>=0)||a!==(remap[index[j+2]]>=0))throw Error('Skin triangle spans incompatible slots');
   if(a)size+=3;
 }
 const ids=n<65536?new Uint16Array(size):new Uint32Array(size);
 for(let j=0,k=0;j<index.length;j++)if(remap[index[j]]>=0)ids[k++]=remap[index[j]];
 const copy=attr=>{
   if(attr.count!==count||attr.isInterleavedBufferAttribute)throw Error('Expected packed per-vertex attributes');
   const width=attr.itemSize,data=new attr.array.constructor(n*width);
   let k=0;
   for(const [a,b] of spans){data.set(attr.array.subarray(a*width,b*width),k);k+=(b-a)*width}
   const out=new BufferAttribute(data,width,attr.normalized);
   out.name=attr.name;out.gpuType=attr.gpuType;
   return out;
 };
 const g=new BufferGeometry();
 g.name=source.name;g.setIndex(new BufferAttribute(ids,1));
 for(const [key,attr] of Object.entries(source.attributes))g.setAttribute(key,copy(attr));
 for(const [key,attrs] of Object.entries(source.morphAttributes))g.morphAttributes[key]=attrs.map(copy);
 g.morphTargetsRelative=source.morphTargetsRelative;
 onRemap?.(remap);
 return g;
}

const identity=new Matrix4();
// Bind a separately authored, rest-space garment. A bone table allows an
// artist to export just the joints in use, in a different palette order.
// All render layers and corrective drivers share the actor's own pose.
export function bindGarment(rig,geometry,{name='garment',material=rig.mats.paint,edge=null,
 joints=null,weights,shadow=true,order=0,own=true}={}){
 const skin=geometry.attributes.skinIndex,weight=geometry.attributes.skinWeight;
 const count=geometry.attributes.position?.count;
 if(!count||skin?.count!==count||weight?.count!==count||skin.itemSize!==4||weight.itemSize!==4)
   throw Error('Garment needs four skin weights per vertex');
 let g=geometry;
 const bones=rig.skeleton.bones;
 if(joints){
   const named=new Map(bones.map((b,j)=>[b.name,j]));
   const map=joints.map(key=>{
     if(!named.has(key))throw Error('Unbound garment joint '+key);
     return named.get(key);
   });
   const indices=bones.length>256?new Uint16Array(count*4):new Uint8Array(count*4);
   for(let j=0;j<indices.length;j++){
     if(map[skin.array[j]]==null&&weight.array[j])throw Error('Missing garment palette entry');
     indices[j]=map[skin.array[j]]??0;
   }
   g=own?geometry:geometry.clone();
   g.setAttribute('skinIndex',new BufferAttribute(indices,4));
 }
 const items=[];
 for(const mat of [material,edge]){
   if(!mat)continue;
   const mesh=new SkinnedMesh(g,mat);
   mesh.name=name+(mat===edge?'.edge':'');mesh.castShadow=mat!==edge&&shadow;
   mesh.receiveShadow=!!mat.isMeshStandardMaterial;
   mesh.frustumCulled=false;mesh.renderOrder=order;
   mesh.bind(rig.skeleton,identity);
   if(weights)mesh.morphTargetInfluences=weights;
   rig.root.add(mesh);items.push(mesh);
 }
 let released=false;
 return {geometry:g,items,dispose(){
   if(released)return;
   released=true;
   for(const mesh of items)mesh.removeFromParent();
   if(own||g!==geometry)g.dispose();
 }};
}

// Immutable source geometry may be shared by several actors. Partitions
// are shared only for the same schema. Fitted items belong to one actor.
const partitions=new WeakMap();
function split(source,sections){
 let entries=partitions.get(source);
 if(!entries)partitions.set(source,entries=new WeakMap());
 if(!entries.has(sections))entries.set(sections,{
   body:skinSection(source,sections,key=>key==null),
   garment:skinSection(source,sections,key=>key!=null)
 });
 return entries.get(sections);
}

export class ModularSkin{
 constructor(rig,describe,original='default'){
   if(rig.modularSkin)throw Error('This rig already has a wardrobe');
   this.rig=rig;this.original=original;
   this.slots=new Set();this.batches=[];
   const byMesh=new Map();
   for(const item of rig.root.children)if(item.isSkinnedMesh&&item.skeleton===rig.skeleton){
     const source=item.geometry;
     if(!byMesh.has(source))byMesh.set(source,[]);
     byMesh.get(source).push(item);
   }
   for(const [source,items] of byMesh){
     const spec=describe(items[0],source);
     if(!spec)continue;
     const {sections}=spec;
     for(const [key] of sections)if(key!=null)this.slots.add(key);
     this.batches.push({...spec,source,items,...split(source,sections)});
   }
   for(const {items,body} of this.batches)for(const o of items){
     if(body)o.geometry=body;
     else o.removeFromParent();
   }
   this.active=null;rig.modularSkin=this;this.reset();
 }
 equip(id,{keep=[],tailor,create}={}){
   if(this.active?.id===id)return this.active.pieces;
   const selected=new Set(keep);
   for(const key of selected)if(!this.slots.has(key))throw Error('Unknown garment slot '+key);
   const rig=this.rig,parts=[];
   let pieces;
   const before=new Set(rig.root.children);
   try{
     for(const {source,items,sections,garment,editable} of this.batches){
       const original=id===this.original;
       if(!original&&!sections.some(([k])=>selected.has(k)))continue;
       let g=garment;
       if(!original){
         const input=tailor&&editable!==false?tailor(source):source;
         try{g=skinSection(input,sections,k=>selected.has(k))}
         finally{if(input!==source&&g!==input)input.dispose()}
       }
       if(!g)continue;
       const [solid,edge]=items;
       parts.push(bindGarment(rig,g,{name:id+'.'+solid.name,material:solid.material,edge:edge?.material,
         weights:solid.morphTargetInfluences,shadow:solid.castShadow,order:solid.renderOrder,
         own:g!==source&&g!==garment}));
     }
     pieces=create?.();
   }catch(error){
     for(const part of parts)part.dispose();
     const failed=new Set();
     for(const item of [...rig.root.children])if(!before.has(item)){
       item.removeFromParent();if(item.geometry)failed.add(item.geometry);
     }
     for(const g of failed)g.dispose();
     throw error;
   }
   this.release();
   this.active={id,parts,pieces};rig.skinVersion=(rig.skinVersion??0)+1;
   return pieces;
 }
 release(){
   const previous=this.active;this.active=null;
   if(!previous)return;
   previous.pieces?.dispose();
   for(const part of previous.parts)part.dispose();
 }
 reset(){this.equip(this.original)}
 dispose(){
   if(this.rig.modularSkin!==this)return;
   this.release();
   for(const {items,source} of this.batches)for(const item of items){
     item.geometry=source;if(!item.parent)this.rig.root.add(item);
   }
   this.rig.modularSkin=null;this.rig.skinVersion++;
 }
}
