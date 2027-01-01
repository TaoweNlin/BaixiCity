/*
 * Render prototypes are immutable local coordinates, independent of a scene.
 * Placements are centre-front for building fronts, centred for small props.
 * The asset entry declares this convention. JSON rotation is in degrees,
 * internal transforms in radians, all dimensions are metres.
 */
import * as T from 'three'
import {Build,PI,disposeBuilt} from '../library/kit.js'
const p=new T.Vector3()
const staticKey=q=>Object.keys(q).sort().map(k=>k+'='+q[k]).join(',')
function groupKey(b,g,m){
 const key=g.id+':'+m.id
 let group=b.batches.get(key)
 if(!group){group={geo:g,mat:m,m:[],c:[]};b.batches.set(key,group)}
 return group
}
export function compilePrototype(draw,params={}){
 const b=new Build()
 draw(b,params)
 return prototypeOf(b)
}
function prototypeOf(b){
 const items=[...b.batches.values()]
 if(b.root.children.length)throw Error('动态子对象必须通过 create() 注册')
 let triangles=0,vertices=0,instances=0
 for(const t of items){
   instances+=t.m.length
   vertices+=t.geo.attributes.position.count*t.m.length
   triangles+=(t.geo.index?.count??t.geo.attributes.position.count)*t.m.length/3
 }
 return {items,boxes:b.boxes,anchors:b.points,triangles,vertices,instances,batches:items.length}
}
export function stamp(b,proto,collisions=true){
 for(const item of proto.items){
   const batch=groupKey(b,item.geo,item.mat)
   for(let i=0;i<item.m.length;i++){
    batch.m.push(new T.Matrix4().multiplyMatrices(b.xf,item.m[i]));batch.c.push(item.c[i])
   }
 }
 if(collisions)for(const q of proto.boxes){
   p.set(q.x,q.y,q.z).applyMatrix4(b.xf)
   b.boxes.push({...q,x:p.x,y:p.y,z:p.z,yaw:(q.yaw??0)+b.yaw})
 }
 for(const q of proto.anchors){
   p.set(q.x,q.y,q.z).applyMatrix4(b.xf)
   b.points.push({...q,x:p.x,y:p.y,z:p.z,yaw:(q.yaw??0)+b.yaw})
 }
 return b
}
const finite=(v,label)=>{if(!Number.isFinite(v))throw Error('无效的 '+label);return v}
const validId=/^[a-z][a-z0-9_.-]{1,64}$/
export const registryVersion=1
// An entry can be static geometry, an animated factory or a collection of
// placements. Virtual material entries are registered by the material viewer.
export class AssetRegistry{
 constructor({capacity=288}={}){
   this.entries=new Map();this.cache=new Map();this.capacity=capacity;this.n=0
 }
 register(entry){
   const {id,name,draw,create,items}=entry
   if(!validId.test(id)||!name||this.entries.has(id))throw Error('重复或无效的资产 '+id)
   if([draw,create,items].filter(Boolean).length!==1)throw Error('资产必须有唯一的构建入口 '+id)
   this.entries.set(id,Object.freeze({origin:'中心',category:'街具',note:'',levels:1,...entry}))
   return this
 }
 list(category){return [...this.entries.values()].filter(v=>!category||category===v.category)}
 get(id){const e=this.entries.get(id);if(!e)throw Error('未注册资产 '+id);return e}
 params(e,options){
   if(!e.draw)throw Error(e.id+' 需要按场景实例化')
   const params={...e.defaults,...options}
   params.lod=Math.min(e.levels-1,Math.max(0,params.lod|0))
   if(!('seed' in params))params.seed=1
   return params
 }
 remember(key,value){
   if(this.cache.has(key))this.cache.delete(key)
   else{
     this.n++
     if(this.cache.size>=this.capacity)this.cache.delete(this.cache.keys().next().value)
   }
   this.cache.set(key,value)
   return value
 }
 shape(id,options={}){
   const e=this.get(id),params=this.params(e,options)
   const key=id+':'+staticKey(params)
   return this.remember(key,this.cache.get(key)??compilePrototype(e.draw,params))
 }
 *drawSteps(b,id,options={},collision=true){
   const e=this.get(id)
   if(!e.stages)return this.draw(b,id,options,collision)
   const params=this.params(e,options),key=id+':'+staticKey(params)
   let proto=this.cache.get(key)
   if(!proto){
      const draft=new Build()
      yield* e.stages(draft,params)
      proto=this.cache.get(key)??prototypeOf(draft)
   }
   return stamp(b,this.remember(key,proto),collision)
 }
 record(input,depth=0){
   if(depth>5)throw Error('组合资产最多嵌套五层')
   const item=typeof input==='string'?{asset:input}:input
   const e=this.get(item?.asset)
   const at=item.at??[0,0,0]
   if(!Array.isArray(at)||at.length!==3)throw Error('请为 '+item.asset+' 提供 [x,y,z] 坐标')
   at.forEach(n=>finite(n,'坐标'))
   const yaw=finite(item.yaw??0,'角度')
   const out={asset:e.id,at:[...at],yaw}
   const opts={}
   for(const [k,v] of Object.entries(item.options||{})){
    if(!Object.hasOwn(e.defaults||{},k)&&!['seed','lod'].includes(k))throw Error('不支持 '+e.id+'.'+k)
    if(typeof v==='number')finite(v,k)
    else if(!['boolean','string'].includes(typeof v)||String(v).length>60)throw Error('参数仅支持数字、文本和开关')
    opts[k]=v
   }
   if(Object.keys(opts).length)out.options=opts
   if(e.items&&!Array.isArray(e.items))throw Error('组合内容格式无效 '+e.id)
   return out
 }
 recipe(input){
   if(input?.version!==registryVersion||!Array.isArray(input?.items)||input.items.length>512)throw Error('街区配方格式或版本无效')
   return {version:registryVersion,name:String(input.name||'新街区').slice(0,80),items:input.items.map(a=>this.record(a))}
 }
 draw(b,id,options={},collision=true){return stamp(b,this.shape(id,options),collision)}
 build(recipe,{root=new T.Group(),lod=0,night=false,shadows=true}={}){
   const data=this.recipe(recipe),b=new Build(root),dynamic=[]
   let triangles=0,count=0
   const place=(node,parent,depth=0)=>{
    const item=this.record(node,depth)
    const e=this.get(item.asset),a=parent.at(...item.at,item.yaw*PI/180)
    const params={...e.defaults,lod,...item.options}
    if(e.items){
     for(const child of e.items)place(child,a,depth+1)
    }else if(e.draw){
     const proto=this.shape(e.id,params)
     stamp(a,proto);triangles+=proto.triangles;count++
    }else{
     const obj=e.create({...params,night})
     const wrap=new T.Group();wrap.name=e.id;wrap.add(obj.root);a.attach(wrap)
     const anchors=Array.isArray(obj.anchors)?obj.anchors:Object.entries(obj.anchors||{}).filter(([n,q])=>q&&Number.isFinite(q.x)).map(([name,v])=>({name,...v}))
     const tup={items:[],boxes:obj.colliders||[],anchors}
     stamp(a,tup);dynamic.push({obj,xf:a.xf,base:b.boxes.length-tup.boxes.length});count++
    }
   }
   for(const node of data.items)place(node,b)
   const result=b.finish({name:data.name,shadows})
   let released=false
   return {...result,dynamic:dynamic.map(q=>q.obj),stats:{staticTriangles:triangles,count},
    update(dt,s={}){
     if(released)return
     for(const {obj,xf,base} of dynamic){
      obj.update?.(dt,s)
      if(obj.colliders)for(const [i,box] of obj.colliders.entries()){
        const o=result.colliders[base+i]
        p.set(box.x,box.y||0,box.z).applyMatrix4(xf);o.x=p.x;o.y=p.y;o.z=p.z
      }
     }
    },
    dispose(){
     if(released)return;released=true
     for(const {obj} of dynamic)obj.dispose?.()
     disposeBuilt(root);root.clear()
    }}
 }
}
export const one=(asset,options={},name='单件预览')=>({version:1,name,items:[{asset,options,at:[0,0,0],yaw:0}]})
export function inspectModel(root){
 let meshes=0,instances=0,triangles=0
 const materials=new Set(),geometry=new Set()
 root.traverseVisible(n=>{
  if(!n.isMesh)return
  meshes++;const g=n.geometry,count=n.isInstancedMesh?n.count:1
  instances+=count;geometry.add(g.uuid)
  for(const m of Array.isArray(n.material)?n.material:[n.material])materials.add(m.uuid)
  const total=g.index?.count??g.attributes.position.count
  triangles+=Math.floor(Math.min(total,g.drawRange.count)/3)*count
 })
 return {meshes,instances,triangles,materials:materials.size,geometries:geometry.size}
}
