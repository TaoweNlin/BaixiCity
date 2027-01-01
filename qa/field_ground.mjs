// Continuous incline, crown, curb and crest. Check actual bearing pads in
// world space on the outgoing shoe as well as at the planted ankle.
import {makeWalk,V,turn} from './field_harness.mjs'
import {measureHuman} from '@arcforge2/physics'
import {writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const [tag='ground',outfit='relay']=process.argv.slice(2),hz=60
const {max,min,abs,hypot,round}=Math
const res={},curb=z=>z<1.02?0:z<5.463?.082:0
const levels={
 level:()=>0,
 uphill:(x,z)=>.082*z,downhill:(x,z)=>-.082*z,
 bank:(x,z)=>.072*x+.022*z,
 bridge:(x,z)=>.17*(1-Math.cos(z*.66)),
 curb:(x,z)=>curb(z),stripes:(x,z)=>.011*Math.sin(2.4*z)+.002*Math.sin(9*z+3*x)}
let floor=levels.level
const sample=(x,z)=>floor(x,z)
const live=makeWalk({outfit,floorAt:sample}),{a,hero}=live
const d=measureHuman(hero.rig.skeleton,hero.profile,{headDrop:.0165,kneeRadius:.0494})
const point=V(),origin=V()
let row,last,prevWorld,name,i
function measure(key,v){
 const r=row[key]??{value:-Infinity,at:-1}
 if(v>r.value)row[key]={value:round(1000*v)/1000,at:i}
 assert(Number.isFinite(v),key+' @ '+name+i)
}
function run(key,input,steps){
 name=key;row=res[key]={}
 for(i=0;i<steps;i++){
    const p=live.step(input),root=V(a.x,a.y,a.z),base=turn(a.yaw)
    origin.copy(root)
    const heights=[p.right,p.left].map((f,j)=>{
        let h=Infinity
        for(const pad of d.sole)for(const x of [-1,1]){
           point.copy(pad).setX(x*d.soleWidth*.793).applyQuaternion(f.q).add(f.ankle).applyQuaternion(base).add(origin)
           h=min(h,point.y-floor(point.x,point.z))
        }
        return 1000*h
    })
    if(i>6){
       const gap=min(...heights)
       measure('depth',max(0,-gap))
       if((a.speed<2.1||!input.fwd)&&a.grounded)measure('hover',max(0,gap))
       if(last)measure('hipSpeed',p.base.distanceTo(last)*hz)
       if(prevWorld)measure('vertical',abs(p.base.y+a.y-prevWorld)*hz)
    }
    prevWorld=a.y+p.base.y;last=p.base.clone()
 }
}
try{
 for(const [key,fn] of Object.entries(levels)){
    floor=fn;hero.resetDynamics()
    Object.assign(a,{x:0,y:0,z:0,yaw:0,vx:0,vy:0,vz:0,speed:0,grounded:true})
    for(let i=0;i<35;i++)live.step({})
    run(key,{fwd:1,creep:true},232)
    run(key+'/run',{fwd:1},80)
    run(key+'/brake',{},54)
    console.log(key,...[key,key+'/run',key+'/brake'].map(k=>[res[k].depth.value,res[k].hover?.value??'-',res[k].vertical?.value].join('/')))
 }
}finally{live.dispose()}
mkdirSync('output/raid10',{recursive:true})
writeFileSync('output/raid10/'+tag+'.json',JSON.stringify(res,null,1))
