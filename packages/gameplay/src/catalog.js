// Compile data once in the authoring SDK or at startup. No engine scene,
// DOM, browser storage or object handles are part of the program.
const comparisons = new Set(['exists','truthy','falsy','eq','neq','gt','gte','lt','lte'])
export function validKey(s) {
  return typeof s === 'string' && /^[a-zA-Z][a-zA-Z0-9_.-]{0,94}$/.test(s) && !(s in Object.prototype)
}
export function check(yes, reason) {
  if (!yes) throw new Error('Gameplay: '+reason)
}
function key(s, label) { check(validKey(s),label+' has an invalid key '+String(s)); return s }
function unique(index, id, label) {
  key(id,label); check(!index.has(id),'duplicate '+label+' '+id); index.add(id)
}
function test(condition) {
  check(condition && comparisons.has(condition.op),'unknown comparison')
  if(['lt','lte','gt','gte'].includes(condition.op))check(Number.isFinite(condition.value),'expected a numeric threshold')
  key(condition.key,'condition')
}
function amount(n, label) { check(Number.isSafeInteger(n) && n >= 0 && n <= 1e9,label+' must be a non-negative integer'); return n }
function list(value,label) { check(Array.isArray(value)&&value.length>0,'expected '+label); return value }
export function freezeData(data) {
  if (data && typeof data === 'object' && !Object.isFrozen(data)) {
    for (const child of Object.values(data)) freezeData(child)
    Object.freeze(data)
  }
  return data
}

function compileMission(input,targets) {
  const ids=new Set(), goals=new Set(), byId={}, edges=[], steps=list(input.stages,'stages')
  const nodes=[{id:'done',type:'complete'}]
  for (const [i,node] of steps.entries()) {
    check(node.id!=='done','reserved node done')
    unique(ids,node.id,'stage')
    byId[node.id]=node
    nodes.push({id:node.id,type:'objective'})
    node.mode??='all'
    check(node.mode==='all'||node.mode==='any','unknown goal mode')
    for (const g of list(node.goals,'goals')) {
      unique(goals,g.id,'objective'); key(g.on,'event')
      check(targets.has(g.target),'missing target '+g.target)
      g.count??=1
      check(amount(g.count,'goal count')>0,'zero goal count')
      for (const c of g.when??[]) test(c)
    }
    for(const [item,delta] of Object.entries(node.items??{})){
      key(item,'item');check(Number.isInteger(delta),'invalid item delta'); amount(Math.abs(delta),'item delta')
    }
    if(node.timer){
      check(amount(node.timer.limit,'tick limit')>0,'zero timer')
      check(['fail','bonus'].includes(node.timer.expiry),'unknown expiry')
    }
    const next=node.next??steps[i+1]?.id??'done'
    const exits=typeof next==='string'?[{to:next}]:list(next,'exits')
    check(!exits.at(-1).when && exits.slice(0,-1).every(e=>e.when),'conditional exits require one final fallback')
    for(const [j,exit] of exits.entries()){
      if(exit.when)test(exit.when)
      edges.push({id:'route.'+i+'.'+j,from:node.id,to:key(exit.to,'exit'),event:'advance',condition:exit.when})
    }
  }
  for(const e of edges)check(ids.has(e.to)||e.to==='done','unknown exit '+e.to)
  const initialNode=steps[0].id
  const reach=new Set([initialNode]),canFinish=new Set(['done'])
  for(let i=0;i<=steps.length;i++)for(const e of edges) {
    if(reach.has(e.from))reach.add(e.to)
    if(canFinish.has(e.to))canFinish.add(e.from)
  }
  for(const id of ids){
    check(reach.has(id),'unreachable stage '+id)
    check(canFinish.has(id),'no terminal path from '+id)
  }
  const reward=input.reward??={}
  for(const k of ['first','repeat','bonus'])reward[k]=amount(reward[k]??0,'reward.'+k)
  for(const c of reward.when??[])test(c)
  if(input.recovery!=null)check(['checkpoint','resume'].includes(input.recovery),'unknown recovery policy')
  if(input.record!=null)check(['time','score','clears'].includes(input.record),'unknown record policy')
  return {...input,byId,graph:{id:input.id,initialNode,nodes,transitions:edges}}
}

export function compileCampaign(source) {
  const input=structuredClone(source)
  key(input.id,'campaign')
  const revision=input.revision??1,hz=input.hz??60
  check(amount(revision,'revision')>0,'invalid revision')
  check(amount(hz,'clock')>0 && hz<=1000,'invalid frequency')
  const targets=new Set(),missions=new Set(),byId={}
  for(const t of list(input.targets,'targets'))unique(targets,t,'target')
  for(const m of list(input.missions,'missions')){
    unique(missions,m.id,'mission')
    byId[m.id]=compileMission(m,targets)
  }
  const resolved=new Set(),visiting=new Set()
  const visit=id=>{
    check(missions.has(id),'unknown prerequisite '+id)
    if(resolved.has(id))return
    check(!visiting.has(id),'circular mission prerequisite '+id)
    visiting.add(id)
    const dependencies=byId[id].requires??[]
    check(Array.isArray(dependencies),'invalid mission prerequisites')
    for(const dep of dependencies)visit(dep)
    visiting.delete(id);resolved.add(id)
  }
  for(const id of missions)visit(id)
  return freezeData({id:input.id,revision,hz,targets:[...targets],ids:[...missions],byId})
}
