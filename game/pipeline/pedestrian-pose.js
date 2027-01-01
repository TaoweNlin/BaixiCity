import {Matrix4,SkinnedMesh,AttachedBindMode} from 'three'

// Street bodies are rigid transforms and use diagonal grading at bind
// time. Keep all 67 joints. A root-only visibility test decides whether
// the current pose is used by the colour pass or any shadow cascade.
export function streetPose(actor){
 const rig=actor?.rig,hip=rig?.top,sk=rig?.skeleton
 if(!hip||!sk||hip!==sk.bones[0]||sk.bones.length!==hip.bxDrawJoints?.length)return
 for(let i=0;i<sk.bones.length;i++){
    const b=sk.bones[i],v=sk.boneInverses[i].elements
    if(b!==hip.bxDrawJoints[i]||b.matrixAutoUpdate||!b.matrixWorldAutoUpdate||
       v[1]||v[2]||v[3]||v[4]||v[6]||v[7]||v[8]||v[9]||v[11]||v[15]!==1)return
 }
 const pose={sample:0,frame:-1,version:0,pending:false,
    parent:new Matrix4(),hip:new Matrix4(),inverse:new Matrix4(),chain:sk.bones,
    local:rig.poseStream?.palette??new Float32Array(rig.list.length*16),data:rig.list,head:rig.map.head,stream:rig.poseStream,
    sk,refreshed:-1,prepare,complete,writeLocal,bind:bindBody,bindSet,ensure:rig.ensureLinks}
 // Readback tools, GLB export and direct world-space queries must
 // still see exact parent-relative bone matrices after a native frame.
 if(rig.ensureLinks){
    const world=hip.updateMatrixWorld,query=hip.updateWorldMatrix
    hip.updateMatrixWorld=function(force){
       rig.ensureLinks()
       return world.call(this,force)
    }
    hip.updateWorldMatrix=function(...args){
       rig.ensureLinks()
       return query.apply(this,args)
    }
 }
 hip.bxStreetPose=sk.bxStreetPose=sk.bxPalettePose=pose
 sk.bxWriteResident=writeGraded
 sk.bxWritten=-1
 return pose
}

