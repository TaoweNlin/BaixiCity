import {V} from './forms.js'

// Mount numbers are the accessory palette, never the citizen's skin. The
// two specialists each carry one detachable instrument on mount 26.
const index={
 right:[21,'右肩甲'],left:[22,'左肩甲'],chest:[25,'胸甲'],
 feed:[26,'供弹箱'],radio:[26,'电台']
}
export const shoulder=['right','left']
export const defensive=['right','left','chest']
export function equipKit(actor){
 const kit=actor.kit={}
 const add=(key,hp)=>{
   const [mount,name]=index[key]
   kit[key]={key,name,mount,hp,maxHp:hp,broken:false,point:V(),device:mount===26}
 }
 const heavy=actor.rank==='elite',boss=actor.rank==='boss',support=actor.role==='support'
 if(heavy||boss||support){
   add('chest',boss?150:heavy?80:54)
   for(const key of shoulder)add(key,boss?55:heavy?32:22)
 }
 if(support)add('feed',62)
 if(actor.role==='radio')add('radio',42)
 actor.armor=actor.maxArmor=defensive.reduce((sum,k)=>sum+(kit[k]?.hp||0),0)
 return kit
}

export function strikeComponent(m,key,amount,t){
 const piece=m.kit?.[key]
 if(!piece||piece.broken||!(amount>0))return null
 const loss=Math.min(piece.hp,Math.round(amount))
 if(!loss)return null
 piece.hp-=loss
 if(!piece.device)m.armor=Math.max(0,m.armor-loss)
 if(!piece.hp){
    piece.broken=true
    piece.brokenAt=t
 }
 return {module:key,moduleName:piece.name,moduleBroken:piece.broken,moduleDamage:loss,
         moduleHp:piece.hp,moduleMax:piece.maxHp,equipment:piece.device}
}

// Damage to a plate consumes part of the impact. Only the unspent energy
// reaches the body. A module outside the silhouette never deals ghost HP
// damage to the carrier, even on the round that punches it off its mount.
export function resolveRound(m,part,key,raw,weapon,t){
 if(!m.kit){
   // Standalone range targets can still expose a single damage pool.
   const absorbed=Math.min(m.armor||0,Math.round(raw*(part==='head'?.32:part==='leg'?.42:.79)))
   if(absorbed)m.armor-=absorbed
   return {hp:Math.max(1,raw-absorbed),absorbed,broken:!!absorbed&&!m.armor}
 }
 const piece=m.kit[key]
 if(!piece)return {hp:raw,absorbed:0,broken:false}
 if(piece.broken)return null
 const scale=piece.device?(weapon.device??1):(weapon.armor??1)
 const cost=Math.max(1,Math.round(raw*scale))
 const event=strikeComponent(m,key,cost,t)
 if(!event)return null
 const absorbed=event.moduleDamage
 const hp=piece.device?0:Math.max(1,Math.round(raw*(1-.87*absorbed/cost)))
 return {hp,absorbed,broken:piece.broken,event}
}

// The blast reaches each plate and each instrument along its own line to
// the tank. A high crate can shield a torso and still leave an antenna or
// shoulder exposed. The back of the jacket has no front plate absorption.
export function resolveBlast(m,start,amount,falloff,t){
 const raw=Math.round(amount*falloff(m.chest))
 if(!m.kit)return raw>0?resolveRound(m,'torso','',raw,{},t):null
 const dx=start.x-m.x,dz=start.z-m.z,r=Math.max(.01,Math.hypot(dx,dz))
 const sin=Math.sin(m.yaw),cos=Math.cos(m.yaw)
 const front=(dx*sin+dz*cos)/r,lateral=(dx*cos-dz*sin)/r
 const components=[]
 let hp=raw,absorbed=0,broken=false,event=null
 for(const key in m.kit){
    const p=m.kit[key]
    if(p.broken)continue
    const dose=amount*falloff(p.point)
    const weight=key==='chest'?Math.max(0,front)*.78:
      p.device?.61:.135+.41*Math.max(0,lateral*(key==='right'?-1:1))
    const hit=strikeComponent(m,key,dose*weight,t)
    if(!hit)continue
    components.push(hit)
    if(!event||hit.moduleBroken&&(!event.moduleBroken||hit.equipment))event=hit
    if(hit.moduleBroken)broken=true
    absorbed+=hit.moduleDamage
    if(key==='chest')hp-=Math.min(hp,Math.round(hit.moduleDamage*.76))
 }
 return hp||absorbed?{hp,absorbed,broken,event,components}:null
}
