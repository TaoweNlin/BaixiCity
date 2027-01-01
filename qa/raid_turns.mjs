// Stress real controller, body and wardrobe across interrupted reversals.
// Includes detaching at the apex, where shortest-arc pose mixing may take
// opposite signs for chest, belt, boots or muzzle.
import {s,hero,step,equip,dispose,V} from '../output/wallmotion/harness.mjs'
import {makeArena} from '../game/raid/core/arena.js'
import {makeCover} from '../game/raid/core/cover.js'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const arg=process.argv.slice(2),hz=Number(arg.find(t=>t.startsWith('@'))?.slice(1)||60),dt=1/hz,id=arg.find(t=>/^\d\d$/.test(t))||'02'
const focused=arg.includes('pivot')
const rad=180/Math.PI
const M={},book=[],runs={},polar=(a,b)=>a.angleTo(b)*rad,up=V(0,1,0)
await equip(id)
function play(low,mirror,caseNo){
 const label=(low?'low':'high')+(mirror<0?'L':'R')+caseNo
 const rec=runs[label]={}
 const w=low?1.04:3.92, solid={id:'bay',x:0,y:0,z:0,w,d:low?4.43:2.82,h:low?1.063:2.28,active:true,cover:true,kind:'bay'}
 const arena=makeArena({},[solid],{west:-20,east:20,south:20,north:-20,y:0})
 const a={x:-w/2-[.7,1.61,2.63,3.81,2.1,2.32][caseNo],y:0,z:mirror*(low?.24:.95),yaw:Math.PI/2,speed:0,turn:0,vx:0,vz:0,mode:'idle'}
 const view={yaw:a.yaw,pitch:0},c=makeCover({arena,a,view,s})
 Object.assign(s,{cover:null,draw:1,aim:0,fire:0,kick:0,down:0,side:0,yaw:0,pitch:0,reload:-1,swap:-1,hurt:0,turn:0,forward:0,
  heading:a.yaw,actorX:a.x,actorZ:a.z,sighted:false,held:false,shoulder:mirror,sprint:0,grounded:true,speed:0})
 step({},Math.round(hz*.37),dt)
 let prior=null,n=0,part
 function go(ticks,x=0,vision=false,fire=false,look=false){
   part++
   s.sighted=vision;s.held=fire
   for(let i=0;i<Math.max(1,Math.round(ticks*hz/60));i++){
     if(!c.update(dt,{fwd:0,side:mirror*x,sprint:false})){
        a.speed=a.vx=a.vz=a.turn=0
     }
     const q=s.cover
     const yaw=look?.744*Math.sin(n*dt*5)*mirror:0
     const pitch=look?.342*Math.sin(n*dt*6.7):0
     const p=step({actorX:a.x,actorZ:a.z,heading:a.yaw,speed:a.speed,yaw,pitch,turn:a.turn,side:-a.vz,forward:a.vx,
       aim:q?.peek||0,fire:s.held?1:0,kick:fire?Math.max(0,Math.sin(n*dt*29))*.68:0},1,dt)
     const k=label+'/'+part+'/'+i,frame={k,n,q:q&&[q.mode,q.state,q.port,q.weight,q.facing,q.peek,q.blind,q.slide],info:{}}
     function at(field,v,s=''){
       if(!Number.isFinite(v))throw Error(k+' '+field)
       const n=+v.toFixed(2)
       for(const g of [rec,M])if(!(field in g)||v>g[field][0])g[field]=[n,k+s]
       frame.info[field]=Math.max(frame.info[field]??-1e5,n)
     }
     const H=p.hipsQ,B=p.bodyQ
     const axes=[H,p.spineQ,B,p.headQ,p.frames.armR,p.frames.armL,p.frames.thighR,p.frames.thighL,p.frames.foreR,p.frames.foreL,p.right.q,p.left.q,s.prop.root.quaternion]
     const points=[p.base,p.head,p.right.knee,p.left.knee,p.contacts[0].elbow,p.contacts[1].elbow,p.right.ankle,p.left.ankle,s.prop.root.position]
     const X=V(1,0,0).applyQuaternion(H)
     at('twist',polar(H,B));at('neck',polar(p.headQ,B))
     if(q&&q.weight>.16){
      at('feet',-1000*X.dot(p.left.ankle.clone().sub(p.right.ankle)))
      at('knees',-1000*X.dot(p.left.knee.clone().sub(p.right.knee)))
      if(q.weight>.985)at('trigger',1000*p.contacts[0].centre.distanceTo(s.prop.root.position))
     }
     for(const [j,l] of [p.right,p.left].entries()){
       const side=j?'L':'R'
       const flex=polar(l.hip.clone().sub(l.knee),l.knee.clone().sub(l.ankle))
       at('flex',flex,side)
       const arm=j?p.o:p.a,link=p.contacts[j]
       at('elbow'+side,polar(arm.sh.clone().sub(link.elbow),link.elbow.clone().sub(link.wrist)))
       at('near'+side,-1000*link.wrist.distanceTo(arm.sh))
       at('driver',Math.abs(polar(p.frames['thigh'+side],p.frames['shin'+side])-flex),side)
       at('hip',polar(H,p.frames['thigh'+side]),side)
       at('ankle',polar(l.q,p.frames['shin'+side]),side)
     }
     if(prior){
        const angle=['pelvis','spine','chest','look','arm','arm','thigh','thigh','fore','fore','sole','sole','gun']
        axes.forEach((a,i)=>at(angle[i],polar(a,prior.axes[i])*hz/60))
        const velocity=['baseV','headV','kneeV','kneeV','elbowV','elbowV','bootV','bootV','gripV']
        points.forEach((a,i)=>at(velocity[i],a.distanceTo(prior.points[i])*hz))
     }
     if(arg.includes('trace')){
       frame.hands=[p.a.sh,p.o.sh,p.contacts[0].wrist,p.contacts[1].wrist].map(a=>a.toArray().map(x=>Math.round(1e3*x)))
       frame.base=points.map(a=>a.toArray().map(x=>Math.round(1e3*x)))
       frame.axes=axes.map(a=>a.toArray().map(x=>Math.round(1e3*x)))
       book.push(frame)
     }
     prior={axes:axes.map(a=>a.clone()),points:points.map(a=>a.clone())};n++
   }
 }
 part=0;c.toggle();go(66)
 assert.ok(c.held,'no post '+label)
 if(caseNo<4){
    c.side('guard');go((low?10:8)+caseNo);c.toggle();go(46)
 }else if(caseNo===4){
    c.side('guard');go(9);c.side('guard');go(6);c.side('guard');go(23);go(21,1);go(8,-1);go(5,1);go(56,-1)
    go(27,0);go(32,0,true);c.side('shoulderDown');go(11,0,true);c.side('shoulderUp');c.side('shoulderDown');go(24,0,true);c.side('shoulderUp');go(80,0,true)
    go(27,0,false,true);go(43,0,true,true);go(26,0,false,true);go(23,0);go(36,1);go(35,-1);go(43,0)
 }else{
    go(38,0,true,false,true);go(50,0,true,true,true);go(40,0,false,true,true)
    c.side('shoulder');go(14,0,false,true,true);go(35,1,false,true,true);go(32,-1,true,false,true)
    go(30,0,true);c.toggle();go(38,0,true)
 }
}
// The single-stance transfer can coincide with the zero of the braking
// velocity at refresh rates between the usual fixed timestep multiples.
if(focused){for(const side of [-1,1])play(false,side,4)}
else for(const low of [true,false])for(const side of [-1,1])for(let i=0;i<6;i++)play(low,side,i)
console.log(JSON.stringify(M))
mkdirSync('output/raid10',{recursive:true})
writeFileSync('output/raid10/turn-'+id+'-'+hz+'.json',JSON.stringify({M,runs,book}))
dispose()

// Guard actual failures: separated knee/foot order in the belt frame,
// continuous anatomical rotations through a cancelled turn, measured
// corrective range and a seated trigger. Steps are scaled to 60 Hz.
if(arg.includes('gate')){
 const ceilings={twist:48,neck:56,flex:151,driver:1,hip:148,ankle:81,elbowL:153,elbowR:151,
    feet:0,knees:0,pelvis:24,chest:25,look:26,arm:42,fore:45,thigh:32,sole:36,gun:38,trigger:.25}
 assert.equal(Object.keys(runs).length,focused?2:24)
 for(const [metric,limit] of Object.entries(ceilings)){
    assert.ok(M[metric]&&M[metric][0]<=limit,JSON.stringify({metric,limit,peak:M[metric],hz,id}))
 }
}