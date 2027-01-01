import {clamp,ramp} from './bank.js'

const sin=Math.sin,cos=Math.cos,tau=Math.PI*2
const finite=(n,f=0)=>Number.isFinite(n)?n:f
const ratio=(x,limit=1)=>clamp(finite(x,1),0,limit)
const empty=[]
function random(seed){
 let state=(seed|0)^0xa459bd19
 return ()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
}
function damp(data,level){
 let avg=0,e=0
 for(let i=0;i<data.length;i++){
  const v=data[i];avg+=v;e+=v*v
 }
 avg/=data.length
 const k=level/Math.max(.00001,Math.sqrt(Math.max(0,e/data.length-avg*avg)))
 for(let i=0;i<data.length;i++)data[i]=clamp((data[i]-avg)*k,-.986,.986)
}
export function ambiencePatches(ctx,seed,shared){
 const rate=Math.min(12000,ctx.sampleRate)
 const n=seconds=>Math.round(rate*seconds)
 const rnd=random(seed),noise=()=>rnd()*2-1
 const make=(t,ch=1)=>ctx.createBuffer(ch,n(t),rate)
 const bank={flow:make(7.313,2),drops:make(5.573),tent:make(8.137)}
 const white=shared?.numberOfChannels?shared.getChannelData(0):null
 // Low, rolling water and wind. Independent filter histories on the two
 // sides avoid the mono comb-filter effect of reusing one short white loop.
 for(let c=0;c<2;c++){
  const data=bank.flow.getChannelData(c)
  let slow=0,mid=0,w=1,ptr=0
  for(let i=-241;i<data.length;i++){
   if(!(i&511)){w=.84+rnd()*.29;ptr=white?Math.floor(rnd()*white.length):0}
   const sample=white?noise()*.72+.388*white[(ptr++%white.length)]:noise()
   slow+=.033*(sample-slow)
   mid+=.255*(sample-mid)
   if(i>=0)data[i]=(slow*1.226+.68*mid+.174*sample)*w
  }
  damp(data,.205)
 }
 const spray=bank.drops.getChannelData(0)
 let energy=0,low=0
 for(let i=-210;i<spray.length;i++){
  // Dense small impacts with occasional larger drops. Dust and water
  // share this buffer, but their speeds, cutoffs and envelopes differ.
  if(rnd()<.036){const k=rnd();energy=Math.min(1.33,energy+.065+.932*k*k*k)}
  energy*=.981
  const input=noise()
  low+=.217*(input-low)
  if(i>=0)spray[i]=(input-low)*(.126+energy)
 }
 damp(spray,.177)
 // A stretched fabric roof rings briefly after a drop. Excite three
 // heavily damped modes with the same impulse, avoiding a sustained tone.
 const tent=bank.tent.getChannelData(0)
 const w0=tau*301/rate,w1=tau*564/rate,w2=tau*1117/rate
 const c0=1.977*cos(w0),c1=1.969*cos(w1),c2=1.951*cos(w2)
 const s0=sin(w0),s1=sin(w1),s2=sin(w2)
 let a=0,b=0,c=0,d=0,e=0,f=0,g=0
 for(let j=-540;j<tent.length;j++){
  let hit=0
  if(rnd()<.0121){const r=noise();hit=r*(.13+.94*r*r);g+=Math.abs(hit)}
  const x=c0*a-.97713225*b+s0*hit
  const y=c1*c-.96924025*d+s1*hit
  const z=c2*e-.95160025*f+s2*hit
  b=a;a=x;d=c;c=y;f=e;e=z;g*=.977
  if(j>=0)tent[j]=(.543*a+.52*c+.36*e+.528*g*noise())
 }
 damp(tent,.164)
 // Blend the stochastic filter state into the loop seam. Each source
 // runs with a different, slowly changing speed chosen on the audio clock.
 for(const buffer of [bank.flow,bank.drops,bank.tent])for(let c=0;c<buffer.numberOfChannels;c++){
  const data=buffer.getChannelData(c),m=n(.047),begin=data.length-m
  for(let j=0;j<m;j++){
   const k=.5-.5*cos(Math.PI*j/m)
   data[j]=data[j]*k+data[begin+j]*(1-k)
  }
 }
 function signal(key,duration,f){
  const q=bank[key]=make(duration),data=q.getChannelData(0)
  for(let j=0;j<data.length;j++){
   const t=j/rate,u=t/duration
   data[j]=clamp(f(t,u)*Math.min(1,u*52,(1-u)*48),-.97,.97)
  }
 }
 function chirp(key,length,frequency,end,arch,rough){
  let phase=0
  signal(key,length,(t,u)=>{
   const pitch=frequency+(end-frequency)*u+arch*sin(Math.PI*u)+.024*frequency*sin(91*t)
   phase+=tau*pitch/rate
   const a=sin(Math.PI*u)**.736
   return a*(.566*sin(phase)+.051*sin(2*phase+.317)+rough*noise())*(.829+.113*cos(76*t))
  })
 }
 chirp('leafA',.189,1374,1487,453,.024)
 chirp('leafB',.161,1763,1204,-236,.018)
 chirp('leafC',.287,1146,1665,342,.021)
 function call(key,duration,frequency){
  let phase=0,breath=0
  signal(key,duration,(t,u)=>{
   const first=ramp(.003,.147,u)*(1-ramp(.149,.298,u))
   const long=ramp(.264,.353,u)*(1-ramp(.581,.973,u))
   const trill=sin(tau*(14.691*t+1.411*t*t))
   const pitch=frequency*(.921+.112*first+.141*long-.147*u+.018*trill+.024*sin(t*21))
   phase+=tau*pitch/rate
   breath+=.113*(noise()-breath)
   return (.53*first+long)*(.725+.123*trill+.087*sin(t*32))*(.65*sin(phase)+.116*sin(phase*2)+.055*sin(phase*3)+.126*breath)
  })
 }
 call('cooA',.853,533);call('cooB',.673,461)
 function flutter(key,duration,frequency){
  let slow=0,quick=0
  signal(key,duration,(t,u)=>{
   const pulse=.5+.5*sin(tau*(frequency*t-.746*t*t)+.186*sin(5.74*t))
   const beat=pulse**2*(.641+.359*sin(t*4.472))+.172
   const w=noise()
   slow+=.031*(w-slow);quick+=.291*(w-quick)
   const gain=ramp(0,.086,u)*(1-ramp(.295,1,u))
   return gain*(beat*(1.514*quick+1.862*slow)+.254*w*pulse**4)
  })
 }
 flutter('launch',1.053,7.417)
 flutter('settle',.483,6.729)
 function tap(key,l,hz,noiseLevel){
  let phase=0,c=0
  signal(key,l,(t,u)=>{
    phase+=tau*hz*(1+.623*u)/rate
    c+=.617*(noise()-c)
    return (1-Math.exp(-t*1600))*Math.exp(-u*6.204)*(.48*sin(phase)+noiseLevel*c)
  })
 }
 tap('pock',.092,430,.797);tap('drip',.126,1198,.643)
 return bank
}

