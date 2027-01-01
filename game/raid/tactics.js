import {apronPlan} from './quay/plan.js'

// Arrival is a consequence of an observed transmission, or of a patrol
// missing its check-in. Destroying the set after a send cannot recall it.
// A safety patrol always exists, even when the sender dies before spotting.
export function reinforcement(q,call,at){
 const {zone,remaining:n}=q,age=at-q.entered
 if(q.wave||q.extraAt)return null
 if(zone===2){
   const m=q.boss
   return !m?.alive||m.hp<=m.maxHp*.684||n<=1&&age>12?{in:1.76,reason:'escort'}:null
 }
 if(call?.sentAt)return {in:zone?.96:1.13,reason:'called'}
 const overdue=zone?17.5:13.4
 if(call?.lostAt){
   if(n>1&&age<(zone?11:8.4))return null
   const wait=n===0?3.15:zone?4.75:4.32
   return {in:wait,reason:'lost'}
 }
 if(!n||age>=overdue||!call&&n<=1)return {in:n?2.05:1.88,reason:'relief'}
 return null
}

// Proximity is measured against the actual control face, not its enclosing
// cargo. Walking around the back of the container cannot operate a switch.
export function byStation(a,p){
 const d=p.x-a.x,l=Math.abs(p.z-a.z)
 return d>.12&&l<1.25&&d*d+l*l<2.7225&&Math.abs(a.y-p.y)<.18
}
export function apronControl({a,s,state:q,quay,arena,squad,cue,notice,game}){
 const lift=quay.lift
 let cleared=false,activated=false
 function reset(){
   q.station=null;q.arrival='';q.lane='';q.apronSupply=true;q.apronHint=false
   cleared=activated=false
 }
 function nearby(){
   if(q.zone||q.practice||s.downed||s.traversal||!a.grounded)return null
   const call=squad.network.call
   if(!q.wave&&!call?.sentAt&&!call?.lostAt&&call?.actor?.alive&&byStation(a,apronPlan.link))return 'link'
   if(!lift.box.rising&&byStation(a,apronPlan.winch))return 'winch'
   return null
 }
 function use(){
   const id=nearby()
   if(!id)return false
   if(s.reload>=0||s.swap>=0||s.loading){notice('先完成武器操作',.74);return true}
   if(id==='link'){
     if(!squad.jam(q.now))return false
     lift.interrupt()
     game.measure('jammed',1,true);cue('accept',apronPlan.link,.94)
     notice('中继已断开　·　敌军失去联络',1.78)
   }else{
     if(!lift.raise())return false
     // The hook starts moving immediately. Detach any active cover on
     // the load before the first instant it ceases to support the body.
     arena.sync(true);activated=true
     game.measure('winch',1,true);cue('gate',apronPlan.sling,1.68)
     cue('accept',apronPlan.winch,.75)
     notice('吊机已启动　·　黄线通往侧翼',1.77)
   }
   q.station=null
   return true
 }
 function tick(){
   q.station=nearby()
   if(!q.zone&&activated&&!cleared&&!lift.box.active){
     cleared=true
     cue('steel',apronPlan.sling,.86)
     notice('货柜已升起　·　可从吊架下通行',1.5)
   }
 }
 return {use,tick,reset}
}
