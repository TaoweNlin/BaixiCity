// Wind bells on a damped suspension: two coupled partials beat gently
// after each strike. The city master bus owns unlock, volume and mute.
export function windBells(ctx,out){
 let last=-2,s=61729,notes=0,prev=0
 const rand=()=>(s=Math.imul(16807,s)>>>0)/4294967296
 const quiet=[659.255,739.989,880,987.767,1108.731,1318.51,1479.978]
 const env=ctx.createGain(),split=ctx.createStereoPanner()
 env.gain.value=0;env.connect(split);split.connect(out)
 function note(hz,start,length,amplitude,partial){
    const osc=ctx.createOscillator(),g=ctx.createGain()
    osc.frequency.value=hz*partial
    osc.connect(g);g.connect(env)
    g.gain.setValueAtTime(.000001,start)
    g.gain.exponentialRampToValueAtTime(amplitude,start+.009)
    g.gain.exponentialRampToValueAtTime(.000002,start+length)
    osc.onended=()=>{osc.disconnect();g.disconnect()}
    osc.start(start);osc.stop(start+length+.014)
 }
 const step=(a,yaw,t)=>{
   const x=1192-a.x,z=-6-a.z,y=5-a.y
   const d=Math.hypot(x,z,y)
   if(d>45&&prev===0)return
   const f=Math.max(0,Math.min(1,(39-d)/32))
   prev=f*f*(3-2*f)
   env.gain.setTargetAtTime(prev,t,.176)
   if(f<=.033)return
   const side=(x*Math.cos(yaw)-z*Math.sin(yaw))/Math.max(5,d)
   split.pan.setTargetAtTime(-.74*side,t,.129)
   if(last>t)return
   const i=(rand()*7+notes)%7|0,freq=quiet[i]
   const power=.027+rand()*.043
   note(freq,t,2.585,power,1)
   note(freq,t+.0026,2.116,power*.415,1.0027)
   note(freq,t,1.136,power*.211,2.764)
   if(rand()>.648)note(quiet[(i+2)%7],t+.122+.137*rand(),2.11,power*.51,1)
   last=t+.391+2.911*rand()**2
   notes++
 }
 return {step,get notes(){return notes}}
}
