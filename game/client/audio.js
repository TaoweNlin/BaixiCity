import {createSoundtrack} from '../music/player.js'
import {makeRaidAudio} from '../raid/audio.js'
import {equipmentSound} from '../tps/sound.js'
import {preparePCM} from '../tps/sound-cache.js'
import source from '../tps/sound-bank.worker.js?worker-text'
import {windBells} from '../estuary/joining/chime.js'
import {createCityAmbience} from '../fleet/research/sound/nature.js'
import {createTransportSound} from '../fleet/research/sound/index.js'
import {needle} from './needle.js'
// The menu prepares offline PCM and an unconnected, suspended device.
// The live mixer and every source still require a real activation.
export function soundBank(settings){
 const music=createSoundtrack(settings)
 const prepared=preparePCM(source)
 const cost=prepared.stats.initMs={}
 const elapsed=start=>Math.round((performance.now()-start)*100)/100
 if(settings.sound)prepared.start()
 let raid,chimes,records,ctx,bus,air,transport,ambience,noise,airFilter,rotor,draft,rotary,pressure,cable,burner,fault=null
 function gain(to,v){
  const node=ctx.createGain();node.gain.value=v;node.connect(to);return node
 }
 function hiss(to,cut,vol,type='lowpass',loop=true){
  const a=ctx.createBufferSource();a.buffer=noise;a.loop=loop
  const f=ctx.createBiquadFilter();f.type=type;f.frequency.value=cut;f.Q.value=.62;a.connect(f);f.connect(gain(to,vol));a.start();return [a,f]
 }
 let requested=true,unlocked=false,parked=null,parking=null
 function park(){
  if(!settings.sound||!window.AudioContext||document.hidden||parked||ctx)return
  const t=performance.now()
  let device
  const abandon=()=>{
   if(device&&parked===device){
     parked=null
     device.close?.()?.catch(()=>{})
   }
  }
  try{
   device=parked=new AudioContext()
   if(device.state!=='suspended')parking=device.suspend().catch(abandon)
   cost.deviceWarm=elapsed(t)
  }catch{abandon()}
 }
 function wake(){
  if(!ctx||!settings.sound||!unlocked||document.hidden)return
  if(ctx.state==='suspended'||ctx.state==='interrupted')ctx.resume().then(()=>music.sync()).catch(()=>{})
 }
 park()
 function init(event){
  if(event?.isTrusted||navigator.userActivation?.hasBeenActive)unlocked=true
  if(!settings.sound||!window.AudioContext||fault)return
  if(!unlocked||document.hidden)return
  if(ctx){wake();return}
  try{
   const opening=performance.now()
   ctx=parked&&parked.state!=='closed'?parked:new AudioContext()
   parked=null
   wake()
   if(parking){parking.then(wake);parking=null}
   music.attach(ctx)
   cost.context=elapsed(opening)
   const mixer=performance.now()
   bus=gain(ctx.destination,requested?.43:0)
   raid=makeRaidAudio(ctx,bus,prepared)
   cost.mixer=elapsed(mixer)
   const speech=performance.now()
   if(document.body.dataset.raid)raid.prime()
   cost.speech=elapsed(speech)
   const copy=performance.now()
   prepared.cityAudio(ctx,beds=>{cost.copy=elapsed(copy);installBeds(beds)})
  }catch(e){fault=String(e.message||e);ctx?.close?.()?.catch(()=>{});ctx=bus=records=ambience=transport=null}
 }
 function installBeds(beds){
  if(!ctx)return
  try{
   const base=performance.now()
   noise=beds?.noise
   if(!noise||noise.sampleRate!==ctx.sampleRate){
    noise=ctx.createBuffer(1,Math.round(ctx.sampleRate*3.7),ctx.sampleRate)
    const d=noise.getChannelData(0)
    for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1
   }
   records=needle(ctx,bus,noise)
   if(!location.hash.includes('classic17')&&ctx.createStereoPanner)chimes=windBells(ctx,bus)
   air=gain(bus,.13);airFilter=hiss(air,771,.33)[1]
   hiss(air,148,.87)
   draft=gain(bus,0);rotor=gain(bus,0);cable=gain(bus,0)
   pressure=hiss(draft,1135,.63,'bandpass')[1];hiss(draft,328,.48)
   rotary=hiss(rotor,342,.69,'bandpass')[1];hiss(rotor,150,.82)
   burner=ctx.createOscillator();burner.type='triangle';burner.frequency.value=60
   burner.connect(gain(rotor,.17));burner.start()
   hiss(cable,2340,.51,'bandpass')
   cost.loops=elapsed(base)
   const motors=performance.now()
   transport=createTransportSound(ctx,bus,{noise,prepared:beds?.transport})
   cost.transport=elapsed(motors)
   const nature=performance.now()
   ambience=createCityAmbience(ctx,bus,{noise,prepared:beds?.ambience})
   cost.ambience=elapsed(nature)
   transport.setEnabled(!!settings.sound&&requested)
   ambience.setEnabled(!!settings.sound&&requested)
  }catch(e){fault=String(e.message||e);ctx?.close?.()?.catch(()=>{});ctx=bus=records=ambience=transport=null}
 }
 // One browser device feeds the original music player and the world/raid bus.
 // The latter can pause independently while the city menu auditions a track.
 function unlock(event){
   if(!event?.isTrusted&&!navigator.userActivation?.hasBeenActive)return
   if(!ctx||ctx.state!=='running')init(event)
 }
 for(const k of ['pointerdown','pointerup','touchend','keydown','click'])window.addEventListener(k,unlock,{capture:true,passive:true})
 function beginMusic(){if(settings.sound)init();music.start(ctx)}
 function prepareRaid(){prepared.start();if(settings.sound&&raid)return raid.prime()}
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)unlock()})
 window.addEventListener('pageshow',()=>{if(music.started)unlock()})
 const enabled=v=>{
  requested=!!v
  if(!settings.sound&&parked){
   parked.close().catch(()=>{});parked=parking=null
  }
  if(settings.sound&&(v||music.started))init()
  if(!settings.sound||!v){records?.stop();music.duck(0)}
  music.sync()
  transport?.setEnabled(!!settings.sound&&v)
  ambience?.setEnabled(!!settings.sound&&v)
  bus?.gain.setTargetAtTime(settings.sound&&v?.43:0,ctx.currentTime,.06)
 }
 function tap(f,g,t=.118,delay=0,type='sine',end=f){
  if(!ctx||!settings.sound)return
  const o=ctx.createOscillator(),v=gain(bus,.00001),now=ctx.currentTime+delay
  o.type=type;o.frequency.setValueAtTime(f,now);o.frequency.exponentialRampToValueAtTime(end,now+t)
  o.connect(v);v.gain.setValueAtTime(.00001,now);v.gain.exponentialRampToValueAtTime(g,now+.009);v.gain.exponentialRampToValueAtTime(.00001,now+t)
  o.onended=()=>{o.disconnect();v.disconnect()};o.start(now);o.stop(now+t+.023)
 }
 function gust(duration,start,end,strength){
   if(!noise)return
   const v=gain(bus,.0001),[src,f]=hiss(v,start,1,'bandpass',false),t=ctx.currentTime
   f.frequency.setValueAtTime(start,t);f.frequency.exponentialRampToValueAtTime(end,t+duration)
   v.gain.linearRampToValueAtTime(strength,t+duration*.123)
   v.gain.exponentialRampToValueAtTime(.00001,t+duration)
   src.stop(t+duration+.031);src.onended=()=>{src.disconnect();f.disconnect();v.disconnect()}
 }
 function play(k){
  if(!ctx||!settings.sound)return
  if(k?.raid){raid?.play(k);return}
  if(k==='missionStamp'){tap(523,.069,.29);tap(659,.067,.28,.073);tap(784,.06,.41,.161);tap(1175,.047,.68,.277);return}
  if(k==='missionGate'||k==='missionCentre'){gust(.294,714,3102,.111);tap(784,.066,.187,0,'sine',987);tap(k==='missionGate'?1046:1318,.063,.32,.068);return}
  if(k==='missionTick'){tap(587,.051,.11);return}
  if(k==='missionStart'){tap(1175,.063,.367);tap(1760,.032,.466,.067);return}
  if(k==='missionFrame'){tap(1174,.048,.146,.065);tap(1480,.048,.35,.158);tap(362,.082,.057,.013,'triangle',103);return}
  if(k.startsWith('tps.')){equipmentSound(ctx,bus,k.slice(4));return}
  if(k==='zxRush'){gust(.418,651,4576,.231);gust(.826,176,788,.21);tap(123,.14,.155,.012,'triangle',51);tap(74,.125,.517,.058,'sine',262);return}
  if(k==='zxBreak'){gust(.709,976,2874,.286);gust(.596,535,189,.194);tap(92,.113,.286,.013,'sine',46);return}
  if(k==='zxTyre'){gust(.149,811,233,.153);tap(105,.13,.141,.006,'triangle',39);return}
  if(k==='zxShift'){gust(.734,368,3102,.265);tap(65,.208,.552,.02,'triangle',221);tap(860,.056,.114,.241,'triangle',423);return}
  if(k==='zxLock'){tap(156,.22,.3,0,'triangle',39);gust(.163,2240,246,.36);tap(96,.17,.286,.083,'triangle',44);tap(1381,.024,.314,.123,'sine',915);return}
  if(noise&&(k==='step'||k==='land'||k==='jump'||k==='can')){
   const land=k==='land',c=k==='can',j=k==='jump',now=ctx.currentTime
   const vol=land?.61:c?.23:.27,t=land?.21:c?.41:.112
   const v=gain(bus,.0001),[src,f]=hiss(v,c?5880:land?762:1347+Math.random()*195,.62,'lowpass',false)
   v.gain.setTargetAtTime(vol,now,.006);v.gain.exponentialRampToValueAtTime(.00001,now+t)
   src.stop(now+t+.023);src.onended=()=>{src.disconnect();f.disconnect();v.disconnect()}
   if(!c)tap(136+Math.random()*32,land?.24:j?.11:.124,t,0,'triangle',48)
   else tap(2276,.065,.135)
  }else if(k==='thrust'){gust(.496,173,1973,.246);tap(69,.079,.387,.018,'triangle',235)}
  else if(k==='sail'){gust(.416,2789,333,.224);gust(.69,805,496,.141);tap(105,.079,.323,.109,'triangle',43)}
  else if(k==='cast'){gust(.307,1396,5392,.183);tap(678,.049,.153,0,'triangle',1641);tap(185,.064,.19,.067,'triangle',95)}
  else if(k==='taut'){tap(235,.066,.219,.001,'triangle',46);gust(.154,637,3189,.077)}
  else if(k==='pass'){gust(.395,369,1911,.191);gust(.527,1843,303,.146);tap(74,.061,.294,.072,'triangle',42)}
  else if(k==='release'){gust(.213,4467,384,.167);tap(1078,.039,.118,.004,'triangle',328)}
  else if(k==='needle'){tap(178,.041,.072,0,'triangle',48);tap(1091,.02,.038,.047)}
  else if(k==='serve'){tap(312,.068,.236);tap(470,.041,.113,.048);tap(1490,.031,.119,.197)}
  else if(k==='ignition'){tap(54,.128,.64,0,'triangle',147);tap(91,.07,.84,.17,'triangle',42)}
  else if(k==='bump'){tap(109,.21,.282,0,'triangle',34)}
  else if(k==='chime'){tap(1174,.066,.436);tap(880,.064,.512,.174)}
  else if(k==='greet'){tap(600,.06,.109);tap(735,.057,.169,.089)}
  else tap(698,.047,.113,0,'sine',807)
 }
 let then=0,lastMotor=0
 function frame(game,night=false){
  if(!ctx||!settings.sound||!records)return
  const t=ctx.currentTime,a=game.a
  if(t-lastMotor>=.023){
    transport?.update(Math.min(.121,t-lastMotor),{game,night})
    ambience?.update(Math.min(.121,t-lastMotor),{game,night})
    lastMotor=t
  }
  if(t-then<.086)return
  then=t
  const vinyl=records.frame(game,t)
  music.duck(game.raid?.playing?1:vinyl||0)
  chimes?.step(a,game.camera?.view?.yaw??a.yaw,t)
  const state=a.air,v=state?Math.min(1,Math.hypot(a.speed,a.vy)/69):0
  const zx=game.zx?.active?game.zx.state:null
  const speed=Math.min(1,a.speed/44)
  const energy=zx?.power||0
  const power=zx?.air>.04?.25+.24*speed+.247*energy:zx?.water>.1?.18+speed*.32:zx?.time>=0?.13+.227*energy+.271*speed:state?.mode==='jet'?.268+v*.369+.246*state.boost+.117*Math.max(0,state.climb):0
  const wind=zx?.time>=0?.024+speed*.142+zx.water*.17:state?.mode==='glide'?.087:0
  rotor.gain.setTargetAtTime(.297*power,t,.091)
  rotary.frequency.setTargetAtTime(191+483*power,t,.115)
  burner.frequency.setTargetAtTime(53+87*power,t,.148)
  draft.gain.setTargetAtTime(wind+v*(.191+.043*Math.sin(t*3.33)),t,.14)
  pressure.frequency.setTargetAtTime(411+v*1298+wind*1684,t,.134)
  cable.gain.setTargetAtTime(.084*(state?.force||0),t,.052)
  airFilter.frequency.setTargetAtTime(game.inside?345:683+a.speed*67,t,.23)
 }
 return {play,frame,enabled,beginMusic,music,prepareRaid,raid:()=>raid?.stats(),bellCount:()=>chimes?.notes||0,stats:()=>transport?.stats()??null,nature:()=>ambience?.stats()??null,get fault(){return fault}}
}
