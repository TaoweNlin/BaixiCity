// The arc is tested in both directions. The weapon stays visible until
// draw reaches zero, so a bad rotation on the way to the back is visible.
import {V,s,hero,step,equip,dispose} from '../output/wallmotion/harness.mjs'
import {base} from '../output/wallmotion/mesh.mjs'
import {writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const args=process.argv.slice(2),guns=args.filter(n=>/^\d\d$/.test(n))
const rates=args.filter(n=>n.startsWith('@')).map(n=>+n.slice(1))
const report={},sums={},detail=[]
const max=Math.max
// Compare the repeated working posture, not just the distance from
// fingertips to the grip. With a folded arm there are two IK branches.
const bend=p=>p.contacts.map((hand,j)=>hand.elbow.clone().sub(j?p.o.sh:p.a.sh).applyQuaternion(p.bodyQ.clone().invert()))
const mm=v=>v.toArray().map(x=>Math.round(x*1e3))
for(const id of guns.length?guns:['02','08','09','36','41']){
 await equip(id)
 const gun=s.prop,root=gun.root
 for(const hz of rates.length?rates:[30,60,120])for(const low of [false,true])for(const side of [1,-1]){
   const label=id+'/'+hz+'/'+(low?'low':'high')+(side<0?'L':'R')
   const q={...base,low,side,height:low?1.063:2.28,dist:low?.554:.476,edge:1.78,port:low?'top':'side'}
   const dt=1/hz,N=Math.round(.4*hz)
   step({draw:1,cover:q,aim:0,fire:0,side:0,speed:0,reload:-1,kick:0,hurt:0},Math.round(.82*hz),dt)
   const peaks=report[label]={},before=bend(hero.pose)
   let last
   const at=(name,value,k)=>{
     if(!Number.isFinite(value))throw Error(label+' '+name)
     const v=+value.toFixed(3)
     if(!peaks[name]||peaks[name][0]<v)peaks[name]=[v,k]
     if(!sums[name]||sums[name][0]<v)sums[name]=[v,label+'/'+k]
   }
   for(const mode of ['out','in','reload']){
     if(mode==='in')step({draw:0},Math.round(.19*hz),dt)
     const ticks=mode==='reload'?Math.round(hz*.973):N
     if(mode==='reload'){
        const after=bend(step({draw:1},Math.round(.26*hz),dt))
        for(let i=0;i<2;i++)at(i?'returnL':'returnR',1000*after[i].distanceTo(before[i]),'settle')
     }
     last=null
     for(let k=0;k<=ticks;k++){
       const phase=k/ticks,draw=mode==='out'?1-phase:mode==='in'?phase:1
       const p=step({draw,reload:mode==='reload'?phase:-1},1,dt)
       const pt=x=>x.clone().applyQuaternion(root.quaternion).add(root.position)
       const frame={q:root.quaternion.clone(),grip:root.position.clone(),tip:pt(gun.muzzle),stock:pt(gun.stock),arms:[p.frames.armR,p.frames.armL,p.frames.foreR,p.frames.foreL],wrists:p.contacts.map(a=>a.wrist)}
       const t=mode+'/'+k
       if(last){
         const scale=180/Math.PI*hz/60
         const angle=frame.q.angleTo(last.q)*scale
         at('gun',angle,t)
         for(const name of ['grip','tip','stock'])at(name,frame[name].distanceTo(last[name])*hz,t)
         for(let j=0;j<4;j++)at(j<2?'arm':'fore',last.arms[j].angleTo(frame.arms[j])*scale,t)
         for(let j=0;j<2;j++)at('wrist',last.wrists[j].distanceTo(frame.wrists[j])*hz,t)
         const contact=draw>.353&&p.contacts[0].centre.distanceTo(root.position)*1000
         if(draw>.353)at('error',contact,t)
         if(args.includes('trace'))detail.push({name:label+'/'+t,draw,angle:+angle.toFixed(2),tip:mm(frame.tip),grip:mm(frame.grip),l:mm(frame.wrists[1]),r:mm(frame.wrists[0]),stock:mm(frame.stock)})
       }
       last=frame
     }
   }
 }
}
dispose()
console.log(JSON.stringify(sums))
mkdirSync('output/raid10',{recursive:true})
writeFileSync('output/raid10/'+(args.find(k=>k.startsWith('tag='))?.slice(4)||'exchange')+'.json',JSON.stringify({report,sums,detail}))
if(args.includes('gate')){
 assert.ok(sums.gun[0]<38,JSON.stringify(sums.gun))
 assert.ok(sums.error[0]<.25,JSON.stringify(sums.error))
 assert.ok(sums.tip[0]<32,JSON.stringify(sums.tip))
 assert.ok(sums.wrist[0]<12,JSON.stringify(sums.wrist))
 // A small rest sway is allowed. A 40 mm shoulder-relative mismatch
 // means about nine degrees for Qinglan's upper arm. A reversed bend
 // plane can miss this point by several hundred millimetres.
 for(const side of ['returnR','returnL'])assert.ok(sums[side][0]<40,JSON.stringify(sums[side]))
 assert.ok(sums.arm[0]<45&&sums.fore[0]<51,JSON.stringify({arm:sums.arm,fore:sums.fore}))
}
