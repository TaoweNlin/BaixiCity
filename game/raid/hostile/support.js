import {Vector3} from 'three'

// Extract the lower support contour of the actual shoes supplied by the
// wardrobe. A sole lives in the graded ankle or toe frame. A small 2D hull
// is enough for the ankle's pitch and avoids per-frame CPU skinning.
function chain(points){
 const list=[]
 for(const p of points){
   while(list.length>1){
     const a=list[list.length-2],b=list[list.length-1]
     if((b.z-a.z)*(p.y-a.y)>(b.y-a.y)*(p.z-a.z)+1e-9)break
     list.pop()
   }
   list.push(p)
 }
 return list
}
const hull=points=>{
 points.sort((a,b)=>a.z-b.z||a.y-b.y)
 return chain(points)
}
export function shoeSupport(citizen){
 const {map,skeleton}=citizen.rig
 const capture={}
 for(const s of [-1,1]){
   capture[map['foot'+s].id]=[]
   capture[map['toe'+s].id]=[]
 }
 const p=new Vector3()
 for(const mesh of citizen.group.draws){
   if(mesh.material.side===1||!mesh.geometry.name.endsWith('/ bottoms'))continue
   const {position,skinIndex}=mesh.geometry.attributes
   for(let i=0;i<position.count;i++){
     const id=skinIndex.getX(i),bin=capture[id]
     if(!bin)continue
     p.fromBufferAttribute(position,i).applyMatrix4(mesh.bindMatrix).applyMatrix4(skeleton.boneInverses[id])
     if(p.y<.016)bin.push(p.clone())
   }
 }
 const footprints={}
 for(const s of [-1,1]){
   const toe=map['toe'+s]
   const foot=hull(capture[map['foot'+s].id]),tip=hull(capture[toe.id])
   const guide=(q,t)=>{
      let low=0
      guide.mark=null
      for(const v of foot){
         const y=p.copy(v).applyQuaternion(q).y
         if(y<low){low=y;guide.mark=v;guide.joint=0}
      }
      const bottom=p.copy(toe.offset).applyQuaternion(q).y
      for(const v of tip){
         const y=p.copy(v).applyQuaternion(t).y+bottom
         if(y<low){low=y;guide.mark=v;guide.joint=1}
      }
      return .00072-low
   }
   footprints[s]=guide
 }
 return footprints
}
