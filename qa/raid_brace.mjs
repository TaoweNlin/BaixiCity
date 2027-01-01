// Exercise the finite wall independently of the motor's plane solver.
// Transform every left glove vertex into the map and compare to all six
// faces of an actual box through the approach, hold and withdrawal.
import {V,s,hero,step,equip,dispose} from '../output/wallmotion/harness.mjs'
import {makeArena} from '../game/raid/core/arena.js'
import {makeCover} from '../game/raid/core/cover.js'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
const args=process.argv.slice(2),ids=args.filter(v=>/^\d\d$/.test(v))
const rate=Number(args.find(a=>a.startsWith('@'))?.slice(1)||60)
const dt=1/rate,probe=V(),up=V(0,1),surfaces=[],records=[]
hero.root.traverseVisible(mesh=>{
 if(!mesh.isSkinnedMesh||mesh.name.includes('edge'))return
 const attr=mesh.geometry.attributes.skinIndex,bones=mesh.skeleton.bones
 const indices=[]
 for(let i=0;i<attr.count;i++){
   const k=bones[attr.getX(i)].name
   if(/^Left(Thumb|Index|Middle|Ring|Little|Hand)/.test(k))indices.push(i)
 }
 if(indices.length)surfaces.push({mesh,indices})
})
const count=surfaces.reduce((n,x)=>n+x.indices.length,0)
assert.ok(count>2000)
function measure(a,box){
 let peak=-Infinity,idx
 for(const {mesh,indices} of surfaces){
    mesh.skeleton.update()
    for(const i of indices){
       mesh.getVertexPosition(i,probe).applyMatrix4(mesh.matrixWorld).applyAxisAngle(up,a.yaw)
       const depth=Math.min(box.w/2-Math.abs(a.x+probe.x-box.x),box.d/2-Math.abs(a.z+probe.z-box.z),
          box.y+box.h-a.y-probe.y,a.y+probe.y-box.y)
       if(depth>peak){peak=depth;idx=i}
    }
 }
 return {value:Math.round(peak*10000)/10,idx}
}
try{
 for(const id of ids.length?ids:['02','08','09','36','41']){
  await equip(id)
  for(const low of [true,false])for(const sign of [1,-1]){
   const box={x:0,y:0,z:0,w:low?1.04:3.92,d:low?4.43:2.82,h:low?1.063:2.28,kind:low?'low':'high',id:'panel',active:true,cover:true}
   const arena=makeArena({},[box],{west:-20,east:20,north:-20,south:20,y:0})
   const a={x:-box.w/2-2.53,y:0,z:sign*(low?.193:.792),yaw:Math.PI/2,vx:0,vz:0,mode:'idle'}
   const view={yaw:a.yaw,pitch:0},ctrl=makeCover({a,view,arena,s})
   Object.assign(s,{id,cover:null,reload:-1,draw:1,fire:0,aim:0,hurt:0,down:0,swap:-1,kick:0,yaw:0,pitch:0,turn:0,
      heading:a.yaw,actorX:a.x,actorZ:a.z,held:false,sighted:false,shoulder:sign,sprint:0,speed:0,side:0,forward:0})
   step({},Math.round(rate*.35),dt)
   const rec={id,low,sign,frames:0,peak:-Infinity,hold:null,contact:0,grip:0,arm:0,fore:0}
   let previous
   function advance(tag,seconds,side=0){
    const n=Math.round(seconds*rate)
    for(let i=0;i<n;i++){
      ctrl.update(dt,{side,fwd:0,sprint:false})
      const q=s.cover
      const p=step({actorX:a.x,actorZ:a.z,heading:a.yaw,turn:a.turn,speed:a.speed,side:-q.slide,
        forward:a.vx*q.nx+a.vz*q.nz,aim:q.peek||0,fire:s.held?1:0},1,dt)
      if(!['blind','hold','leave'].includes(tag))continue
      const v=measure(a,box)
      if(v.value>rec.peak){rec.peak=v.value;rec.at=[tag,i,v.idx]}
      if(tag==='hold')rec.hold=v.value
      rec.frames++
      if(p.humanTask.surfaces?.[1]?.pressure>.95)rec.contact++
      rec.grip=Math.max(rec.grip,1000*p.contacts[0].centre.distanceTo(s.prop.root.position))
      const joint=[p.frames.armL,p.frames.foreL]
      if(previous)for(const [j,k] of ['arm','fore'].entries()){
         rec[k]=Math.max(rec[k],joint[j].angleTo(previous[j])*180/Math.PI*rate/60)
      }
      previous=joint
    }
   }
   ctrl.toggle();advance('enter',.97);advance('wait',.29)
   advance('slide',low?1.49:.52,sign);advance('rest',.52)
   s.sighted=true;advance('look',.65);s.sighted=false;advance('hide',.51)
   s.held=true;advance('blind',.63);advance('hold',.67)
   s.held=false;advance('leave',.48)
   ctrl.detach(true)
   records.push(rec)
   console.log(id,box.kind,sign,rec.peak,rec.hold,rec.contact,rec.arm.toFixed(2),rec.fore.toFixed(2),rec.at.join('/'))
  }
 }
}finally{dispose()}
const tag=args.find(a=>a.startsWith('tag='))?.slice(4)||'brace-'+rate
mkdirSync('output/raid10',{recursive:true})
writeFileSync('output/raid10/'+tag+'.json',JSON.stringify({rate,count,records},null,1))
if(args.includes('gate'))for(const r of records){
 assert.ok(r.contact>0&&r.peak<.5&&r.hold>=-8&&r.grip<.25,JSON.stringify(r))
 assert.ok(r.arm<42&&r.fore<45,JSON.stringify(r))
}
