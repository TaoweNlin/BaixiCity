import {createWorkshop} from './motion/workshop.js'
import {Vector3} from 'three'
import {raySphere} from '@arcforge2/physics'
import {clamp} from '@arcforge2/core'
import {walkStep,setMotion} from '../client/ground.js'
import {makeTraversal} from '../client/traversal.js'
import {apronControl,reinforcement} from './tactics.js'
import {makeArena} from './core/arena.js'
import {makeCover} from './core/cover.js'
import {coverFoley} from './cover/sound.js'
import {createRange,stations} from './cover/range.js'
import {makeHealth} from './core/health.js'
import {makeVolley} from './core/volley.js'
import {makeQuay,point,markers} from './quay/index.js'
import {X0,Z0,FLOOR,LENGTH,WIDTH} from './quay/plan.js'
import {makeHostiles} from './hostile/index.js'
import {makeFeedback} from './feedback.js'
import {reserveEntry} from './ai/entry.js'
import {makeSquad} from './squad.js'
import {createOperation,loadoutFor,difficulties,zoneTitles,wave,rifleIds} from './mission.js'
import {lines} from './voices.js'
import {makeDialogue} from './dialogue.js'
import {makeFootfalls} from './footfalls.js'
import {makeDossier,dossiers} from './dossier.js'

const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const zero={side:0,fwd:0,jump:false,sprint:false,creep:false}
const edge=WIDTH*.5
const bounds={west:X0,east:X0+LENGTH,north:Z0-edge,south:Z0+edge,y:FLOOR}
const doors=['carry','advance']
const calls=['start','shed','berth']
const goals=['pier','shed','captain']
const addons=['second','elite']
import {choiceKey,portArchive} from './archive.js'
const playback=['play','fall']
function storageForGame(){
 try{return location.hash.startsWith('#audit')&&!location.hash.includes('persist')?null:localStorage}catch{return null}
}