function slew(param,v,eps=.0001){
 param.value=v
 return (target,t,lag)=>{
  if(!Number.isFinite(target)||target===v||target!==0&&Math.abs(target-v)<eps)return
  param.setTargetAtTime(target,t,lag);v=target
 }
}
function graph(ctx,output,bank,volume){
 const permanent=[],loops=new Set(),shots=new Set(),voices=[]
 let running=0
 const events={pock:0,drip:0,launch:0,settle:0,cooA:0,cooB:0,leafA:0,leafB:0,leafC:0}
 function node(n,to){
  permanent.push(n);n.connect(to)
  return n
 }
 function filter(to,type,cut,res=.21){
  const f=node(ctx.createBiquadFilter(),to)
  f.type=type;f.frequency.value=cut;f.Q.value=res
  return f
 }
 const master=node(ctx.createGain(),output),gain=slew(master.gain,volume)
 const rim=filter(master,'highpass',62,.191),air=filter(rim,'lowpass',3874)
 const screen=slew(air.frequency,3874,8)
 const wirePan=ctx.createStereoPanner?()=>ctx.createStereoPanner():null
 function bed(key,kind,cut,q,start,pan=false){
  const side=pan&&wirePan?node(wirePan(),air):null
  const amp=node(ctx.createGain(),side||air)
  const tone=filter(amp,kind,cut,q)
  const volume=slew(amp.gain,0),frequency=slew(tone.frequency,cut,3.1)
  const bearing=side?slew(side.pan,0,.015):null
  let source=null,rate=null,recent=-1,retiring=null,until=0
  function suspend(t,fade=.37){
    if(!source)return
    until=t+fade;retiring=source
    source.stop(until)
    source=rate=null;running--
  }
  // Silent districts have no running loop sources. Leave the filters and
  // gain nodes wired so rapid crossings at a zone boundary stay smooth.
  function startAt(t,r){
    if(retiring&&until>t)retiring.stop(t)
    retiring=null
    const src=source=ctx.createBufferSource()
    src.loop=true;src.buffer=bank[key]
    const span=src.loopEnd=(src.buffer.length-Math.round(src.buffer.sampleRate*.047))/src.buffer.sampleRate
    src.connect(tone);loops.add(src);running++
    src.onended=()=>{src.disconnect();loops.delete(src);if(retiring===src)retiring=null}
    rate=slew(src.playbackRate,clamp(r,.47,1.73),.00073)
    src.start(t,(start+t*.833)%span)
  }
  voices.push(t=>{volume(0,t,.044);suspend(t)})
  return (t,g,hz,r,az=0,lag=.167)=>{
    if(g<.0002){
     volume(0,t,lag)
     if(source&&t-recent>1.64)suspend(t,0)
     return
    }
    if(!source)startAt(t,r)
    recent=t
    volume(clamp(g,0,.59),t,lag)
    frequency(clamp(hz,60,ctx.sampleRate*.423),t,.198)
    rate(clamp(r,.47,1.73),t,.249)
    bearing?.(clamp(az,-.874,.874),t,.095)
  }
 }
 function hit(key,t,v,pitch,az=0){
  if(!(v>.00048))return
  const a=ctx.createBufferSource(),g=ctx.createGain(),pan=wirePan?.()
  a.buffer=bank[key];a.playbackRate.value=clamp(pitch,.569,1.611)
  g.gain.value=clamp(v,0,.34)
  if(pan){pan.pan.value=clamp(az,-.912,.912);g.connect(pan);pan.connect(air)}
  else g.connect(air)
  const q={a,g,pan,end:t+a.buffer.duration/a.playbackRate.value}
  shots.add(q)
  a.connect(g)
  a.onended=()=>{a.disconnect();g.disconnect();pan?.disconnect();shots.delete(q)}
  a.start(t);events[key]++
 }
 function hush(time){
  for(const v of voices)v(time)
  // Do not let a delayed bird response leak into a new area after a menu
  // or after briefly disabling sound. Already finished events need no work.
  for(const q of shots)if(q.end>time){
    q.g.gain.setTargetAtTime(0,time,.019)
    q.end=Math.min(q.end,time+.136);q.a.stop(q.end)
  }
 }
 function dispose(){
  for(const o of loops){o.onended=null;o.stop();o.disconnect()}
  for(const {a,g,pan}of shots){
   a.onended=null;a.stop();a.disconnect();g.disconnect();pan?.disconnect()
  }
  for(const n of permanent)n.disconnect()
  shots.clear();loops.clear();permanent.length=running=voices.length=0
  for(const k in bank)bank[k]=null
 }
 return {bed,hit,gain,screen,hush,dispose,info:()=>({nodes:permanent.length,loops:running,beds:voices.length,
    oneShots:shots.size,events:{...events}})}
}

