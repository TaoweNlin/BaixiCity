import bank from './album.bin'
import {tracks} from './tracks.js'

// Settings are owned by the existing preferences store. Keep old saves intact.
export function setMusicDefaults(p,reset=false){
 if(reset||typeof p.musicOn!=='boolean')p.musicOn=true
 if(reset||!Number.isInteger(p.musicTrack)||!tracks[p.musicTrack])p.musicTrack=0
 if(reset||!Number.isFinite(p.musicVolume))p.musicVolume=65
 p.musicVolume=Math.round(Math.max(0,Math.min(100,p.musicVolume)))
}

const FADE=.42
const mix=(a,b,t)=>a+(b-a)*t
const clamp=x=>Math.max(0,Math.min(1,x))
export function createSoundtrack(pref){
 let ctx,master,live=null,waiting=-1,paused=null,fading=null
 let started=false,away=false,held=false,ducked=false,failed=-1,error='',decodeCount=0
 const watchers=new Set()
 const show=()=>watchers.forEach(f=>f())
 const want=()=>started&&!!pref.sound&&pref.musicOn&&!away&&!document.hidden&&!held
 function state(){
  if(!pref.sound)return 'mute'
  if(!pref.musicOn)return 'pause'
  if(away||held||document.hidden)return 'hold'
  if(!started||!ctx||ctx.state!=='running')return 'unlock'
  if(failed===pref.musicTrack)return 'error'
  if(live?.id!==pref.musicTrack)return 'load'
  if(pref.musicVolume===0)return 'silent'
  return ducked?'record':'playing'
 }
 function updateGain(){
  if(!master)return
  const gain=want()?(ducked ? .024 : .84)*Math.pow(pref.musicVolume*.01,1.65):0
  const v=master.gain,now=ctx.currentTime
  v.cancelScheduledValues(now)
  v.setTargetAtTime(gain,now,ducked ? .082 : .038)
 }
 function disconnect(v){
  if(!v)return
  v.src.onended=null
  v.src.disconnect();v.env.disconnect()
  if(v===fading)fading=null
 }
 function fade(v,to,span){
  const t=ctx.currentTime,g=v.env.gain
  const from=v.ended?0:(v.gainAt?v.gainAt(t):0)
  g.cancelScheduledValues(t);g.setValueAtTime(from,t)
  const fn=to===1?x=>Math.sin(x*Math.PI*.5):x=>1-Math.cos(x*Math.PI*.5)
  v.gainAt=time=>mix(from,to,fn(clamp((time-t)/span)))
  for(let i=1;i<=20;i++){
   const a=i/20
   g.linearRampToValueAtTime(mix(from,to,fn(a)),t+span*a)
  }
 }
 function retire(v,span){
  if(!v)return
  if(fading&&fading!==v){
   const old=fading
   fade(old,0,.023)
   old.src.stop(ctx.currentTime+.03)
  }
  fading=v;fade(v,0,span)
  v.src.onended=()=>{v.ended=true;disconnect(v)}
  v.src.stop(ctx.currentTime+span+.008)
 }
 function begin(id,buffer,offset=0){
  const prior=live
  const src=ctx.createBufferSource(),env=ctx.createGain()
  src.buffer=buffer
  // One sample-timed source continuously traverses the decoded Opus loop.
  // No timer, 'ended' re-trigger, hidden HTML media elements, or zero padding.
  src.loop=true;src.loopStart=0;src.loopEnd=buffer.length/buffer.sampleRate
  env.gain.value=0
  src.connect(env);env.connect(master)
  const now=ctx.currentTime
  src.start(now,offset%buffer.duration)
  live={id,src,env,start:now,offset,buffer}
  paused=null
  fade(live,1,prior?FADE:.24)
  retire(prior,FADE)
  updateGain()
 }
 function park(){
  if(live){
   const v=live;live=null
   paused={id:v.id,buffer:v.buffer,offset:(v.offset+Math.max(0,ctx.currentTime-v.start))%v.buffer.duration}
   retire(v,.07)
  }
  updateGain();show()
 }
 async function fetchSong(id){
  const info=tracks[id]
  waiting=id;decodeCount++;show()
  try{
   // decodeAudioData transfers its argument. Never hand it the shared archive.
   const bytes=bank.slice(info.offset,info.offset+info.bytes)
   const buffer=await ctx.decodeAudioData(bytes.buffer)
   if(buffer.numberOfChannels!==2||Math.abs(buffer.duration-info.samples/48000)>.0001)throw Error('Unexpected audio duration for '+info.name)
   if(want()&&id===pref.musicTrack){
    failed=-1;error=''
    begin(id,buffer)
   }else if(id===pref.musicTrack&&!live)paused={id,buffer,offset:0}
  }catch(e){
   if(id===pref.musicTrack){
    failed=id;error=String(e?.message||e)
    if(live){retire(live,.12);live=null}
    console.warn('白汐市 · 原声解码',info.name,error)
   }
  }finally{
   waiting=-1
   if(want()&&failed!==pref.musicTrack&&live?.id!==pref.musicTrack)sync()
   show()
  }
 }
 function sync(){
  if(!ctx||!started){show();return}
  if(!want()){park();return}
  updateGain()
  if(failed!==pref.musicTrack){failed=-1;error=''}
  if(live?.id===pref.musicTrack||failed===pref.musicTrack){show();return}
  if(paused?.id===pref.musicTrack)begin(paused.id,paused.buffer,paused.offset)
  else if(waiting<0){
   paused=null
   void fetchSong(pref.musicTrack)
  }
  show()
 }
 function attach(context){
  if(!context||ctx===context)return
  ctx=context
  master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination)
  ctx.addEventListener('statechange',show)
  if(started)sync()
 }
 function gesture(){
  if(ctx&&ctx.state!=='running'&&ctx.state!=='closed'&&!document.hidden){
   try{ctx.resume().then(show).catch(show)}catch{}
  }
 }
 function start(context){
  attach(context);started=true
  if(want())gesture()
  sync()
 }
 function refresh(){failed=-1;error='';gesture();sync()}
 document.addEventListener('visibilitychange',sync)
 window.addEventListener('pagehide',()=>{away=true;sync()})
 window.addEventListener('pageshow',()=>{away=false;sync()})
 return {attach,start,sync,refresh,state,
  get started(){return started},
  watch(f){watchers.add(f);return ()=>watchers.delete(f)},
  hold(on){held=!!on;sync()},
  duck(strength){
   const next=ducked?strength>.06:strength>.13
   if(ducked!==next){ducked=next;updateGain();show()}
  },
  stats(){return {
   state:state(),selected:pref.musicTrack,playing:live?.id??-1,waiting,
   position:live?((live.offset+ctx.currentTime-live.start)%live.buffer.duration):(paused?.offset??0),
   duration:live?.buffer.duration??0,loop:!!live?.src.loop,volume:pref.musicVolume,
   context:ctx?.state??'none',gain:master?.gain.value??0,decodeCount,ducked,error
  }}
 }
}