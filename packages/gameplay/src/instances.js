import {Scope} from '@arcforge2/core'
import {check,validKey} from './catalog.js'

// A resource lifetime belongs to a single attempt. Preparation may yield;
// mount and unmount happen synchronously at well-defined scene boundaries.
// The parent is captured only after preparation has succeeded. Abort and
// late resolution cannot move an actor back into an abandoned room.
export class InstanceHost {
  #factories=new Map()
  #pending=null
  #active=null
  #generation=0
  #dead=false
  #capture
  #restore
  constructor({capture=()=>null,restore=()=>{}}={}){
    this.#capture=capture;this.#restore=restore
  }
  get busy(){return !!this.#pending}
  get current(){return this.#active?.value??null}
  get id(){return this.#active?.id??this.#pending?.id??null}
  get generation(){return this.#generation}
  register(id,factory){
    check(!this.#dead&&validKey(id)&&!this.#factories.has(id)&&typeof factory==='function','invalid instance definition')
    this.#factories.set(id,factory)
    return this
  }
  async enter(id,payload={}){
    check(!this.#dead,'instance host disposed')
    check(this.#factories.has(id),'unknown instance '+id)
    if(this.#pending||this.#active)return false
    const generation=++this.#generation,scope=new Scope(),controller=new AbortController()
    const token={id,generation,scope,controller}
    this.#pending=token
    let value,owned=false
    try{
      const context={id,generation,scope,payload,signal:controller.signal}
      value=await this.#factories.get(id)(context)
      if(this.#pending!==token){
        value?.dispose?.()
        return false
      }
      check(value&&typeof value.mount==='function','missing mount')
      const snapshot=this.#capture(context)
      scope.defer(()=>this.#restore(snapshot,context))
      if(value.dispose){scope.use(value);owned=true}
      const result=value.mount({...context,snapshot})
      check(typeof result?.then!=='function','mount must be synchronous')
      if(this.#pending!==token)return false
      this.#active={...token,value}
      this.#pending=null
      return true
    }catch(error){
      const aborted=controller.signal.aborted
      if(this.#pending===token)this.#pending=null
      controller.abort()
      try{if(!owned)value?.dispose?.()}
      finally{if(!scope.closed)scope.dispose()}
      if(aborted)return false
      throw error
    }
  }
  leave(){
    const token=this.#active??this.#pending
    if(!token)return false
    this.#active=this.#pending=null
    this.#generation++
    token.controller.abort()
    token.scope.dispose()
    return true
  }
  dispose(){
    this.#dead=true
    this.leave()
    this.#factories.clear()
  }
}
