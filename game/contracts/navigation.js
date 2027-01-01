import {WorldRegistry,TriggerSet} from '@arcforge2/gameplay'
import {contacts,subjects,locations} from './catalog.js'
import {english} from '../client/locale/index.js'
export const tr=(cn,en)=>english?en:cn
export const label=a=>a?.[+english]??''
export const near=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z)
export const inShop=a=>a.x>445.03&&a.x<466.86&&a.z>=-49.04&&a.z< -26.24&&Math.abs(a.y)<3.7
export function contractResidents(add,all){
  const boss=all.find(n=>n.role==='clerk'&&near(n,contacts.desk)<.64)
  if(boss){boss.contractRole='desk';boss.layer=0}
  const {x,z,yaw}=contacts.dispatch
  const courier=add([[x,z,0,yaw]],'clerk','day',2517,0,true)
  Object.assign(courier,{contractRole:'dispatch',fixed:true,layer:0,sheltered:true})
}
export function createNavigation({game,ui},campaign){
  const triggers=new TriggerSet(),targets=new WorldRegistry(),actors=new WorldRegistry()
  for(const [id,o] of Object.entries(locations)){
    targets.define(id,o)
    if(o.index!=null)continue
    triggers.add(id,{kind:'cylinder',center:[o.x,o.y,o.z],radius:o.radius,height:2.22},
      {events:['onInteract']})
  }
  for(const [id,actor]of Object.entries(contacts))actors.define(id,actor)
  const link=()=>{
    const scope=campaign.scope
    if(scope){
      for(const a of game.people.all){
        if(a.contractRole)actors.bind(a.contractRole,a,scope)
      }
      scope.defer(()=>triggers.reset())
    }
  }
  let nav=null,pin='',language,selected='',pending=[],epoch=-1
  function resolve(){
    const a=game.a,r=campaign.run
    if(campaign.status!=='active')return ''
    if(epoch!==campaign.epoch){
      epoch=campaign.epoch
      pending=campaign.pending.map(g=>g.target)
      if(!pending.includes(selected))selected=''
    }
    if(pending.length<=1)return pending[0]||''
    // Always offer a nearby objective, even when tracking another one.
    const close=pending.find(k=>near(a,targets.get(k))<=targets.get(k).radius&&Math.abs(a.y-targets.get(k).y)<1)
    if(close)return close
    if(selected)return selected
    const best=pending.reduce((p,k)=>near(a,targets.get(k))<near(a,targets.get(p))?k:p)
    return pending.includes(nav?.id)&&near(a,targets.get(nav.id))<near(a,targets.get(best))+4?nav.id:best
  }
  function update(){
    const a=game.a
    if(game.inScene){
      if(nav){nav=null;pin='';ui.showTarget(null)}
      return
    }
    const actual=resolve()
    let id=actual
    if((id==='desk'||id==='pages')&&!inShop(a)){
      id=near(a,locations.west)<=near(a,locations.north)+.25?'west':'north'
    }else if(actual&&inShop(a)&&actual!=='pages'&&actual!=='desk'){
      id=actual==='wheel'?'west':'north'
    }
    if(nav?.id===id&&pin===actual&&language===english)return
    if(!id&&!nav){pin='';return}
    pin=actual;language=english
    const entry=targets.get(id)
    nav=id?{...entry,id,label:label(entry.name),direct:entry.index!=null}:null
    ui.showTarget(nav)
  }
  function check(id,a,commit=false){
    if(!id||a.status!=='free'||!a.grounded||game.zx.active||game.movingBetween)return false
    const site=targets.get(id)
    if(!site||site.index!=null||Math.abs(a.x-site.x)>site.radius||Math.abs(a.z-site.z)>site.radius)return false
    if(id==='desk'&&(!inShop(a)||a.x>=464.18))return false
    if(id==='pages'&&!inShop(a))return false
    if(id==='dispatch'&&(near(a,actors.get(id))>2.768||a.z>39.7))return false
    const probe=triggers.sample(id,a,commit)
    return commit?probe.firedEvents.includes('onInteract'):probe.inside
  }
  function select(id){
    if(!subjects.includes(id)||!campaign.pending.some(g=>g.target===id))return
    selected=id;update()
  }
  return {link,check,select,update,actors,targets,get pin(){return pin},get goal(){return nav},
    clear(){selected='';epoch=-1;nav=null;pin='';ui.showTarget(null);triggers.reset()}}
}