export function makeRaid({scene,world,city,hero,a,tps,camera,look,events,resetAt,goBack}){
 const s=tps.state,view=camera.view,cam=look.cam
 const storage=storageForGame()
 let saved=null
 try{saved=JSON.parse(storage?.getItem(choiceKey)??'null')}catch{}
 const state={mode:'off',difficulty:saved?.difficulty===1?1:0,weapons:loadoutFor(saved?.pair),slot:0,
   zone:0,wave:0,subtitle:null,message:null,tag:null,now:0,entered:0,extraAt:0,dead:0,remaining:0,
   cinematic:0,goal:null,range:0,interact:false,lastStop:null,boss:null,ready:false}
 const operation=createOperation(storage,changed),game=operation.game
 const people=[],startAt=new Vector3()
 let quay,arena,rig,display,cover,traversal,station,squad,fields,health,feedback,steps,seed=7801,clock=0,previous=null,gen=0
 let pendingZone=-1,queuedBoss=false,reading=null,range=null
 let study=null
 function endStudy(){
   if(!study)return
   study.dispose();study=null;state.study=false
   look.native?.frame?.reset()
 }
 function enterStudy(){
   if(study){endStudy();return}
   if(state.mode!=='brief'||!state.ready||state.dossier>=0)return
   study=createWorkshop({hero,tps,cam,weapon:state.weapons[0],leave:endStudy})
   state.study=true
   look.native?.frame?.reset()
 }
 const training=()=>!!state.practice
 const ledger={
    get status(){return training()?'drill':game.status},
    get run(){return training()?null:game.run},
    measure(...args){if(!training())return game.measure(...args)}
 }
 let sceneryTime=0,oldMags=null
 const playing=()=>state.mode==='play'
 const now=()=>clock
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const notice=(text,secs=1.6)=>{state.message={text,until:clock+secs}}
 const emit=e=>{events.sound(e);self.onCue?.(e,s.clock)}
 function spatial(origin,gain){
   if(!origin)return {pan:0,gain}
   const d=distance(origin,a)
   const pan=((origin.z-a.z)*Math.sin(view.yaw)-(origin.x-a.x)*Math.cos(view.yaw))/Math.max(1,d)
   return {pan:clamp(pan,-.86,.86),gain:gain/(1+.044*d)}
 }
 function cue(name,origin=null,gain=1){emit({raid:true,name,...spatial(origin,gain)})}
 const footwork=coverFoley({hero,a,emit})
 const dialogue=makeDialogue({lines,state,stage:()=>game.stage?.id,now,spatial,emit})
 const {voice,later}=dialogue
 function mode(next){
   state.mode=next
   if(next==='off')delete document.body.dataset.raid
   else document.body.dataset.raid=next
   if(next!=='play')tps.release()
   self.onMode?.(next)
 }
 function mount(){
   if(quay)return
   quay=makeQuay({scene,city})
   arena=makeArena(world,quay.solids,bounds)
   rig=makeHostiles({scene,ground:FLOOR,solids:quay.solids.filter(o=>!o.rayOnly),props:tps.props})
   steps=makeFootfalls({arena,rig,listener:a,emit,spatial})
   display=makeDossier({a,rig,cam})
   cover=makeCover({arena,a,view,s,notice,people,route:(a,b)=>squad.route(a,b)})
   traversal=makeTraversal({a,world,view,s,arena,people,cover,notice,cue})
   feedback=makeFeedback(scene,city,cam)
   health=makeHealth({a,s,view,arena,people,rig,quay,feedback,game:ledger,cue,voice,notice,rand,death,down,now,exposure:sample=>fields.exposure(sample)})
   fields=makeVolley({arena,hero,a,rand,feedback,damageObject:health.damageObject,
     damagePlayer:health.damagePlayer,explode:health.explode,sound:cue})
   squad=makeSquad({arena,world,people,rig,player:a,gun:s,fields,voice,announce:notice,rand})
   station=apronControl({a,s,state,quay,arena,squad,cue,notice,game:ledger})
 }
 function wipe(ready=false){
   endStudy()
   if(!quay)return
   range?.hide();state.practice=null
   display.clear();state.dossier=-1
   dialogue.reset();people.length=0;clock=0;pendingZone=-1;queuedBoss=false;reading=null
   traversal.reset();station.reset()
   cover.detach(true);footwork.reset();fields.clear();rig.clear(ready);squad.reset();feedback.clear();quay.reset();arena.sync(true)
   health.reset()
   Object.assign(state,{wave:0,zone:0,now:0,entered:0,extraAt:0,remaining:0,dead:0,goal:null,tag:null,
     message:null,subtitle:null,boss:null,interact:false,cinematic:0,lastStop:null,range:0})
   s.queuedShot=false;s.alert='';s.marker=0
   emit({raid:true,reset:true})
 }
 async function briefing(prepare){
   if(state.mode==='off'){
     previous={x:a.x,y:a.y,z:a.z,yaw:a.yaw}
     oldMags={mags:s.mags,id:s.id,weapon:s.weapon,stats:s.stats}
   }
   const stamp=++gen
   mount();mode('brief');wipe();state.ready=false
   city.raidFixtures=quay.lamps
   a.raidActive=true;quay.root.visible=rig.group.visible=true;arena.enter()
   resetAt(point(4,.5,-1.85));view.pitch=.041
   sceneryTime=0
   look.native?.frame?.reset()
   const ok=await tps.boot(false)
   if(stamp!==gen)return false
   // Keep both entrance groups hot across wipe(true). No asynchronous
   // citizen construction on the first combat frame.
   await Promise.all([rig.prime?.([...wave(0,0),...wave(0,1)]),
      ...state.weapons.map(id=>tps.props.preload(id))])
   if(stamp!==gen)return false
   // Browser resource readiness is part of this transaction. No weapon
   // selection, input capture or deployment until the final upload completes.
   if(ok&&prepare)await prepare()
   if(stamp!==gen)return false
   state.ready=!!ok
   if(!ok){notice('装备装载失败，请重新进入',2);return false}
   return true
 }
 function choose(id){
   if(state.mode!=='brief'||!rifleIds.includes(id))return
   const i=state.weapons.indexOf(id),slot=state.slot
   if(i===slot){state.slot=1-slot;return}
   if(i!==-1)state.weapons[i]=state.weapons[slot]
   state.weapons[slot]=id;state.slot=1-slot
   tps.props.preload(id)?.catch?.(()=>{})
   s.cue('tick')
 }
 async function practice(){
   if(state.mode==='brief'&&(!state.ready||state.dossier>=0)||state.mode!=='brief'&&!training())return
   const current=++gen
   const index=training()?(state.practice.index+1)%stations.length:0
   const debug=!!state.practice?.diagnostics
   mode('loading');wipe(true)
   range??=createRange({scene,impact:feedback.impact,cue})
   range.choose(index);state.practice=range.level
   state.practice.diagnostics=debug
   arena.sync(true);seed=13381+index
   resetAt(stations[index].start);view.pitch=.022
   const equipped=await tps.boot(false)
   if(current!==gen)return
   if(!equipped){await briefing();return}
   s.mags=Object.fromEntries(state.weapons.map(id=>[id,s.mags[id]]))
   mode('play')
   state.tag={index:index+1,title:'掩体练习  ·  '+stations[index].label,until:1.71}
 }
 async function begin(retry=false,resume=false){
   if(!['pause','brief','fail','win'].includes(state.mode)||state.mode==='brief'&&!state.ready)return
   const current=++gen
   mode('loading')
   wipe(true)
   try{storage?.setItem(choiceKey,JSON.stringify({pair:state.weapons.slice(0,2),difficulty:state.difficulty}))}catch{}
   const ok=retry?operation.checkpoint(true):operation.start(resume)
   if(!ok){mode('fail');return}
   const zone=operation.zone
   for(let i=0;i<zone;i++)quay.gate(i,true,true)
   arena.sync(true)
   seed=67307+zone*371+state.difficulty
   resetAt(markers.checkpoints[zone])
   view.pitch=.022
   look.native?.frame?.reset()
   const equipped=await tps.boot(false)
   if(current!==gen)return
   if(!equipped){mode('fail');return}
   s.mags=Object.fromEntries(state.weapons.map(id=>[id,s.mags[id]]))
   game.measure('difficulty',state.difficulty)
   game.measure('revives',game.run?.metrics.revives||0)
   mode('play')
   enter(zone,true)
   game.flush()
 }
 function leave(){
   if(!quay)return
   gen++;state.ready=false;game.flush();wipe();tps.exit()
   if(oldMags){Object.assign(s,oldMags);oldMags=null}
   rig.group.visible=quay.root.visible=false
   arena.leave();a.raidActive=false;mode('off')
   city.raidFixtures=city.raidEmitters=null
   goBack(previous);previous=null
   look.native?.frame?.reset()
 }
 function pause(){
   if(playing()){mode('pause');game.flush();cue('pause')}
   else if(state.mode==='pause'){mode('play');cue('resume')}
 }
 function spawn(i,delay){
   const units=wave(state.zone,i)
   for(const [j,spec] of units.entries()){
    const start=i?reserveEntry(spec,state.zone,arena,a,people,tps.lens.eye,tps.lens.axis,state.arrival==='lost'):spec
    const m=squad.spawn(start,state.zone,delay+j*.194)
    if(m.boss)state.boss=m
   }
   state.wave=i
   if(!i)rig.prime?.(wave(state.zone,1))?.catch?.(()=>{})
   state.remaining=people.filter(m=>m.alive).length
 }
 function enter(zone,fromStart=false){
   if(!fromStart){
    health.resupply();fields.clear()
    for(let i=people.length-1;i>=0;i--)if(!people[i].alive&&people[i].deathAge>3){
      rig.remove(people[i]);people.splice(i,1)
    }
   }
   pendingZone=-1;queuedBoss=false
   state.zone=zone;state.extraAt=0;state.arrival='';state.station=null;state.entered=clock;state.dead=0
   state.tag={title:zoneTitles[zone],index:zone+1,until:clock+2.64}
   if(!zone){state.apronSupply=true;state.apronHint=false}
   spawn(0,!zone?.93:fromStart?2.08:1.16)
   voice(calls[zone],zone===1?people.find(o=>o.alive):null)
   if(!zone)later(lines.start[3]+.14,'arrival')
   if(zone===2)later(lines.berth[3]+.24,'boss',state.boss)
   if(!fromStart)notice('进度已保存　·　恢复生命和补给',2.6)
 }
 function changed(event){
   if(event.type==='stage'){
    const id=game.stage.id
    if(doors.includes(id)){
     const i=doors.indexOf(id)
     quay.gate(i,true);rig.prime?.(wave(i+1,0))?.catch?.(()=>{});cue('gate',markers.gates[i],1.39)
     voice(i?'decrypt':'gate')
    }else if(id==='signal')voice('ready')
    else if(id==='record')voice('recover')
    else if(id==='shed'||id==='captain')pendingZone=operation.zone
   }else if(event.type==='completed'){
     tps.release();cue('success');voice('outro',null,5)
     mode('win')
   }
 }
 function death(m,info){
   state.remaining=Math.max(0,state.remaining-1);state.dead++
   state.lastStop={who:m.display,part:info.name,until:clock+1.86,streak:health.status.streak}
   if(m.boss)operation.send('eliminate','boss',m.id)
   else if(m.zone<2)operation.send('down',m.zone?'warehouse':'patrol',m.id)
 }
 function down(){
   traversal.reset();cover.detach(true);mode('fall')
   game.fail('down');voice('fail',null,5);cue('fail')
 }
 function action(){
   if(!playing())return
   const stage=game.stage?.id
   if(state.interact){
    const isEnd=stage==='record'
    if(reading||!(isEnd||stage==='signal'))return
    tps.release()
    reading={elapsed:0,duration:isEnd?1.53:1.18,stage}
    cue('read');return
   }
   if(!training()&&station.use()){tps.release();return}
   if(cover.action())return
   if(state.goal)notice('接近标记位置　·　'+Math.round(state.range)+' 米',1)
   else if(!cover.held&&cover.near)cover.toggle()
 }
 function progress(dt){
   const id=game.stage?.id,zone=state.zone
   const boss=state.boss
   station.tick()
   if(zone===0&&state.apronSupply){
     const p=markers.apron.supply,h=health.status
     if(a.x<p.x+.49&&distance(a,p)<1.16&&(h.shield<h.maxShield||h.meds<2)){
       const old=h.shield,med=h.meds<2
       h.shield=Math.min(h.maxShield,h.shield+48)
       if(med)h.meds++
       h.shieldLost=0
       state.apronSupply=false;cue('repair',p,.86);game.measure('apronSupply',1,true)
       notice(['现场补给',h.shield>old?'护盾 +'+Math.ceil(h.shield-old):'',med?'急救针 +1':''].filter(Boolean).join('　·　'),1.86)
     }else if(!state.apronHint&&!state.message&&a.x>X0+9.1&&a.x<p.x-1.4){
       state.apronHint=true;notice('沿青色标线推进　·　十字处可补充护盾与急救针',2.36)
     }
   }
   if(goals.includes(id)){
     const arrival=reinforcement(state,squad.network.call,clock)
     if(arrival){
       state.extraAt=clock+arrival.in;state.arrival=arrival.reason
       game.measure('arrival_'+arrival.reason,1,true)
       if(zone===0){
         const wait=lines.start[3]+lines.arrival[3]+.47-(clock-state.entered)
         if(wait>0)later(wait,addons[zone])
         else voice(addons[zone],null,2)
         notice(arrival.reason==='called'?'呼叫已送达　·　一号闸增援逼近':
            arrival.reason==='lost'?'联络中断　·　巡逻队将从冷链侧排查':'闸门换防　·　注意两侧来敌',1.84)
       }else if(zone===1&&arrival.reason==='lost')notice('失去联络　·　警卫改道巡查',1.63)
       else if(zone===2&&!boss?.alive)notice('最后的护卫正从吊机区逼近',2.2)
     }
     if(!state.wave&&state.extraAt&&clock>=state.extraAt){
       spawn(1,state.arrival==='called'?.82:1.18);state.extraAt=0
       if(zone===1)voice(addons[zone],people.find(m=>m.alive&&m.elite&&m.id.startsWith('u1w1')),2)
     }
     if(zone===2&&state.wave&&!state.remaining&&!boss?.alive&&!queuedBoss){
       queuedBoss=true;operation.send('secure','quay')
     }
   }else if(id==='carry'&&a.x>markers.gates[0].x+1.19)operation.send('cross','gateA')
   else if(id==='advance'&&a.x>markers.gates[1].x+1.19)operation.send('cross','gateB')
   if(pendingZone!==-1)enter(pendingZone)
   const destination=operation.target
   state.goal=destination
   state.range=destination?distance(a,destination):0
   state.interact=!!destination&&['record','signal'].includes(game.stage.id)&&state.range<2.43
   if(reading){
    if(!state.interact||reading.stage!==game.stage.id)reading=null
    else if((reading.elapsed+=dt)>=reading.duration){
     cue('accept')
     if(reading.stage==='signal')operation.send('decode','console')
     else operation.send('upload','recorder')
     state.goal=operation.target;state.interact=false;reading=null
    }
   }
 }
 function before(dt,input,time){
   if(study)return
   if(state.mode==='brief'){
    sceneryTime+=dt
    display.step(dt,sceneryTime)
    tps.step(dt,zero,time)
    setMotion(a,'idle',dt);a.speed=a.vx=a.vz=0
    return
   }
   if(!playback.includes(state.mode))return
   clock+=dt;state.now=clock
   if(playing()&&!training())game.tick(1)
   if(training())range.tick(dt)
   quay.tick(dt,clock);arena.sync()
   feedback.start(dt,clock)
   health.advance(dt)
   if(state.message?.until<=clock)state.message=null
   if(state.tag?.until<=clock)state.tag=null
   if(state.lastStop?.until<=clock)state.lastStop=null
   if(state.subtitle?.until<=clock)state.subtitle=null
   if(playing())dialogue.tick()
   const priorMotion=s.traversal
   const moving=playing()&&traversal.update(dt,input)
   if(moving&&s.traversal&&s.traversal!==priorMotion)ledger.measure(s.traversal.kind,1,true)
   const motion=tps.step(dt,playing()?input:zero,time)
   motion.jump=false
   if(playing()){
     if(!moving&&!cover.update(dt,motion,input))walkStep(a,motion,dt,squad.walkWorld||world,view.yaw)
   }else{
     a.turn=a.vx=a.vz=a.speed=0
     setMotion(a,'idle',dt)
   }
 }
 function after(dt){
   if(!playback.includes(state.mode))return
   if(s.downed||s.hurt>.62){
     const closure=s.downed?Math.min(1,s.down*4):.75*(s.hurt-.62)/.38
     hero.rig.blink(Math.max(hero.rig.closure||0,closure))
   }
   const body=fields.body()
   squad.update(dt,clock,body,difficulties[state.difficulty],playing())
   if(playing()){steps(people,clock);footwork.tick(s.cover,clock)}
   fields.tick(dt,clock,people,playing())
   feedback.finish()
   if(playing()&&!training())progress(dt)
   if(state.mode==='fall'&&s.down>=.997)mode('fail')
 }
 function draw(){
   if(study){study.draw();return}
   if(state.mode!=='brief')return
   if(display.actor){hero.root.visible=false;display.aim();return}
   const wide=cam.aspect>1.15,tall=cam.aspect<.9
   const change=Math.sin(sceneryTime*.19)
   cam.position.set(a.x-3.12+.062*change,FLOOR+1.16+.043*Math.sin(sceneryTime*.41),a.z-.693+.084*change)
   startAt.set(a.x+.34,FLOOR+(tall?.126:.934),a.z-(wide?.769:0)*Math.min(1.3,cam.aspect/1.61))
   cam.lookAt(startAt)
   cam.fov=tall?64:wide?39.5:45;cam.updateProjectionMatrix();cam.updateMatrixWorld(true)
   hero.root.visible=true
 }
 function trace(origin,dir,max){
   if(training())return range.trace(origin,dir,max)
   const hit=rig?.trace(origin,dir,max)
   const boss=state.boss
   if(boss?.alive&&boss.charging&&boss.charge>.085){
    // The exposed rotor is physically attached to the moving muzzle. It
    // competes with the body and scenery at the same two ray depths.
    const rotor=raySphere(origin,dir,boss.muzzle,hit?.distance??max,.149)
    if(rotor)return {actor:boss,target:boss,distance:rotor.t,point:new Vector3().copy(rotor.point),
      normal:new Vector3().copy(rotor.normal),part:'core',joint:'rotor',critical:true}
   }
   if(!hit)return null
   return {...hit,target:hit.actor,critical:hit.part==='head'}
 }
 function command(op){
   if(op==='study')return enterStudy()
   if(study){
      if(op==='city'||op==='back'||op==='pause')endStudy()
      return
   }
   if(op==='drill'&&(state.mode==='brief'||playing()&&training()))return practice()
   if(op==='diagnose'&&training()&&playing()){state.practice.diagnostics=!state.practice.diagnostics;return}
   if(op==='resume'){if(state.mode==='pause')pause();return}
   if(op==='pause'){pause();return}
   if(op==='city'){leave();return}
   if(op==='brief'){return briefing()}
   if(op==='start')return begin()
   if(op==='continue')return begin(false,true)
   if(op==='retry')return begin(true)
   if(op==='enter'){
     if(state.mode==='brief'&&state.dossier>=0)return command('back')
     if(state.mode==='brief')return begin(false,!!game.run)
     if(state.mode==='win')return briefing()
     if(state.mode==='fail')return begin(true)
     if(state.mode==='pause')pause()
     return
   }
   if(state.mode==='brief'){
    if(op==='intel'||op==='back'||op.startsWith('profile.')){
      if(!state.ready)return
      const i=op==='back'||op==='intel'&&state.dossier>=0?-1:op==='intel'?2:clamp(Number(op.slice(-1)),0,dossiers.length-1)
      state.dossier=i;display.view(i);s.cue('tick');look.native?.frame?.reset()
      return
    }
    if(op==='zoom'){display.move(0,display.zoom>.4?-1:1);return}
    if(op.startsWith('weapon.'))choose(op.slice(7))
    if(op.startsWith('slot.')){state.slot=op.endsWith('1')?1:0;s.cue('tick')}
    if(op.startsWith('heat.')){state.difficulty=op.endsWith('1')?1:0;s.cue('tick')}
    return
   }
   if(!playing())return
   if(op==='vault'||op==='evade'){
     if(!reading)traversal.request(op)
     return
   }
   if(traversal.active)return
   if(op==='heal')health.heal()
   if(op==='cover')cover.toggle()
   if(op==='use')action()
 }
 const self={state,operation,game,archive:portArchive(storage,game,state),people,briefing,command,before,after,draw,trace,leave,
   round:(hit,w)=>{
      if(training()){
         state.practice.shots++
         if(hit.hit?.actor?.practice)return range.hit(hit.hit)
      }
      return health.round(hit,w)
   },
   get study(){return study},
   get practice(){return training()?range:null},get weapons(){return state.weapons},get active(){return state.mode!=='off'},
   get frozen(){return this.active&&!playback.includes(state.mode)&&state.mode!=='brief'},
   get playing(){return playing()},get reading(){return reading},
   get rig(){return rig},get display(){return display},get arena(){return arena},get quay(){return quay},get cover(){return cover},
   get traversal(){return traversal},get fields(){return fields},get health(){return health?.status},get squad(){return squad},
   get feedback(){return feedback}}
 Object.defineProperty(s,'raid',{value:self})
 return self
}
