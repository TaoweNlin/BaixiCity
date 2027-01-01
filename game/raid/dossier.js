import {clamp,lerp,damp} from '@arcforge2/core'
import {wave} from './mission.js'
import {archetypes} from './squad.js'
import {roleTraits,assignTeam} from './ai/teams.js'

// The preview actor is borrowed from the live combat rig. It has no entry
// in squad updates, targeting, objective counters or persistence.
export const dossiers=[
 {label:'突击手',rank:'guard',name:'断潮突击手',en:'BREAKWATER',gun:'海燕　/　QL–08',unit:wave(0,1)[1],
  copy:'断潮的常规步枪队。短点射后常借装卸车掩护，交替守住货场和闸门。',cue:'掩护射击',advice:'瞄准持枪的手臂打断点射，趁他们重新架枪时换个角度。'},
 {label:'精英',rank:'elite',name:'破阵卫士',en:'BREACH TEAM',gun:'烬潮　/　QL–09',unit:wave(1,1)[0],
  copy:'驻守转运仓的装甲卫队，使用单眼瞄镜和分体护甲。受损的甲片会单独脱落。',cue:'胸甲与两侧肩甲',advice:'用烬潮集中打碎一块甲片，继续攻击暴露部位。从背后绕近也能避开胸甲。'},
 {label:'首领',rank:'boss',name:'锚王',en:'ANCHOR',gun:'沉锚　/　六管电磁转炮',unit:wave(2,0)[0],
  copy:'断潮的港区指挥官。封闭头盔连接背部供能仓，重伤时会让转炮进入过载状态。',cue:'电磁炮与迫击弹',advice:'红色光束锁定时找掩体，红圈出现时迅速离开。用雪脊命中蓄能的炮口，一发就能打断。'},
 {label:'压制手',rank:'guard',name:'支援压制手',en:'GUNNER',gun:'海燕　/　鼓式供弹',unit:wave(0,0)[0],
  copy:'橙黄色供弹箱是持续火力的来源。压制手会先架枪，朝暴露的位置扫射，随后低头换带。',cue:'供弹箱',advice:'等对方换带再向前转移。打坏供弹箱会迫使她改用短点射。靠近油桶时也可以引爆燃料。'},
 {label:'通信兵',rank:'guard',name:'通信兵',en:'SIGNALS',gun:'海燕　/　移动电台',unit:wave(0,0)[2],
  copy:'在冷柜侧巡查的联络员。抬手按耳时，她正把前线情况报告给一号闸的后备队。',cue:'电台',advice:'在发报完成前击碎电台或切断冷柜中继。失联后巡逻队会延迟抵达，从冷链侧进入。'},
 {label:'侧翼兵',rank:'guard',name:'侧翼兵',en:'FLANKER',gun:'海燕　/　轻装突击',unit:wave(0,0)[1],
  copy:'趁正面火力吸引注意力，绕向掩体没有防护的一侧。轻装和短停冲刺是他们的优势。',cue:'快速绕行',advice:'留意左右脚步，命中腿部可以打断包抄。近距离遇袭，朝空旷一侧闪避并切出夜泊。'}
]
export function makeDossier({a,rig,cam}){
 let profile=null,actor=null,rotation=0,goal=0,zoom=0,close=0
 const pose=[]
 function clear(){
   if(actor)rig.remove(actor)
   pose.length=0;actor=profile=null;close=zoom=0
 }
 function view(n){
   clear()
   profile=dossiers[n]
   if(!profile)return
   const traits=roleTraits(profile.unit,archetypes[profile.rank])
   rotation=goal=profile.rank==='boss'?.356:.35
   const unit=profile.unit
   actor={...unit,x:a.x,y:a.y,z:a.z,alive:true,elite:profile.rank==='elite',boss:profile.rank==='boss',
     yaw:-Math.PI*.5+rotation,hp:traits.health,maxHp:traits.health,armor:traits.armor,maxArmor:traits.armor,
     aim:0,fire:0,crouch:0,lean:0,pitch:0,charge:0,phase:0,speed:0,vx:0,vz:0,reload:0}
   actor.c=traits;assignTeam(actor)
   rig.spawn(actor);pose.push(actor)
   rig.tick(0,pose,0)
 }
 function move(dx,dy=0){
   if(actor){goal+=dx;zoom=clamp(zoom+dy,0,1)}
 }
 function step(dt,time){
   if(!actor)return
   rotation=lerp(rotation,goal,damp(17,dt))
   close=lerp(close,zoom,damp(13.5,dt))
   actor.yaw=-Math.PI*.5+rotation
   if(actor.boss)actor.charge=Math.max(0,Math.sin(time*1.02-1.266))**3*.84
   rig.tick(dt,pose,time)
 }
 function aim(){
   const wide=cam.aspect>1.15,boss=actor.boss
   const depth=(wide?3.36:3.89)+(boss?.26:0)
   const lift=lerp(boss?1:.92,actor.head.y-a.y-.151,close)
   const tall=cam.aspect<.9
   cam.fov=lerp(tall?57:wide?40.8:45,tall?26:wide?17.33:22,close)
   const width=Math.tan(cam.fov*Math.PI/360)*cam.aspect
   const eye=cam.position.set(a.x-depth,a.y+lift+.105,a.z-.064)
   let angle=Math.atan2(.064,depth)-Math.atan(width*(wide?.447:.028))
   if(wide){
     // Keep the long rotating gun inside the image at full length.
     const m=actor.muzzle,pad=boss?.211:.069
     const near=Math.atan2(m.z-eye.z-pad,m.x-eye.x)
     const far=Math.atan2(m.z-eye.z+pad,m.x-eye.x)
     const safe=Math.max(far-Math.atan(width*.913),Math.min(angle,near+Math.atan(width*.086)))
     angle=lerp(safe,angle,close)
   }
   cam.lookAt(a.x,a.y+lift-(tall?depth*Math.tan(cam.fov*Math.PI/360)*.476:0),eye.z+depth*Math.tan(angle))
   cam.updateProjectionMatrix();cam.updateMatrixWorld(true)
 }
 return {view,clear,move,aim,step,get actor(){return actor},get zoom(){return zoom}}
}
