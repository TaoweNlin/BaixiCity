// Each command is delivered on a simulation boundary. The only alternate
// camera is the review lens, restored before the next pair of ticks.
()=>{
 const {ads,fire,aim,reticle}=routeTest
 const centre=()=>aim(Math.PI/2,.022,.047)
 const target=i=>reticle(rr.practice.targets[i].center)
 const player=()=>coach.watch('play')
 let lastShot='',hold='',i=0
 const stats={modes:[],stances:[],subjects:[],clip:[],hits:[],path:[],lastSound:snd.length}
 function frame(part){
   let key={}
   if(part==='low'){
     if(i===8)cmd('raid.cover')
     if(i===81)ads(true)
     if(i>=83&&i<138)target(1)
     if(i===115)fire(true)
     if(i===124)fire(false)
     if(i===135)ads(false)
     if(i>=143&&i<181)centre()
     if(i===174)fire(true)
     if(i===213)fire(false)
     if(i>=222&&i<303)key.side=1
     if(i===322)ads(true)
     if(i>=336&&i<417)target(2)
     if(i===389)fire(true)
     if(i===403)fire(false)
     if(i===419)ads(false)
     if(i>=426&&i<459)centre()
     if(i===468)cmd('raid.use')
   }else if(part==='high'){
     if(i===8)cmd('raid.cover')
     if(i===68)ads(true)
     if(i>=81&&i<145)target(0)
     if(i===118)fire(true)
     if(i===129)fire(false)
     if(i>=145&&i<185)centre()
     if(i===161)cmd('tps.shoulderDown')
     if(i===181)cmd('tps.shoulderUp')
     if(i>=244&&i<323)target(1)
     if(i===281)fire(true)
     if(i===299)fire(false)
     if(i===321)ads(false)
     if(i===364)fire(true)
     if(i===412)fire(false)
   }else if(part==='travel'){
     if(i===46)cmd('raid.use')
   }else if(part==='pier'){
     if(i===28)cmd('raid.cover')
     if(i===94)ads(true)
     if(i>=98&&i<168){
       const fuel=followBox('0')
       fire(i>=129&&fuel.active&&!fuel.fuse)
     }
     if(i>=168&&i<255){
       const foe=rr.people.find(m=>m.alive&&m.visible)||rr.people.find(m=>m.alive)
       if(foe)reticle(foe.head)
       fire(i>=192&&i<238&&!!foe)
     }
     if(i===252){fire(false);ads(false)}
     if(i>=255&&i<287)centre()
     if(i===290)fire(true)
     if(i===342)fire(false)
   }
   go(1,key)
   const c=st.cover
   const mode=c?.mode||'free'
   const stance=c?.state||'walk'
   if(lastShot!==mode){stats.modes.push([i,mode,c?.box?.id]);lastShot=mode}
   if(hold!==stance){stats.stances.push([i,stance]);hold=stance}
   if(i%6===0)stats.path.push([+a.x.toFixed(2),+a.z.toFixed(2)])
   if((stats.clip.at(-1)?.[1]||0)!==st.stats.shots)stats.clip.push([i,st.stats.shots])
   if((stats.hits.at(-1)?.[1]||0)!==rd.practice?.hits&&rd.practice)stats.hits.push([i,rd.practice.hits])
   i++
 }
 const lens=part=>part==='low'?
   i<104?'opposite':i<165?'play':i<226?'side':i<361?'along':i<446?'play':i<516?'deck':'play':
   part==='high'?(i<78?'side':i<155?'play':i<266?'track':i<335?'play':'opposite'):
   'play'
 window.coverTake={
   step(part,draw){
     frame(part);frame(part)
     if(draw){const k=lens(part);if(k==='play')player();else coach.watch(k,true)}
   },
   finish(){
     player()
     return {...stats,bullets:st.stats.shots,bulls:rd.practice?.bulls,hp:rr.health.hp,
       code:rd.mode,errors:qa.look.native.errors.slice(0,3),ledger:rr.game.run?.metrics,cues:snd}
   }
 }
}