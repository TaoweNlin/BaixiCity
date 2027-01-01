import {joint as fitPivot} from './head-fit.js'
import * as T from 'three'
import {handMarkers} from './hands.js'
import {sides,styleOf,vectorFor} from './core.js'
import {PosePoint,PoseRotation} from './kinematics/views.js'
const scale=new T.Vector3(1,1,1)

// Contact shapes keep live Matrix4 references. The renderer can write a
// palette directly from position and rotation for every other joint. A
// one-time inspection opts the requested matrix back into eager updates.
class SkinJoint {
 constructor(key,id,parent,rest,point){
   this.key=key;this.id=id;this.parent=parent;this.rest=rest;this.point=point
 }
 evaluate(){
   if(this.unpacked||this.watchers&&this.revision!==this.watchers.revision){
      this.unpacked=false
      this.pose.compose(this.pos,this.q,scale)
      if(this.watchers)this.revision=this.watchers.revision
   }
   return this.pose
 }
 get matrix(){
   if(!this.observed&&this.watchers)this.watchers.push(this)
   this.observed=true
   return this.evaluate()
 }
}

// All roles consume the same hierarchy and expose the same animation paths.
// Additional charts can change joint origins without rewriting any curves.
export function rigMap(profile){
 const p=styleOf(profile),F=p.F
 const map={},list=[]
 function add(key,parent,point){
    if(key in map||parent&&!map[parent])throw Error('Invalid joint order '+key)
    if(/^(fringe|nape|sweep)/.test(key))point=fitPivot(p,point)
    const rest=vectorFor(p,...point)
    const j=new SkinJoint(key,list.length,parent==null?-1:map[parent].id,rest,point)
    list.push(j);map[key]=j
 }
 add('hip',null,[0,p.hip[1],p.hip[2]])
 add('spine','hip',p.spine)
 add('chest','spine',p.chest)
 add('neck','chest',p.neck)
 add('head','neck',p.head)
 add('nape','head',[0,F?113:81,-23])
 add('fringe','head',[0,F?72:52,48])
 for(const s of sides){
   const at=key=>[p[key][0]*s,...p[key].slice(1)]
   add('thigh'+s,'hip',at('hip'))
   add('knee'+s,'thigh'+s,at('knee'))
   add('patella'+s,'thigh'+s,at('knee'))
   add('foot'+s,'knee'+s,at('foot'))
   add('toe'+s,'foot'+s,at('toe'))
   add('arm'+s,'chest',at('arm'))
   add('elbow'+s,'arm'+s,at('elbow'))
   add('joint'+s,'arm'+s,at('elbow'))
   add('hand'+s,'elbow'+s,at('hand'))
   add('cuff'+s,'elbow'+s,at('hand'))
   add('sweep'+s,'head',[(F?47:39)*s,F?110:84,15])
   handMarkers(p,s,add)
 }
 return {map,list,spec:p}
}
export function buildRig(profile,grade){
 const data=rigMap(profile),{list,map}=data
 if(grade){
    data.spec=grade.spec
    for(const o of list){
       o.template=o.rest;o.fit=grade.shape(o.key)
       o.rest=grade.point(o.rest,o.key)
    }
 }
 const slab=new Float64Array(list.length*8),watchers=[]
 watchers.revision=0
 const b=list.map(o=>{
   const bone=new T.Bone()
   bone.name=o.key==='head'?'Head':o.key
   bone.matrixAutoUpdate=false
   o.b=bone;o.i=o.id
   o.watchers=/^(meta|kn|ph|dip|thenar|thumb|thigh|patella|foot|toe|arm|elbow|joint|hand|cuff)/.test(o.key)?watchers:null
   o.pos=o.watchers?new PosePoint(slab,o.id*8,o.rest):o.rest.clone()
   o.q=o.watchers?new PoseRotation(slab,o.id*8+4):new T.Quaternion()
   o.pose=new T.Matrix4();o.inverse=new T.Matrix4();o.unpacked=false;o.observed=false;o.probe=false;o.revision=0
   o.offset=o.rest.clone()
   if(o.parent>=0){
      const parent=list[o.parent];parent.b.add(bone)
      o.offset.sub(parent.rest)
   }
   return bone
 })
 const skeleton=new T.Skeleton(b,list.map(o=>{
   const base=o.template??o.rest
   const inverse=new T.Matrix4().makeTranslation(-base.x,-base.y,-base.z)
   if(o.fit)inverse.premultiply(new T.Matrix4().makeScale(...o.fit))
   return inverse
 }))
 // The solver already works in character space. When the native renderer
 // consumes those exact transforms, avoid decomposing them into 67 parent
 // links only to multiply the chain back together. Other consumers can
 // request the usual Three hierarchy at any point, including between draws.
 let localOnly=false,waiting=false
 function links(o){
   const matrix=o.evaluate()
   o.inverse.copy(matrix).invert()
   if(o.parent>=0)o.b.matrix.multiplyMatrices(list[o.parent].inverse,matrix)
   else o.b.matrix.copy(matrix)
   o.b.matrixWorldNeedsUpdate=true
 }
 function ensureLinks(){
   if(!waiting)return
   for(let i=0;i<list.length;i++)links(list[i])
   waiting=false
 }
 function useLocalOnly(value){
   localOnly=value
   if(!value)output.deferProbes=false
 }
 function commit(o){
   o.unpacked=localOnly&&!o.observed&&(!o.probe||output.deferProbes)&&o.parent>=0
   if(!o.unpacked){
      o.pose.compose(o.pos,o.q,scale)
      if(o.watchers)o.revision=o.watchers.revision
   }
   if(localOnly){
      waiting=true
      if(o.parent<0){
         o.b.matrix.copy(o.pose)
         o.b.matrixWorldNeedsUpdate=true
      }
   }else if(waiting)ensureLinks()
   else links(o)
 }
 function set(name,pos,q){
   return setJoint(map[name],pos,q)
 }
 function setJoint(o,pos,q){
   o.pos.copy(pos);o.q.copy(q)
   commit(o)
   return o
 }
 function link(name,q=null){
   return linkJoint(map[name],q)
 }
 function linkJoint(o,q){
   const parent=list[o.parent]
   o.pos.copy(o.offset).applyQuaternion(parent.q).add(parent.pos)
   if(q)o.q.copy(q);else o.q.copy(parent.q)
   commit(o)
   return o
 }
 function reference(){
   if(output.poseStream)output.poseStream.active=false
   for(const o of list){o.pos.copy(o.rest);o.q.identity();commit(o)}
 }
 const output={...data,bones:map,skeleton,top:b[0],set,setJoint,link,linkJoint,reference,useLocalOnly,ensureLinks,slab,watchers,
   get packing(){return localOnly},poseStream:null,deferProbes:false}
 reference()
 return output
}
