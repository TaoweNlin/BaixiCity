import {Bone,Matrix4,Quaternion,Vector3} from 'three'

// Four real skin influences per vertex. Insert a short arc of auxiliary
// transforms *between* two anatomical joints instead of letting a wide
// rotation crush the surface at a two-matrix linear blend. The original
// rest matrices, topology and other outfits stay independent of this fit.
const routes=[
 ['Chest','RightUpperArm','RightDeltoid',.82],
 ['Chest','LeftUpperArm','LeftDeltoid',.82],
 ['Hips','RightUpperLeg','RightHipFold',.62],
 ['Hips','LeftUpperLeg','LeftHipFold',.62],
 ['Hips','Spine','Lumbar',.52],
 ['Spine','Chest','Thoracic',.47],
]
const matrix=()=>new Matrix4()
const vec=()=>new Vector3()
const quat=()=>new Quaternion()

export function relayBridges(rig){
 const sk=rig.skeleton,bones=sk.bones
 const names=new Map(bones.map((b,i)=>[b.name,i]))
 const groups=routes.map(([a,b,name,strength])=>{
   const parent=names.get(a),child=names.get(b)
   if(parent==null||child==null)throw Error('Missing garment joint '+name)
   const pivot=vec().setFromMatrixPosition(sk.boneInverses[child].clone().invert())
   // The sleeve cap starts over halfway along the body-to-arm blend.
   // Subdivide its loaded sector. All intervals are binary fractions,
   // so conversion from byte weights is exact even on a four-way seam.
   const knots=name.endsWith('Deltoid')?[0,4,5,6,8]:[0,2,4,6,8]
   const slots=[parent]
   for(let i=1;i<4;i++){
     const joint=new Bone()
     joint.name=name+i;joint.matrixAutoUpdate=false
     bones[0].add(joint);slots.push(bones.length);bones.push(joint)
     sk.boneInverses.push(matrix());rig.world.push(matrix());rig.inverses.push(matrix())
   }
   slots.push(child)
   return {parent,child,pivot,slots,strength,knots}
 })
 if(bones.length>255)throw Error('Relay skin palette out of range')
 sk.boneMatrices=new Float32Array(bones.length*16)
 // Keep the exact source byte sum. Select the pair with greatest
 // overlap so multi-way blends at the inseam retain the other thigh.
 function paint(g){
   const {skinIndex:index,skinWeight:weights}=g.attributes
   if(!index||weights.array.BYTES_PER_ELEMENT!==1||!weights.normalized)throw Error('Expected four packed influences')
   const j=index.array,w=weights.array
   const hip=names.get('Hips'),R=names.get('RightUpperLeg'),L=names.get('LeftUpperLeg')
   for(let i=0;i<j.length;i+=4){
     // The central seat panel shares BOTH thighs. Do not switch helpers
     // at the centre line. Split its hip mass proportionally and preserve
     // each leg's quantised contribution exactly with two neighbours.
     let h=0,r=0,l=0
     for(let n=i;n<i+4;n++){
       if(j[n]===hip)h+=w[n]
       if(j[n]===R)r+=w[n]
       if(j[n]===L)l+=w[n]
     }
     if(h&&l&&r&&h+r+l===255){
       const mass=Math.round(255*r/(r+l))
       for(let side=0;side<2;side++){
         const m=side?255-mass:mass,child=side?l:r,slot=groups[2+side].slots
         const k=i+side*2,a=Math.min(3,Math.floor(child*4/m))
         const b=child*4-a*m
         j[k]=slot[a];j[k+1]=slot[a+1]
         w[k]=m-b;w[k+1]=b
       }
       continue
     }
     let best=0,p=0,q=0,route=null
     for(const group of groups){
       let left=-1,right=-1
       for(let n=i;n<i+4;n++){
          if(!w[n])continue
          if(j[n]===group.parent)left=n
          if(j[n]===group.child)right=n
       }
       if(left<0||right<0)continue
       const amount=w[left]*w[right]*group.strength
       if(amount>best){best=amount;route=group;p=left;q=right}
     }
     if(!route)continue
     const total=w[p]+w[q],fraction=w[q]*8,s=route.knots
     const a=fraction<s[1]*total?0:fraction<s[2]*total?1:fraction<s[3]*total?2:3
     const v=(fraction-s[a]*total)/(s[a+1]-s[a])
     j[p]=route.slots[a];j[q]=route.slots[a+1];w[p]=total-v;w[q]=v
   }
 }
 const parent=matrix(),child=matrix(),rigid=matrix(),pa=vec(),pb=vec(),pt=vec(),size=new Vector3(1,1,1)
 const qa=quat(),qb=quat(),q=quat()
 function solve(weight){
   // Inactive guides evaluate to the original linear skinning transform
   // exactly. Under load trace a rigid arc around the anatomical pivot.
   for(const path of groups){
     const {slots,pivot,strength}=path
     parent.multiplyMatrices(rig.world[path.parent],sk.boneInverses[path.parent])
     child.multiplyMatrices(rig.world[path.child],sk.boneInverses[path.child])
     const A=parent.elements,B=child.elements
     if(weight>0){
       pa.copy(pivot).applyMatrix4(parent);pb.copy(pivot).applyMatrix4(child)
       qa.setFromRotationMatrix(parent);qb.setFromRotationMatrix(child)
     }
     const mix=weight*strength
     for(let k=1;k<=3;k++){
       const t=path.knots[k]*.125,index=slots[k],j=bones[index],w=rig.world[index],out=w.elements
       for(let n=0;n<16;n++)out[n]=A[n]+(B[n]-A[n])*t
       if(mix>0){
         q.slerpQuaternions(qa,qb,t)
         pt.copy(pivot).applyQuaternion(q).negate().addScaledVector(pa,1-t).addScaledVector(pb,t)
         rigid.compose(pt,q,size)
         for(let n=0;n<16;n++)out[n]+=(rigid.elements[n]-out[n])*mix
       }
       j.matrix.multiplyMatrices(rig.inverses[0],w)
       j.matrixWorldNeedsUpdate=true
     }
   }
 }
 return {solve,paint}
}