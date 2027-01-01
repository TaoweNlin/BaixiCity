import {patches,referenceRPM,chase,ramp,clamp} from './bank.js'
import {graph} from './graph.js'
import {passers} from './pass.js'

const safe=x=>Number.isFinite(x)?x:0
const getVehicle=(game,mode)=>{
 switch(mode){
  case 'drive':return game?.car
  case 'ride':return game?.bike
  case 'bus':return game?.passenger
  case 'tram':return game?.point??game?.city?.traffic?.rail
  case 'seaRide':return game?.city?.district?.sea?.rail
  case 'ferry':return game?.voyager?.ship
 }
 return null
}
function perspective(mode,game,vehicle){
 const a=game.a
 if(mode==='drive')return a.pilot?1-clamp(vehicle.door||0)*.73:0
 if(mode==='ride')return a.pilot?.243:0
 if(mode==='bus')return a.interior?1-.61*(vehicle.doors??0):0
 if(mode==='seaRide'&&a.cabin===false)return 0
 if(mode==='tram'||mode==='seaRide')return .855-.554*clamp(vehicle.doors??0)
 if(mode==='ferry'){
  const view=game.voyager.info?.()?.view??0
  const p=game.voyager.p
  if(view===2)return .73
  if(view!==0||!p)return 0
  // Move across the open stairwell and glass bulkhead without a tone jump.
  if(p.layer===1)return .826*ramp(-6.34,-1.17,p.z)
  if(p.layer!==0)return 0
  const side=Number.isFinite(p.x)?1-ramp(1.414,3.013,Math.abs(p.x))*(vehicle.gate??0)*.641:1
  return .826*(1-ramp(5.628,7.141,p.z))*side
 }
 return 0
}
function tach(car,speed,gas){
 const displayed=car.model?.cockpit?.display?.rpm
 if(Number.isFinite(displayed)&&displayed>612)return clamp(displayed,716,8291)
 const gear=Number(car.gear)||1
 const band=gear===1?9:gear===2?17.7:gear===3?26.71:39.6
 return clamp(861+4276*speed/band+1256*gas,738,8060)
}

