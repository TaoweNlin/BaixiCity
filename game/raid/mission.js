import {compileCampaign,createCampaign} from '@arcforge2/gameplay'
import {spawns,markers} from './quay/plan.js'

export const ID='pier071'
export const fileKey='baixi.pier071'
export const difficulties=[
 {name:'强袭',damage:1,accuracy:1,cadence:1,award:1},
 {name:'封锁',damage:1.25,accuracy:.78,cadence:.83,award:1.35}
]
// Each wave specifies the patrol anchor, rank and tactical role. The boss
// has his own marker so that clearance never depends on a random spawn.
export const battalions=[
 [
  [[0,'guard','sentry','support'],[1,'guard','right','flanker'],[2,'guard','relay','radio']],
  [[5,'guard','right','flanker'],[3,'guard','cover','rifle']]
 ],
 [
  [[3,'guard','cover','rifle'],[1,'guard','right','flanker'],[0,'elite','sentry','support'],[5,'guard','relay','radio']],
  [[4,'elite','cover','rifle'],[6,'guard','left','flanker'],[7,'guard','cover','rifle']]
 ],
 [
  [[-1,'boss','captain','captain'],[0,'guard','sentry','support'],[1,'guard','left','flanker']],
  [[5,'elite','right','flanker'],[4,'guard','cover','rifle']]
 ]
]
const total=i=>battalions[i].reduce((sum,q)=>sum+q.length,0)
const action=(id,name,zone,target,on,count=1,checkpoint=false)=>({
 id,name,zone,checkpoint,goals:[{id:'goal.'+id,target,on,count}]
})
export const stages=[
 action('pier','突破外港防线',0,'patrol','down',total(0),true),
 action('carry','穿过一号闸门',0,'gateA','cross'),
 action('shed','夺回转运仓',1,'warehouse','down',total(1),true),
 action('signal','接入调度终端',1,'console','decode'),
 action('advance','穿过二号闸门',1,'gateB','cross'),
 {id:'captain',name:'击败锚王和他的卫队',zone:2,checkpoint:true,goals:[
  {id:'goal.leader',on:'eliminate',target:'boss'},
  {id:'goal.clear',on:'secure',target:'quay'}
 ]},
 action('record','取回汐鹭号航行记录',2,'recorder','upload')
]
const spec=compileCampaign({
 id:fileKey,revision:1,hz:60,targets:['patrol','warehouse','gateA','gateB','console','boss','quay','recorder'],
 missions:[{id:ID,recovery:'checkpoint',record:'score',stages,
  reward:{first:1200,repeat:340,bonus:360,when:[{key:'revives',op:'eq',value:0}]}}]
})

export function createOperation(storage,onChange){
 const game=createCampaign(spec,{storage})
 let settlement=null
 // Restoring a checkpoint rewinds its combat counters. Deaths remain bound
 // to the campaign instance, even when the player closes the browser.
 const lifeKey=fileKey+'.attempt'
 function lives(){
   const n=game.run?.metrics.revives??0
   try{
     const snap=JSON.parse(storage?.getItem(lifeKey)||'null')
     if(game.run&&snap?.instance===game.run.instance&&Number.isSafeInteger(snap.deaths)&&snap.deaths>=0&&snap.deaths<1e6)return Math.max(n,snap.deaths)
   }catch{}
   return n
 }
 function remember(deaths){
   game.measure('revives',deaths)
   try{storage?.setItem(lifeKey,JSON.stringify({instance:game.run.instance,deaths}))}catch{}
   game.flush()
 }
 game.on(e=>{
   if(e.type==='completed')settlement=e
   onChange?.(e)
 })
 function start(resume=false){
   settlement=null
   if(resume&&game.run)return checkpoint(game.status==='failed')
   if(game.run)game.abandon()
   if(!game.accept(ID))return false
   remember(0)
   return true
 }
 function checkpoint(death=false){
   const retries=lives()
   if(!game.retry())return false
   remember(retries+Number(death))
   return true
 }
 const send=(type,target,key=target)=>!!game.run&&game.signal({type,target,key:game.stage.id+'-'+key,instance:game.run.instance})
 return {game,start,checkpoint,send,get settlement(){return settlement},get zone(){return game.stage?.zone??2},
  get target(){
   const id=game.stage?.id
   if(id==='carry')return markers.gates[0]
   if(id==='advance')return markers.gates[1]
   if(id==='signal')return markers.terminal
   if(id==='record')return markers.exit
   return null
  }}
}
export const zoneTitles=['外港装卸区','封锁转运仓','汐鹭号泊位']
export const codeName='断讯泊位'
export const rifleIds=['02','08','09','36']
export function loadoutFor(pair){
 const valid=Array.isArray(pair)&&pair.length===2&&pair[0]!==pair[1]&&pair.every(id=>rifleIds.includes(id))
 return [...(valid?pair:['02','36']),'41']
}
export function wave(zone,index){
 return battalions[zone][index].map(([slot,rank,tactic,role],j)=>{
  const o=slot<0?markers.boss:spawns[zone][slot]
  return {id:'u'+zone+'w'+index+'n'+j,rank,tactic,role,slot,x:o.x,y:o.y,z:o.z,yaw:o.yaw}
 })
}
