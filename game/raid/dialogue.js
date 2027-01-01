// Keep turns tied to the actor who spoke. Combat calls expire quickly.
// Story replies wait for the previous sentence; a mortar alarm has its own
// channel and never has to wait for the end of an exchange.
const waitable=new Set(['gate','ready','decrypt','recover','arrival','berth','boss','phase1','phase2'])
const critical=new Set(['danger','cut','fail','outro','bossD1'])
const combat=new Set(['callA','callB','callC','coverFire','flank','load','lost','exposed','push','armor'])
const reactions=/^((?:f?(?:guard|elite)|boss)[DH])(\d)$/
const alternate={hurtA:['hurtA','hurtB'],
  danger:['danger','dangerB','dangerC'],rail:['rail','railB'],cut:['cut','cutB']}
const officer={flank:'eflank',coverFire:'ecoverFire',callC:'ecallC'}
const privateCall={exposed:'gexposed',push:'gpush'}

export function makeDialogue({lines,state,stage,now,spatial,emit}){
 const queue=[],counts=new Map(),history=new Map(),locks=new Map(),recent=new Map()
 let speaking=0,narrator=null,rest=0,seed=92156
 // A new reaction take must never change bullet spread, movement, or AI.
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function reset(){
   speaking=rest=0;narrator=null;counts.clear();queue.length=0;locks.clear();recent.clear()
   // Keep the last take across retries, but not time values from the old run.
   for(const a of history.values())a.splice(1)
 }
 function later(delay,id,actor=null,priority=2){
   const next=now()+delay
   const prior=queue.find(v=>v.zone===state.zone&&v.id===id&&v.actor===actor)
   if(prior){prior.at=Math.min(prior.at,next);return}
   queue.push({at:next,id,actor,priority,zone:state.zone})
 }
 function choose(key,actor){
   let id=key
   if(actor?.elite&&officer[key]&&lines[officer[key]]&&(!actor.female||key!=='callC'))id=officer[key]
   if(actor?.rank==='guard'&&privateCall[key]&&lines[privateCall[key]])id=privateCall[key]
   if(actor?.female){
     if(lines['f'+id])id='f'+id
     else if(lines['f'+key])id='f'+key
   }
   if(id==='boss'&&lines.bossShort&&actor&&(actor.specialAt-now()<3.67||actor.phase))id='bossShort'
   const match=id.match(reactions)
   const group=match?.[1]||alternate[id]?.[0]
   const list=match?[1,2,3,4,5].map(n=>group+n):alternate[id]
   if(!list)return id
   const pool=list.filter(q=>lines[q])
   if(pool.length<2)return id
   if(!history.has(group))history.set(group,[])
   const old=history.get(group)
   // Rotate through the entire pool before recycling an earlier reaction.
   const free=pool.filter(q=>!old.includes(q))
   const first=!match&&!counts.has(group)
   const pick=first?group:free[Math.floor(random()*free.length)]
   const selected=pick||pool.find(q=>q!==old[0])||pool[0]
   old.unshift(selected);old.length=Math.min(old.length,pool.length-1)
   counts.set(group,(counts.get(group)||0)+1)
   return selected
 }
 function voice(key,actor=null,priority=2){
   const t=now(),bark=!priority,warning=key==='danger'
   const end=/D[1-5]$/.test(key),terminal=key==='bossD1'
   if(warning)actor=null
   if(!lines[key])return
   if(actor?.elite&&(key==='load'||key==='lost')&&!lines['e'+key])return
   if(actor&&!actor.alive&&!end&&!terminal)return
   if((key==='phase1'&&actor?.phase>1)||(key==='boss'&&actor?.phase>=2))return
   if(combat.has(key)&&t-(recent.get(key)??-99)<8.25)return
   if(bark){
      const source=actor?.id||lines[key][0]
      if(!end&&(rest>t||t<speaking&&narrator===source||t<(locks.get(source)||0)))return
   }else if(t<speaking&&!critical.has(key)){
      if(waitable.has(key))later(speaking-t+.093,key,actor,priority)
      return
   }
   const id=choose(key,actor),line=lines[id]
   if(!line)return
   const who=actor?.id||line[0],duration=line[3]
   const rate=bark?.981+.038*random():1
   const until=t+duration/rate
   if(bark){
     rest=t+(end?.41:.648)
     if(end&&who===narrator&&t<speaking){
       speaking=t+.147;narrator=null
       if(state.subtitle?.who===who)state.subtitle=null
     }
   }else{
     if(!warning)narrator=who
     speaking=warning?Math.max(speaking,until+.104):until+.104
     recent.set(key,t)
     state.subtitle={name:line[0].replace(/^女/,''),text:line[1],id,who,until:t+Math.max(1.45,duration+.26)}
   }
   locks.set(who,until)
   const obj=spatial(actor,bark?(end?1.17:.942):1.257)
   if(!bark){obj.gain=Math.max(.94,obj.gain);obj.pan*=.54}
   if(bark&&t<speaking)obj.gain*=.63
   emit({raid:true,voice:id,actor:who,priority,warning,rate,...obj})
 }
 function tick(){
   const t=now()
   // Detach due turns before delivering. A line can be deferred during
   // delivery without running again in the same frame.
   for(let i=0,n=queue.length;i<n;){
     const q=queue[i]
     if(q.at>t){i++;continue}
     queue.splice(i,1);n--
     if(q.zone!==state.zone||q.actor&&!q.actor.alive)continue
     if(q.id==='arrival'&&stage()!=='pier')continue
     voice(q.id,q.actor,q.priority)
   }
 }
 return {voice,later,tick,reset}
}

