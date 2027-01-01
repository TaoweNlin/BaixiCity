import * as T from 'three'
import {setup} from './setup.js'
import {makeHostiles} from '../../game/raid/hostile/index.js'
import {wave} from '../../game/raid/mission.js'
const V=(...args)=>new T.Vector3(...args)
async function run(){
 await setup()
 const scene=new T.Scene()
 const solids=[{x:0,y:0,z:-.975,w:4,h:1.063,d:.562,active:true}]
 const host=makeHostiles({scene,ground:0,solids})
 const group=[wave(0,0)[0],wave(0,0)[1],wave(1,0)[2],wave(1,1)[0],wave(2,0)[0]]
 await host.prime(group)
 for(const [k,a] of group.entries()){
  Object.assign(a,{x:4*k,y:0,z:0,alive:true,yaw:0,aim:0,crouch:0,speed:0,pitch:0,vx:0,vz:0,charge:0,armor:80,maxArmor:80,hp:100,maxHp:100})
  host.spawn(a)
 }
 const series=new Map(),prev=new Map(),p=V()
 for(const a of group)series.set(a.id,{mid:1000,heel:1000,step:0,peakKnee:0,arm:0,mag:0,behind:0,overclip:0})
 const times=[]
 for(let frame=0;frame<470;frame++){
   for(const a of group){
      a.aim=frame>15&&frame<88||frame>256?1:0
      a.crouch=frame>88&&frame<203?1:0
      a.reload=frame>121&&frame<191?(frame-121)/70:0
      a.lean=frame>214&&frame<273?1:0
      a.pitch=frame>247?.264*Math.sin((frame-247)*.082):0
      a.speed=frame>274&&frame<430?3.214:0
      a.vx=a.speed*Math.sin(frame*.016)
      a.vz=a.speed*Math.cos(frame*.016)
      a.yaw=frame>274?(frame-274)*.031:0
      a.x+=a.vx/60;a.z+=a.vz/60
      if(frame===254)host.hit(a,'leg',a.pelvis,V(.42,0,-1),60)
      if(frame===324)host.hit(a,'arm',a.chest,V(0,0,-1),49)
      if(a.aim&&frame%16===0)host.bang(a)
   }
   const start=performance.now()
   host.tick(1/60,group,frame/60);times.push(performance.now()-start)
   for(const a of group){
     const r=host.inspect(a).rig,m=r.body.map,h=series.get(a.id)
     const prior=prev.get(a.id)
     if(prior){
       h.step=Math.max(h.step,prior.muzzle.distanceTo(a.muzzle))
       const range=prior.knee.distanceTo(m['knee-1'].pos)
       if(range>h.peakKnee){h.peakKnee=range;h.kframe=frame}
       const diff=prior.elbow.distanceTo(m.elbow1.pos)
       if(diff>h.arm){h.arm=diff;h.aframe=frame}
       const magDiff=prior.mag.distanceTo(r.parts[18].position)
       if(magDiff>h.mag){h.mag=magDiff;h.mframe=frame}
     }
     prev.set(a.id,{muzzle:a.muzzle.clone(),knee:m['knee-1'].pos.clone(),elbow:m.elbow1.pos.clone(),mag:r.parts[18].position.clone()})
     h.mid=Math.min(h.mid,m['knee-1'].pos.y)
     if(a.crouch&&frame>111&&a.rank!=='boss')h.overclip=Math.max(h.overclip,a.muzzle.z-a.z)
     if(frame%5!==0)continue
     for(const o of r.citizen.group.draws){
       if(o.material.side===1||!o.geometry.name.endsWith(' / bottoms'))continue
       const g=o.geometry.attributes
       for(let j=0;j<g.position.count;j+=2){
         p.fromBufferAttribute(g.position,j)
         o.applyBoneTransform(j,p)
         if(p.y<h.heel){h.heel=p.y;h.yframe=frame}
       }
     }
   }
 }
 const mm=v=>Object.fromEntries(Object.entries(v).map(([k,n])=>[k,k.includes('frame')?n:Math.round(n*1000)]))
 for(const a of group)console.log(a.id,JSON.stringify(mm(series.get(a.id))))
 times.sort((a,b)=>a-b);console.log('tick',times[235].toFixed(2),times[446].toFixed(2))
 host.dispose()
}
run().catch(e=>{console.error(e.stack);process.exitCode=1})