// Spatial buckets are built once, from actual trees in the terrain module.
// Aural distance includes height on the hillside. No per-tree audio nodes.
function canopy(){
 const cells=new Map()
 let previous=null
 const index=x=>Math.floor(x/27)
 return {
  clear(){previous=null;cells.clear()},
  read(list,x,y,z,result){
    result.leaves=0
    if(!list?.length){
     if(previous){previous=null;cells.clear()}
     return
    }
    if(list!==previous){
     previous=list;cells.clear()
     for(const p of list){
      const id=index(p.x)+1024*index(p.z)
      let row=cells.get(id)
      if(!row)cells.set(id,row=[])
      row.push(p)
     }
    }
    const a=index(x),b=index(z)
    let nearest=27*27,weight=0
    for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++){
      for(const p of cells.get(i+1024*j)??empty){
       const dx=p.x-x,dz=p.z-z,dy=(p.y??0)-y
       const r=dx*dx+dz*dz+.526*dy*dy
       if(r>=27*27)continue
       weight+=(1-r/(27*27))**2
       if(r<nearest){nearest=r;result.treeX=dx;result.treeZ=dz}
      }
    }
    result.leaves=(1-ramp(5.39,26.92,Math.sqrt(nearest)))*(.617+.383*ramp(.47,4.09,weight))
  }
 }
}
function insideCab(game,a){
 switch(a.status){
  case 'drive':return a.pilot?.74:0
  case 'bus':return a.interior?.73:0
  case 'tram':return .657
  case 'seaRide':return a.cabin?.656:0
  case 'ferry':{
   const p=game.voyager?.p,view=game.voyager?.info?.()?.view??0
   return view===2?.668:view===0&&p?.layer===0&&p.z<6.59?.61:0
  }
 }
 return 0
}
function clearState(){
 return {rain:0,cover:0,umbrella:0,inside:0,night:0,fountain:0,sea:0,flock:0,airborne:0,
  leaves:0,treeX:0,treeZ:0,fountainPan:0,flockPan:0}
}

