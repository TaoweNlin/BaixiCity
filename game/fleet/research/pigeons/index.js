import * as T from 'three'
import {colony,clamp} from './colony.js'
import {rig,lease,release} from './rig.js'

const eyeDefault={x:0,y:1.5,z:3}
const ranges=[10.5,24,46]
// The scene owns the centre and yaw. All observer positions supplied to
// this module are local to root, including vertical distance to the plaza.
export function createPigeons({seed=71,count=12,radius=3.6}={}){
 const n=clamp(Math.round(Number.isFinite(count)?count:12),1,13)
 const spread=clamp(Number.isFinite(radius)?radius:3.6,2.7,4.5)
 const group=colony(seed,n,spread)
 const root=new T.Group()
 root.name='白汐巷 / 广场鸽群'
 root.userData.gi=false
 const bank=lease()
 const levels=[0,1,2].map(k=>rig(root,bank,k,n))
 let active=-1,elapsed=0,live=true,clock=0
 function update(dt=0,{player,eye,night=false,clock:now}={}){
  if(!live)return
  const reference=eye??player??eyeDefault
  const d=Math.hypot(reference.x,reference.z,reference.y??0)
  const tier=d<ranges[0]+(active===0?.9:0)?0:d<ranges[1]+(active===1?1.5:0)?1:d<ranges[2]+(active===2?2.7:0)?2:3
  const changed=tier!==active
  if(changed&&levels[active])levels[active].clear()
  active=tier
  const step=clamp(Number.isFinite(dt)?dt:0,0,.253)
  clock=Number.isFinite(now)?now:clock+step
  if(tier===3){
   // Let an interrupted flight finish behind the distance cut so that the
   // flock can be startled again on arrival from a fast travel.
   if(changed||group.flying){
    const count=Math.max(1,Math.ceil(step*30))
    for(let i=0;i<count;i++)group.step(step/count,null)
   }
   elapsed=0;return
  }
  elapsed+=step
  if(!changed&&tier>0&&elapsed<(tier===1?.039:.08333))return
  const count=Math.ceil(elapsed*60)
  for(let i=0;i<count;i++)group.step(elapsed/count,player)
  elapsed=0
  const batch=levels[tier]
  batch.clear()
  for(const bird of group.birds)batch.put(bird,clock,reference,night)
  batch.commit()
 }
 function stats(){
  let draws=0,triangles=0,shadows=0
  if(live&&levels[active])for(const m of levels[active].all)if(m.visible){
    const n=m.geometry.index.count/3*m.count
    triangles+=n;draws++
    if(m.castShadow)shadows+=n
  }
  if(live&&levels[active])for(const [,m]of levels[active].proxies)if(m.visible)shadows+=m.geometry.index.count/3*m.count
  let airborne=0
  if(live)for(const b of group.birds)if(b.y>.002)airborne++
  return {count:n,radius:spread,level:active,waves:group.waves,airborne,triangles,shadows,draws}
 }
 function dispose(){
  if(!live)return
  live=false
  root.removeFromParent()
  for(const level of levels)level.dispose()
  release()
 }
 update()
 return {root,update,dispose,stats}
}
