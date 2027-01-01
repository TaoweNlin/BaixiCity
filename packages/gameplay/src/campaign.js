import {Events,Scope} from '@arcforge2/core'
import {validKey,check} from './catalog.js'
import {evaluateCondition,stepQuestGraph} from './rules.js'
import {createJournal} from './journal.js'

const own=(obj,id)=>Object.hasOwn(obj,id)
const integer=(x,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(x)&&x>=0&&x<=max
const smallMap=x=>x && typeof x==='object' && !Array.isArray(x) && Object.keys(x).length<=1024
const clone=structuredClone
const empty=spec=>({campaign:spec.id,revision:spec.revision,serial:0,points:0,records:{},album:{},run:null,checkpoint:null})
const copyEntry=e=>({ticks:e.ticks,score:e.score,instance:e.instance,bonus:e.bonus})
function timer(stage){return stage.timer?{...stage.timer,elapsed:0}:null}
function makeRun(def,serial){
  const stage=def.stages[0]
  return {id:def.id,instance:serial,age:0,counts:{},metrics:{},items:{},seen:[],
      graph:stepQuestGraph(def.graph,[]),clock:timer(stage),failure:null}
}
function validMedia(x){
  return typeof x==='string' && x.length<=128000 && /^data:image\/(?:webp|jpeg|png);base64,[A-Za-z0-9+/]+=*$/.test(x)
}
function numbers(map,onlyInts=false){
  return smallMap(map)&&Object.entries(map).every(([k,v])=>validKey(k)&&(onlyInts?integer(v):Number.isFinite(v)))
}
function validateRun(r,spec,serial){
  check(smallMap(r)&&smallMap(r.graph),'invalid run structure')
  const d=spec.byId[r.id]
  check(own(spec.byId,r.id)&&integer(r.instance,serial)&&r.instance>0&&integer(r.age),'invalid run')
  const s=d.byId[r.graph.currentNode]
  check(own(d.byId,r.graph.currentNode)&&r.graph.questId===r.id&&r.graph.status==='active','bad stage')
  check(numbers(r.counts,true)&&numbers(r.metrics)&&numbers(r.items,true),'bad counters')
  for(const [key,n] of Object.entries(r.counts))check(s.goals.some(g=>g.id===key&&n<=g.count),'invalid objective count')
  check(Array.isArray(r.seen)&&r.seen.length<=1024&&r.seen.every(v=>typeof v==='string'&&v.length<=126),'bad event receipts')
  check(r.failure===null||validKey(r.failure),'invalid failure code')
  check(Array.isArray(r.graph.visited)&&r.graph.visited[0]===d.stages[0].id&&r.graph.visited.every(k=>own(d.byId,k)),'bad route')
  check(Array.isArray(r.graph.history)&&r.graph.history.length<=64&&r.graph.history.every(h=>
     d.graph.transitions.some(t=>t.from===h.from&&t.to===h.to&&t.event===h.event)),'invalid history')
  const trace=r.graph.history
  check(r.graph.visited.includes(s.id)&&!s.goals.every(g=>r.counts[g.id]===g.count)&&
    (trace.at(-1)?.to??d.stages[0].id)===s.id&&trace.every((h,i)=>i===0?trace.length===64||h.from===d.stages[0].id:h.from===trace[i-1].to),'inconsistent objective')
  const expected=[trace[0]?.from??s.id,...trace.map(h=>h.to)].map(k=>d.byId[k].timer).filter(Boolean).at(-1)
  check((!expected&&(trace.length===64||r.clock===null))||(expected&&r.clock?.limit===expected.limit&&r.clock.expiry===expected.expiry),'invalid timer')
  if(r.clock){
    const c=r.clock
    check(integer(c.elapsed)&&c.elapsed<=r.age&&d.stages.some(n=>n.timer?.limit===c.limit&&n.timer?.expiry===c.expiry)&&
      (!s.timer||s.timer.limit===c.limit&&s.timer.expiry===c.expiry),'bad timer')
  }
  // Graph effects are applied by the runtime alone.
  r.graph.counts={};r.graph.rewards={}
  return r
}
function restore(spec,raw,migrate){
  const v=raw.revision===spec.revision?raw:migrate?.(raw,spec.revision)
  check(v?.campaign===spec.id&&v.revision===spec.revision,'incompatible campaign')
  check(integer(v.serial)&&integer(v.points)&&smallMap(v.records)&&smallMap(v.album),'bad player save')
  for(const [key,r] of Object.entries(v.records)){
    check(own(spec.byId,key)&&integer(r.clears)&&r.clears>0&&integer(r.earned)&&integer(r.bonuses,r.clears),'bad record')
    for(const e of [r.last,r.best]){
      check(integer(e.instance,v.serial)&&integer(e.ticks)&&Number.isFinite(e.score)&&typeof e.bonus==='boolean','bad score')
    }
  }
  for(const [k,data]of Object.entries(v.album))check(spec.targets.includes(k)&&validMedia(data),'bad album item')
  check((v.run===null&&v.checkpoint===null)||(smallMap(v.run)&&smallMap(v.checkpoint)),'invalid checkpoint')
  if(v.run){
    validateRun(v.run,spec,v.serial);validateRun(v.checkpoint,spec,v.serial)
    check(v.run.id===v.checkpoint.id&&v.run.instance===v.serial&&v.checkpoint.instance===v.serial&&!v.checkpoint.failure,'stale checkpoint')
    if(spec.byId[v.run.id].recovery==='checkpoint'&&!v.run.failure)v.run=clone(v.checkpoint)
  }
  for(const id of [...Object.keys(v.records),...(v.run?[v.run.id]:[])]){
    check((spec.byId[id].requires??[]).every(dep=>own(v.records,dep)),'missing prerequisite')
  }
  return v
}

function facts(run,params={}){
  const data={...params,...run.metrics,age:run.age}
  for(const [id,value]of Object.entries(run.items))data['item.'+id]=value
  if(run.clock){
    data.elapsed=run.clock.elapsed
    data.inTime=run.clock.elapsed<=run.clock.limit
  }
  return data
}
function reward(player,def,run,data) {
  const old=player.records[def.id]
  const first=!old,rule=def.reward
  const bonus=!!rule.bonus&&(!run.clock||data.inTime)&& (rule.when??[]).every(c=>evaluateCondition(c,data))
  const paid=(first?rule.first:rule.repeat)+(bonus?rule.bonus:0)
  const result={instance:run.instance,ticks:run.clock?.elapsed??run.age,score:run.metrics.score??0,bonus}
  const best=old?.best
  const record=!best||(def.record==='time'?result.ticks<best.ticks:
      def.record==='score'?result.score>best.score:false)
  const balance=player.points+paid
  check(integer(balance),'invalid balance')
  player.records[def.id]={clears:(old?.clears??0)+1,earned:(old?.earned??0)+paid,
    bonuses:(old?.bonuses??0)+Number(bonus),last:result,best:record?copyEntry(result):best}
  player.points=balance
  player.checkpoint=player.run=null
  return {id:def.id,...result,first,paid,balance,record,metrics:{...run.metrics}}
}

// One tracked mission per campaign. Independent worlds can host multiple
// campaigns by using distinct journal ids. Serial numbers guard deferred
// callbacks across retries, abandoning, new attempts and restored saves.
export class Campaign {
  #events=new Events()
  #scope=null
  #journal
  #state
  #program
  #migrate
  #pending=0
  #epoch=0
  #dirty=false
  #disposed=false
  constructor(program,{storage=null,journal=null,migrate}={}){
    this.#program=program
    this.#journal=journal??createJournal(program.id,storage)
    this.#migrate=migrate
    this.#state=this.#journal.load(data=>restore(program,data,migrate))??empty(program)
    if(this.status==='active')this.#scope=new Scope()
  }
  get catalog(){return this.#program}
  get run(){return this.#state.run}
  get stage(){return this.definition?.byId[this.run.graph.currentNode]}
  get definition(){return this.run?this.catalog.byId[this.run.id]:null}
  get records(){return this.#state.records}
  get points(){return this.#state.points}
  get album(){return this.#state.album}
  get scope(){return this.#scope}
  get epoch(){return this.#epoch}
  get status(){return this.run?.failure?'failed':this.run?'active':'idle'}
  get remaining(){return this.run?.clock?Math.max(0,this.run.clock.limit-this.run.clock.elapsed):null}
  get persistence(){return this.#journal.status()}
  get pending(){return this.stage?.goals.filter(g=>(this.run.counts[g.id]??0)<g.count)??[]}
  get checkpoint(){return this.#state.checkpoint?.graph.currentNode??null}
  on(listener){return this.#events.on('change',listener)}
  onCleanupError(listener){return this.#events.on('cleanupError',listener)}
  #publish(type,detail={},renew=false){
    this.#dirty=true
    this.flush()
    if(renew){
      const prev=this.#scope
      this.#scope=this.status==='active'?new Scope():null
      try{prev?.dispose()}catch(error){this.#events.emit('cleanupError',error)}
    }
    this.#epoch++
    this.#events.emit('change',{type,epoch:this.#epoch,mission:this.run?.id??detail.id,...detail})
    return true
  }
  isAvailable(id){
    return !this.#disposed&&own(this.#program.byId,id)&&
      (this.#program.byId[id].requires??[]).every(dep=>own(this.records,dep))
  }
  accept(id){
    if(this.run||!this.isAvailable(id))return false
    const p=this.#state
    p.run=makeRun(this.#program.byId[id],++p.serial)
    p.checkpoint=clone(p.run)
    return this.#publish('accepted',{},true)
  }
  abandon(){
    if(!this.run||this.#disposed)return false
    const id=this.run.id
    this.#state.run=this.#state.checkpoint=null
    return this.#publish('abandoned',{id},true)
  }
  retry(){
    const p=this.#state
    if(!p.checkpoint||this.#disposed)return false
    const next=clone(p.checkpoint)
    next.instance=++p.serial
    p.run=next;p.checkpoint=clone(next)
    return this.#publish('retry',{},true)
  }
  fail(reason='failed'){
    if(this.#disposed||this.status!=='active')return false
    check(validKey(reason),'bad failure code')
    this.run.failure=reason
    return this.#publish('failed',{reason},true)
  }
  // Caller advances only during simulation. Authoring replay can batch ticks.
  tick(ticks=1){
    if(this.#disposed||!this.run||this.run.failure)return
    check(integer(ticks,1e7),'invalid tick count')
    if(!ticks)return
    const r=this.run,c=r.clock
    if(c?.expiry==='fail')ticks=Math.min(ticks,Math.max(0,c.limit-c.elapsed))
    r.age+=ticks
    if(c){
      c.elapsed+=ticks
      this.#dirty=true
      if(c.elapsed>=c.limit&&c.expiry==='fail'){this.fail('timeout');return}
    }
    if((this.#pending+=ticks)>=this.catalog.hz*5)this.flush()
  }
  measure(key,value,add=false){
    if(this.#disposed||this.status!=='active')return false
    check(validKey(key)&&Number.isFinite(value),'bad metric')
    const m=this.run.metrics,next=add?(m[key]??0)+value:value
    check(Number.isFinite(next),'metric overflow')
    if(m[key]!==next){m[key]=next;this.#dirty=true}
    return true
  }
  signal(ev){
    const r=this.run,d=this.definition,node=this.stage
    if(this.#disposed||!r||r.failure||!ev||(ev.instance!=null&&ev.instance!==r.instance)||
       (ev.epoch!=null&&ev.epoch!==this.#epoch))return false
    if(ev.key!==undefined){
      check(typeof ev.key==='string'&&ev.key.length>0&&ev.key.length<=126,'invalid event key')
      if(r.seen.includes(ev.key))return false
    }
    // Numeric deltas are part of the event, never committed on rejection.
    const next=clone(r)
    if(ev.add){
      check(numbers(ev.add),'bad metric delta')
      for(const [k,amount] of Object.entries(ev.add)){
        const result=(next.metrics[k]??0)+amount
        check(Number.isFinite(result),'metric overflow')
        next.metrics[k]=result
      }
    }
    const ctx=facts(next,ev.data)
    const goal=node.goals.find(g=>g.on===ev.type&&g.target===ev.target&&
      (r.counts[g.id]??0)<g.count&&(g.when??[]).every(c=>evaluateCondition(c,ctx)))
    if(!goal)return false
    if(ev.media!=null)check(validMedia(ev.media),'invalid media')
    next.counts[goal.id]=(next.counts[goal.id]??0)+1
    if(ev.key){next.seen.push(ev.key);if(next.seen.length>1024)next.seen.shift()}
    const done=g=>(next.counts[g.id]??0)>=g.count
    const advance=node.mode==='any'?node.goals.some(done):node.goals.every(done)
    if(advance){
      for(const [key,value]of Object.entries(node.items??{})){
        const n=(next.items[key]??0)+value
        if(!integer(n))return false
        if(n===0)delete next.items[key];else next.items[key]=n
      }
      next.graph=stepQuestGraph(d.graph,next.graph,['advance'],facts(next,ev.data))
      if(next.graph.history.length>64)next.graph.history=next.graph.history.slice(-64)
      next.counts={}
    }
    // Only the accepted event can publish inventory, album and payment.
    // Persist one snapshot before notifying observers about the next step.
    if(ev.media!=null)this.#state.album[ev.target]=ev.media
    if(next.graph.status==='completed'){
      const receipt=reward(this.#state,d,next,facts(next,ev.data))
      return this.#publish('completed',receipt,true)
    }
    this.#state.run=next
    if(advance&&this.stage.timer)next.clock=timer(this.stage)
    if(advance&&this.stage.checkpoint || !advance&&node.saveEach)this.#state.checkpoint=clone(next)
    return this.#publish(advance?'stage':'objective',{goal:goal.id,target:goal.target})
  }
  flush(){
    this.#pending=0
    if(this.#dirty){
      this.#journal.save(this.#state)
      this.#dirty=false
    }
    return this.#journal.status().mode==='saved'
  }
  exportData(){return this.#journal.exportData(this.#state)}
  importData(raw){
    check(!this.#disposed,'disposed campaign')
    const value=this.#journal.importData(raw,data=>restore(this.catalog,data,this.#migrate))
    this.#state=value
    return this.#publish('imported',{},true)
  }
  dispose(){
    if(this.#disposed)return
    this.flush();this.#disposed=true;this.#events.clear();this.#scope?.dispose()
    this.#scope=null
  }
}
export function createCampaign(program,options){return new Campaign(program,options)}