function prepare(hip,lazy){
 this.packable=true
 const parent=hip.parent.matrixWorld
 if(this.sample!==this.frame||hip.matrixWorldNeedsUpdate||!this.parent.equals(parent)||!this.hip.equals(hip.matrixWorld)){
    this.frame=this.sample;this.version++
    hip.matrixWorld.multiplyMatrices(parent,hip.matrix);hip.matrixWorldNeedsUpdate=false
    this.hip.copy(hip.matrixWorld)
    if(!this.parent.equals(parent)){
       this.parent.copy(parent);this.inverse.copy(parent).invert()
    }
    this.pending=true
 }
 if(!lazy&&this.pending)this.complete()
}
function complete(){
 if(!this.pending)return
 this.ensure?.()
 this.chain[0].matrixWorldNeedsUpdate=false
 const bones=this.chain
 for(let j=1;j<bones.length;j++){
    const b=bones[j]
    b.matrixWorld.multiplyMatrices(b.parent.matrixWorld,b.matrix)
    b.matrixWorldNeedsUpdate=false
 }
 this.pending=false
}
const update=SkinnedMesh.prototype.updateMatrixWorld
function bindSet(owner,accept){
 const list=owner.children
 if(!list.length||!this.parent.equals(owner.matrixWorld))return 0
 for(let i=0;i<list.length;i++){
   const o=list[i]
   if(!o.visible)continue
   if(o.skeleton!==this.sk||!o.isSkinnedMesh||o.parent!==owner||!o.matrixWorldAutoUpdate||
      !o.matrixAutoUpdate||o.bindMode!==AttachedBindMode||o.children.length||o.updateMatrixWorld!==update)return i
   const p=o.position,q=o.quaternion,s=o.scale
   if(p.x||p.y||p.z||q.x||q.y||q.z||q.w!==1||s.x!==1||s.y!==1||s.z!==1)return i
   o.matrix.identity()
   o.matrixWorld.copy(this.parent)
   o.matrixWorldNeedsUpdate=false
   o.bindMatrixInverse.copy(this.inverse)
   accept(o)
 }
 return list.length
}
function bindBody(o){
 if(!o.matrixWorldAutoUpdate||!o.matrixAutoUpdate||o.bindMode!==AttachedBindMode||
   o.children.length||o.updateMatrixWorld!==update||!this.parent.equals(o.parent.matrixWorld))return false
 const p=o.position,q=o.quaternion,s=o.scale
 if(p.x||p.y||p.z||q.x||q.y||q.z||q.w!==1||s.x!==1||s.y!==1||s.z!==1)return false
 o.matrix.identity()
 o.matrixWorld.copy(this.parent)
 o.matrixWorldNeedsUpdate=false
 o.bindMatrixInverse.copy(this.inverse)
 return true
}
// Keep the skeletal blend in local metres. Only the model matrix carries
// kilometre-scale coordinates. The same data feeds the colour, velocity,
// ink and shadow passes. Rigid movement does not invalidate this palette.
function writeLocal(){
 if(this.stream?.active)this.refreshed=this.frame
 if(this.refreshed!==this.frame){
    const {data,local}=this
    const inverse=this.sk.boneInverses
    for(let j=0,t=0;j<data.length;j++,t+=16){
       const o=data[j],v=inverse[j].elements
       const x=v[12],y=v[13],z=v[14],sx=v[0],sy=v[5],sz=v[10]
       if(o.unpacked){
          // Fuse rigid composition and inverse bind in double precision.
          // The last store remains the only Float32 rounding in this path.
          const q=o.q,p=o.pos
          const a=q.x,b=q.y,c=q.z,d=q.w,aa=a+a,bb=b+b,cc=c+c
          const m0=1-(b*bb+c*cc),m1=a*bb+d*cc,m2=a*cc-d*bb
          const m4=a*bb-d*cc,m5=1-(a*aa+c*cc),m6=b*cc+d*aa
          const m8=a*cc+d*bb,m9=b*cc-d*aa,m10=1-(a*aa+b*bb)
          local[t]=m0*sx;local[t+1]=m1*sx;local[t+2]=m2*sx
          local[t+4]=m4*sy;local[t+5]=m5*sy;local[t+6]=m6*sy
          local[t+8]=m8*sz;local[t+9]=m9*sz;local[t+10]=m10*sz
          local[t+12]=m0*x+m4*y+m8*z+p.x
          local[t+13]=m1*x+m5*y+m9*z+p.y
          local[t+14]=m2*x+m6*y+m10*z+p.z
          local[t+15]=1
          continue
       }
       const m=(o.pose??o.matrix).elements
       local[t]=m[0]*sx;local[t+1]=m[1]*sx;local[t+2]=m[2]*sx
       local[t+4]=m[4]*sy;local[t+5]=m[5]*sy;local[t+6]=m[6]*sy
       local[t+8]=m[8]*sz;local[t+9]=m[9]*sz;local[t+10]=m[10]*sz
       local[t+12]=m[0]*x+m[4]*y+m[8]*z+m[12]
       local[t+13]=m[1]*x+m[5]*y+m[9]*z+m[13]
       local[t+14]=m[2]*x+m[6]*y+m[10]*z+m[14]
       local[t+15]=1
    }
    this.refreshed=this.frame
 }
 if(this.pending)this.head.b.matrixWorld.multiplyMatrices(this.parent,this.head.matrix)
 return this.local
}
// Match the order of Matrix4.multiplyMatrices. Keep the complete scaled
// inverse bind at each joint, including differently sized palms and shoes.
function writeGraded(out,offset){
 const {bones,boneInverses}=this
 for(let j=0,t=offset;j<bones.length;j++,t+=16){
    const m=bones[j].matrixWorld.elements,v=boneInverses[j].elements
    const x=v[12],y=v[13],z=v[14],sx=v[0],sy=v[5],sz=v[10]
    out[t]=m[0]*sx;out[t+1]=m[1]*sx;out[t+2]=m[2]*sx;out[t+3]=0
    out[t+4]=m[4]*sy;out[t+5]=m[5]*sy;out[t+6]=m[6]*sy;out[t+7]=0
    out[t+8]=m[8]*sz;out[t+9]=m[9]*sz;out[t+10]=m[10]*sz;out[t+11]=0
    out[t+12]=m[0]*x+m[4]*y+m[8]*z+m[12]
    out[t+13]=m[1]*x+m[5]*y+m[9]*z+m[13]
    out[t+14]=m[2]*x+m[6]*y+m[10]*z+m[14]
    out[t+15]=1
 }
}
