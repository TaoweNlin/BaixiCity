import {gateCrossing} from './world.js'
import {validKey,check} from './catalog.js'
// A reusable route sampler. Advancing the graph remains the caller's job.
// Passing a gate needs a continuous motion sample. Passing an invalid sweep
// (teleport, respawn, dismount) only establishes the next starting point.
export class GateCourse {
  #points=new Map()
  #previous=null
  #jump
  constructor(gates,{maxStep=8}={}){
    check(Number.isFinite(maxStep)&&maxStep>0,'bad movement bound')
    this.#jump=maxStep
    for(const gate of gates){
      const {id,x,y,z,normal:n,radius}=gate
      check(validKey(id)&&!this.#points.has(id)&&radius>0&&[x,y,z,radius,n.x,n.y,n.z].every(Number.isFinite),'bad gate')
      const length=Math.hypot(n.x,n.y,n.z)
      check(length>1e-6,'zero gate normal')
      this.#points.set(id,{id,x,y,z,radius,normal:{x:n.x/length,y:n.y/length,z:n.z/length}})
    }
    check(this.#points.size,'empty route')
  }
  get size(){return this.#points.size}
  reset(position){
    this.#previous=position?{x:position.x,y:position.y,z:position.z}:null
  }
  sample(id,position,eligible=true){
    const gate=this.#points.get(id)
    check(gate,'unknown gate')
    const p=this.#previous
    if(!eligible||!position){this.reset();return null}
    if(!p){this.reset(position);return null}
    const crossing=gateCrossing(p,position,gate,this.#jump)
    p.x=position.x;p.y=position.y;p.z=position.z
    return crossing
  }
  approach(id,position,padding=1.8){
    const g=this.#points.get(id)
    check(g,'unknown gate')
    const {x,y,z,radius,normal:n}=g
    const distance=(position.x-x)*n.x+(position.y-y)*n.y+(position.z-z)*n.z
    if(distance<0)return null
    const push=radius*padding
    return {x:x-n.x*push,y:y-n.y*push,z:z-n.z*push}
  }
}
