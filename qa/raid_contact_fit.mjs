// Capture the production hold solver, then RETARGET the measured end
// points on the articulated body without copying any render-bone offsets.
import assert from 'node:assert/strict'
import {writeFileSync,mkdirSync} from 'node:fs'
import {readHuman,createReference} from '@arcforge2/animation'
import {measureHuman,makeSkeleton,envelopes,createContactFit,admissible} from '@arcforge2/physics'
import {hero,step,s,equip,dispose} from '../output/wallmotion/harness.mjs'
import {base,modes} from '../output/wallmotion/mesh.mjs'
const d=measureHuman(hero.rig.skeleton,hero.profile,{headDrop:.0165,kneeRadius:.0494})
const rig=makeSkeleton(d),B=rig.byName,lo=rig.zeros(),hi=rig.zeros()
const fitter=createContactFit(rig),ref=createReference(rig)
const mm=n=>+(n*1000).toFixed(3),deg=n=>+(n*180/Math.PI).toFixed(2)
const mmGap=list=>mm(Math.max(...list.map(t=>t.gap)))
const cases=[]
const ids=process.argv.slice(2)
try{
 for(const id of ids.length?ids:['02','08','09','36','41']){
   await equip(id)
   step({cover:null,aim:0},40)
   for(const [mode,opt] of Object.entries(modes)){
      const cover=opt?{...base,...opt,edge:1.82}:null
      const p=step({cover,aim:cover?.peek||0},75)
      const raw=readHuman(rig,p),clipped=admissible(rig,raw.slice())
      const pins=[],sockets=[],hands={},feet={}
      for(const side of ['R','L']){
         const leg=side==='R'?p.right:p.left
         const foot={body:'foot'+side,position:leg.ankle,rotation:leg.q,planted:true}
         pins.push(foot);feet[side]=foot
         const hand=p.contacts[side==='R'?0:1]
         const target={body:'hand'+side,position:side==='R'?s.prop.root.position:hand.goal,local:hand.socket,rotation:hand.palm}
         // The off-hand can release and plant on the environment. Never
         // join it to the prop merely because two hands exist.
         if(hand.close<.4)pins.push({...target,orient:.065})
         else sockets.push({...target,orient:side==='R'?.44:.176})
         hands[side]=target
      }
      const hints=[{body:'head',position:p.head,rotation:p.headQ,weight:19.1,orient:1.72},
        {body:'chest',position:p.chest,rotation:p.bodyQ,weight:13,orient:2.13}]
      const seed=ref.build({bias:clipped,hands,feet}).p.slice()
      rig.fk(clipped)
      const before=Math.max(...[...pins,...sockets].map(t=>rig.point(B[t.body],t.local||p.base.clone().setScalar(0)).distanceTo(t.position)))
      const answer=fitter.solve(raw,{pins,assemblies:[sockets],hints,seeds:[seed]})
      const {q,plants,objects:[obj]}=answer
      envelopes(rig,q,lo,hi)
      const stop=Math.max(...q.map((v,i)=>Math.max(lo[i]-v,v-hi[i],0)))
      const shift=obj.shift.length(),angle=Math.max(...obj.grips.map(e=>e.angle))
      const row={id,mode,hands:sockets.length,initial:mm(before),plant:mmGap(plants),closure:mmGap(obj.grips),
           shift:mm(shift),palm:obj.grips.map(g=>deg(g.angle)),head:mm(p.head.distanceTo(B.head.pos)),
           chest:mm(p.chest.distanceTo(B.chest.pos)),stop:deg(stop)}
      // These are review flags, not an automatic migration to gameplay.
      row.review=row.plant>2||row.closure>1||shift>.04||angle>Math.PI/9||row.head>40||row.chest>55
      cases.push(row)
      if(ids.length||row.review)console.log(id+mode,JSON.stringify(row))
   }
 }
}finally{dispose()}
const stats={poses:cases.length,dual:cases.filter(r=>r.hands===2).length,review:cases.filter(r=>r.review).length}
for(const k of ['initial','plant','closure','shift','stop'])stats[k]=Math.max(...cases.map(r=>r[k]))
console.log(stats)
mkdirSync('output/raid10',{recursive:true})
writeFileSync('output/raid10/contact-fit'+(ids.length?'-'+ids.join('-'):'')+'.json',JSON.stringify({stats,cases},null,2))
assert.ok(stats.stop<.01)
assert.ok(stats.plant<2&&stats.closure<1)
assert.ok(cases.every(t=>Number.isFinite(t.shift+t.plant+t.closure+t.stop)))
