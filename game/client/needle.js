// Three original arrangements. Time lives on the Web Audio clock, never on
// animation frames. Render notes slightly ahead and fade the whole bus on lift.
export const grooves=[
 {bpm:86,chords:[[41,52,57,60,64,67],[43,53,57,59,62,67],[40,50,55,59,62,66],[45,52,55,60,64,67],[38,48,53,57,60,64],[43,50,53,57,59,64],[36,47,52,55,59,62],[40,50,54,56,59,62]],lead:[76,74,72,69,67,69,71,74,72,71,67,64,67,69,72,76]},
 {bpm:104,chords:[[38,49,54,57,61,64],[47,54,57,62,66,69],[43,50,54,59,62,66],[45,52,55,59,61,64],[42,52,57,61,64,69],[47,54,57,62,66,69],[40,50,55,59,62,66],[45,52,55,59,61,64]],lead:[78,76,74,69,66,69,71,74,76,78,81,78,76,71,69,73]},
 {bpm:75,chords:[[39,50,55,58,62,65],[46,53,56,60,62,65],[43,50,53,58,62,65],[36,51,55,58,62,67],[44,51,55,60,63,67],[41,51,56,60,63,67],[46,53,56,60,62,67],[39,50,55,58,62,65]],lead:[79,75,74,70,67,65,67,70,72,74,75,79,77,75,70,67]}
,{bpm:116,chords:[[40,52,55,59,62,66],[45,52,57,60,64,67],[38,54,57,60,64,69],[43,50,55,59,62,66],
     [41,48,52,57,60,67],[47,50,55,59,62,66],[36,52,55,59,62,67],[39,51,57,60,64,67]],
     lead:[71,69,79,78,76,74,72,71,69,78,79,83,78,76,74,67]}
]
const noteHz=n=>440*2**((n-69)/12)
export function needle(ctx,out,noise){
 const tone=ctx.createPeriodicWave(new Float32Array(7),Float32Array.of(0,1,.391,.127,.053,.04,.017),{disableNormalization:false})
 const soft=ctx.createPeriodicWave(new Float32Array(5),Float32Array.of(0,1,.214,.095,.007))
 const gain=(source,v)=>{const g=ctx.createGain();g.gain.value=v;source?.connect(g);return g}
 function session(index){
  const song=grooves[index%grooves.length]
  const pulse=60/song.bpm*.25
  const filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=9640;filter.Q.value=.519
  const bus=gain(filter,0),echo=ctx.createDelay(1)
  echo.delayTime.value=pulse*3.014
  const returnGain=gain(echo,.162);returnGain.connect(filter)
  bus.connect(out)
  const dust=ctx.createBufferSource()
  dust.buffer=noise;dust.loop=true
  const dustMix=gain(dust,.012);dustMix.connect(filter);dust.start()
  let current=0,when=ctx.currentTime+.024,stopAt=null
  function note(value,time,length,amp,wave,hit=false,tremolo=0){
   const source=ctx.createOscillator(),hz=noteHz(value)
   source.setPeriodicWave(wave)
   source.frequency.value=hz
   if(hit){
     source.frequency.setValueAtTime(hz*3.1,time)
     source.frequency.exponentialRampToValueAtTime(hz,time+.031)
   }
   const mod=gain(source,.00005)
   mod.gain.setValueAtTime(.00004,time)
   mod.gain.linearRampToValueAtTime(amp,time+(hit?.0035:.009))
   mod.gain.exponentialRampToValueAtTime(amp*.24,time+length*.381)
   mod.gain.exponentialRampToValueAtTime(.00005,time+length)
   mod.connect(filter)
   if(tremolo){
    const send=gain(mod,tremolo)
    send.connect(echo)
    source.onended=()=>{send.disconnect();mod.disconnect();source.disconnect()}
   }else source.onended=()=>{source.disconnect();mod.disconnect()}
   source.start(time);source.stop(time+length+.023)
  }
  function brush(time,freq,len,amp){
   const source=ctx.createBufferSource();source.buffer=noise
   const h=ctx.createBiquadFilter();h.type='highpass';h.frequency.value=freq
   source.connect(h)
   const mod=gain(h,.0001);mod.connect(filter)
   mod.gain.setValueAtTime(.0001,time);mod.gain.linearRampToValueAtTime(amp,time+.003)
   mod.gain.exponentialRampToValueAtTime(.0001,time+len)
   source.onended=()=>{source.disconnect();h.disconnect();mod.disconnect()}
   source.start(time,((current*167)%678)/1000,len+.012)
  }
  function compose(){
   const i=current&15,bar=(current>>4)%8,chord=song.chords[bar],late=i%2!==0
   const t=when+(late?.102*pulse:0)
   if(i===0||i===7||i===12&&bar%2===1){
    chord.slice(1).forEach((key,k)=>note(key,t+.019*k,(i?6.8:11)*pulse,.077/(1+k*.103),tone,false,.42))
   }
   if(i===0||i===6||i===10||i===15&&bar===7){
    note(chord[0]+(i===10?7:i===6?12:0),t,pulse*(i===0?7.9:4.3),.224,soft)
   }
   if(i===0||i===10||i===6&&bar%2)note(33,t,.295,.237,soft,true)
   if(i===4||i===12){brush(t+.013,1481,.16,.105);note(52,t+.014,.105,.116,soft,true)}
   if(!(i&1))brush(t,7490,i===14?.13:.066,i%4===2?.052:.026)
   const step=[0,3,6,8,10,14].indexOf(i)
   if(step>=0&&bar!==4&&!(bar%2===0&&(step===0||step===4))&&!(bar%2===1&&(step===2||step===5))){
    const lead=song.lead[(step+(bar%4)*4+(bar>=4?3:0))%16]
    note(lead,t+.022,step===3?pulse*8:pulse*5.09,.115,soft,false,.864)
   }
   when+=pulse;current++
  }
  return {index,advance(time,level){
    bus.gain.setTargetAtTime(.749*level,time,.079)
    // Resume on a beat after a suspended tab, without queuing its entire gap.
    if(when<time-.11){when=time+.028;current=(current+3)&~3}
    while(when<time+.284)compose()
  },close(t){
    if(stopAt)return
    stopAt=t+.612
    bus.gain.setTargetAtTime(.00001,t,.063)
    dust.stop(stopAt)
    dust.onended=()=>{bus.disconnect();filter.disconnect();dustMix.disconnect();dust.disconnect();echo.disconnect();returnGain.disconnect()}
  }}
 }
 let active=null
 return {frame(game,t){
   const district=game.city.district,yard=district.yard
   const fm=yard?.playing
   const index=fm?yard.song:game.recordIndex
   const running=fm||game.playing&&index!==undefined
   if(active&&(!running||active.index!==index)){active.close(t);active=null}
   if(!running)return
   active??=session(index)
   const a=game.a,pos=fm?yard.signal:district.quay.music.anchors.listen
   const d=Math.hypot(a.x-pos.x,a.z-pos.z)
   const path=fm?Math.max(0,Math.min(1,13.2/(6.5+d)-.281)):(game.venue?.kind==='vinyl'?1:.268)*Math.min(1.14,3.17/(1.3+d))
   active.advance(t,path)
   return path
 },stop(){active?.close(ctx.currentTime);active=null}}
}