// Host-owned Web Audio context and destination bus, never a second device.
// For offline tests pass monotonically increasing absolute seconds in 'at'.
export function createCityAmbience(ctx,output,{noise,prepared,seed=95,volume=1,rainGain=1,waterGain=1,birdGain=1}={}){
 if(!ctx?.createGain||!output?.connect)throw TypeError('A shared audio context and bus are required')
 const rng=random((seed|0)^0x8e712)
 const phase=rng()*tau,tree=canopy()
 let gain=ratio(volume,1.49),enabled=true,alive=true,last=null
 const rainLevel=ratio(rainGain,1.52),waterLevel=ratio(waterGain,1.52),birdLevel=ratio(birdGain,1.52)
 const g=graph(ctx,output,prepared??ambiencePatches(ctx,seed,noise),gain)
 const sheet=g.bed('flow','lowpass',1081,.113,.378)
 const patter=g.bed('drops','lowpass',3386,.171,1.573,true)
 const fabric=g.bed('tent','lowpass',1642,.16,1.27,true)
 const falls=g.bed('flow','lowpass',863,.138,2.864,true)
 const spray=g.bed('drops','bandpass',1562,.672,3.817,true)
 const surge=g.bed('flow','lowpass',441,.097,4.677,true)
 const foam=g.bed('flow','bandpass',1532,.689,3.191,true)
 const rush=g.bed('flow','bandpass',928,.657,1.871,true)
 const state=clearState()
 let nextRain=0,nextJet=0,nextCoo=0,nextTree=0,previousFlock=null,takeoff=-100,wasFlying=false
 let lastStorm=-100,shelter=0,indoor=0,rain=0,hood=0,night=0
 let cs=1,sn=0
 const pan=(x,z)=>clamp((sn*z-cs*x)/Math.max(2,Math.hypot(x,z)),-1,1)
 const drift=()=>rng()*2-1
 function update(dt=0,{game,night:dark=false,at}={}){
  if(!alive||!enabled)return
  const a=game?.a,x=a?.x??0,z=a?.z??0,y=a?.y??0
  const t=Number.isFinite(at)?at:ctx.currentTime
  if(last!==null&&t<last-.000001)return
  const fresh=last===null||t-last>.719
  const elapsed=clamp(finite(dt)||(last===null?0:t-last),0,.257)
  last=t
  const mix=(v,target,constant)=>fresh?target:v+(target-v)*(1-Math.exp(-elapsed/constant))
  const city=game?.city,q=city?.district,climate=city?.climate
  const valid=!!a&&Number.isFinite(x+y+z)
  if(!valid){
   g.hush(t);last=null;previousFlock=null;wasFlying=false
   Object.assign(state,clearState())
   return
  }
  let yaw=game?.camera?.view?.yaw??a.yaw??0
  if(a.status==='bus'){
   yaw+=a.coachYaw??0
   if(a.interior===1)yaw+=2.4
   else if(!a.interior)yaw-=.301
  }
  cs=cos(yaw);sn=sin(yaw)
  indoor=mix(indoor,game.inside?1:insideCab(game,a),.137)
  shelter=mix(shelter,climate?.covered?1:0,.146)
  rain=mix(rain,clamp(finite(climate?.rain)),.119)
  hood=mix(hood,clamp(Number(climate?.umbrella)||0),.061)
  night=mix(night,+!!dark,.746)
  const awning=shelter*(1-indoor)
  const umbrella=hood*(1-shelter)*(1-indoor)
  const open=1-.848*indoor
  const quiet=(1-.195*night)*open
  const weather=quiet*rainLevel
  const distant=(1-.283*awning)*open*(1-.106*night)
  const breeze=.88+.116*sin(.851*t+phase)+.039*sin(1.813*t+phase*.411)
  const gust=.681+.223*sin(.481*t+phase)+.096*sin(1.673*t)
  const swish=.743+.134*sin(.618*t+1.46+phase)+.115*sin(1.736*t)
  const quality=clamp(4181-1221*awning-2946*indoor-263*night,682,4146)
  g.screen(quality,t,.146)
  if(fresh){
    nextRain=t+.041+.119*rng()
    nextJet=t+.271+.279*rng()
    nextCoo=t+.731+2.214*rng()
    nextTree=t+1.718+2.38*rng()
    lastStorm=-100;takeoff=-100;wasFlying=false
  }
  if(rain>.132)lastStorm=t
  const wind=rain*(.86+.256*gust)
  const close=wind*(1-.867*shelter)*(1-.687*umbrella)
  sheet(t,weather*wind*.133*(1-.468*shelter)*(1-.281*umbrella),653+717*rain-241*awning,.866+.177*breeze)
  patter(t,weather*close*.127,2284+634*swish-339*umbrella,1.013+.208*gust,.167*sin(t*.981))
  fabric(t,weather*wind*(.176*umbrella+.054*awning),896+784*umbrella,.76+.417*umbrella+.126*gust,.163*sin(t*.473+phase),.083)
  const residual=(1-ramp(1,12,t-lastStorm))*clamp(finite(climate?.wet))*(1-rain)
  if(t>=nextRain&&(rain>.071||residual>.12)){
    const roof=awning+umbrella
    const drum=roof>.17&&rain>.14
    const amount=drum?(.057+.056*rng())*rain*roof:(.043+.051*rng())*(rain*.674+.62*residual)
    g.hit(drum?'pock':'drip',t,weather*amount,drum?.683+.51*rng():.761+.447*rng(),drift()*(drum?.648:.82))
    nextRain=t+(.064+.247*rng()**2)/(.109+rain*(drum?1:.549)+residual*.084)
  }
  // The 19.6 by 12.8 m rounded basin is centred on the plaza's sculpture.
  // Distance to the actual water lip remains continuous around each corner.
  const square=q?.square
  let pool=0,poolPan=0
  if(square&&Number.isFinite(square.x+square.z)){
    const dx=square.x-x,dz=square.z-z
    const c=cos(square.yaw??0),s=sin(square.yaw??0)
    const u=dx*c-dz*s,v=dx*s+dz*c
    const d=Math.max(0,Math.hypot(Math.max(0,Math.abs(u)-4.94),Math.max(0,Math.abs(v)-1.54))-4.86)
    const distance=Math.hypot(d,y-.294)
    pool=(1-ramp(12,31,distance))/(1+(distance/6.58)**1.831)
    poolPan=pan(dx,dz)*(.521+.273*ramp(1,11,distance))
  }
  const splash=pool*distant*waterLevel*(1-.273*rain)
  falls(t,splash*(.148+.054*breeze),622+382*pool,.961+.137*swish,poolPan*.713)
  spray(t,splash*(.111+.059*swish),1427+483*pool,1.249+.163*breeze,poolPan)
  if(t>=nextJet&&splash>.096){
    g.hit('drip',t,.067*splash,.764+.564*rng(),poolPan+drift()*.324)
    nextJet=t+.212+rng()*.657
  }
  // Shoreline on the city plan is z=84. The ship and coastal rail already
  // own their close wash and motor sounds, so leave only a distant layer.
  const shore=Math.hypot(Math.max(0,84-z),Math.max(0,Math.abs(y+.86)-1.473))
  const coast=(1-ramp(21,49,shore))/(1+(shore/16.137)**1.827)
  const boat=a.status==='ferry'||a.status==='seaRide'
  const sea=coast*distant*waterLevel*(boat?.167:1)*(1-.23*rain)
  const swell=.5+.5*sin(1.117*t+phase+.831*sin(.278*t)+.184*sin(.89*t))
  const ebb=.5+.5*cos(.731*t+phase*.481+.547*cos(t*.338))
  const breakAt=swell**2*(.643+.357*ebb)
  const seaward=.493*sn*(1-ramp(84,137,z))
  surge(t,sea*(.086+.094*swell+.047*ebb),244+304*swell,.682+.241*ebb,seaward)
  foam(t,sea*(.021+.153*breakAt),1153+724*breakAt,.879+.152*breeze,seaward+.184*sin(t*.547))
  let near=null,d=21,flockPan=0
  for(const f of square?.flocks??empty){
   const m=Math.hypot(x-f.x,z-f.z,y)
   if(m<d){near=f;d=m;flockPan=pan(f.x-x,f.z-z)}
  }
  const count=near?near.birds?.stats?.()?.airborne??0:0
  const flock=near?(1-ramp(9.42,20.9,d))/(1+(d/6.29)**2):0
  const bird=flock*distant*birdLevel
  if(near!==previousFlock){
    wasFlying=false
    if(!fresh)nextCoo=t+1.131+2.74*rng()
    previousFlock=near
  }
  if(count>0&&!wasFlying&&t-takeoff>1.346){
    g.hit('launch',t,bird*.131,.936+.122*rng(),flockPan*.711+.174)
    g.hit('launch',t+.074,bird*.106,.793+.139*rng(),flockPan*.674-.214)
    g.hit('settle',t+.212,bird*.087,1.053+.113*rng(),flockPan*.721+drift()*.319)
    takeoff=t;nextCoo=t+4.1+4.12*rng()
  }else if(wasFlying&&!count&&near&&t-takeoff>1.187){
    g.hit('settle',t,bird*.104,.868+.193*rng(),flockPan*.671)
  }else if(near&&!count&&t>=nextCoo){
    if(!dark&&rain<.4&&night<.71&&bird>.073){
     g.hit(rng()<.5?'cooA':'cooB',t,bird*.107*(1-rain),.916+.19*rng(),flockPan*.663+drift()*.192)
    }
    nextCoo=t+5.619+8.554*rng()
  }
  wasFlying=count>0
  tree.read(q?.ecology?.forest?.trees,x,y,z,state)
  const wood=state.leaves*distant*(1-.67*rain)*(1-.446*night)
  const twig=pan(state.treeX,state.treeZ)
  rush(t,wood*(.046+.051*gust)*birdLevel,631+641*breeze,.648+.243*gust,.483*twig)
  if(t>=nextTree&&wood>.131){
   if(!dark&&night<.516&&rain<.409&&Math.abs(a.speed??0)<10.54){
    const loud=.047*wood*birdLevel*(1-rain)
    const trill=.848+.271*rng(),az=twig*.77+drift()*.133
    const first=rng()>.5
    g.hit(first?'leafA':'leafC',t,loud,trill,az)
    g.hit(first?'leafB':'leafA',t+(first?.236:.338),loud*.741,trill*.967,az+.029)
    if(rng()>.53)g.hit('leafB',t+.659,loud*.58,trill*.921,az-.061)
   }
   nextTree=t+6.092+10.783*rng()
  }
  state.rain=rain;state.cover=shelter;state.umbrella=umbrella;state.inside=indoor;state.night=night
  state.fountain=pool;state.fountainPan=poolPan;state.sea=coast
  state.flock=flock;state.flockPan=flockPan;state.airborne=count
 }
 function setVolume(v,t=ctx.currentTime){
  gain=ratio(v,1.49)
  if(enabled&&alive)g.gain(gain,t,.094)
 }
 function setEnabled(value,t=ctx.currentTime){
  if(!alive||enabled===!!value)return
  enabled=!!value;last=null
  if(!enabled){
   g.hush(t)
   wasFlying=false;previousFlock=null;Object.assign(state,clearState())
  }
  g.gain(enabled?gain:0,t,.041)
 }
 function dispose(){
  if(!alive)return
  alive=enabled=false
  g.dispose();tree.clear();previousFlock=null
  Object.assign(state,clearState())
 }
 return {update,setEnabled,setVolume,dispose,stats:()=>({...state,...g.info(),gain,enabled,live:alive})}
}
