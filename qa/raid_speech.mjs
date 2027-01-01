import test from 'node:test'
import assert from 'node:assert/strict'
import {makeDialogue} from '../game/raid/dialogue.js'
import {lines} from '../game/raid/voices.js'
function booth(){
 const state={zone:2,subtitle:null},events=[]
 let t=0
 const d=makeDialogue({lines,state,stage:()=>['pier','shed','captain'][state.zone],
   now:()=>t,spatial:(actor,gain)=>({pan:actor?.x||0,gain}),emit:q=>events.push({...q,t})})
 const advance=sec=>{const end=t+sec;while(t<end-1e-6){t=Math.min(t+1/60,end);d.tick()}}
 return {...d,state,events,advance}
}
test('a warning is immediate and an ordinary charge cannot interrupt the response',()=>{
 const studio=booth(),{voice,advance,events}=studio
 const m={id:'captain',alive:true,specialAt:4.1}
 voice('berth')
 advance(.3)
 voice('boss',m)
 advance(.1)
 voice('rail',m,3)
 assert.deepEqual(events.map(e=>e.voice),['berth'])
 advance(.2)
 voice('danger',m,3)
 assert.equal(events.at(-1).actor,'遥织')
 assert.ok(events.at(-1).warning)
 advance(4)
 const main=events.filter(e=>!e.warning)
 assert.equal(main.length,2)
 assert.equal(main[1].actor,'captain')
 assert.ok(main[1].t>=lines.berth[3])
})
test('an eliminated or superseded threat cannot speak when the queue catches up',()=>{
 const {voice,events,advance}=booth(),m={id:'leader',alive:true,phase:1}
 voice('start')
 voice('phase1',m,3);m.phase=2
 advance(5.7)
 assert.equal(events.length,1)
 voice('phase2',m,3);voice('boss',m)
 m.alive=false
 voice('bossD1',m,5);advance(9)
 assert.deepEqual(events.map(e=>e.voice),['start','phase2','bossD1'])
})
test('a squad cycles through all distinct downed takes per sex, without affecting simulation',()=>{
 for(const female of [false,true]){
  const {voice,events,advance}=booth()
  for(let j=0;j<10;j++){
    voice('guardD1',{id:'a'+j,rank:'guard',alive:false,female},0)
    advance(.4)
  }
  assert.equal(events.length,10)
  for(let i=0;i<=5;i++)assert.equal(new Set(events.slice(i,i+5).map(e=>e.voice)).size,5)
  assert.ok(events.every(e=>lines[e.voice][0]===(female?'女卫队':'卫队')))
 }
})
test('tactical calls retain the combatant identity, with no stale call on restart',()=>{
 for(const [rank,female] of [['guard',false],['guard',true],['elite',false],['elite',true]]){
   const {voice,events,advance,later,reset}=booth()
   const m={id:'unit',rank,elite:rank==='elite',female,alive:true}
   for(const k of ['flank','coverFire','exposed','push']){
      voice(k,m,1)
      const q=events.at(-1)
      assert.equal(q.actor,'unit')
      assert.equal(lines[q.voice][0],(female?'女':'')+(m.elite?'精英':'卫队'))
      advance(2.3)
   }
   later(.08,'phase1',m,3);reset();advance(1.6)
   assert.equal(events.length,4)
 }
})
test('all final takes are finite, individually separated and have a valid speaker',()=>{
 let last=0
 for(const [who,caption,t,d] of Object.values(lines)){
   assert.ok(who&&caption&&t>last+.059&&d>.09&&d<8)
   last=t+d
 }
})

