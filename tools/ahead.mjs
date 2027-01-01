import fs from 'node:fs'
import {survey} from '../game/metro/survey.js'
import {roads} from '../game/world/routes.js'
import {trails} from '../game/world/trails.js'
import {grade,farmPlots} from '../game/world/datum.js'
import {profile,coast,mountain} from '../game/metro/region.js'
import {roadAt} from '../game/metro/curvature.js'
import {within} from '../game/estuary/plan.js'
const plan=survey()
const zone=(x,z)=>x>-1080&&x<1480&&z>-1100&&z<180
function place(q){return [q.x,q.z]}
const routes=plan.roads.filter(r=>[r.a,r.b].some(p=>zone(p.x,p.z))&&!within(r.a.x,r.a.z)&&!within(r.b.x,r.b.z)&&!within((r.a.x+r.b.x)/2,(r.a.z+r.b.z)/2))
const paths=routes.map(q=>{
  const n=Math.ceil(q.length/8)
  return {p:Array.from({length:n+1},(_,i)=>place(roadAt(q,q.length*i/n))),lane:q.w,kind:q.name||q.id}
})
const boxes=plan.sites.filter(p=>zone(p.x,p.z)&&!within(p.x,p.z,Math.hypot(p.w||5,p.d||5)*.5+2.2))
const rigid=boxes.map(({x,z,w,d,yaw,name,y})=>[x,z,w,d,yaw,name,y])
const prior=roads.roads.concat(trails.roads).filter(r=>r.t.some(v=>v.z<-693)).map(r=>({kind:r.group,name:r.name,w:r.w,walk:r.walk,p:r.t.filter(v=>v.z<-661).map(place)}))
const banks=Array.from({length:517},(_,i)=>{const x=i*5-1080;return[x,profile(x).north,profile(x).south,coast(x)]})
const coords=paths.flatMap(o=>[o.p[0],o.p.at(-1)]).filter(([x,z])=>x>=1150&&x<1280||x<=-800&&x>-900)
console.log('edge nodes',JSON.stringify(Array.from(new Set(coords.map(v=>v.map(Math.round).join(','))))).slice(0,50))
for(const h of prior.filter(g=>g.kind!=='trail'))console.log(h.name,h.kind,[h.p[0],h.p.at(-1)].map(g=>g.map(Math.round).join(',')))
console.log('Edge y',[-820,1150].map(x=>[-696,-642,-591,-542].map(z=>[grade(x,z),mountain(x,z)])))
const out=JSON.stringify({paths,prior,rigid,banks,farmPlots},(k,v)=>typeof v==='number'?+v.toFixed(3):v)
fs.writeFileSync(new URL('../check/outer.json',import.meta.url),out)
