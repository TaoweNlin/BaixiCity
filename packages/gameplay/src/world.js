import {check, validKey} from './catalog.js'
import {evaluateTrigger} from './rules.js'

// A binding may disappear with a streamed chunk. Keep its logical ID and
// fallback location without retaining the old mesh or actor.
export class WorldRegistry {
  #entities=new Map()
  define(id,entry){
    check(validKey(id)&&!this.#entities.has(id),'invalid or duplicate entity '+id)
    this.#entities.set(id,{entry,live:null})
    return this
  }
  bind(id,object,scope){
    const item=this.#entities.get(id)
    check(item,'unknown entity '+id)
    const token={object}
    item.live=token
    const release=()=>{if(item.live===token)item.live=null}
    scope?.defer(release)
    return release
  }
  get(id){const item=this.#entities.get(id);return item?.live?.object??item?.entry}
  has(id){return this.#entities.has(id)}
  get size(){return this.#entities.size}
  clear(){this.#entities.clear()}
}

// Only query active objectives. A cached state belongs to the active run,
// so crossing a trigger in another quest cannot consume this one.
export class TriggerSet {
  #items=new Map()
  add(id,shape,{once=false,events=['onEnter','onExit','onInteract'],conditions=[]}={}){
    check(validKey(id)&&!this.#items.has(id),'invalid or duplicate trigger '+id)
    const triple=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)
    const positive=n=>Number.isFinite(n)&&n>0
    check(triple(shape?.center),'invalid trigger centre')
    check(['box','sphere','cylinder','capsule'].includes(shape.kind),'invalid trigger kind')
    if(shape.kind==='box')check(triple(shape.halfExtents)&&shape.halfExtents.every(positive),'invalid trigger extents')
    else check(positive(shape.radius),'invalid trigger radius')
    if(shape.kind==='cylinder'||shape.kind==='capsule')check(positive(shape.height),'invalid trigger height')
    if(shape.kind==='capsule')check(shape.height>=2*shape.radius,'capsule shorter than diameter')
    check(Array.isArray(events)&&events.every(v=>['onEnter','onStay','onInteract','onExit'].includes(v)),'invalid trigger events')
    this.#items.set(id,{def:{id,shape,once,events,conditions},state:{}})
    return this
  }
  sample(id,position,interact=false,blackboard={}){
    const entry=this.#items.get(id)
    check(entry,'unknown trigger '+id)
    const q=evaluateTrigger(entry.def,position,entry.state,{interact,blackboard})
    entry.state=q.state
    return q
  }
  reset(){for(const row of this.#items.values())row.state={}}
}

// Swept segment against an oriented circular plane. A wrong-way pass, a
// teleport, a tangent, or a camera crossing never count as forward travel.
export function gateCrossing(a,b,g,maxStep=Infinity){
  const {x,y,z,radius:r,normal:n}=g
  const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z
  if(dx*dx+dy*dy+dz*dz>maxStep*maxStep)return null
  const prior=(a.x-x)*n.x+(a.y-y)*n.y+(a.z-z)*n.z
  const speed=dx*n.x+dy*n.y+dz*n.z
  if(!(prior<0&&speed>0&&prior+speed>=0))return null
  const t=-prior/speed
  const cx=a.x+t*dx,cy=a.y+t*dy,cz=a.z+t*dz
  const distance=Math.hypot(cx-x,cy-y,cz-z)
  return {t,inside:distance<=r,offset:distance,centered:distance<=r*.38,x:cx,y:cy,z:cz}
}
