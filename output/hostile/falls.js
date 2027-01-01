import * as T from 'three'
import {setup} from './setup.js'
import {makeHostiles} from '../../game/raid/hostile/index.js'
import {wave} from '../../game/raid/mission.js'
const V=(...p)=>new T.Vector3(...p),ground=.32
const assert=(v,s)=>{if(!v)throw Error(s)}
async function run(){
 await setup()
 const scene=new T.Scene(),solids=[]
 const host=makeHostiles({scene,ground,solids})
 const group=[wave(0,0)[0],wave(0,0)[1],wave(1,0)[2],wave(1,1)[0],wave(2,0)[0]]
 let t=0,falls=0,min=0,hinge=0,maxErr=0
 const hitParts=['head','arm','leg','torso']
 for(let j=0;j<6;j++){
    host.clear();solids.length=0
    await host.prime(group)
    for(const [k,a] of group.entries()){
      Object.assign(a,{x:4*k,y:ground,z:0,alive:true,yaw:.07*k,aim:j%2,crouch:j%3===0?1:0,pitch:.17,lean:j%4===2?.89:0,armor:80,maxArmor:80,hp:100,maxHp:100})
      host.spawn(a)
      if(j!==5)solids.push({x:4*k,z:-.855,y:ground,w:2.1,h:j===0?2.94:1.063,d:.64,yaw:.23,active:true})
    }
    const step=(h,n)=>{for(let i=0;i<n;i++)host.tick(h,group,t+=h)}
    step(1/60,29)
    for(const [k,a] of group.entries()){
       const r=host.inspect(a)
       const part=hitParts[(j+k)%4]
       const zone=r.hulls.find(h=>h.part===part)
       const impact=zone.a.clone().lerp(zone.b,.68)
       const ray=V(Math.sin(j*.734)*.366,.5*Math.sin(.538*j),-1).normalize()
       if(a.rank!=='guard'&&j%2)a.armor=0
       host.hit(a,part,impact,ray,52+j*35,true)
       a.alive=false
       falls++
    }
    for(let i=0;i<152;i++){
       if(i===97)for(const b of solids)b.active=false
       const dt=[1/30,1/60,1/100][i%3]
       step(dt,1)
       for(const a of group){
         const {rig:r,fall:f}=host.inspect(a)
         const body=r.body
         for(const o of body.list)assert(o.matrix.elements.every(Number.isFinite),o.key+' invalid')
         for(const p of f.nodes){
             min=Math.min(min,p.p.y-ground-p.r)
             assert(p.p.y>ground-.0001&&p.p.y<ground+5,'through floor/infinite')
         }
         if(i>=17)for(const c of f.links)if(c.strength>.98){
           const error=Math.abs(c.a.p.distanceTo(c.b.p)-c.d)
           maxErr=Math.max(error,maxErr)
           if(error>.075)hinge++
         }
         const p=a.head.clone().sub(f.nodes[3].p)
         assert(p.length()<.009,'head detached '+p.length())
       }
    }
    step(1/13,80)
    assert(host.size===0,'expired')
 }
 host.dispose()
 console.log(JSON.stringify({falls,min,hinge,maxErr}))
}
run().catch(e=>{console.error(e.stack);process.exitCode=1})