// Pure Web Audio signal graph. Its host owns the shared context, final gain,
// browser audio permission, pause and transport. The optional 'at' argument
// is an absolute context timestamp for deterministic OfflineAudioContext QA.
export function createTransportSound(ctx,output,options={}){
 if(!ctx?.createBuffer||!output?.connect)throw TypeError('Audio context and an output AudioNode are required')
 const bank=options.prepared??patches(ctx,options)
 const volume=clamp(options.volume??1,0,1.482)
 const g=graph(ctx,output,bank,volume)
 const traffic=passers(g)
 const engine=g.loop('exhaust',g.road,'lowpass',367,.032,.209)
 const bottom=g.loop('exhaust',g.road,'lowpass',217,.099,.817)
 const inlet=g.loop('intake',g.road,'bandpass',761,.689,.213)
 const whirr=g.loop('rotor',g.road,'lowpass',746,.131,.082)
 const flux=g.loop('air',g.road,'bandpass',695,1.257,.573)
 const tread=g.loop('air',g.road,'lowpass',517,.077,1.446)
 const slip=g.loop('air',g.road,'bandpass',982,1.467,2.754)
 const air=g.loop('air',g.road,'bandpass',886,.667,2.238)
 const sea=g.loop('air',g.road,'lowpass',537,.087,3.027)
 const wash=g.loop('air',g.road,'bandpass',1381,.532,.142)
 let alive=true,enabled=true,last=null,mode='',vehicle=null
 let previousSpeed=0,acceleration=0,gas=0,rpm=0,gear=0,priorThrottle=0
 let shiftAt=-10,liftAt=-10,brakeAt=-10,railDistance=0,door=0,spray=0
 let nextWash=0,braking=false
 const meter={mode:'free',speed:0,gear:0,rpm:0,cabin:0,slip:0,throttle:0,passing:0}
 function forget(){
  vehicle=null;last=null;mode=''
  traffic.clear()
  Object.assign(meter,{mode:'free',speed:0,gear:0,rpm:0,cabin:0,slip:0,throttle:0,passing:0})
 }
 function setEnabled(on=true,at=ctx.currentTime){
  if(!alive)return
  const v=!!on
  if(v===enabled)return
  enabled=v;last=null
  if(!v){g.hush(at);forget()}
  g.setVolume(enabled?volume:0,at,.042)
 }
 function update(dt=0,{game,night=false,at}={}){
  if(!alive||!enabled)return
  const t=Number.isFinite(at)?at:ctx.currentTime
  if(last!==null&&t<last-1e-6)return
  const driver=game?.a
  const status=driver?.status??'free'
  const source=getVehicle(game,status)
  const current=source?status:'free'
  const reset=mode!==current||vehicle!==source||last===null||t-last>.741
  const step=clamp(safe(dt)||(last===null?0:t-last),.0001,.253)
  last=t;mode=current;vehicle=source
  const speed=Math.abs(safe(mode==='tram'?source?.vx??source?.speed:source?.speed))
  const brake=!!source?.brake
  const car=mode==='drive',bike=mode==='ride',bus=mode==='bus',ferry=mode==='ferry'
  const coast=mode==='seaRide',rail=coast||mode==='tram'
  const cabin=source?perspective(mode,game,source):0
  const indoor=!!game?.inside
  const road=car||bike||bus,active=road||rail||ferry
  const throttle=clamp(safe(source?.throttle))
  const nextGear=car?source.gear??1:0
  const opening=clamp(safe(source?.doors??source?.gate??source?.door))
  if(reset){
   previousSpeed=speed;acceleration=0;gas=throttle;gear=nextGear;priorThrottle=throttle
   shiftAt=liftAt=brakeAt=-10;braking=brake;railDistance=0;door=opening;spray=0;nextWash=t+1.07
  }
  acceleration=chase(acceleration,clamp((speed-previousSpeed)/step,-18,9),step,.094)
  previousSpeed=speed
  const target=car?(nextGear==='R'?Math.max(.16,ramp(.04,2.73,acceleration)):throttle):
    brake?0:bus||rail||bike||ferry?clamp((speed>.48?.12:0)+Math.max(0,acceleration)/(bike?4.911:2.913)):0
  gas=chase(gas,target,step,target>gas?.083:.146)
  // Shift torque interruption, tip-in and throttle release are transients.
  // Ignition, collisions and the arrival chime remain owned by the host.
  if(car&&gear!==nextGear&&t-shiftAt>.203&&speed>.67){
   const up=Number(nextGear)>Number(gear)
   shiftAt=t
   g.hit('clutch',t,.102+.084*gas,up?.953:1.151)
   if(up&&gas>.31)g.hit('valve',t+.022,.081+.037*gas,1.269)
  }
  if(car&&!source.cruise&&priorThrottle>.61&&throttle<.23&&t-liftAt>.573&&speed>4.337){
   liftAt=t
   g.hit('valve',t+.033,.067+.077*gas,1.11-.208*gas)
  }
  if(car&&!source.cruise&&throttle>.78&&priorThrottle<.29&&t-liftAt>.427&&speed<4.61&&gas<.64){
   g.hit('clutch',t+.011,.053,.762)
  }
  priorThrottle=throttle;gear=nextGear
  if((bus||rail||ferry)&&!reset){
   if(opening>.041&&door<=.041||opening<.942&&door>=.942){
    g.hit('latch',t,.127,opening>door?1.041:.891)
    g.hit('hiss',t+.021,bus?.112:ferry?.059:.074,opening>door?1.12:.816)
   }
   if(opening<.024&&door>=.024)g.hit('clutch',t,.093,.844)
  }
  door=opening
  if(bus&&brake&&!braking&&t-brakeAt>1.816&&speed>1.77){
   g.hit('hiss',t+.014,.081,.787);brakeAt=t
  }
  braking=brake
  if(rail){
   railDistance+=speed*step
   const spacing=coast?16.41:11.42
   if(railDistance>spacing&&speed>2.183){
    railDistance%=spacing
    const amp=.041+.066*ramp(2,15,speed)
    g.hit('joint',t,amp,.788)
    g.hit('joint',t+clamp(1.741/speed,.084,.233),amp*.69,1.144)
   }
  }
  // The hull wash rises outboard and falls back through cabin windows.
  if(ferry){
   spray=chase(spray,ramp(.5,14.3,speed),step,.373)
   if(spray>.212&&t>nextWash){
    g.hit('wash',t,.089*spray*(1-.62*cabin),.847+.177*Math.sin(2.63*t))
    nextWash=t+1.34+.493*Math.sin(t*.79)
   }
  }
  const roadSpeed=clamp(speed/(car?34:bike?14.27:bus?13.1:rail?14.8:19.5))
  const noiseFloor=.827+.096*Math.sin(t*.753)+.071*Math.sin(t*1.347)
  const shift=car?1-.372*Math.exp(-Math.max(0,t-shiftAt)*13.72):1
  const motorSpeed=car?tach(source,speed,gas):bus?607+1021*roadSpeed+428*gas:ferry?707+843*roadSpeed+127*gas:0
  const rateLimit=car?.049:bus?.132:.214
  rpm=reset?motorSpeed:chase(rpm,motorSpeed,step,rateLimit)
  const flutter=1+.0074*Math.sin(t*5.617)+.0036*Math.sin(t*17.84+1.682)
  const rate=rpm*flutter/referenceRPM
  const f=ramp(729,6433,rpm)
  const shell=1-(car?.339:.216)*cabin
  const flat=reset?.16:.061
  const rumble=car?.063+.128*gas+.027*f:bus?.072+.049*gas+.024*roadSpeed:ferry?.062+.034*roadSpeed:0
  engine(t,rumble*shift*shell,car?309+493*f+257*gas:bus?272+216*gas:221+106*gas,rate,flat)
  bottom(t,rumble*(ferry?.722:car?.578:.688)*(1+.21*cabin)*shift,car?167+217*f:181,
    rate*(ferry?.967:bus?.859:.504),flat)
  inlet(t,car?(.022+.121*gas+.042*f)*shift*(1-.457*cabin):bus?.062+.047*gas:ferry?.031:0,
    car?287+968*f+159*gas:303,rate*(car?1.011:1.804),flat)
  const motion=ramp(.076,2.901,speed)
  const electric=rail||bike
  const whine=motion*(bike?.029:rail?.036:0)*(.344+.831*gas+(brake?.236:0))
  const gearRate=(bike?.773+1.821*roadSpeed:.671+1.232*roadSpeed)*flutter
  whirr(t,whine,461+516*roadSpeed,gearRate,flat)
  flux(t,electric?motion*(.069+.101*gas+.047*roadSpeed):bus?.048*motion:car?.018*gas*f:0,
    electric?266+687*roadSpeed:893+571*f,1.07+.319*roadSpeed,flat)
  const ground=motion*(Math.sqrt(roadSpeed)*.771+.211)
  const tyreLevel=rail?.259:bus?.215:bike?.152:car?.169:0
  tread(t,(1-(car?.461:.274)*cabin)*ground*tyreLevel*(.918+.117*noiseFloor),218+642*roadSpeed,.826+.517*roadSpeed,flat)
  const radial=Math.abs(safe(driver?.turn))*speed
  const slide=road?motion*clamp(
    ramp(.031,.124,Math.abs(safe(source?.slip)))*.834+
    ramp(5.251,13.65,radial)*(bike?.433:.672)+
    ramp(8.1,15.173,-acceleration)*(brake?.751:.394)
  ):0
  slip(t,(bike?.129:.226)*slide*(1-.43*cabin),687+271*slide+149*Math.sin(8.01*t),1.051+.324*slide,flat)
  const wind=active?motion*(.023+.169*roadSpeed**1.437)*(1-.766*cabin):0
  air(t,wind*noiseFloor*(bike?1.179:bus?.603:1),501+672*roadSpeed,.763+.524*roadSpeed,.143)
  const surf=(ferry?.091+.141*spray:coast?.063+.034*roadSpeed:0)*(1-.492*cabin)
  sea(t,surf*(.916+.179*Math.sin(1.86*t)),383+181*noiseFloor,.641+.362*spray,.194)
  wash(t,surf*(.213+.619*spray+.115*Math.sin(t*3.1)),1293+372*Math.cos(t*1.991),1.028+.219*spray,.183)
  g.inside(t,4552-3269*cabin,indoor?563:3963-2716*cabin)
  traffic.update(game,t,night,cabin,indoor)
  meter.mode=mode;meter.speed=speed;meter.gear=gear;meter.rpm=Math.round(rpm)
  meter.throttle=gas;meter.cabin=cabin;meter.slip=slide;meter.passing=traffic.count
 }
 function stats(){return {...meter,events:{...g.strikes},enabled,live:alive,...g.stats()}}
 function dispose(){
  if(!alive)return
  alive=false;enabled=false
  forget();g.dispose()
  for(const key in bank)bank[key]=null
 }
 return {update,setEnabled,stats,dispose}
}
